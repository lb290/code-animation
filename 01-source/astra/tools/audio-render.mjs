// audio-render.mjs — ASTRA 环境音「复听包」（Round 24）
//
// 为什么要有这个工具：
//   ASTRA 的环境音全是 WebAudio 现场合成（零音频文件），所以「听起来怎么样」一直只有两种验收：
//   A 分区表（纯 node）、B 真实 AudioContext 的频谱质心 / RMS / 分区切换（tools/audio-check.mjs）。
//   两者都不能替代**耳朵**——第十八~二十三轮的所有回归断言都只盯住了"波形配方"（A2）。
//   这个工具把**真实合成图**（不是它的参数表）离线渲染成 WAV：在页面里把 window.AudioContext
//   临时换成 OfflineAudioContext，让 audio.js 照常 start()/update()，再 startRendering() 拿 PCM。
//   得到的东西既能给人戴耳机复听，也能量化每一条分区的频谱形状（低频比例 / 谱峰 / 包络调制）。
//
// 产物（默认 ../../04-output/_r24/audio，gitignore）：
//   *.wav        每个分区 / 每个地点一段（默认 30 s 单声道 48 kHz）
//   index.html   一个可以直接双击打开的试听页（按分区分组、内嵌测得的频谱指标）
//   manifest.json 清单 + 指标（zone / view / RMS / 频段占比 / 质心 / 包络调制）
//
// usage:
//   node tools/audio-render.mjs                       # 16 个分区 + 5 个额外地点 + hub，共 22 段
//   node tools/audio-render.mjs --only=ringHall,ringStreet
//   node tools/audio-render.mjs --seconds=20 --out=../../04-output/_r24/audio
//   node tools/audio-render.mjs --no-chrome           # 只打印计划（不渲染，秒回）
//
// 注意（离线渲染的边界）：
//   · 偶发点声（鲸鸣 / 钟 / 金属响）通过 ctx.currentTime 排期，而 OfflineAudioContext 在
//     startRendering() 之前 currentTime 恒为 0，会把它们全堆到 0 s。所以渲染前把 _shotAt 拉满
//     关掉点声：这里量的是**底噪层**（sub/drone/air/hum/pad/tex + 混响），这正是"像不像发动机"
//     要看的东西。点声另有 audio-check 的实时用例。
//   · 每条分区都是"先把机位摆好，再同步 tick 14 次让分区/增益收敛"，然后一次性渲染：
//     结果与真实播放同一条信号链（含两条卷积混响、限幅器、4 s 淡入）。
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import http from 'node:http';
import net from 'node:net';
import { spawn } from 'node:child_process';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');            // 仓库根 code-animation
const SHOT = path.join(ROOT, '01-source/cielo/tools/shot.mjs');
const SERVEJS = path.join(ROOT, '01-source/cielo/tools/serve.mjs');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));
const FILE = args.file || 'ASTRA.html';
const SECONDS = Number(args.seconds || 30);
const RATE = Number(args.rate || 48000);
// --out 相对 01-source/astra（和文档里的写法一致）；默认落到仓库 04-output/_r24（gitignore）
const OUT = args.out ? path.resolve(path.resolve(here, '..'), args.out) : path.resolve(ROOT, '04-output/_r24/audio');
const NO_CHROME = !!args['no-chrome'];
const ONLY = args.only ? String(args.only).split(',').map((s) => s.trim()).filter(Boolean) : null;

// ---------------------------------------------------------------- 计划：分区 → 机位/坐标
// 一个分区一个代表机位（选的是"在这个分区里最适合听"的那个观景点，不是随便第一个）。
// hub 没有固定观景点（它只在贴近脊柱时出现），用坐标渲染，听的是脊柱附近的结构声。
const ZONE_VIEW = {
  space: 0, ring: 2, dock: 3, dome: 5, galleryBridge: 11, promBridge: 21,
  painter: 12, tearoom: 14, atelier: 16, study: 18,
  astral: 22, prism: 24, bloom: 26, aqua: 28,
  ringHall: 32, ringStreet: 37,
};
const ZONE_LABEL = {
  space: '深空 · 虚空与星云', ring: '环带 · 结构外圈', dock: '对接港 · 平台与舌台',
  hub: '脊柱 · 中央结构', dome: '穹顶 · 玻璃中庭', galleryBridge: '悬灯画廊 · 廊桥',
  promBridge: '星海长廊 · 廊桥', painter: '彩窗画室', tearoom: '丝绒茶厅',
  atelier: '玻璃工坊', study: '青花书房', astral: '星语阁', prism: '琉璃海阁',
  bloom: '星花暖房', aqua: '水月宫', ringHall: '环带主厅', ringStreet: '环带内街',
};
// 同一分区的额外地点（Round 23 的环心观景台是这一轮新的"听点"；后街也各加一段）
const EXTRA_VIEWS = [
  { view: 33, label: '环带主厅 · 夹层回廊' },
  { view: 42, label: '环带主厅 · 环心观景台' },
  { view: 38, label: '环带内街 · 市集' },
  { view: 41, label: '环带内街 · 后街灯廊' },
  { view: 43, label: '环带内街 · 环心穹顶' },
];
const HUB_POS = [0, -100, 0];

// ---------------------------------------------------------------- 纯 node：分区判定（和 audio-check A 同一套）
const audioMod = await import(url.pathToFileURL(path.join(here, '../src/audio.js')).href);
const layoutMod = await import(url.pathToFileURL(path.join(here, '../src/layout.js')).href);
const { SoundDirector } = audioMod;
const VIEWS = layoutMod.L.views;
const classifier = new SoundDirector({ quiet: true });

const clips = [];
for (const [zone, view] of Object.entries(ZONE_VIEW)) {
  if (ONLY && !ONLY.includes(zone)) continue;
  clips.push({ zone, view, label: ZONE_LABEL[zone] || zone, file: zone + '.wav' });
}
if (!ONLY || ONLY.includes('hub')) {
  clips.push({ zone: 'hub', pos: HUB_POS, label: ZONE_LABEL.hub + '（贴近脊柱的坐标点）', file: 'hub.wav' });
}
if (!ONLY) {
  for (const e of EXTRA_VIEWS) {
    const zone = classifier.classify(VIEWS[e.view].pos).zone;
    clips.push({ zone, view: e.view, label: e.label, file: zone + '-v' + e.view + '.wav' });
  }
}
// --views=42,43：只渲染指定机位（机位 → 分区自动判定）。给 A/B 复听、单点调试用。
if (args.views) {
  clips.length = 0;
  for (const v of String(args.views).split(',').map(Number)) {
    const zone = classifier.classify(VIEWS[v].pos).zone;
    clips.push({ zone, view: v, label: VIEWS[v].name, file: zone + '-v' + v + '.wav' });
  }
}

// 分区名对得上就打印出来：计划一旦和 layout/audio 脱节，这里先炸，不要等渲染完才发现。
let planBad = [];
for (const c of clips) {
  const want = c.zone;
  const got = c.view != null ? classifier.classify(VIEWS[c.view].pos).zone : classifier.classify(c.pos).zone;
  if (got !== want) planBad.push({ file: c.file, want, got });
}
console.log('渲染计划 ' + clips.length + ' 段 · ' + SECONDS + ' s / ' + RATE + ' Hz 单声道 → ' + OUT);
for (const c of clips) console.log('  · ' + c.file.padEnd(22) + ' ' + (c.view != null ? '?view=' + c.view : 'pos=' + JSON.stringify(c.pos)).padEnd(12) + ' ' + c.label);
if (planBad.length) { console.error('分区计划不一致：', planBad); process.exit(2); }
if (NO_CHROME) process.exit(0);
// ---------------------------------------------------------------- WAV 解析 + 频谱分析（纯 node）
function decodeWav(buf) {
  if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw new Error('不是 RIFF/WAVE');
  let off = 12, fmt = null, data = null;
  while (off + 8 <= buf.length) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    const p = off + 8;
    if (id === 'fmt ') fmt = { ch: buf.readUInt16LE(p + 2), rate: buf.readUInt32LE(p + 4), bits: buf.readUInt16LE(p + 14) };
    else if (id === 'data') data = { p, sz: Math.min(sz, buf.length - p) };
    off = p + sz + (sz & 1);
  }
  if (!fmt || !data) throw new Error('缺 fmt/data chunk');
  if (fmt.bits !== 16) throw new Error('只支持 16-bit：' + fmt.bits);
  const frames = Math.floor(data.sz / (2 * fmt.ch));
  const mono = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    for (let c = 0; c < fmt.ch; c++) s += buf.readInt16LE(data.p + (i * fmt.ch + c) * 2);
    mono[i] = s / (fmt.ch * 32768);
  }
  return { rate: fmt.rate, samples: mono };
}

// 原地 radix-2 FFT（长度 2^n）
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
}

// 频段：低频看得细一点（"发动机味"全在 20–500 Hz），高频粗一点
const BANDS = [
  ['20–60', 20, 60], ['60–120', 60, 120], ['120–250', 120, 250], ['250–500', 250, 500],
  ['500–1k', 500, 1000], ['1k–2k', 1000, 2000], ['2k–4k', 2000, 4000], ['4k–8k', 4000, 8000], ['8k–12k', 8000, 12000],
];
const SKIP_SEC = 5;             // 前 5 s 是 4 s 淡入 + 分区滑音，不参与测量
function spectrumStats(x, rate) {
  const N = 4096, hop = 2048;   // 48 kHz 下 85 ms 窗 / 23.4 Hz 分辨率
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const re = new Float32Array(N), im = new Float32Array(N);
  const bandPow = BANDS.map(() => 0);
  let total = 0, centroidW = 0, frames = 0, lowFlatLog = 0, lowFlatSum = 0, lowFlatN = 0;
  let peakShare = 0;
  const skip = Math.floor(rate * SKIP_SEC);
  for (let start = skip; start + N <= x.length; start += hop) {
    for (let i = 0; i < N; i++) { re[i] = x[start + i] * win[i]; im[i] = 0; }
    fft(re, im);
    frames++;
    const low = [];
    for (let i = 1; i < N / 2; i++) {
      const f = (i * rate) / N;
      if (f < 20 || f > 12000) continue;
      const p = re[i] * re[i] + im[i] * im[i];
      total += p; centroidW += p * f;
      for (let b = 0; b < BANDS.length; b++) if (f >= BANDS[b][1] && f < BANDS[b][2]) { bandPow[b] += p; break; }
      if (f <= 400) { lowFlatLog += Math.log(p + 1e-20); lowFlatSum += p; lowFlatN++; }
      if (f <= 300) low.push(p);
    }
    // 20–300 Hz 里最尖的 8 个 bin 占该段能量多少：纯正弦 ≈ 1，宽噪声 ≈ 小。
    // 取值偏高只说明"低频是音高的"（和弦/长音本来就这样），要和"有没有谐波堆"一起看。
    low.sort((a, b) => b - a);
    const lowSum = low.reduce((s, v) => s + v, 0) || 1;
    peakShare += low.slice(0, 8).reduce((s, v) => s + v, 0) / lowSum;
  }
  const bandShare = bandPow.map((p) => (total ? p / total : 0));
  const centroid = total ? centroidW / total : 0;
  const flatness = lowFlatN ? Math.exp(lowFlatLog / lowFlatN) / (lowFlatSum / lowFlatN) : 0;
  return {
    centroid, bandShare, flatness: +flatness.toFixed(3), peakShare: +(peakShare / Math.max(frames, 1)).toFixed(2),
  };
}

// 包络调制分两段看：
//   · breath = 包络的慢起伏（20–50 s 的呼吸是故意的，用分位数测总摆幅）
//   · rough  = 包络里比 8 s 更快的成分 / 均值。拍频、怠速突突、电机转速都会在这里抬头，
//              慢呼吸几乎不进这个数——这才是有判别力的「像不像机器」指标。
function modulationStats(x, rate) {
  const skip = Math.floor(rate * SKIP_SEC);
  // 40 ms 窗 / 20 ms 步：包络采样率 50 Hz（够看到 0.3–20 Hz 的调制；之前误写成 40 个采样点，
  // 包络变成了 2.4 kHz 的瞬时值，调制深度读数被波形本身带偏到 79%——现在按秒数换算）
  const seg = Math.max(2, Math.round(rate * 0.04)), hop = Math.max(1, Math.round(rate * 0.02));
  const env = [];
  for (let s = skip; s + seg <= x.length; s += hop) {
    let acc = 0;
    for (let i = 0; i < seg; i++) acc += x[s + i] * x[s + i];
    env.push(Math.sqrt(acc / seg));
  }
  const mean = env.reduce((a, b) => a + b, 0) / Math.max(env.length, 1);
  const envRate = rate / hop;
  // 8 s 滑动平均 = 慢趋势；env 减慢趋势 = 快起伏
  const win = Math.max(3, Math.round(envRate * 8));
  const slow = new Float32Array(env.length);
  let acc = 0;
  for (let i = 0; i < env.length; i++) { acc += env[i]; if (i >= win) acc -= env[i - win]; slow[i] = acc / Math.min(i + 1, win); }
  const fast = new Float32Array(env.length);
  let fastSq = 0;
  for (let i = 0; i < env.length; i++) { fast[i] = env[i] - slow[i]; fastSq += fast[i] * fast[i]; }
  const rough = Math.sqrt(fastSq / Math.max(env.length, 1)) / (mean || 1);
  // 快起伏的主频（0.3–20 Hz）
  const n = 1024, re = new Float32Array(n), im = new Float32Array(n);
  const use = Math.min(env.length, n);
  for (let i = 0; i < n; i++) re[i] = i < use ? fast[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (use - 1))) : 0;
  fft(re, im);
  let best = 0, bestF = 0;
  for (let i = 1; i < n / 2; i++) {
    const f = (i * envRate) / n;
    if (f < 0.3 || f > 20) continue;
    const p = re[i] * re[i] + im[i] * im[i];
    if (p > best) { best = p; bestF = f; }
  }
  const sorted = [...env].sort((a, b) => a - b);
  const p05 = sorted[Math.floor(sorted.length * 0.05)] || 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
  return { breath: +((p95 - p05) / (p95 + p05 || 1)).toFixed(3), rough: +rough.toFixed(3), hz: +bestF.toFixed(2) };
}

function measure(file) {
  const { rate, samples } = decodeWav(fs.readFileSync(file));
  let peak = 0, sum = 0;
  for (let i = 0; i < samples.length; i++) { const a = Math.abs(samples[i]); if (a > peak) peak = a; sum += samples[i] * samples[i]; }
  const rms = Math.sqrt(sum / Math.max(samples.length, 1));
  const sp = spectrumStats(samples, rate);
  const mod = modulationStats(samples, rate);
  return {
    seconds: +(samples.length / rate).toFixed(2), peak: +peak.toFixed(4), rms: +rms.toFixed(4),
    peakDb: +(20 * Math.log10(peak || 1e-9)).toFixed(1), rmsDb: +(20 * Math.log10(rms || 1e-9)).toFixed(1),
    low120: +(sp.bandShare[0] + sp.bandShare[1]).toFixed(3),      // 20–120 Hz：发动机味的那一段
    low500: +(sp.bandShare[0] + sp.bandShare[1] + sp.bandShare[2] + sp.bandShare[3]).toFixed(3),
    high2k: +(sp.bandShare[6] + sp.bandShare[7] + sp.bandShare[8]).toFixed(3),
    centroid: Math.round(sp.centroid), flatness: sp.flatness, peakShare: sp.peakShare,
    breath: mod.breath, rough: mod.rough, roughHz: mod.hz,
  };
}

// 只重测磁盘上已有的 WAV（--analyze-only / --check 共用；改完分析算法不用重渲染）
function analyzeExisting() {
  const results = [];
  for (const c of clips) {
    const f = path.join(OUT, c.file);
    if (!fs.existsSync(f)) { console.log('  缺失 ' + c.file); results.push({ ...c, ok: false }); continue; }
    const m = measure(f);
    results.push({ zone: c.zone, view: c.view ?? null, pos: c.pos || null, label: c.label, file: c.file, ok: true, ...m });
    printRow(c.file, m);
  }
  return results;
}

// --check：把「比例」写死成回归断言（第二十四轮补的第十九轮缺口：A2 只防波形，不防比例）
//   · 深空族（space / ring / dock / hub）：必须是低频主导（20–120 Hz ≥ 85%，质心 ≤ 110 Hz）
//   · 封闭室内族（八间房 / 环带主厅 / 内街 / 观景台）：低频占比 ≤ 45%、质心 ≥ 110 Hz、快起伏 ≤ 22%
//   · 穹顶 / 两条廊桥：只钉快起伏 ≤ 30%（它们本来就是半开放空间，低频占比在中间）
const DEEP = ['space', 'ring', 'dock', 'hub'];
const HALF_OPEN = ['dome', 'galleryBridge', 'promBridge'];
function proportionCheck(results) {
  let pass = 0, fail = 0;
  const ok = (cond, msg, extra) => {
    if (cond) { pass++; console.log('  PASS ' + msg); }
    else { fail++; console.log('  FAIL ' + msg + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
  };
  for (const r of results) {
    if (!r.ok) { fail++; console.log('  FAIL ' + r.file + ' 缺失/渲染失败'); continue; }
    const tag = r.file;
    const low = +(100 * r.low120).toFixed(1);
    if (DEEP.includes(r.zone)) {
      ok(r.low120 >= 0.85, tag + ' 深空/结构分区低频主导（20–120 Hz ' + low + '% ≥ 85%）', { low });
      ok(r.centroid <= 110, tag + ' 深空/结构分区质心 ≤ 110 Hz（' + r.centroid + ' Hz）', { centroid: r.centroid });
    } else if (HALF_OPEN.includes(r.zone)) {
      ok(r.rough <= 0.30, tag + ' 半开放空间快起伏 ≤ 30%（' + (100 * r.rough).toFixed(1) + '%）', { rough: r.rough });
    } else {
      ok(r.low120 <= 0.45, tag + ' 室内低频占比 ≤ 45%（20–120 Hz ' + low + '%）', { low });
      ok(r.centroid >= 110, tag + ' 室内质心 ≥ 110 Hz（' + r.centroid + ' Hz）', { centroid: r.centroid });
      ok(r.rough <= 0.22, tag + ' 室内快起伏 ≤ 22%（' + (100 * r.rough).toFixed(1) + '%）', { rough: r.rough });
    }
    ok(r.peak < 0.99, tag + ' 不削波（峰值 ' + r.peak + '）', { peak: r.peak });
    ok(r.rmsDb > -40 && r.rmsDb < -18, tag + ' 电平在 -40..-18 dBFS（' + r.rmsDb + '）', { rmsDb: r.rmsDb });
  }
  console.log('\n比例体检：' + pass + ' PASS / ' + fail + ' FAIL');
  return fail;
}

if (args['analyze-only'] || args.check) {
  const results = analyzeExisting();
  const bad = writeReport(results);
  const fail = args.check ? proportionCheck(results) : bad.length;
  process.exit(fail ? 1 : 0);
}


// 一行读数（渲染完和只分析共用）
function printRow(file, m, tail) {
  console.log('  ' + file.padEnd(22) + ' ' + String(m.seconds).padStart(5) + 's  RMS ' + String(m.rmsDb).padStart(6) + ' dBFS' +
    '  低20–120 ' + (100 * m.low120).toFixed(1).padStart(5) + '%  质心 ' + String(m.centroid).padStart(5) + ' Hz' +
    '  慢呼吸 ' + (100 * m.breath).toFixed(0).padStart(3) + '%  快起伏 ' + (100 * m.rough).toFixed(1).padStart(4) + '%@' + m.roughHz + 'Hz' +
    (tail ? '  ' + tail : ''));
}

// manifest + 试听页（渲染 / --analyze-only 共用）；返回失败条目
function writeReport(results) {
  const good = results.filter((r) => r.ok);
  const bad = results.filter((r) => !r.ok);
  console.log('\n渲染/测量 ' + good.length + '/' + results.length + ' 段 → ' + OUT);
  const manifest = {
    generatedAt: new Date().toISOString(), file: FILE, seconds: SECONDS, rate: RATE,
    mode: 'offline (OfflineAudioContext，点声关闭)',
    note: '前 5 s（4 s 淡入 + 分区滑音）不参与测量；低20–120 = 20–120 Hz 能量占比；慢呼吸 = 包络分位摆幅；快起伏 = 包络去掉 8 s 慢趋势后的起伏/均值（拍频/突突的代理）',
    clips: results,
  };
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
  const rows = good.map((r) => {
    const warn = r.low120 > 0.45 ? ' class="warn"' : '';
    return '<tr' + warn + '><td>' + r.file + '</td><td>' + r.label + '</td><td>' + (r.view != null ? '?view=' + r.view : '坐标') + '</td>' +
      '<td>' + r.seconds + 's</td><td>' + r.rmsDb + ' dBFS</td><td>' + (100 * r.low120).toFixed(1) + '%</td><td>' + r.centroid + ' Hz</td>' +
      '<td>' + (100 * r.rough).toFixed(1) + '% @ ' + r.roughHz + ' Hz</td>' +
      '<td><audio controls preload="none" src="' + r.file + '"></audio></td></tr>';
  }).join('\n');
  const html = '<!doctype html><html lang="zh"><meta charset="utf-8"><title>ASTRA 环境音 · 复听包</title>' +
    '<style>body{background:#0b0d12;color:#cfd6e4;font:13px/1.5 system-ui,"Microsoft YaHei",sans-serif;margin:24px}' +
    'h1{font-size:18px;font-weight:600;letter-spacing:.04em}' +
    'table{border-collapse:collapse;width:100%;margin-top:14px}th,td{border-bottom:1px solid #1e2430;padding:7px 8px;text-align:left;vertical-align:middle}' +
    'th{color:#8894a8;font-weight:500;font-size:12px}tr.warn td{background:#2a1a12}audio{width:220px;height:30px}' +
    '.note{color:#7f8a9e;max-width:900px}p{margin:6px 0}</style>' +
    '<h1>星鲸环 ASTRA · 环境音复听包</h1><p class="note">' + results.length + ' 段离线渲染（' + SECONDS + ' s / ' + RATE + ' Hz，' +
    'OfflineAudioContext 走真实信号链：六层合成 + 两条卷积混响 + 限幅器）。<br>' +
    '低20–120 = 20–120 Hz 能量占比（「发动机味」盯的就是这一段）；快起伏 = 包络去掉 8 s 慢趋势后的起伏/均值（拍频、突突会变高，慢呼吸不会）；' +
    '质心越低越闷。<br>渲染时关闭了偶发点声（钟/鲸鸣/金属响），这里听到的是底噪层。生成于 ' + new Date().toLocaleString('zh-CN') + '。</p>' +
    '<table><tr><th>文件</th><th>分区 / 地点</th><th>机位</th><th>时长</th><th>RMS</th><th>低20–120</th><th>质心</th><th>快起伏</th><th>试听</th></tr>' + rows + '</table></html>';
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  console.log('试听页：' + path.join(OUT, 'index.html'));
  return bad;
}

// ---------------------------------------------------------------- 离线渲染：起 serve + sink，逐个机位跑 shot.mjs
function runShot(argv, timeoutMs) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, argv, { cwd: ROOT });
    let out = '', err = '';
    const t = setTimeout(() => { try { p.kill(); } catch { /* ignore */ } }, timeoutMs);
    p.stdout.on('data', (d) => { out += String(d); });
    p.stderr.on('data', (d) => { err += String(d); });
    p.on('close', () => { clearTimeout(t); resolve(out + err); });
    p.on('error', (e) => { clearTimeout(t); resolve(out + err + String(e)); });
  });
}
function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

// 渲染脚本：在页面里把 AudioContext 换成 OfflineAudioContext，让 audio.js 自己把图搭起来。
// 用 POST 把 WAV 交回本进程（避免几百 KB 的 base64 走 CDP / stdout）。
function renderScript(clip, sinkUrl) {
  const view = clip.view != null ? String(clip.view) : 'null';
  const pos = clip.pos ? JSON.stringify(clip.pos) : 'null';
  return '(async()=>{' +
    'const N=' + SECONDS + '*' + RATE + ';' +
    'window.AudioContext=class extends OfflineAudioContext{constructor(){super(1,N,' + RATE + ');window.__offCtx=this;}};' +
    'while(!(window.__astra&&window.__astra.ready))await new Promise(r=>setTimeout(r,100));' +
    'const ok=__astra.audioStart();if(!ok)return {ok:false,err:"audioStart failed"};' +
    'const d=__astra.audioDoctor;const V=' + view + ';const P=' + pos + ';' +
    'if(V!=null)__astra.setView(V,true);' +
    'const pos=P||__astra.cam.pos;' +
    'd._shotAt=1e9;' +                                   // 关点声：离线 ctx 里 currentTime 不前进
    'for(let k=0;k<14;k++)d.update(0.05,pos);' +           // 0.7 s：过 0.35 s 分区防抖 + 增益收敛
    'const zone=d.zone;const levels=d.levels;d.update=()=>{};' +  // 冻结：别让 rAF 再改图
    'const ctx=window.__offCtx;const buf=await ctx.startRendering();const ch=buf.getChannelData(0);' +
    'const pcm=new Int16Array(ch.length);let peak=0,sum=0;' +
    'for(let i=0;i<ch.length;i++){const x=Math.max(-1,Math.min(1,ch[i]));pcm[i]=x<0?x*0x8000:x*0x7fff;const a=Math.abs(x);if(a>peak)peak=a;sum+=x*x;}' +
    'const dv=new DataView(new ArrayBuffer(44+pcm.length*2));const ws=(o,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(o+i,s.charCodeAt(i));};' +
    'ws(0,"RIFF");dv.setUint32(4,36+pcm.length*2,true);ws(8,"WAVE");ws(12,"fmt ");' +
    'dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,' + RATE + ',true);' +
    'dv.setUint32(28,' + RATE + '*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);ws(36,"data");dv.setUint32(40,pcm.length*2,true);' +
    'for(let i=0;i<pcm.length;i++)dv.setInt16(44+i*2,pcm[i],true);' +
    'const res=await fetch(' + JSON.stringify(sinkUrl + '?name=' + clip.file) + ',{method:"POST",body:new Uint8Array(dv.buffer)});' +
    'const txt=await res.text();' +
    'return {ok:true,zone,view:V,levels,peak:+peak.toFixed(4),rms:+Math.sqrt(sum/ch.length).toFixed(5),saved:txt};' +
    '})()';
}

if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
const servePort = await freePort();
const cdpPort = await freePort();
const sinkPort = await freePort();

// sink：接收页面 POST 的 WAV
let sinkErrors = 0;
const sink = http.createServer((req, res) => {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', '*');
  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
  const u = new URL(req.url, 'http://127.0.0.1');
  const name = path.basename(u.searchParams.get('name') || 'clip.wav');
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    try {
      const buf = Buffer.concat(chunks);
      if (buf.length < 44) throw new Error('太短 ' + buf.length);
      fs.writeFileSync(path.join(OUT, name), buf);
      res.writeHead(200, { 'content-type': 'text/plain' }).end('saved ' + buf.length);
    } catch (e) {
      sinkErrors++;
      res.writeHead(500, { 'content-type': 'text/plain' }).end(String(e.message || e));
    }
  });
});
await new Promise((r) => sink.listen(sinkPort, '127.0.0.1', r));

const serveProc = spawn(process.execPath, [SERVEJS, '--port=' + servePort, '--root=../../..'], {
  cwd: path.join(ROOT, '01-source/cielo'), stdio: ['ignore', 'pipe', 'pipe'],
});
const killServe = () => { try { serveProc.kill(); } catch { /* ignore */ } };
process.on('exit', () => { killServe(); try { sink.close(); } catch { /* ignore */ } });
await new Promise((resolve, reject) => {
  let out = '';
  const t = setTimeout(() => reject(new Error('serve.mjs 没起来')), 12000);
  serveProc.stdout.on('data', (d) => { out += String(d); if (out.includes('serving')) { clearTimeout(t); resolve(); } });
  serveProc.on('error', (e) => { clearTimeout(t); reject(e); });
});
const PAGE = 'http://127.0.0.1:' + servePort + '/04-output/' + FILE + '?noui=1';

const results = [];
for (let i = 0; i < clips.length; i++) {
  const clip = clips[i];
  const sinkUrl = 'http://127.0.0.1:' + sinkPort + '/upload';
  const t0 = Date.now();
  // 必须异步 spawn：shot.mjs 是子进程，而 sink HTTP 服务器就在本进程里——
  // 用 spawnSync 会把事件循环整个卡住，页面的 POST 永远等不到响应（第一版踩过，表现为 Runtime.evaluate 超时）。
  const text = await runShot([SHOT, '--port=' + cdpPort, '--url=' + PAGE, '--w=960', '--h=600',
    '--do=wait:5500', '--do=log:' + renderScript(clip, sinkUrl)], 300000);
  const logLines = text.split(/\r?\n/).filter((l) => l.startsWith('log → '));
  let page = null;
  if (logLines.length) { try { page = JSON.parse(logLines[logLines.length - 1].slice(6)); } catch { /* raw */ } }
  const file = path.join(OUT, clip.file);
  const ok = !!(page && page.ok && fs.existsSync(file) && fs.statSync(file).size > 44);
  if (!ok) {
    console.log('  FAIL ' + clip.file + '  ' + text.slice(-400).replace(/\s+/g, ' '));
    results.push({ ...clip, ok: false, err: (page && page.err) || '(no log)' });
    continue;
  }
  const m = measure(file);
  results.push({ zone: clip.zone, view: clip.view ?? null, pos: clip.pos || null, label: clip.label, file: clip.file, ok: true, ...m });
  printRow(clip.file, m, String(i + 1) + '/' + clips.length + '  ' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
killServe();
sink.close();

const bad = writeReport(results);
if (sinkErrors) console.error('sink 错误 ' + sinkErrors);
if (bad.length) { console.error('有 ' + bad.length + ' 段失败：', bad.map((b) => b.file)); process.exit(1); }

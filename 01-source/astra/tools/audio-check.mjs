// audio-check.mjs — ASTRA 环境音体检（Round 18）
//
// 三段：
//   A. 纯 node（不需要浏览器）：把 39 个观景点的机位喂给 SoundDirector.classify()，
//      断言"哪个机位该听到哪一区"、权重合法、分区配置齐全。跑这部分只要几百毫秒。
//   A2. 纯 node（mock AudioContext）：只查低频的"配方"——低频段只许 sine（不许 triangle/square 的
//      奇次谐波）、低频段不许窄带机械噪声、五层都要挂慢速声像。第十九轮用户反馈"背景音像发动机"，
//      这三条就是把那次返工钉死的回归断言（不需要浏览器，任何沙箱都能跑）。
//   B. headless Chrome（真实 AudioContext）：启动 → 断言 ctx 起来、采样率合理、无页面异常；
//      在页面里逐个机位切过去断言"实时分区"跟着变；静音开关 + localStorage 记忆；?audio=0 静默模式不写记忆；
//      HUD / 触屏动作条上的「声音」按钮存在。
//
// usage:
//   node tools/audio-check.mjs                       # A + B，检查 04-output/ASTRA.html
//   node tools/audio-check.mjs --file=ASTRA.lead.dev.html
//   node tools/audio-check.mjs --no-chrome           # 只跑 A
//   node tools/audio-check.mjs --serve=8127 --cdp=9337
// 退出码 0 = 全部 PASS。
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');                  // 仓库根 code-animation
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));
const FILE = args.file || 'ASTRA.html';
const SERVE = Number(args.serve || 8127);
const CDP = Number(args.cdp || 9337);
const NO_CHROME = !!args['no-chrome'];
const SHOT = path.join(ROOT, '01-source/cielo/tools/shot.mjs');
const SERVEJS = path.join(ROOT, '01-source/cielo/tools/serve.mjs');

let pass = 0, fail = 0;
const ok = (cond, msg, extra) => {
  if (cond) { pass++; console.log('  PASS ' + msg); }
  else { fail++; console.log('  FAIL ' + msg + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
};

// ================================================================ A. 分区表（纯 node）
console.log('\n== ASTRA 环境音 · A 分区表（纯 node，不需要浏览器）==\n');

const audioMod = await import(url.pathToFileURL(path.join(here, '../src/audio.js')).href);
const layoutMod = await import(url.pathToFileURL(path.join(here, '../src/layout.js')).href);
const { SoundDirector } = audioMod;
const VIEWS = layoutMod.L.views;

// 机位 → 应听到的分区（第十五~十七轮定的"地理"，改世界就要改这张表）
// Round 21：31..38 是环带内部两座站厅（顺序 = ring-interior-plan.js 的 VIEWS / layout.js L.views 末尾）——
//   31 环厅入口 / 32 主厅中庭 / 33 夹层回廊 / 34 内窗阳台 / 35 环厅全景 → 主厅 ringHall
//   36 内街入口 / 37 货运月台 / 38 内街市集 → 内街 ringStreet
const EXPECT = {
  0: 'space', 1: 'space', 2: 'ring', 3: 'dock', 4: 'space', 5: 'dome', 6: 'dome',
  7: 'space', 8: 'space', 9: 'space', 10: 'space',
  11: 'galleryBridge',
  12: 'painter', 13: 'painter', 14: 'tearoom', 15: 'tearoom', 16: 'atelier', 17: 'atelier', 18: 'study', 19: 'study',
  20: 'ring', 21: 'promBridge',
  22: 'astral', 23: 'astral', 24: 'prism', 25: 'prism', 26: 'bloom', 27: 'bloom', 28: 'aqua', 29: 'aqua',
  30: 'space',
  31: 'ringHall', 32: 'ringHall', 33: 'ringHall', 34: 'ringHall', 35: 'ringHall',
  36: 'ringStreet', 37: 'ringStreet', 38: 'ringStreet',
  // Round 22：39/40 后街（主厅侧）、41 后街（内街侧）——后街沿用所属厅的分区
  39: 'ringHall', 40: 'ringHall', 41: 'ringStreet',
  // Round 23：42/43 环心观景台（阳台在内拱廊里，归所属厅的分区）
  42: 'ringHall', 43: 'ringStreet',
  // Round 25：环带内街的 8 间店铺（后街内侧门后）——每间一套房间声（ROOM_SOUND）
  44: 'shopBook', 45: 'shopCafe', 46: 'shopClock', 47: 'shopBloom',
  48: 'shopOffice', 49: 'shopNoodle', 50: 'shopParts', 51: 'shopTailor',
};

const dir = new SoundDirector({ quiet: true });
ok(VIEWS.length === 52, '观景点 52 个（与 astra-check / layout.js L.views 一致）', VIEWS.length);

let zoneBad = [];
for (let i = 0; i < VIEWS.length; i++) {
  const got = dir.classify(VIEWS[i].pos).zone;
  if (got !== EXPECT[i]) zoneBad.push({ view: i, name: VIEWS[i].name, want: EXPECT[i], got });
}
ok(zoneBad.length === 0, VIEWS.length + ' 个观景点的分区判定与合同一致', zoneBad.slice(0, 6));

// 权重合法性：全部 0..1，且"室内"与"室外各层"不会同时很高（进房间后外面的结构声要让位）
let weightBad = [];
const OUTER = ['ring', 'dock', 'hub', 'galleryBridge', 'promBridge'];
for (let i = 0; i < VIEWS.length; i++) {
  const w = dir.classify(VIEWS[i].pos).weights;
  for (const k of ['interior', 'space', 'rim', ...OUTER]) {
    const v = w[k];
    if (!(typeof v === 'number' && v >= 0 && v <= 1 && Number.isFinite(v))) weightBad.push({ view: i, k, v });
  }
  const maxOuter = Math.max(...OUTER.map((k) => w[k]));
  if (w.interior > 0.9 && maxOuter > 0.2) weightBad.push({ view: i, why: '室内仍听到很强的外部层', interior: w.interior, maxOuter });
}
ok(weightBad.length === 0, '分区权重都在 [0,1] 且室内/室外不打架', weightBad.slice(0, 6));

// 每个分区都要有可演奏的配置（和弦 / 材质 / 偶发点声）
const ZONES = [...new Set(Object.values(EXPECT))];
let cfgBad = [];
for (const z of ZONES) {
  const c = dir._cfgFor(z);
  if (!c || !Array.isArray(c.chord) || c.chord.length < 4) cfgBad.push({ zone: z, why: 'chord' });
  else if (!(c.padCut > 0)) cfgBad.push({ zone: z, why: 'padCut' });
}
ok(cfgBad.length === 0, ZONES.length + ' 个分区的 pad 和弦/低通都配好了', cfgBad);

// Round 21：环带内部两座站厅（观景点 31..38）的"厅声"契约。几何真值来自 ring-interior-plan（只读）。
// ① 厅中心（t=0.5 正中 / r=600 径向中线 / y=0 半空）采样必须落到自己那个分区，
//    且配置与八间房同规格（chord≥4、padCut>0、走 _cfgFor 的 isRoom 分支 = pad 0.05 + 短混响）。
// ② 门外对接港隧道的中线不能被厅的盒子吞进来（两座厅就贴在隧道两侧侧墙，判据写歪一点
//    就会把整条隧道判成"在厅里"）——那里应该还是「环带」。
const planMod = await import(url.pathToFileURL(path.join(here, '../src/ring-interior-plan.js')).href);
const RP = planMod.RP();
let hallBad = [];
for (const h of RP.HALLS) {
  const mid = dir.classify(planMod.hallPoint(h, 0.5, 600, 0));
  if (mid.zone !== h.key) hallBad.push({ hall: h.key, at: 'center', want: h.key, got: mid.zone });
  if (!(mid.weights.interior >= 0.99)) hallBad.push({ hall: h.key, at: 'center', interior: mid.weights.interior });
  const c = dir._cfgFor(h.key);
  if (!Array.isArray(c.chord) || c.chord.length < 4) hallBad.push({ hall: h.key, why: 'chord', chord: c.chord });
  if (!(c.padCut > 0)) hallBad.push({ hall: h.key, why: 'padCut', padCut: c.padCut });
  if (!c.isRoom) hallBad.push({ hall: h.key, why: 'isRoom' });
}
ok(hallBad.length === 0, '环带两座站厅：中心采样落到自己分区（interior=1）、chord≥4 / padCut>0 / isRoom', hallBad);

const tunnel = [Math.cos(RP.DOCK.A) * 600, -14, Math.sin(RP.DOCK.A) * 600];
const tunnelZone = dir.classify(tunnel);
ok(tunnelZone.zone !== 'ringHall' && tunnelZone.zone !== 'ringStreet' && tunnelZone.weights.interior < 0.05,
  '门外对接港隧道中线仍是「' + tunnelZone.zone + '」，厅的盒子没有越界（interior=' + tunnelZone.weights.interior.toFixed(3) + '）',
  tunnelZone.weights);

// Round 24：环心观景台（观景点 42/43，阳台 r 554..562.5）的「换空间」权重 rim：
// 站在台上 = 1（长混响顶上来）；厅中庭 / 夹层 / 后街 = 0（还是厅里的短混响）。
// 这个权重只从 ring-interior-plan 的观景台盒子（rIn 553 < 厅内墙 562.5）算出来，不写死世界坐标。
const rimAt = (i) => dir.classify(VIEWS[i].pos).weights.rim;
const rimBad = [];
for (const i of [42, 43]) if (!(rimAt(i) > 0.9)) rimBad.push({ view: i, rim: rimAt(i) });
for (const i of [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41]) if (rimAt(i) > 0.02) rimBad.push({ view: i, rim: rimAt(i) });
ok(rimBad.length === 0, '环心观景台 rim 权重：42/43 站台上 = 1，厅内/后街 = 0（换空间判据）', rimBad);

// 分区是"连续的"：从观景点 0 一路线性飞到环站中心，中途不该出现 NaN / 分区消失
let sweepBad = 0;
for (let t = 0; t <= 200; t++) {
  const k = t / 200;
  const p = [VIEWS[0].pos[0] * (1 - k), VIEWS[0].pos[1] * (1 - k) + 80 * k, VIEWS[0].pos[2] * (1 - k)];
  const r = dir.classify(p);
  if (!r.zone || !Number.isFinite(r.weights.space)) sweepBad++;
}
ok(sweepBad === 0, '从画中初降飞到环站中心，200 步采样全程有有效分区', sweepBad);

// ---- A2 低频"去机械味"体检（mock AudioContext，纯 node）--------------------
// 第一版低频用了 triangle（55/110 Hz 的奇次谐波 165/275/330 Hz）和 140 Hz Q3.2 的窄带噪声，
// 戴耳机一听就是"发动机在转"。这节不量听感，只量配方：低频只许 sine、低频不许窄带机械噪声、
// 每层都要有慢速声像。下轮谁把 triangle 改回来，这三条会红。
function mockGraph() {
  const P = (v = 0) => ({
    value: v,
    setValueAtTime(x) { this.value = x; },
    linearRampToValueAtTime(x) { this.value = x; },
    exponentialRampToValueAtTime(x) { this.value = x; },
    setTargetAtTime(x) { this.value = x; },
    cancelScheduledValues() {},
  });
  const oscs = [], filters = [], panners = [];
  const node = (extra) => Object.assign({ connect() { return this; } }, extra);
  const ctx = {
    sampleRate: 48000, currentTime: 0, state: 'running', destination: node({}),
    createGain: () => node({ gain: P(1) }),
    createOscillator: () => { const o = node({ type: 'sine', frequency: P(440), detune: P(0), start() {}, stop() {} }); oscs.push(o); return o; },
    createBiquadFilter: () => { const f = node({ type: 'lowpass', frequency: P(350), Q: P(1), gain: P(0) }); filters.push(f); return f; },
    createBufferSource: () => node({ buffer: null, loop: false, start() {}, stop() {} }),
    createConvolver: () => node({ buffer: null }),
    createDynamicsCompressor: () => node({ threshold: P(-24), knee: P(30), ratio: P(12), attack: P(0.003), release: P(0.25) }),
    createStereoPanner: () => { const p = node({ pan: P(0) }); panners.push(p); return p; },
    createBuffer: (ch, len) => ({ duration: len / 48000, length: len, numberOfChannels: ch, getChannelData: () => new Float32Array(len) }),
  };
  return { ctx, oscs, filters, panners };
}
const mock = mockGraph();
const hadWindow = typeof window !== 'undefined';
globalThis.window = { AudioContext: function () { return mock.ctx; }, addEventListener() {}, removeEventListener() {} };
const mockDir = new SoundDirector({ quiet: true });
const mockStarted = mockDir.start();
if (!hadWindow) delete globalThis.window;

ok(mockStarted === true && mock.oscs.length > 0, 'mock AudioContext：start() 把合成器层全建起来了', { osc: mock.oscs.length, filters: mock.filters.length });
const lowBad = mock.oscs.filter((o) => o.frequency.value >= 0.5 && o.frequency.value < 500 && o.type !== 'sine');
ok(lowBad.length === 0, '低频层（0.5–500 Hz）只用 sine —— 没有 triangle/square 的奇次谐波（发动机味的来源）', lowBad.map((o) => [o.type, o.frequency.value]).slice(0, 8));
const narrowBad = mock.filters.filter((f) => f.type === 'bandpass' && f.frequency.value < 300 && f.Q.value > 1.5);
ok(narrowBad.length === 0, '低频段没有窄带机械噪声（<300 Hz 的 bandpass 一律 Q ≤ 1.5）', narrowBad.map((f) => [f.frequency.value, f.Q.value]).slice(0, 8));
ok(mock.panners.length >= 5, '各层都挂了慢速声像漂移（不是钉在正中一台恒速机器）', mock.panners.length);

// ================================================================ B. 浏览器实测
if (NO_CHROME) {
  console.log('\n(--no-chrome：跳过浏览器段)\n');
} else {
  console.log('\n== ASTRA 环境音 · B 浏览器实测（真实 AudioContext）==\n');
  const OUT = path.resolve(ROOT, '04-output/_r18/audio');
  fs.mkdirSync(OUT, { recursive: true });

  // 端口不要写死：上一次跑挂过的 serve 子进程会占住 8127，导致"server did not start"假失败。
  // 先让系统给一个空闲端口，再起 serve；子进程在任何退出路径上都杀掉。
  async function freePort() {
    const net = await import('node:net');
    return await new Promise((resolve, reject) => {
      const s = net.createServer();
      s.once('error', reject);
      s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
    });
  }
  let servePort = SERVE;
  let serveProc = null;
  servePort = await freePort();
  const PAGE = 'http://127.0.0.1:' + servePort + '/04-output/' + FILE;
  const killServe = () => { try { serveProc && serveProc.kill(); } catch { /* ignore */ } serveProc = null; };
  process.on('exit', killServe);
  function startServer() {
    return new Promise((resolve, reject) => {
      const p = spawn(process.execPath, [SERVEJS, '--port=' + servePort, '--root=../../..'], { cwd: path.join(ROOT, '01-source/cielo'), stdio: ['ignore', 'pipe', 'pipe'] });
      serveProc = p;
      let out = '';
      const t = setTimeout(() => { try { p.kill(); } catch { /* ignore */ } reject(new Error('server did not start on ' + servePort)); }, 12000);
      p.stdout.on('data', (d) => { out += String(d); if (out.includes('serving')) { clearTimeout(t); resolve(p); } });
      p.on('error', (e) => { clearTimeout(t); reject(e); });
    });
  }
  function shot(label, pageUrl, steps) {
    const argv = [SHOT, '--port=' + CDP, '--url=' + pageUrl, '--w=1280', '--h=720'];
    for (const s of steps) argv.push('--do=' + s);
    const r = spawnSync(process.execPath, argv, { cwd: ROOT, encoding: 'utf8', timeout: 240000 });
    const text = (r.stdout || '') + (r.stderr || '');
    const logs = [];
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^log → (.*)$/);
      if (m) {
        // shot.mjs 打印的是 JSON.stringify(表达式结果)：表达式可能是对象，也可能是 JSON.stringify(obj) 得到的字符串
        let v = m[1];
        try { v = JSON.parse(v); } catch { /* raw */ }
        if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* raw */ } }
        logs.push(v);
      }
      if (/^\[exception\]/.test(line)) fail++;
      if (/\[eval error\]/.test(line)) fail++;
    }
    const exc = /^\[exception\]|\[eval error\]/m.test(text);
    return { logs, text, exc };
  }

  const server = await startServer();
  try {
    // ---- B1 正常模式
    const run = shot('audio', PAGE + '?noui=1', [
      'wait:5000',
      'log:__astra.audio()',
      'eval:__astra.audioStart()',
      // 先禁掉偶发点声（鲸鸣/金属 ping 的混响尾有 6.5 s），否则频谱读数会被它们污染
      'eval:(__astra.audioDoctor._shotAt = 1e9)',
      'wait:3800',
      'log:__astra.audio()',
      // 频谱质心：不同分区必须"听起来不一样"（太空是极低频 drone、房间是 pad/材质噪声）。
      // 放在这里量「太空」是为了干净：后面一旦进过室内，6.5 s 的太空混响尾 + pad 会污染太空的读数。
      'log:(async()=>{const d=__astra.audioDoctor;const ac=d.ctx;d._shotAt=ac.currentTime+60;const an=ac.createAnalyser();an.fftSize=4096;an.smoothingTimeConstant=.6;d.master.connect(an);const buf=new Float32Array(an.frequencyBinCount);const out={};for(const [name,view] of [["space",0],["dome",5],["aqua",28]]){__astra.setView(view,true);for(let k=0;k<12;k++)d.update(.05,__astra.cam.pos);await new Promise(r=>setTimeout(r,1500));for(let k=0;k<12;k++)d.update(.05,__astra.cam.pos);await new Promise(r=>setTimeout(r,300));an.getFloatFrequencyData(buf);let sumW=0,cen=0;for(let i=1;i<buf.length;i++){const f=i*ac.sampleRate/an.fftSize;const p=Math.pow(10,buf[i]/10);sumW+=p;cen+=p*f;}out[name]={zone:d.zone,centroid:Math.round(cen/Math.max(sumW,1e-12))};}return out;})()',
      // 就地逐个机位切过去（同步调 update，不依赖 rAF 节流），一次返回全表
      // 增益是 100 ms 节流更新的（真实播放时由帧循环驱动）：这里手动 tick 10 次，让增益真正收敛
      'log:(()=>{const d=__astra.audioDoctor;const tick=()=>{for(let k=0;k<10;k++)d.update(0.05,__astra.cam.pos);};const out={};for(const i of [0,2,3,5,11,21,12,14,16,18,22,24,26,28]){__astra.setView(i,true);tick();out[i]=__astra.audio().zone;}return out;})()',
      // 室内 / 太空的电平对比（在 bloom 里应当 pad+tex 起、hum 小；在太空里 drone 起、pad 几乎是 0）
      'log:(()=>{const d=__astra.audioDoctor;__astra.setView(26,true);for(let k=0;k<10;k++)d.update(0.05,__astra.cam.pos);return {zone:__astra.audio().zone,levels:__astra.audio().levels};})()',
      'log:(()=>{const d=__astra.audioDoctor;__astra.setView(0,true);for(let k=0;k<10;k++)d.update(0.05,__astra.cam.pos);return {zone:__astra.audio().zone,levels:__astra.audio().levels};})()',
      // UI：HUD 与触屏动作条都要有「声音」
      'log:JSON.stringify({hud:!!document.getElementById("btn-audio"),hudText:(document.getElementById("btn-audio")||{}).textContent,touch:!!document.querySelector(\'#tu-actions [data-act="audio"]\')})',
      // 静音开关 + 记忆
      'log:(async()=>{const on1=__astra.audioToggle();await new Promise(r=>setTimeout(r,320));const s1=__astra.audio();const on2=__astra.audioToggle();await new Promise(r=>setTimeout(r,320));const s2=__astra.audio();return {on1,s1:{muted:s1.muted,master:s1.master,storage:s1.storage},on2,s2:{muted:s2.muted,master:s2.master,storage:s2.storage}};})()',
      // 真实出声（不是"图搭好了但没信号"）：挂一个 Analyser 量 master 的 RMS / 峰值
      'log:(async()=>{const d=__astra.audioDoctor;const ac=d.ctx;__astra.setView(5,true);const an=ac.createAnalyser();an.fftSize=4096;d.master.connect(an);for(let k=0;k<12;k++)d.update(0.016,__astra.cam.pos);const buf=new Float32Array(an.fftSize);let peak=0,sum=0,n=0;for(let it=0;it<18;it++){await new Promise(r=>setTimeout(r,60));an.getFloatTimeDomainData(buf);for(let i2=0;i2<buf.length;i2++){const x=buf[i2]<0?-buf[i2]:buf[i2];if(x>peak)peak=x;sum+=buf[i2]*buf[i2];n++;}}return {peak:+peak.toFixed(4),rms:+Math.sqrt(sum/n).toFixed(4)};})()',
      // Round 24：站在环心观景台（42）应当切成长混响（wet.space > wet.room）；回到主厅中庭（32）切回短混响
      'log:(()=>{const d=__astra.audioDoctor;const tick=()=>{for(let k=0;k<10;k++)d.update(0.05,__astra.cam.pos);};__astra.setView(42,true);tick();const a={zone:__astra.audio().zone,rim:__astra.audio().weights.rim,wet:__astra.audio().wet};__astra.setView(32,true);tick();const b={zone:__astra.audio().zone,rim:__astra.audio().weights.rim,wet:__astra.audio().wet};return {a,b};})()',
      'shot:' + path.join(OUT, 'astra-audio-bloom.png'),
    ]);
    const before = run.logs[0] || {};
    const after = run.logs[1] || {};
    const spec = run.logs[2] || {};
    const live = run.logs[3] || {};
    const inBloom = run.logs[4] || {};
    const inSpace = run.logs[5] || {};
    const ui = run.logs[6] || {};
    const mute = run.logs[7] || {};
    const signal = run.logs[8] || {};
    const rimLive = run.logs[9] || {};
    const rimA = rimLive.a || {}, rimB = rimLive.b || {};

    ok(before.ready === false && before.hasCtx === false, '进入世界前没有创建 AudioContext（不偷跑音频）', before);
    ok(after.ready === true && after.hasCtx === true, '__astra.audioStart() 之后音频引擎就绪', after);
    ok(after.state === 'running', 'AudioContext 处于 running（不是 suspended）', after.state);
    ok(after.sampleRate >= 22050 && after.sampleRate <= 192000, '采样率合理（' + after.sampleRate + ' Hz）', after.sampleRate);
    ok(after.muted === false && after.master === 0.5, '默认有声，master 目标 0.5', after);
    let liveBad = [];
    for (const [k, want] of Object.entries(EXPECT)) {
      if (!(k in live)) continue;
      if (live[k] !== want) liveBad.push({ view: Number(k), want, got: live[k] });
    }
    ok(liveBad.length === 0, '实时分区跟着机位走（13 个抽样机位）', liveBad);
    ok(inBloom.zone === 'bloom' && (inBloom.levels.pad || 0) > 0.02 && (inBloom.levels.tex || 0) > 0.008,
      '星花暖房里 pad 与材质噪声都起来了（pad=' + (inBloom.levels && inBloom.levels.pad) + ' / tex=' + (inBloom.levels && inBloom.levels.tex) + '）', inBloom);
    ok(inSpace.zone === 'space' && (inSpace.levels.drone || 0) > 0.03 && (inSpace.levels.pad || 0) < 0.01,
      '太空里是 drone 主导、pad 几乎为零（drone=' + (inSpace.levels && inSpace.levels.drone) + ' / pad=' + (inSpace.levels && inSpace.levels.pad) + '）', inSpace);
    ok(ui.hud === true && ui.touch === true, 'HUD 与触屏动作条都有「声音」入口', ui);
    ok(mute.on1 === false && mute.s1.muted === true && mute.s1.master === 0, '静音：master 目标归零', mute);
    ok(mute.s1.storage === 'off', '静音写进 localStorage（刷新后保持静音）', mute.s1);
    ok(mute.on2 === true && mute.s2.muted === false && mute.s2.master === 0.5 && mute.s2.storage === 'on', '再点一次恢复有声并记住', mute.s2);
    const aWet = rimA.wet || {}, bWet = rimB.wet || {};
    ok(rimA.zone === 'ringHall' && rimA.rim > 0.9, '站上环心观景台（?view=42）：rim 权重 = 1', rimA);
    ok((aWet.space || 0) > (aWet.room || 0), '观景台上长混响压过短混响（space ' + aWet.space + ' > room ' + aWet.room + '）——"从厅里走到环心边"的换空间', aWet);
    ok(rimB.zone === 'ringHall' && (rimB.rim || 0) < 0.02, '主厅中庭（?view=32）：没有 rim，仍是厅内声', rimB);
    ok((bWet.room || 0) > (bWet.space || 0), '主厅中庭短混响压过长混响（room ' + bWet.room + ' > space ' + bWet.space + '）', bWet);
    ok(signal.rms > 0.004 && signal.rms < 0.35 && signal.peak > 0.01 && signal.peak < 0.99,
      '真的在出声：master RMS=' + signal.rms + ' / peak=' + signal.peak + '（没静音、没削波）', signal);
    const cSpace = (spec.space || {}).centroid, cDome = (spec.dome || {}).centroid, cAqua = (spec.aqua || {}).centroid;
    // 注：穹顶的 pad 和弦本来就偏低（D2–A3）+ 长混响，频谱质心只比太空高十几 Hz，是「略亮」而不是「很亮」；
    // 真正的判据是「三个区依次变亮」（跨会话实测 5 次：space 85–111 / dome 111–123 / aqua 161–245）。
    ok(cSpace > 0 && cSpace < 130, '太空的频谱质心很低（' + cSpace + ' Hz，低频 drone 主导）', spec.space);
    ok(cDome > cSpace, '穹顶比太空亮一点（' + cSpace + ' → ' + cDome + ' Hz，混响与风铃）', { cSpace, cDome });
    ok(cAqua > cDome * 1.2 && cAqua > 140, '水月宫明显更亮（' + cAqua + ' Hz）——分区真的不是同一条底噪', { cSpace, cDome, cAqua });
    ok(run.logs.length >= 9, '日志齐全（9 条）', run.logs.length);
    ok(!run.exc, '页面没有异常 / eval 报错', run.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));

    // ---- B2 静默模式（?audio=0，自动化截图用）
    const quiet = shot('quiet', PAGE + '?noui=1&audio=0', [
      'wait:4000',
      'eval:__astra.audioStart()',
      'wait:800',
      'log:__astra.audio()',
      'log:JSON.stringify({btn:(document.getElementById("btn-audio")||{}).textContent})',
    ]);
    const q = quiet.logs[0] || {};
    const qb = quiet.logs[1] || {};
    ok(q.ready === true && q.muted === true && q.master === 0, '?audio=0：引擎照常就绪但默认静音', q);
    ok(q.storage === '', '?audio=0 不往 localStorage 写记忆（不污染用户设置）', q.storage);
    ok(qb.btn === '静音', '静音时 HUD 按钮显示「静音」', qb);
    ok(!quiet.exc, '静默模式没有页面异常', quiet.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));

    // ---- B3 上次静音过：下次进入应当仍然是静音（"会记住"）
    const restore = shot('restore', PAGE + '?noui=1', [
      'wait:4000',
      'eval:localStorage.setItem("astra.audio.v1","off")',
      'eval:__astra.audioStart()',
      'wait:600',
      'log:__astra.audio()',
      'log:JSON.stringify({btn:(document.getElementById("btn-audio")||{}).textContent})',
    ]);
    const rr = restore.logs[0] || {};
    const rb = restore.logs[1] || {};
    ok(rr.ready === true && rr.muted === true && rr.master === 0, '上次选了静音：这次进入世界仍然静音', rr);
    ok(rb.btn === '静音', '恢复到静音时 HUD 显示「静音」', rb);
    ok(!restore.exc, '恢复分支没有页面异常', restore.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));
  } finally {
    try { server.kill(); } catch { /* ignore */ }
    killServe();
  }
}

console.log('\n' + pass + ' PASS / ' + fail + ' FAIL');
if (fail) { console.log('FAILED：见上面 FAIL 行'); process.exit(1); }

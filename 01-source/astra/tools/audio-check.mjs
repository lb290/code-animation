// audio-check.mjs — ASTRA 声音体检（R26：从「程序化环境音」改成「场景配乐」）
//
// 三段：
//   A. 纯 node：分区判定（scene-zone）与 52 个观景点的合同逐点比对；分区 → 曲子 的映射
//      （直接实例化 SceneMusic 调它的 _cueAt，不复制一份规则）；分区权重合法；环带两座站厅 / 隧道 /
//      环心观景台 rim 的老合同不变；与旧 SoundDirector.classify 在 652 个点上逐点等价（防止选曲位置漂移）。
//   B. 静态：04-output/ASTRA.html 里必须有 3 段内联 mp3、没有程序化环境音的痕迹、体积在预算内。
//   C. headless Chrome（真实 <audio>）：开场选曲、按机位换曲、交叉淡化中间态、循环接缝、静音/记忆、
//      ?audio=0 静默模式、HUD/触屏声音入口、页面无异常。
//
// usage:
//   node tools/audio-check.mjs                  # A+B+C，检查 04-output/ASTRA.html
//   node tools/audio-check.mjs --file=ASTRA.lead.dev.html
//   node tools/audio-check.mjs --no-chrome      # 只跑 A+B
//   node tools/audio-check.mjs --serve=8127 --cdp=9337
// 退出码 0 = 全部 PASS。
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { spawn, spawnSync } from 'node:child_process';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');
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

const importSrc = (rel) => import(url.pathToFileURL(path.join(here, rel)).href);
const zoneMod = await importSrc('../src/scene-zone.js');
const layoutMod = await importSrc('../src/layout.js');
const musicMod = await importSrc('../../shared/scene-music.js');
const audioMod = await importSrc('../src/audio.js');
const { classifyZone } = zoneMod;
const { SceneMusic, XFADE, VOLUME } = musicMod;
const VIEWS = layoutMod.L.views;

// ================================================================ A. 分区与选曲（纯 node）
console.log('\n== ASTRA 配乐 · A 分区与选曲（纯 node）==\n');

// 机位 → 分区（第十五~二十五轮定的地理，改世界就要改这张表）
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
  39: 'ringHall', 40: 'ringHall', 41: 'ringStreet',
  42: 'ringHall', 43: 'ringStreet',
  44: 'shopBook', 45: 'shopCafe', 46: 'shopClock', 47: 'shopBloom',
  48: 'shopOffice', 49: 'shopNoodle', 50: 'shopParts', 51: 'shopTailor',
};

// 分区 → 曲子（R26 的合同：只有 3 段，其余就近归类）
const CUE_OF = {
  space: 'space', ring: 'space', dock: 'space', hub: 'space',
  dome: 'dome', galleryBridge: 'dome', promBridge: 'dome',
  tearoom: 'tearoom',
  // 其余房间 / 站厅 / 后街 / 店铺统一归「穹顶中庭」
};
const cueOf = (zone) => CUE_OF[zone] || 'dome';

ok(VIEWS.length === 52, '观景点 52 个（与 astra-check / layout.js L.views 一致）', VIEWS.length);

// 用生产代码本身来测映射：给 SceneMusic 一份假音源数据，直接调它的 _cueAt
const CUE = new SceneMusic({
  data: { tracks: { space: 'x', dome: 'x', tearoom: 'x' } },
  classify: (p) => classifyZone(p),
});

let zoneBad = [], cueBad = [];
for (let i = 0; i < VIEWS.length; i++) {
  const z = classifyZone(VIEWS[i].pos).zone;
  if (z !== EXPECT[i]) zoneBad.push({ view: i, name: VIEWS[i].name, want: EXPECT[i], got: z });
  const cue = CUE._cueAt(VIEWS[i].pos);
  const wantCue = cueOf(EXPECT[i]);
  if (cue !== wantCue) cueBad.push({ view: i, zone: z, want: wantCue, got: cue });
}
ok(zoneBad.length === 0, VIEWS.length + ' 个观景点的分区判定与合同一致', zoneBad.slice(0, 6));
ok(cueBad.length === 0, VIEWS.length + ' 个观景点都选到了合同规定的曲子（空间/穹顶/茶厅）', cueBad.slice(0, 6));

// 权重合法性：全部 0..1，且「室内」与「室外各层」不会同时很高
let weightBad = [];
const OUTER = ['ring', 'dock', 'hub', 'galleryBridge', 'promBridge'];
for (let i = 0; i < VIEWS.length; i++) {
  const w = classifyZone(VIEWS[i].pos).weights;
  for (const k of ['interior', 'space', 'rim', ...OUTER]) {
    const v = w[k];
    if (!(typeof v === 'number' && v >= 0 && v <= 1 && Number.isFinite(v))) weightBad.push({ view: i, k, v });
  }
  const maxOuter = Math.max(...OUTER.map((k) => w[k]));
  if (w.interior > 0.9 && maxOuter > 0.2) weightBad.push({ view: i, why: '室内仍听到很强的外部层', interior: w.interior, maxOuter });
}
ok(weightBad.length === 0, '分区权重都在 [0,1] 且室内/室外不打架', weightBad.slice(0, 6));

// 所有分区（含 EXPECT 里的每一种）都必须能映射到一段真曲子，不能出现 null
const ZONES = [...new Set(Object.values(EXPECT))];
const noCue = ZONES.filter((z) => !CUE.tracks[cueOf(z)]);
ok(noCue.length === 0, ZONES.length + ' 种分区都能映射到已内联的曲子（' + ZONES.map(cueOf).filter((v, i, a) => a.indexOf(v) === i).join(' / ') + '）', noCue);

// 与旧实现逐点等价：选曲位置不许因为「抽出 scene-zone」而漂移
const oldDir = new audioMod.SoundDirector({ quiet: true });
let eqBad = 0, eqN = 0;
const cmp = (p) => { eqN++; if (oldDir.classify(p).zone !== classifyZone(p).zone) eqBad++; };
VIEWS.forEach((v) => cmp(v.pos));
let seed = 12345;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
for (let i = 0; i < 600; i++) cmp([(rnd() - 0.5) * 1600, (rnd() - 0.5) * 900, (rnd() - 0.5) * 1600]);
ok(eqBad === 0, '与旧 SoundDirector.classify 在 ' + eqN + ' 个点上逐点等价（选曲位置没有漂移）', eqBad);

// 老合同：环带两座站厅中心 / 门外隧道 / 环心观景台 rim
const planMod = await importSrc('../src/ring-interior-plan.js');
const RP = planMod.RP();
const hallBad = [];
for (const h of RP.HALLS) {
  const mid = classifyZone(planMod.hallPoint(h, 0.5, 600, 0));
  if (mid.zone !== h.key) hallBad.push({ hall: h.key, at: 'center', want: h.key, got: mid.zone });
  if (!(mid.weights.interior >= 0.99)) hallBad.push({ hall: h.key, at: 'center', interior: mid.weights.interior });
}
ok(hallBad.length === 0, '环带两座站厅：中心采样仍落到自己分区（interior=1）', hallBad);
const tunnel = [Math.cos(RP.DOCK.A) * 600, -14, Math.sin(RP.DOCK.A) * 600];
const tz = classifyZone(tunnel);
ok(tz.zone !== 'ringHall' && tz.zone !== 'ringStreet' && tz.weights.interior < 0.05,
  '门外对接港隧道中线仍是「' + tz.zone + '」，厅的盒子没有越界（interior=' + tz.weights.interior.toFixed(3) + '）', tz.weights);
const rimAt = (i) => classifyZone(VIEWS[i].pos).weights.rim;
const rimBad = [];
for (const i of [42, 43]) if (!(rimAt(i) > 0.9)) rimBad.push({ view: i, rim: rimAt(i) });
for (const i of [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41]) if (rimAt(i) > 0.02) rimBad.push({ view: i, rim: rimAt(i) });
ok(rimBad.length === 0, '环心观景台 rim 权重：42/43 站台上 = 1，厅内/后街 = 0', rimBad);

// 分区连续：从观景点 0 飞到环站中心，中途不许 NaN / 分区消失
let sweepBad = 0;
for (let t = 0; t <= 200; t++) {
  const k = t / 200;
  const p = [VIEWS[0].pos[0] * (1 - k), VIEWS[0].pos[1] * (1 - k) + 80 * k, VIEWS[0].pos[2] * (1 - k)];
  const r = classifyZone(p);
  if (!r.zone || !Number.isFinite(r.weights.space)) sweepBad++;
}
ok(sweepBad === 0, '从观景点 0 飞到环站中心：分区连续（200 个采样点）', sweepBad);

// 播放参数合同：3 s 交叉淡化、音量 0.55、三段曲子
ok(XFADE === 3.0, '交叉淡化 3.0 s（换场景与循环接缝共用）', XFADE);
ok(VOLUME === 0.55, '音乐层目标音量 0.55（配乐已归一化 −18.5 dBFS RMS）', VOLUME);
ok(Object.keys(CUE.tracks).sort().join(',') === 'dome,space,tearoom', '曲子表是 space / dome / tearoom 三段', Object.keys(CUE.tracks));

// ================================================================ B. 成品静态检查
console.log('\n== ASTRA 配乐 · B 成品静态（' + FILE + '）==\n');
const OUT = path.join(ROOT, '04-output', FILE);
ok(fs.existsSync(OUT), '成品存在：' + FILE, OUT);
const html = fs.readFileSync(OUT, 'utf8');
const kb = Buffer.byteLength(html) / 1024;
const dataUrls = (html.match(/data:audio\/mpeg;base64,/g) || []).length;
ok(dataUrls === 3, '内联了 3 段 mp3（data:audio/mpeg;base64, × ' + dataUrls + '）', dataUrls);
const bytesM = html.match(/"bytes":(\d+)/);
const audioBytes = bytesM ? Number(bytesM[1]) : 0;
ok(audioBytes > 1.5 * 1024 * 1024 && audioBytes < 2.2 * 1024 * 1024, '内联音频 ' + (audioBytes / 1024 / 1024).toFixed(2) + ' MB（3 段 128 kbps ≈ 1.86 MB）', audioBytes);
ok(html.includes('__ASTRA_MUSIC'), '成品里有 window.__ASTRA_MUSIC 数据包');
const engineTraces = ['SoundDirector', '_buildLayers', 'spaceVerb', 'roomVerb', '_pumpShots'].filter((t) => html.includes(t));
ok(engineTraces.length === 0, '成品里没有程序化环境音的痕迹（' + (engineTraces.join(', ') || '干净') + '）', engineTraces);
ok(kb > 2900 && kb < 3300, '成品体积 ' + kb.toFixed(1) + ' KB 在预算内（2.9–3.3 MB）', kb);

// ================================================================ C. headless Chrome（真实 <audio>）
console.log('\n== ASTRA 配乐 · C 真实播放（headless Chrome）==\n');
if (NO_CHROME) {
  console.log('  SKIP --no-chrome');
} else {
  const OUTDIR = path.join(ROOT, '04-output/_r26/audio-check');
  fs.mkdirSync(OUTDIR, { recursive: true });
  async function freePort() {
    const net = await import('node:net');
    return await new Promise((resolve, reject) => {
      const s = net.createServer();
      s.once('error', reject);
      s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
    });
  }
  const servePort = await freePort();
  const PAGE = 'http://127.0.0.1:' + servePort + '/04-output/' + FILE;
  let serveProc = null;
  const killServe = () => { try { serveProc && serveProc.kill(); } catch { /* ignore */ } serveProc = null; };
  process.on('exit', killServe);
  const startServer = () => new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [SERVEJS, '--port=' + servePort, '--root=../../..'], { cwd: path.join(ROOT, '01-source/cielo'), stdio: ['ignore', 'pipe', 'pipe'] });
    serveProc = p;
    let out = '';
    const t = setTimeout(() => { try { p.kill(); } catch { /* ignore */ } reject(new Error('server did not start on ' + servePort)); }, 12000);
    p.stdout.on('data', (d) => { out += String(d); if (out.includes('serving')) { clearTimeout(t); resolve(p); } });
    p.on('error', (e) => { clearTimeout(t); reject(e); });
  });
  function shot(label, pageUrl, steps) {
    const argv = [SHOT, '--port=' + CDP, '--url=' + pageUrl, '--w=1280', '--h=720',
      '--flags=--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows'];
    for (const s of steps) argv.push('--do=' + s);
    const r = spawnSync(process.execPath, argv, { cwd: ROOT, encoding: 'utf8', timeout: 240000 });
    const text = (r.stdout || '') + (r.stderr || '');
    const logs = [];
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^log → (.*)$/);
      if (m) { let v = m[1]; try { v = JSON.parse(v); } catch { /* raw */ } if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* raw */ } } logs.push(v); }
    }
    const exc = /^\[exception\]|\[eval error\]/m.test(text);
    if (exc) console.log('  （' + label + ' 页面异常：\n' + text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)).join('\n') + '）');
    return { logs, text, exc };
  }
  await startServer();
  try {
    // 无头页面的 rAF 会被节流到 ~1 fps，靠等真实时间做断言会假失败；
    // 这里用 eval 直接按 0.05 s 步长推进配乐层（真实 <audio> 元素照常播放），让断言确定、跑得快。
    // R27：STEP 是同步推进模拟时间的，而 <audio> 换源后元数据（duration）是异步加载的——
    // 推进完等当前元素的 duration 有限再返回，否则 duration 断言与循环接缝的 currentTime 赋值会撞上加载竞态。
    const STEP = (sec) => 'eval:(async function(){const n=Math.max(1,Math.round(' + sec + '/0.05));for(let i=0;i<n;i++)__astra.musicDoctor.update(0.05,__astra.cam.pos);const d=__astra.musicDoctor,e=d._els[d._active];for(let i=0;i<160&&e&&!isFinite(e.duration);i++)await new Promise(r=>setTimeout(r,25));return n;})()';

    // ---- C1 开场 + 换曲 + 淡化 + 循环接缝 + 静音
    const run = shot('music', PAGE + '?noui=1', [
      'wait:5000',
      'log:JSON.stringify({hooks:Object.keys(__astra), hasOldEngine: typeof __astra.audioDoctor !== "undefined"})',
      'eval:__astra.audioStart()',
      'wait:900',
      STEP(4),
      'log:__astra.music()',
      'eval:__astra.setView(5, true)',
      STEP(1.1),
      'log:__astra.music()',
      STEP(3.5),
      'log:__astra.music()',
      'eval:__astra.setView(14, true)',
      STEP(4.5),
      'log:__astra.music()',
      'eval:__astra.setView(1, true)',
      STEP(4.5),
      'log:__astra.music()',
      // 循环接缝：把当前元素拨到 duration−3.2 s，再推进 1.5 s，应当已经换源且曲子不变
      'eval:(function(){const d=__astra.musicDoctor,e=d._els[d._active];e.currentTime=Math.max(0,e.duration-2.5);return e.duration;})()',
      STEP(1.5),
      'log:__astra.music()',
      'eval:__astra.audioToggle()',
      STEP(0.9),
      'log:JSON.stringify({m:__astra.music(), storage:localStorage.getItem("astra.audio.v1"), vols:__astra.musicDoctor._els.map((e)=>+e.volume.toFixed(3))})',
      'eval:__astra.audioToggle()',
      STEP(1.6),
      'log:JSON.stringify({m:__astra.music(), storage:localStorage.getItem("astra.audio.v1"), vols:__astra.musicDoctor._els.map((e)=>+e.volume.toFixed(3))})',
      'log:JSON.stringify({hud:(document.getElementById("btn-audio")||{}).textContent, touch:(document.querySelector("#tu-actions [data-act=audio]")||{}).textContent})',
    ]);
    const hooks = run.logs[0] || {};
    const s0 = run.logs[1] || {};
    const sMid = run.logs[2] || {};
    const sDome = run.logs[3] || {};
    const sTea = run.logs[4] || {};
    const sSpace = run.logs[5] || {};
    const sSeam = run.logs[6] || {};
    const muted = run.logs[7] || {};
    const unmuted = run.logs[8] || {};
    const ui = run.logs[9] || {};
    ok(hooks.hasOldEngine === false, '成品里没有旧环境音引擎的调试口（audioDoctor 已移除）', hooks);
    ok(s0.enabled === true && s0.ready === true, '配乐层就绪（enabled / ready）', s0);
    ok(s0.cue === 'space' && s0.paused === false, '开场（观景点 0）在放「星海」，没有静音', s0);
    ok(Math.abs((sDome.duration || 0) - 39.5) < 1.5, '循环长度 ' + sDome.duration + ' s（折叠后 39.5 s）', sDome.duration);
    ok(sMid.cue === 'dome' && sMid.gains[0] > 0.05 && sMid.gains[0] < 0.95, '切到穹顶：1.1 s 时正在交叉淡化（gains ' + (sMid.gains || []).join('/') + '）', sMid);
    ok(sDome.cue === 'dome' && Math.max(...(sDome.gains || [0])) > 0.98, '穹顶中庭（?view=5）稳定在「穹顶中庭」曲子', sDome);
    ok(sTea.cue === 'tearoom', '丝绒茶厅（?view=14）切到「茶厅」曲子', sTea);
    ok(sSpace.cue === 'space', '回到环站（?view=1）切回「星海」', sSpace);
    ok(sSeam.cue === 'space' && sSeam.switches > sSpace.switches && sSeam.paused === false && sSeam.time < 6,
      '循环接缝：到 duration−3 s 自动换源（switches ' + sSpace.switches + ' → ' + sSeam.switches + '，新源 ' + sSeam.time + ' s）', sSeam);
    ok(muted.m.muted === true, '静音：music.muted = true', muted);
    ok(muted.vols.every((v) => v === 0), '静音：两个 <audio> 音量归零（' + (muted.vols || []).join('/') + '）', muted.vols);
    ok(muted.storage === 'off', '静音写进 localStorage（刷新后保持）', muted.storage);
    ok(unmuted.m.muted === false && unmuted.vols.some((v) => v > 0.4), '再点一次恢复有声（音量 ' + (unmuted.vols || []).join('/') + '）', unmuted);
    ok(unmuted.storage === 'on', '恢复后 localStorage = on', unmuted.storage);
    ok(ui.hud === '声音' && ui.touch === '声音', 'HUD 与触屏动作条都有「声音」入口', ui);
    ok(!run.exc, '页面没有异常 / eval 报错', run.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));
    ok(!/music halted/.test(run.text), '没有出现 music halted（配乐层没有中途崩掉）');

    // ---- C2 静默模式（?audio=0：自动化截图用，不写记忆）
    const quiet = shot('quiet', PAGE + '?noui=1&audio=0', [
      'wait:4000',
      'eval:__astra.audioStart()',
      'wait:600',
      STEP(2),
      'log:JSON.stringify({m:__astra.music(), storage:localStorage.getItem("astra.audio.v1")})',
    ]);
    const q = quiet.logs[0] || {};
    ok(q.m && q.m.ready === true && q.m.muted === true, '?audio=0：配乐层照常就绪但默认静音', q);
    ok(q.storage === null || q.storage === '', '?audio=0 不往 localStorage 写记忆（不污染用户设置）', q.storage);
    ok(!quiet.exc, '静默模式没有页面异常', quiet.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));

    // ---- C3 上次静音过：重新加载后仍然是静音
    const restore = shot('restore', PAGE + '?noui=1', [
      'wait:4000',
      'eval:localStorage.setItem("astra.audio.v1", "off")',
      'eval:location.reload()',
      'wait:5000',
      'eval:__astra.audioStart()',
      'wait:700',
      STEP(2),
      'log:__astra.music()',
    ]);
    const rr = restore.logs[0] || {};
    ok(rr.ready === true && rr.muted === true, '上次选了静音：重新进入世界仍然是静音', rr);
    ok(!restore.exc, '恢复分支没有页面异常', restore.text.split(/\r?\n/).filter((l) => /^\[exception\]|\[eval error\]/.test(l)));
  } finally {
    killServe();
  }
}
console.log('\n' + pass + ' PASS / ' + fail + ' FAIL');
if (fail) { console.log('FAILED：见上面 FAIL 行'); process.exit(1); }
console.log('ALL PASS');

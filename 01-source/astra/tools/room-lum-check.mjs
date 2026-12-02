// ASTRA · 四机位亮度回归（Round 18 施工：两处「回望」过曝回灌）
//   cd 01-source/astra && node tools/room-lum-check.mjs [--file=ASTRA.html] [--port=9333] [--keep]
//
// 口径：1280×720、?noui=1&view=<N>&light=1，读页面日志里的 [lum] LIGHT PROBE 静态探针
//       （main.js 的 24×14 网格采样：mean / overexposed>.96 / dead black<.02）。
// 流程：自己找空闲端口起 ../cielo/tools/serve.mjs（仓库根）→ 逐个机位 spawnSync ../cielo/tools/shot.mjs
//       → 正则解析 → 断言。退出码 0 = 全 PASS。
//
// 基线（2026-11-29 00:2x，Round 18 施工前，口径 ?light=1 1280×720）：
//   view24 琉璃海阁·入门  0.487 / 0.0% / 7.4%
//   view25 琉璃海阁·回望  0.576 / 0.6% / 4.2%   ← 目标 ≤ 0.53
//   view26 星花暖房·入门  0.507 / 0.6% / 9.8%
//   view27 星花暖房·回望  0.671 / 0.9% / 3.9%   ← 目标 ≤ 0.55
// 施工后（2026-11-29 Round 18 回灌，ASTRA.lumfix.dev.html，本脚本实测）：
//   24 = 0.459 / 0.0% / 7.4%；25 = 0.529 / 0.6% / 4.2%
//   26 = 0.478 / 0.6% / 9.8%；27 = 0.547 / 0.6% / 10.4%
// Round 20（2026-11-30）重新基线：外壳坐标系修好后长廊/画廊的屋顶与门洞对齐，
//   入门机位亮度本来就会小幅变化（view26 0.478 → 0.474，其余不变）：
//   24 = 0.459 / 25 = 0.530 / 26 = 0.474 / 27 = 0.547（过曝 0.0–0.9%、死黑 2.7–10.7%）
//   → BASE 改成这一组（旧 BASE 是 Round 18 施工前的 0.507，早就不是当前画面了）。
// 断言：
//   * 两处回望：view27 ≤ 0.55、view25 ≤ 0.53
//   * 两个入门机位相对上面基线的漂移 ≤ 0.03，且仍 ≥ 0.45（不许把房间压成黑屋）
//   * 四机位过曝 < 9%、死黑 < 14%
// 长期复用：--file= 换构建产物（默认 ASTRA.html；施工期可用 ASTRA.lumfix.dev.html），
//           漂移断言写死相对 Round 18 基线，改房间美术时如果动了入门机位就该在这里看到 FAIL。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../..');                  // 仓库根 code-animation
const SHOT = path.join(ROOT, '01-source/cielo/tools/shot.mjs');
const SERVE = path.join(ROOT, '01-source/cielo/tools/serve.mjs');
const OUT = path.join(ROOT, '04-output');

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));
const FILE = args.file || 'ASTRA.html';
const WAIT = Number(args.wait || 40000);        // 探针在第 3 帧落日志；R26 起成品内联 3 MB 音频，swiftshader 下首帧要 ~20 s，机器忙时再多等

// ---- 断言口径 ----------------------------------------------------------------
const BASE = {                                 // Round 20 重新基线（见文件头注释）
  24: { mean: 0.459, over: 0.0, dark: 7.7 },
  25: { mean: 0.530, over: 0.9, dark: 2.7 },
  26: { mean: 0.474, over: 0.6, dark: 10.1 },
  27: { mean: 0.547, over: 0.6, dark: 10.7 },
};
const TARGET_MAX = { 25: 0.53, 27: 0.55 };     // 两处回望必须压到这个亮度以下
const DRIFT = 0.03;                            // 入门机位相对基线的允许漂移
const MEAN_FLOOR = 0.45;                       // 任何机位都不许暗于这个（防止"压成黑屋"）
const OVER_MAX = 9.0;                          // 过曝像素占比上限 %
const DARK_MAX = 14.0;                         // 死黑像素占比上限 %
const VIEWS = [24, 25, 26, 27];

// ---- 小工具 ------------------------------------------------------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function freePort(from) {
  return new Promise((resolve, reject) => {
    const tryPort = (p) => {
      if (p > from + 60) return reject(new Error('no free port near ' + from));
      const srv = net.createServer();
      srv.once('error', () => tryPort(p + 1));
      srv.once('listening', () => srv.close(() => resolve(p)));
      srv.listen(p, '127.0.0.1');
    };
    tryPort(from);
  });
}

function startServer(port) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [SERVE, '--port=' + port, '--root=../../..'], {
      cwd: path.join(ROOT, '01-source/cielo'), stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    const t = setTimeout(() => { p.kill(); reject(new Error('serve.mjs did not start on ' + port)); }, 12000);
    const onData = (d) => {
      out += String(d);
      if (out.includes('serving')) { clearTimeout(t); resolve(p); }
    };
    p.stdout.on('data', onData);
    p.stderr.on('data', onData);
    p.on('error', (e) => { clearTimeout(t); reject(e); });
    p.on('exit', (c) => { if (c && !out.includes('serving')) { clearTimeout(t); reject(new Error('serve.mjs exited ' + c)); } });
  });
}

// 一个机位一次 shot.mjs；页面日志里的探针行解析成数字
function probOnce(cdpPort, pageUrl) {
  const r = spawnSync(process.execPath, [
    SHOT, '--port=' + cdpPort, '--url=' + pageUrl,
    '--w=1280', '--h=720', '--do=wait:' + WAIT,
  ], { cwd: ROOT, encoding: 'utf8', timeout: 240000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const m = text.match(/mean luminance\s+([\d.]+)[\s\S]*?overexposed >\.96\s+([\d.]+)%[\s\S]*?dead black\s+<\.02\s+([\d.]+)%/);
  if (!m) return { err: '探针没有输出（shot.mjs exit ' + r.status + '）：' + text.slice(-300) };
  return { mean: Number(m[1]), over: Number(m[2]), dark: Number(m[3]) };
}

// ---- 主流程 ------------------------------------------------------------------
console.log('\n== ASTRA 四机位亮度回归 · ' + FILE + ' ==\n');
const sPort = await freePort(8127);
const cdpPort = Number(args.port || 9333);
const server = await startServer(sPort);
const base = 'http://127.0.0.1:' + sPort + '/04-output/' + FILE;
const fails = [], rows = [];
try {
  // 先确认静态服务器指向的是仓库根（serve.mjs 的 --root 写错时这里会 404）
  let ok = false;
  for (let i = 0; i < 40 && !ok; i++) {
    try { ok = (await fetch(base)).ok; } catch { /* retry */ }
    if (!ok) await sleep(250);
  }
  if (!ok) throw new Error('静态服务器上没有 04-output/' + FILE + '（--root 或 --file 写错？）');
  console.log('  serve  http://127.0.0.1:' + sPort + '  (root = 仓库根)');
  console.log('  page   ' + base + '?noui=1&view=<N>&light=1');
  console.log('  cdp    ' + cdpPort + '\n');

  for (const v of VIEWS) {
    const pageUrl = base + '?noui=1&view=' + v + '&light=1';
    let m = null, last = '';
    for (let attempt = 1; attempt <= 3 && !m; attempt++) {
      const r = probOnce(cdpPort, pageUrl);
      if (r.err) { last = r.err; process.stdout.write('  (view ' + v + ' 第 ' + attempt + ' 次没拿到探针，重试…)\n'); continue; }
      m = r;
    }
    if (!m) { fails.push('view ' + v + ' 测量失败：' + last); continue; }
    rows.push({ v, ...m });

    const b = BASE[v];
    const drift = m.mean - b.mean;
    // 通用：亮度地板 / 过曝 / 死黑
    if (!(m.mean >= MEAN_FLOOR)) fails.push('view ' + v + ' 平均亮度 ' + m.mean.toFixed(3) + ' < ' + MEAN_FLOOR + '（压太暗）');
    if (!(m.over < OVER_MAX)) fails.push('view ' + v + ' 过曝 ' + m.over.toFixed(1) + '% ≥ ' + OVER_MAX + '%');
    if (!(m.dark < DARK_MAX)) fails.push('view ' + v + ' 死黑 ' + m.dark.toFixed(1) + '% ≥ ' + DARK_MAX + '%');
    // 两处回望：必须压到目标以下
    if (TARGET_MAX[v] !== undefined && !(m.mean <= TARGET_MAX[v])) {
      fails.push('view ' + v + ' 回望平均亮度 ' + m.mean.toFixed(3) + ' > 目标 ' + TARGET_MAX[v]);
    }
    // 两个入门机位：漂移 ≤ 0.03
    if (TARGET_MAX[v] === undefined && !(Math.abs(drift) <= DRIFT)) {
      fails.push('view ' + v + ' 入门漂移 ' + (drift >= 0 ? '+' : '') + drift.toFixed(3) + '（|drift| > ' + DRIFT + '）');
    }
  }
} finally {
  server.kill();
}

// ---- 汇总 --------------------------------------------------------------------
console.log('  机位                              平均亮度          过曝       死黑       基线        判定');
for (const r of rows) {
  const b = BASE[r.v];
  const isWide = TARGET_MAX[r.v] !== undefined;
  const bad = fails.some((f) => f.startsWith('view ' + r.v + ' '));
  const drift = r.mean - b.mean;
  const tag = isWide
    ? (r.mean <= TARGET_MAX[r.v] ? 'OK ≤' + TARGET_MAX[r.v] : 'FAIL >' + TARGET_MAX[r.v])
    : (Math.abs(drift) <= DRIFT ? 'OK drift ' + (drift >= 0 ? '+' : '') + drift.toFixed(3) : 'FAIL drift ' + (drift >= 0 ? '+' : '') + drift.toFixed(3));
  console.log('  ' + String(r.v) + (isWide ? ' 回望' : ' 入门') + '  ' +
    (r.v === 24 ? '琉璃海阁' : r.v === 26 ? '星花暖房' : '') +
    '        ' + r.mean.toFixed(3).padEnd(14) + (r.over.toFixed(1) + '%').padEnd(10) + (r.dark.toFixed(1) + '%').padEnd(10) +
    b.mean.toFixed(3).padEnd(11) + (bad ? '✗ ' : '✓ ') + tag);
}
console.log('');
if (fails.length) {
  console.log(fails.length + ' FAIL');
  for (const f of fails) console.log('  · ' + f);
  process.exit(1);
}
console.log('PASS · 4/4 机位达标（view27 ≤0.55 / view25 ≤0.53 / 入门漂移 ≤0.03 / 过曝 <9% / 死黑 <14%）');
process.exit(0);

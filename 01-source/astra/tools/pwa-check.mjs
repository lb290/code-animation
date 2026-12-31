// PWA acceptance for ASTRA · 星鲸环（Round 18）。
//
// 纯 node + 本机 Chrome，无第三方依赖。自动完成：
//   1. node build.mjs --dev --as=pwa      → 04-output/ASTRA.pwa.dev.html（不碰 finals 的 ASTRA.html）
//   2. 起静态服务器（仓库根：--root=../../..，自己找空闲端口，默认从 8130 起）
//   3. 用 ../cielo/tools/shot.mjs（CDP）打开 ASTRA.pwa.dev.html?noui=1，在真实页面里：
//        · 注册 04-output/astra-sw.js（scope 04-output/），等 active，验证 caches 里有
//          astra-v28 前缀的缓存、且 match('./ASTRA.html') 命中
//        · 收集页面 exception / console error
//        · 如果 lead 已把 src/pwa.js 接进 main.js（window.__astraPWA 存在），
//          额外断言 installPWA() 返回 {manifest:true, sw:true}；没接就打印 SKIP，不算失败
//   4. node 侧校验 manifest / 三枚图标 / sw 源码 / pwa.js 源码 / 图标生成可复现
//
// usage: node tools/pwa-check.mjs [--port=8130] [--cdp=9335] [--keep]
// 退出码 0 = 全 PASS；1 = 有 FAIL 或构建失败。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const astraDir = path.resolve(here, '..');
const repoRoot = path.resolve(here, '../../..');
const outputDir = path.join(repoRoot, '04-output');
const cieloDir = path.resolve(here, '../../cielo');
const shotPath = path.join(cieloDir, 'tools/shot.mjs');
const servePath = path.join(cieloDir, 'tools/serve.mjs');
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)=(.*)$/);
  return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true];
}));

const PAGE_NAME = 'ASTRA.pwa.dev.html';
const pass = [];
const fail = [];
const skip = [];
const ok = (cond, msg) => { if (cond) pass.push(msg); else fail.push(msg); };
const SKIP = (msg) => { skip.push(msg); console.log('SKIP  ' + msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 端口 / 服务器
function freePort(start, tries = 40) {
  return new Promise((resolve, reject) => {
    let p = start;
    const next = () => {
      if (p >= start + tries) { reject(new Error('no free port from ' + start)); return; }
      const s = net.createServer();
      s.once('error', () => { p++; next(); });
      s.once('listening', () => {
        const port = s.address().port;
        s.close(() => resolve(port));
      });
      s.listen(p, '127.0.0.1');
    };
    next();
  });
}

function startServer(port) {
  return new Promise((resolve, reject) => {
    // root 用仓库根：manifest 里的 ../assets/pwa/* 与 service worker 都按线上同样的相对路径解析
    const proc = spawn(process.execPath, [servePath, '--port=' + port, '--root=../../..'], {
      cwd: cieloDir, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    const t = setTimeout(() => { proc.kill(); reject(new Error('server did not start')); }, 10000);
    const onData = (d) => {
      out += String(d);
      if (out.includes('serving')) { clearTimeout(t); resolve({ proc, log: out }); }
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', (d) => { out += String(d); });
    proc.on('error', (e) => { clearTimeout(t); reject(e); });
  });
}

// ---------------------------------------------------------------- 构建（别人的文件写一半时等一会儿重试）
function runBuild(retries = 6) {
  const buildArgs = ['build.mjs', '--dev', '--as=pwa'];
  for (let i = 0; i < retries; i++) {
    const r = spawnSync(process.execPath, buildArgs, { cwd: astraDir, encoding: 'utf8', timeout: 180000 });
    const txt = ((r.stdout || '') + (r.stderr || '')).trim();
    if (r.status === 0) {
      console.log('build  ' + txt.split(/\r?\n/).filter(Boolean).pop());
      return true;
    }
    const errLine = txt.split(/\r?\n/).find((l) => /error|failed/i.test(l)) || txt.slice(0, 200);
    console.log('build  failed (' + (i + 1) + '/' + retries + ')：' + errLine);
    if (i < retries - 1) console.log('       等 20 s 重试（可能是别的施工员正在写 src/*.js）…');
    if (i < retries - 1) {
      return sleep(20000).then(() => runBuild(retries - i - 1));
    }
  }
  return false;
}

// ---------------------------------------------------------------- shot.mjs 调用与解析
function runShot(cdpPort, port, steps, label = 'pwa') {
  const argv = [shotPath, '--port=' + cdpPort, '--w=1280', '--h=720', '--url=' + PAGE_URL, ...steps.map((s) => '--do=' + s)];
  const r = spawnSync(process.execPath, argv, { cwd: cieloDir, encoding: 'utf8', timeout: 300000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const logs = [];
  const errors = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^log → (.*)$/);
    if (m) {
      // shot.mjs 打印 JSON.stringify(返回值)，而返回值本身常是 JSON 字符串 → 解两层
      let v = m[1];
      try { v = JSON.parse(v); } catch { /* keep raw */ }
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* keep string */ } }
      logs.push(v);
    }
    if (/^\[exception\]/.test(line)) errors.push(line.slice(0, 240));
    if (/\[eval error\]/.test(line)) errors.push(line.slice(0, 240));
    if (/\[console\.error\]/.test(line)) errors.push(line.slice(0, 240));
    if (/\[log\.error\]/.test(line) && !/favicon|404 \(Not Found\)/.test(line)) errors.push(line.slice(0, 240));
  }
  if (!logs.length) errors.push(label + ': shot.mjs 没有返回任何 log（exit ' + r.status + '）→ ' + text.slice(0, 300));
  return { logs, errors, text, status: r.status };
}

// ---------------------------------------------------------------- 主流程
const PORT = Number(args.port || await freePort(8130));
const CDP = Number(args.cdp || await freePort(9335));
const PAGE_URL = 'http://127.0.0.1:' + PORT + '/04-output/' + PAGE_NAME;

console.log('=== ASTRA PWA acceptance ===');
console.log('repo   ' + repoRoot);
console.log('port   ' + PORT + ' (http)  ·  cdp ' + CDP);

// ---- 0. 构建 ----
const built = await runBuild();
if (!built) {
  console.log('\nFAIL  构建失败：node build.mjs --dev --as=pwa 连续 ' + 6 + ' 次不成功（先看报错文件名是不是别人的）');
  process.exit(1);
}
ok(fs.existsSync(path.join(outputDir, PAGE_NAME)), 'build：' + PAGE_NAME + ' 已生成');

// ---- 1. manifest（node 侧直接抓服务器上的文件）----
let server = null;
try {
  server = await startServer(PORT);
  ok(server.log.includes(path.basename(repoRoot)), 'serve：静态根 = 仓库根（' + (server.log.split(/\r?\n/)[0] || '') + '）');

  const manifestUrl = 'http://127.0.0.1:' + PORT + '/04-output/astra.webmanifest';
  const mres = await fetch(manifestUrl);
  ok(mres.status === 200, 'manifest：HTTP 200（' + mres.status + '）');
  ok(/manifest\+json|application\/json/.test(mres.headers.get('content-type') || ''), 'manifest：Content-Type = ' + mres.headers.get('content-type'));
  const rawMf = await mres.text();
  let mf = null;
  try { mf = JSON.parse(rawMf); } catch (e) { /* 下面断言会红 */ }
  ok(!!mf, 'manifest：JSON 可解析（' + rawMf.length + ' B）');
  mf = mf || {};
  ok(mf.name === '星鲸环 · ASTRA', 'manifest：name = ' + JSON.stringify(mf.name));
  ok(mf.short_name === '星鲸环', 'manifest：short_name = ' + JSON.stringify(mf.short_name));
  ok(typeof mf.description === 'string' && mf.description.length >= 8, 'manifest：description 非空');
  ok(mf.lang === 'zh-CN', 'manifest：lang = ' + JSON.stringify(mf.lang));
  ok(mf.start_url === './ASTRA.html', 'manifest：start_url = ' + JSON.stringify(mf.start_url));
  ok(mf.scope === './', 'manifest：scope = ' + JSON.stringify(mf.scope));
  ok(mf.display === 'standalone', 'manifest：display = ' + JSON.stringify(mf.display));
  ok(mf.orientation === 'landscape', 'manifest：orientation = ' + JSON.stringify(mf.orientation));
  ok(mf.theme_color === '#0b1030', 'manifest：theme_color = ' + JSON.stringify(mf.theme_color));
  ok(mf.background_color === '#05060f', 'manifest：background_color = ' + JSON.stringify(mf.background_color));
  ok(Array.isArray(mf.categories) && mf.categories.length >= 1, 'manifest：categories 非空');

  const icons = Array.isArray(mf.icons) ? mf.icons : [];
  ok(icons.length === 3, 'manifest：3 个图标（' + icons.length + '）');
  const purposes = icons.map((i) => i.purpose || 'any');
  ok(purposes.includes('maskable'), 'manifest：含 purpose=maskable 的图标');
  const declared = icons.map((i) => String(i.sizes || ''));
  ok(icons.some((i) => i.sizes === '192x192'), 'manifest：含 192x192');
  ok(icons.filter((i) => i.sizes === '512x512').length >= 2, 'manifest：含 512x512（any + maskable）');

  // 每个图标 URL：200 + image/png + PNG 头尺寸与声明一致
  for (const icon of icons) {
    const iu = new URL(icon.src, manifestUrl).href;
    const r = await fetch(iu);
    ok(r.status === 200, 'icon：' + icon.src + ' HTTP 200');
    ok((r.headers.get('content-type') || '').startsWith('image/png'), 'icon：' + icon.src + ' Content-Type = ' + r.headers.get('content-type'));
    const buf = Buffer.from(await r.arrayBuffer());
    const sig = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    ok(sig, 'icon：' + icon.src + ' 是合法 PNG（签名）');
    const w = sig ? buf.readUInt32BE(16) : 0, h = sig ? buf.readUInt32BE(20) : 0;
    const want = String(icon.sizes || '').split('x').map(Number);
    ok(sig && w === want[0] && h === want[1], 'icon：' + icon.src + ' 尺寸 ' + w + 'x' + h + ' = 声明 ' + icon.sizes);
  }

  // ---- 2. service worker 源码（结构 / 版本 / CORE）----
  const swRes = await fetch('http://127.0.0.1:' + PORT + '/04-output/astra-sw.js');
  ok(swRes.status === 200, 'sw：HTTP 200');
  const swSrc = await swRes.text();
  ok(swSrc.includes("VERSION = 'astra-v28.0-2027-01-01'"), 'sw：VERSION = astra-v28.0-2027-01-01');
  for (const core of ['./ASTRA.html', './astra.webmanifest', '../assets/pwa/astra-192.png', '../assets/pwa/astra-512.png', '../assets/pwa/astra-maskable-512.png']) {
    ok(swSrc.includes("'" + core + "'"), 'sw：CORE 含 ' + core);
  }
  ok(/req\.mode === 'navigate'/.test(swSrc), 'sw：导航请求单独处理（网络优先）');
  ok(/startsWith\('astra-'\)/.test(swSrc), 'sw：activate 只清 astra- 前缀的旧缓存');
  ok(!/CIELO\.html/.test(swSrc), 'sw：没有混进 CIELO.html');

  // ---- 3. pwa.js 源码（导出 / 零依赖 / 只在 http(s) 动作）----
  const pwaSrc = fs.readFileSync(path.join(astraDir, 'src/pwa.js'), 'utf8');
  ok(/export\s+function\s+installPWA\s*\(/.test(pwaSrc), 'pwa.js：导出 installPWA()');
  ok(!/^\s*import\s/m.test(pwaSrc), 'pwa.js：零依赖（没有 import）');
  ok(/http:'\s*\|\|\s*location\.protocol\s*===\s*'https:'/.test(pwaSrc), 'pwa.js：只在 http(s) 页面动作');
  ok(pwaSrc.includes("'astra.webmanifest'") || pwaSrc.includes('"astra.webmanifest"'), 'pwa.js：注入 astra.webmanifest');
  ok(pwaSrc.includes('astra-sw.js'), 'pwa.js：注册 astra-sw.js');
  ok(/window\.__astraPWA\s*=\s*installPWA/.test(pwaSrc), 'pwa.js：window.__astraPWA = installPWA');

  // ---- 4. 图标可复现（重跑逐字节一致）----
  const gen = spawnSync(process.execPath, ['tools/gen-astra-icons.mjs', '--check'], { cwd: astraDir, encoding: 'utf8', timeout: 300000 });
  ok(gen.status === 0, 'icons：gen-astra-icons.mjs --check 逐字节可复现' + (gen.status === 0 ? '' : ' → ' + ((gen.stdout || '') + (gen.stderr || '')).slice(0, 200)));
} catch (e) {
  ok(false, 'node 侧检查异常：' + ((e && e.message) || e));
}

// ---- 5. 真实页面（CDP）：SW 注册 / 缓存 / 页面干净 / __astraPWA ----
try {
  const steps = [
    // ASTRA 是 900 KB 单文件 + WebGL，软渲染首帧要几秒；等稳一点再断言
    'wait:7000',
    'log:JSON.stringify({url:location.href,secure:window.isSecureContext,hasSW:!!navigator.serviceWorker,manifestLink:!!document.querySelector("link[rel=manifest]")})',
    // 注册离线壳并等到 active；然后看缓存里有没有 ASTRA.html
    'log:(async()=>{try{const swUrl=new URL("astra-sw.js",location.href).href;const scope=new URL("./",location.href).href;const reg=await navigator.serviceWorker.register(swUrl,{scope});await navigator.serviceWorker.ready;const t0=Date.now();let w=reg.installing||reg.waiting||reg.active;while(w&&w.state!=="activated"&&Date.now()-t0<20000){await new Promise((res)=>{w.addEventListener("statechange",res,{once:true});setTimeout(res,300);});w=reg.installing||reg.waiting||reg.active;}const keys=await caches.keys();const astraKeys=keys.filter((k)=>k.startsWith("astra-v28"));let hit=false;if(astraKeys.length){const c=await caches.open(astraKeys[0]);hit=!!(await c.match("./ASTRA.html"));}return JSON.stringify({swUrl,scope,registered:!!reg,active:!!(reg&&reg.active),state:(reg&&reg.active&&reg.active.state)||null,keys,astraKeys,hit});}catch(e){return JSON.stringify({error:String((e&&e.message)||e)});}})()',
    'wait:1200',
    'log:JSON.stringify({controller:!!(navigator.serviceWorker&&navigator.serviceWorker.controller)})',
    // __astraPWA：lead 集成后才存在；不存在不算失败，集成后必须真的能装配
    'log:(async()=>{const has=typeof window.__astraPWA==="function";if(!has)return JSON.stringify({has:false});const a=window.__astraPWA();const b=window.__astraPWA();return JSON.stringify({has:true,same:a===b,supported:!!a.supported,manifest:!!a.manifest,sw:!!a.sw,link:!!document.querySelector("link[rel=manifest]"),href:(document.querySelector("link[rel=manifest]")||{}).href||""});})()',
    'shot:../../04-output/_r18/pwa/astra-pwa-page.png',
  ];
  const R = runShot(CDP, PORT, steps);
  const L = R.logs;
  const page = L[0] || {}, sw = L[1] || {}, ctl = L[2] || {}, ip = L[3] || {};

  ok(R.errors.length === 0, 'page：无 exception / console error' + (R.errors.length ? ' → ' + R.errors.join(' | ') : ''));
  ok(page.url && page.url.includes(PAGE_NAME), 'page：打开的是 ' + PAGE_NAME);
  ok(page.secure === true, 'page：127.0.0.1 是安全上下文（可注册 SW）');
  ok(page.hasSW === true, 'page：navigator.serviceWorker 存在');

  if (sw.error) {
    ok(false, 'sw：页面里注册失败 → ' + sw.error);
  } else {
    ok(sw.registered === true, 'sw：页面里注册成功');
    ok(sw.active === true && sw.state === 'activated', 'sw：已激活（state=' + sw.state + '）');
    ok(Array.isArray(sw.astraKeys) && sw.astraKeys.length >= 1, 'sw：caches 有 astra-v28 前缀的缓存（' + JSON.stringify(sw.keys) + '）');
    ok(sw.hit === true, 'sw：缓存里 match 到 ./ASTRA.html（离线可用）');
  }
  ok(ctl.controller === true, 'page：service worker 已接管本页（clients.claim）');

  if (!ip.has) {
    SKIP('__astraPWA：main.js 还没接 src/pwa.js 的 installPWA()（lead 集成后这条会变成断言）');
  } else {
    ok(ip.supported === true, '__astraPWA()：supported = true');
    ok(ip.manifest === true, '__astraPWA()：manifest = true');
    ok(ip.sw === true, '__astraPWA()：sw = true');
    ok(ip.same === true, '__astraPWA()：幂等（两次调用同一状态对象）');
    ok(ip.link === true, '__astraPWA()：<link rel="manifest"> 已注入');
    ok(/astra\.webmanifest/.test(ip.href || ''), '__astraPWA()：manifest href = ' + ip.href);
    ok(page.manifestLink === true, 'page：boot 时已注入 manifest link');
  }
} finally {
  server.proc.kill();
}

// ---------------------------------------------------------------- 汇总
console.log('');
if (fail.length) {
  for (const f of fail) console.log('FAIL  ' + f);
}
for (const p of pass) console.log('PASS  ' + p);
console.log('');
console.log('=== ' + pass.length + ' PASS / ' + fail.length + ' FAIL' + (skip.length ? ' / ' + skip.length + ' SKIP' : '') + ' ===');
if (fail.length) process.exit(1);
console.log('PWA OK：manifest + 图标 + 离线缓存 + 页面干净');

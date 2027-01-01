// PWA acceptance for CIELO · 天空鲸城（Round 27）.
// Node + local Chrome, no third-party deps. Mirrors the ASTRA pwa-check (tools/pwa-check.mjs):
//   1. node build.mjs --dev --as=pwa  -> 04-output/CIELO.pwa.html (never touches final CIELO.html)
//   2. serve repo root on a free port; fetch manifest / icons / cielo-sw.js and check structure
//   3. open the dev page in headless Chrome: manifest link injected, SW registered & active,
//      cache 'cielo-v29*' holds ./CIELO.html, page has no exceptions / console errors
// usage: node tools/pwa-check.mjs [--port=8131] [--cdp=9343]
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const cieloDir = path.resolve(here, '..');
const repoRoot = path.resolve(here, '../../..');
const outputDir = path.join(repoRoot, '04-output');
const shotPath = path.join(cieloDir, 'tools/shot.mjs');
const servePath = path.join(cieloDir, 'tools/serve.mjs');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)=(.*)$/); return m ? [m[1], m[2]] : [a.replace(/^--/, ''), true]; }));

const PAGE_NAME = 'CIELO.pwa.dev.html';
const EXPECT_VERSION = 'cielo-v29.0-2027-01-01';
const EXPECT_PREFIX = 'cielo-v29';
const pass = [], fail = [];
const ok = (cond, msg) => { if (cond) pass.push(msg); else fail.push(msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function freePort(start, tries = 40) {
  return new Promise((resolve, reject) => {
    let p = start;
    const next = () => {
      if (p >= start + tries) { reject(new Error('no free port from ' + start)); return; }
      const s = net.createServer();
      s.once('error', () => { p++; next(); });
      s.once('listening', () => { const port = s.address().port; s.close(() => resolve(port)); });
      s.listen(p, '127.0.0.1');
    };
    next();
  });
}

function startServer(port) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [servePath, '--port=' + port, '--root=../../..'], { cwd: cieloDir, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    const t = setTimeout(() => { try { proc.kill(); } catch { } reject(new Error('server did not start')); }, 10000);
    const onData = (d) => { out += String(d); if (out.includes('serving')) { clearTimeout(t); resolve({ proc, log: out }); } };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', (d) => { out += String(d); });
    proc.on('error', (e) => { clearTimeout(t); reject(e); });
  });
}

function runShot(cdpPort, port, steps, label = 'pwa') {
  const pageUrl = 'http://127.0.0.1:' + port + '/04-output/' + PAGE_NAME + '?noui=1';
  const argv = [shotPath, '--port=' + cdpPort, '--w=1280', '--h=720', '--gpu=default', '--url=' + pageUrl, ...steps.map((s) => '--do=' + s)];
  const r = spawnSync(process.execPath, argv, { cwd: cieloDir, encoding: 'utf8', timeout: 300000 });
  const text = (r.stdout || '') + (r.stderr || '');
  const logs = [], errors = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^log → (.*)$/);
    if (m) { let v = m[1]; try { v = JSON.parse(v); } catch { } if (typeof v === 'string') { try { v = JSON.parse(v); } catch { } } logs.push(v); }
    if (/^\[exception\]/.test(line) || /\[eval error\]/.test(line) || /\[console\.error\]/.test(line) || (/\[log\.error\]/.test(line) && !/favicon|404 \(Not Found\)/.test(line))) errors.push(line.slice(0, 240));
  }
  if (!logs.length) errors.push(label + ': shot.mjs returned no log (exit ' + r.status + ') -> ' + text.slice(0, 300));
  return { logs, errors, text, status: r.status };
}

const PORT = Number(args.port || await freePort(8131));
const CDP = Number(args.cdp || await freePort(9343));

console.log('=== CIELO PWA acceptance ===');
console.log('repo   ' + repoRoot);
console.log('port   ' + PORT + ' (http)  ·  cdp ' + CDP);

// ---- 0. build (dev, separate name so the final CIELO.html is never touched) ----
let built = false;
for (let i = 0; i < 3 && !built; i++) {
  const r = spawnSync(process.execPath, ['build.mjs', '--dev', '--as=pwa'], { cwd: cieloDir, encoding: 'utf8', timeout: 180000 });
  const txt = ((r.stdout || '') + (r.stderr || '')).trim();
  if (r.status === 0) { console.log('build  ' + txt.split(/\r?\n/).filter(Boolean).pop()); built = true; }
  else { console.log('build  failed (' + (i + 1) + '/3): ' + txt.split(/\r?\n/).find((l) => /error|failed/i.test(l))); if (i < 2) await sleep(8000); }
}
ok(built && fs.existsSync(path.join(outputDir, PAGE_NAME)), 'build: ' + PAGE_NAME + ' generated');
if (!built) { console.log('\n' + pass.length + ' PASS / ' + (fail.length + 1) + ' FAIL: build failed'); process.exit(1); }

// node-side static checks: single-file output has no external script/style requests
const html = fs.readFileSync(path.join(outputDir, PAGE_NAME), 'utf8');
ok(!/<script[^>]+src=/i.test(html), 'html: no external <script src>');
ok(!/<link[^>]+rel=["']stylesheet/i.test(html), 'html: no external stylesheet');
ok(!/https?:\/\/(?!127\.0\.0\.1|localhost)/.test(html.slice(0, 6000)), 'html: no external URLs in head/template');
ok(html.includes('__CIELO_MUSIC'), 'html: inline scene-music data present');

let server = null;
try {
  server = await startServer(PORT);
  ok(server.log.includes(path.basename(repoRoot)), 'serve: static root = repo root');

  // ---- 1. manifest ----
  const manifestUrl = 'http://127.0.0.1:' + PORT + '/04-output/cielo.webmanifest';
  const mres = await fetch(manifestUrl);
  ok(mres.status === 200, 'manifest: HTTP 200 (' + mres.status + ')');
  const rawMf = await mres.text();
  let mf = null; try { mf = JSON.parse(rawMf); } catch { }
  ok(!!mf, 'manifest: valid JSON (' + rawMf.length + ' B)');
  mf = mf || {};
  ok(mf.name === '天空鲸城 · CIELO', 'manifest: name = ' + JSON.stringify(mf.name));
  ok(mf.short_name === '天空鲸城', 'manifest: short_name = ' + JSON.stringify(mf.short_name));
  ok(typeof mf.description === 'string' && mf.description.length >= 8, 'manifest: description non-empty');
  ok(mf.lang === 'zh-CN', 'manifest: lang = ' + JSON.stringify(mf.lang));
  ok(mf.start_url === './CIELO.html', 'manifest: start_url = ' + JSON.stringify(mf.start_url));
  ok(mf.scope === './', 'manifest: scope = ' + JSON.stringify(mf.scope));
  ok(mf.display === 'standalone', 'manifest: display = ' + JSON.stringify(mf.display));
  ok(mf.orientation === 'landscape', 'manifest: orientation = ' + JSON.stringify(mf.orientation));
  ok(Array.isArray(mf.icons) && mf.icons.length === 3, 'manifest: 3 icons');
  const icons = Array.isArray(mf.icons) ? mf.icons : [];
  ok(icons.some((i) => i.purpose === 'maskable'), 'manifest: has maskable icon');
  ok(icons.some((i) => i.sizes === '192x192'), 'manifest: has 192x192');
  ok(icons.filter((i) => i.sizes === '512x512').length >= 2, 'manifest: has two 512x512 (any + maskable)');
  for (const icon of icons) {
    const iu = new URL(icon.src, manifestUrl).href;
    const r = await fetch(iu);
    ok(r.status === 200, 'icon: ' + icon.src + ' HTTP 200');
    const buf = Buffer.from(await r.arrayBuffer());
    const sig = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    ok(sig, 'icon: ' + icon.src + ' is a PNG');
    if (sig) {
      const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
      const want = String(icon.sizes || '').split('x').map(Number);
      ok(w === want[0] && h === want[1], 'icon: ' + icon.src + ' ' + w + 'x' + h + ' matches ' + icon.sizes);
    }
  }

  // ---- 2. service worker source ----
  const swUrl = 'http://127.0.0.1:' + PORT + '/04-output/cielo-sw.js';
  const swRes = await fetch(swUrl);
  ok(swRes.status === 200, 'sw: HTTP 200');
  const swSrc = await swRes.text();
  ok(swSrc.includes("VERSION = '" + EXPECT_VERSION + "'"), 'sw: VERSION = ' + EXPECT_VERSION);
  for (const core of ['./CIELO.html', './cielo.webmanifest', '../assets/pwa/icon-192.png', '../assets/pwa/icon-512.png', '../assets/pwa/icon-maskable-512.png']) ok(swSrc.includes("'" + core + "'"), 'sw: CORE has ' + core);
  ok(/req\.mode === 'navigate'/.test(swSrc), 'sw: navigation is network-first');
  ok(/startsWith\('cielo-'\)/.test(swSrc), 'sw: activate only clears cielo- caches');
  ok(!/ASTRA\.html/.test(swSrc), 'sw: does not cache ASTRA.html');

  // ---- 3. main.js source wiring ----
  const mainSrc = fs.readFileSync(path.join(cieloDir, 'src/main.js'), 'utf8');
  ok(mainSrc.includes("register('cielo-sw.js')"), 'main.js: registers cielo-sw.js');
  ok(mainSrc.includes("mf.href = 'cielo.webmanifest'"), 'main.js: injects cielo.webmanifest');
  ok(/location\.protocol === 'http:' \|\| location\.protocol === 'https:'/.test(mainSrc), 'main.js: manifest only on http(s)');
} catch (e) {
  ok(false, 'node-side checks threw: ' + (((e && e.message) || e)));
}

// ---- 4. real page (CDP): SW registration / cache / clean log ----
const steps = [
  'wait:14000',
  'log:JSON.stringify({url:location.href,secure:window.isSecureContext,hasSW:!!navigator.serviceWorker,manifestLink:!!document.querySelector("link[rel=manifest]"),hasCielo:!!window.__cielo,hasMusic:!!window.__CIELO_MUSIC})',
  'log:(async()=>{try{const swUrl=new URL("cielo-sw.js",location.href).href;const scope=new URL("./",location.href).href;const reg=await navigator.serviceWorker.register(swUrl,{scope});await navigator.serviceWorker.ready;const t0=Date.now();let w=reg.installing||reg.waiting||reg.active;while(w&&w.state!=="activated"&&Date.now()-t0<25000){await new Promise((res)=>{w.addEventListener("statechange",res,{once:true});setTimeout(res,300);});w=reg.installing||reg.waiting||reg.active;}const keys=await caches.keys();const cieloKeys=keys.filter((k)=>k.startsWith("cielo-v29"));let hit=false;if(cieloKeys.length){const c=await caches.open(cieloKeys[0]);hit=!!(await c.match("./CIELO.html"));}return JSON.stringify({swUrl,scope,registered:!!reg,active:!!(reg&&reg.active),state:(reg&&reg.active&&reg.active.state)||null,keys,cieloKeys,hit});}catch(e){return JSON.stringify({error:String((e&&e.message)||e)});}})()',
  'wait:800',
];
const run = runShot(CDP, PORT, steps);
if (server) { try { server.proc.kill(); } catch { } }
const info = run.logs[0] || {};
const sw = run.logs[1] || {};
ok(info.secure === true, 'page: secure context');
ok(info.hasSW === true, 'page: navigator.serviceWorker available');
ok(info.manifestLink === true, 'page: <link rel="manifest"> injected');
ok(info.hasCielo === true, 'page: window.__cielo present');
ok(info.hasMusic === true, 'page: window.__CIELO_MUSIC present');
ok(sw.registered === true && sw.active === true && sw.state === 'activated', 'sw: registered + active (state ' + sw.state + ')');
ok(Array.isArray(sw.cieloKeys) && sw.cieloKeys.length >= 1, 'sw: caches has cielo-v29* (' + JSON.stringify(sw.keys || []) + ')');
ok(sw.hit === true, 'sw: cache matches ./CIELO.html');
ok(run.errors.length === 0 && /\[signage\] failed/.test(run.text) === false, 'page: no exceptions / console errors' + (run.errors.length ? ' -> ' + run.errors.join(' | ') : ''));

for (const p of pass) console.log('  PASS ' + p);
for (const f of fail) console.log('  FAIL ' + f);
console.log('\n' + pass.length + ' PASS / ' + fail.length + ' FAIL');
console.log(fail.length ? 'PWA FAILED' : 'PWA OK: manifest + icons + offline cache + clean page');
process.exit(fail.length ? 1 : 0);

// CIELO Canvas 2D signage check (R27 · B2). Needs local Chrome; drives the page through
// 01-source/cielo/tools/shot.mjs over an independent CDP port (default 9341, so it never
// collides with ASTRA's signage-check on 9333).
//   node tools/signage-check.mjs [--file=CIELO.html] [--gpu=default] [--port=9341]
// Asserts: 1 atlas / 1 pass / 5 quads / 10 tris (terrace guide board, palace notice, tea
// menu, painter's-corner poster, exhibit label), painted + transparent-cutout atlas,
// board contracts against the real terrace geometry, ?no=signage fallback, half-res atlases
// at ?q=low / ?touch=1, day/dusk/night dimming, and no signage-related warnings/exceptions.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";
const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "../../..");
const args = process.argv.slice(2);
const get = (k, d) => { const a = args.find((x) => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const FILE = get("file", "CIELO.html");
const GPU = get("gpu", "default");
const PORT = get("port", "9341");
const SHOT = path.join(ROOT, "01-source/cielo/tools/shot.mjs");
const file = path.join(ROOT, "04-output", FILE);
if (!fs.existsSync(file)) { console.error("missing " + file + " — build it first"); process.exit(2); }
const base = "file:///" + file.replace(/\\/g, "/") + "?noui=1&audio=0";
const N_QUADS = 5, N_TRIS = 10, ATLAS = 2048;
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  PASS " + msg); } else { fail++; console.log("  FAIL " + msg); } };
// CIELO has always logged these two diagnostic warnings at boot (pre-R27 lantern / billboard
// sanity warnings); they are the only console warnings a clean page may contain.
const BASELINE_WARN = /^\[console\.warning\] \[main\] big (static lantern|billboard)\b/;

function run(extra, expr, wait = 6500) {
  const r = spawnSync(process.execPath, [SHOT, "--port=" + PORT, "--url=" + base + extra, "--w=1280", "--h=720", "--gpu=" + GPU, "--do=wait:" + wait, "--do=eval:" + expr], { cwd: ROOT, encoding: "utf8", timeout: 180000 });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  let data = null;
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf("eval → ");
    if (i >= 0) { try { data = JSON.parse(line.slice(i + 7)); } catch { /* keep null */ } }
  }
  return { out, data, status: r.status };
}
// unexpected console output: anything but known baseline warnings / normal logs / our own boot line
function anomalies(out) {
  const bad = [];
  for (const raw of out.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("shot →") || line.startsWith("eval →") || line.startsWith("--- page log ---")) continue;
    if (/^\[console\.log\] /.test(line)) continue;
    if (BASELINE_WARN.test(line)) continue;
    // Chrome hints about repeated getImageData: triggered by THIS check's own atlas pixel probes, not by the page
    if (/^\[log\.warning\] Canvas2D: Multiple readback operations using getImageData/.test(line)) continue;
    if (/\[signage\] failed/.test(line) || /\[exception\]|\[eval error\]|\[console\.(warning|error)\]|\[log\.(error|warning)\]/.test(line)) bad.push(line);
  }
  return bad;
}

const EXPR = `(()=>{const s=window.__cielo.signage;const c=s&&s.atlas?s.atlas:null;const g=c?c.getContext("2d"):null;const R=s&&s.regions?s.regions:{};const k2=c?c.width/2048:1;const probe={};if(g){for(const k of Object.keys(R)){const [x,y,w,h]=R[k];probe[k]=Array.from(g.getImageData(Math.round((x+w/2)*k2),Math.round((y+h/2)*k2),1,1).data);}}const bg=g?Array.from(g.getImageData(Math.round(3*k2),Math.round(3*k2),1,1).data):null;return {has:!!s,passes:s?s.passes.length:0,quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:c?c.width:0,ah:c?c.height:0,probe,bg,boards:s?s.boards:null,uDim:s?+Number(s.uDim).toFixed(4):null,night:+window.__cielo.daynight.night.toFixed(3),quality:window.__cielo.quality(),touch:!!window.__cielo.isTouch,ready:!!window.__cielo.ready,view:window.__cielo.cam.viewIndex,draws:window.__cielo.perf.drawCalls,tri:window.__cielo.perf.tris,worldTris:window.__cielo.world.tris};})()`;
const names = (d) => (d && d.boards ? d.boards.map((b) => b.name).join(",") : "?");

console.log("== full-res terrace (default, view 17 写生角) ==");
const full = run("&view=17", EXPR);
const d = full.data;
const notReady = anomalies(full.out);
ok(!!d && d.has, "signage object present on window.__cielo.signage");
ok(!!d && d.ready && d.view === 17, "page ready at view 17 (写生角)");
ok(!!d && d.passes === 1 && d.quads === N_QUADS && d.tris === N_TRIS, "1 pass · " + N_QUADS + " quads · " + N_TRIS + " tris (got " + (d ? d.passes + "/" + d.quads + "/" + d.tris : "?") + ")");
ok(!!d && d.scale === 1 && d.aw === ATLAS && d.ah === ATLAS, "full-res " + ATLAS + "² atlas on desktop");
ok(!!d && d.probe && ["guide", "notice", "tea", "poster", "label"].every((k) => d.probe[k] && d.probe[k][3] === 255 && d.probe[k][0] + d.probe[k][1] + d.probe[k][2] > 150), "all 5 atlas cells painted (opaque, non-dark centres)");
ok(!!d && d.bg && d.bg[3] === 0, "atlas background is a transparent cutout (freestanding boards carry no dark box): " + JSON.stringify(d && d.bg));
ok(!!d && names(d) === "guide,notice,tea,poster,label", "board list: " + names(d));
const boards = d && d.boards ? d.boards : [];
const deckOK = boards.length === N_QUADS && boards.every((b) => Number.isFinite(b.x) && Number.isFinite(b.z) && Math.abs(b.y - 30.035) < 1e-6);
ok(deckOK, "all 5 boards stand on the terrace deck (base y = 30.035)");
// clearances against the real terrace set (terrace-set.js): girl (3, 86.1), easel (-2, 88.9), tea table (-6.6, 92.6)
const near = (bx, bz, cx, cz) => +Math.hypot(bx - cx, bz - cz).toFixed(2);
const clear = (cx, cz, lim) => boards.every((b) => near(b.x, b.z, cx, cz) >= lim);
ok(clear(3, 86.1, 1.5), "no board within 1.5 m of the girl (3, 86.1) — closest " + (boards.length ? Math.min(...boards.map((b) => near(b.x, b.z, 3, 86.1))) : "?") + " m");
ok(clear(-2, 88.9, 1.4), "no board within 1.4 m of the easel (-2, 88.9) — closest " + (boards.length ? Math.min(...boards.map((b) => near(b.x, b.z, -2, 88.9))) : "?") + " m");
ok(clear(-6.6, 92.6, 1.5), "no board within 1.5 m of the tea table (-6.6, 92.6) — closest " + (boards.length ? Math.min(...boards.map((b) => near(b.x, b.z, -6.6, 92.6))) : "?") + " m");
const notice = boards.find((b) => b.name === "notice");
ok(!!notice && Math.abs(notice.x) > 3.0 && notice.z > 104 && notice.z < 118, "palace notice stands on the forecourt, off the red carpet (|x| > 3, z 104..118): " + (notice ? notice.x + "," + notice.z : "?"));
ok(!!d && d.uDim === 1, "daytime uDim = 1 (" + (d && d.uDim) + ")");
ok(!!d && d.tri === d.worldTris && d.tri === 2163136, "world geometry untouched (static tris " + (d && d.tri) + ")");
ok(/\[signage\] 5 quads · 10 tris · \d+ ms · 1 atlas 2048²/.test(full.out), "boot log: [signage] 5 quads · 10 tris · N ms · 1 atlas 2048²");
ok(/\[signage\] 5 quads/.test(full.out) && !/\[signage\] failed/.test(full.out), "no signage failure");
ok(notReady.length === 0, "no unexpected warnings / exceptions on full-res page" + (notReady.length ? ": " + notReady.slice(0, 3).join(" | ") : ""));

console.log("== ?no=signage fallback ==");
const off = run("&view=17&no=signage", EXPR);
ok(!!off.data && off.data.has === false, "signage disabled by ?no=signage (window.__cielo.signage === null)");
ok(!/\[signage\] 5 quads/.test(off.out) && !/\[signage\] failed/.test(off.out), "no signage boot line / failure when disabled");
ok(anomalies(off.out).length === 0, "fallback page is clean" + (anomalies(off.out).length ? ": " + anomalies(off.out).slice(0, 3).join(" | ") : ""));
ok(!!full.data && !!off.data && full.data.draws === off.data.draws + 1, "signage costs exactly +1 draw call (" + (off.data && off.data.draws) + " → " + (full.data && full.data.draws) + ")");
ok(!!off.data && off.data.tri === 2163136, "fallback keeps the same world geometry (static tris " + (off.data && off.data.tri) + ")");

console.log("== ?q=low half-res ==");
const low = run("&view=17&q=low", EXPR);
ok(!!low.data && low.data.has === true && low.data.scale === 0.5 && low.data.aw === 1024 && low.data.ah === 1024, "low quality uses a 1024² atlas (scale 0.5)");
ok(!!low.data && low.data.quads === N_QUADS && low.data.passes === 1 && low.data.tris === N_TRIS, "low quality still draws all " + N_QUADS + " quads");
ok(/\[signage\] 5 quads · 10 tris · \d+ ms · 1 atlas 1024²/.test(low.out), "low-quality boot log reports 1 atlas 1024²");
ok(low.data && ["guide", "notice", "tea", "poster", "label"].every((k) => low.data.probe[k] && low.data.probe[k][3] === 255 && low.data.probe[k][0] + low.data.probe[k][1] + low.data.probe[k][2] > 150), "low-res atlas cells are painted too");
ok(anomalies(low.out).length === 0, "low-quality page is clean" + (anomalies(low.out).length ? ": " + anomalies(low.out).slice(0, 3).join(" | ") : ""));

console.log("== ?touch=1 half-res ==");
const touch = run("&view=17&touch=1", EXPR);
ok(!!touch.data && touch.data.has === true && touch.data.touch === true && touch.data.scale === 0.5 && touch.data.aw === 1024, "touch devices get the 1024² atlas (scale 0.5)");
ok(!!touch.data && touch.data.quads === N_QUADS, "touch still draws all " + N_QUADS + " quads");
ok(anomalies(touch.out).length === 0, "touch-mode page is clean" + (anomalies(touch.out).length ? ": " + anomalies(touch.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=dusk ==");
const dusk = run("&view=17&tod=dusk", EXPR);
ok(!!dusk.data && dusk.data.has === true && dusk.data.night > 0.2 && dusk.data.night < 0.3, "dusk look active (night ≈ 0.24, got " + (dusk.data && dusk.data.night) + ")");
ok(!!dusk.data && Math.abs(dusk.data.uDim - 0.9184) < 0.01, "dusk uDim ≈ 0.92 (got " + (dusk.data && dusk.data.uDim) + ")");
ok(!!dusk.data && dusk.data.quads === N_QUADS && dusk.data.aw === ATLAS, "dusk still draws " + N_QUADS + " quads from the " + ATLAS + "² atlas");
ok(anomalies(dusk.out).length === 0, "dusk page is clean" + (anomalies(dusk.out).length ? ": " + anomalies(dusk.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=night ==");
const night = run("&view=17&tod=night", EXPR);
ok(!!night.data && night.data.has === true && night.data.night > 0.95, "night look active (night ≈ 1.0, got " + (night.data && night.data.night) + ")");
ok(!!night.data && Math.abs(night.data.uDim - 0.66) < 0.01, "night uDim ≈ 0.66 — paper dims so it does not read as a lightbox (got " + (night.data && night.data.uDim) + ")");
ok(!!night.data && night.data.quads === N_QUADS && night.data.aw === ATLAS, "night still draws " + N_QUADS + " quads from the " + ATLAS + "² atlas");
ok(anomalies(night.out).length === 0, "night page is clean" + (anomalies(night.out).length ? ": " + anomalies(night.out).slice(0, 3).join(" | ") : ""));

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ", port " + PORT + ")");
process.exit(fail ? 1 : 0);

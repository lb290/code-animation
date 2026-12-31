// Canvas 2D signage pipeline check (needs local Chrome; uses cielo/tools/shot.mjs over CDP).
//   node tools/signage-check.mjs [--file=ASTRA.html] [--gpu=default]
// Asserts: 112 quads / 224 tris / 2 atlases, non-empty canvases, ?no=signage fallback,
// half-res atlases at ?q=low, and no signage errors in the page log.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";
const here = path.dirname(url.fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "../../..");
const args = process.argv.slice(2);
const get = (k, d) => { const a = args.find((x) => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const FILE = get("file", "ASTRA.html");
const GPU = get("gpu", "default");
const SHOT = path.join(ROOT, "01-source/cielo/tools/shot.mjs");
const file = path.join(ROOT, "04-output", FILE);
if (!fs.existsSync(file)) { console.error("missing " + file + " — build it first"); process.exit(2); }
const base = "file:///" + file.replace(/\\/g, "/") + "?noui=1&view=31";
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  PASS " + msg); } else { fail++; console.log("  FAIL " + msg); } };

function run(extra, expr) {
  const r = spawnSync(process.execPath, [SHOT, "--url=" + base + extra, "--w=1280", "--h=720", "--gpu=" + GPU, "--do=wait:6500", "--do=eval:" + expr], { cwd: ROOT, encoding: "utf8", timeout: 120000 });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  let data = null;
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf("eval → ");
    if (i >= 0) { try { data = JSON.parse(line.slice(i + 7)); } catch {} }
  }
  return { out, data, status: r.status };
}
const EXPR = `(()=>{const s=window.__astra.signage;const p=window.__astra.perf;const c=s?s.atlases.A.getContext("2d"):null;const d=s?s.atlases.B.getContext("2d"):null;const pxA=c?Array.from(c.getImageData(100,50,1,1).data):null;const pxB=d?Array.from(d.getImageData(100,100,1,1).data):null;return {has:!!s,passes:s?s.passes.length:0,quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:s?s.atlases.A.width:0,ah:s?s.atlases.A.height:0,bw:s?s.atlases.B.width:0,pxA,pxB,draws:p.drawCalls,tri:p.tris,ready:!!window.__astra.ready,view:window.__astra.cam.viewIndex};})()`;

console.log("== full-res (default) ==");
const full = run("", EXPR);
ok(full.data && full.data.has, "signage object present");
ok(full.data && full.data.ready && full.data.view === 31, "page ready at view 31");
ok(full.data && full.data.passes === 2 && full.data.quads === 112 && full.data.tris === 224, "2 passes · 112 quads · 224 tris (got " + (full.data ? full.data.passes + "/" + full.data.quads + "/" + full.data.tris : "?") + ")");
ok(full.data && full.data.scale === 1 && full.data.aw === 2048 && full.data.ah === 2048 && full.data.bw === 2048, "full-res 2048² atlases on desktop");
ok(full.data && full.data.pxA && full.data.pxA[3] === 255 && (full.data.pxA[0] + full.data.pxA[1] + full.data.pxA[2]) > 40, "atlas A painted (sign pixel " + JSON.stringify(full.data && full.data.pxA) + ")");
ok(full.data && full.data.pxB && full.data.pxB[3] === 255 && (full.data.pxB[0] + full.data.pxB[1] + full.data.pxB[2]) > 40, "atlas B painted (poster pixel " + JSON.stringify(full.data && full.data.pxB) + ")");
ok(/\[signage\] 112 quads/.test(full.out), "boot log reports 112 quads");
ok(/\[signage\] failed/.test(full.out) === false && /\[exception\]/.test(full.out) === false, "no signage failure / page exception");
ok(/\[console\.(warning|error)\]/.test(full.out) === false, "no console warnings/errors");

console.log("== ?no=signage fallback ==");
const off = run("&no=signage", EXPR);
ok(off.data && off.data.has === false, "signage disabled by ?no=signage (SIGNAGE = null)");
ok(/\[signage\] failed/.test(off.out) === false && /\[exception\]/.test(off.out) === false, "fallback page has no exception");

console.log("== ?q=low half-res ==");
const low = run("&q=low", EXPR);
ok(low.data && low.data.has === true && low.data.scale === 0.5 && low.data.aw === 1024 && low.data.bw === 1024, "low quality uses 1024² atlases (scale 0.5)");
ok(low.data && low.data.quads === 112 && low.data.passes === 2, "low quality still draws all 112 quads");
ok(/\[signage\] failed/.test(low.out) === false && /\[exception\]/.test(low.out) === false, "low quality page has no exception");

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ")");
process.exit(fail ? 1 : 0);

// Canvas 2D signage pipeline check (needs local Chrome; uses cielo/tools/shot.mjs over CDP).
//   node tools/signage-check.mjs [--file=ASTRA.html] [--gpu=default]
// Asserts: 4 atlases (A/B/C/D) · 144 quads / 288 tris, non-empty canvases, ?no=signage fallback,
// half-res atlases at ?q=low, and no signage errors in the page log.
// R27 B1: atlas C = 24 interior boards for the 8 walk-in ring-arcade shops (24 quads added).
// R28: atlas D = 2 portal station plaques + 2 back-street triptychs (frieze + directory + ring
// chart each) = 8 quads added; checks D's painting, packing and the new counts.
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
const EXPR = `(()=>{const s=window.__astra.signage;const p=window.__astra.perf;const g=(k)=>s&&s.atlases[k]?s.atlases[k].getContext("2d"):null;const c=g("A"),d=g("B"),e=g("C"),f=g("D");const pxA=c?Array.from(c.getImageData(100,50,1,1).data):null;const pxB=d?Array.from(d.getImageData(100,100,1,1).data):null;const pxC=e?Array.from(e.getImageData(100,80,1,1).data):null;const kD=f?f.canvas.width/2048:1;const pxD=f?[[200,60],[1300,60],[1000,700],[200,1000],[1300,1000]].map(([x,y])=>Array.from(f.getImageData(Math.round(x*kD),Math.round(y*kD),1,1).data)):null;return {has:!!s,passes:s?s.passes.length:0,pnames:s?s.passes.map((x)=>x.name).join(","):"",quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:s?s.atlases.A.width:0,ah:s?s.atlases.A.height:0,bw:s?s.atlases.B.width:0,bh:s?s.atlases.B.height:0,cw:s?s.atlases.C.width:0,ch:s?s.atlases.C.height:0,dw:s&&s.atlases.D?s.atlases.D.width:0,dh:s&&s.atlases.D?s.atlases.D.height:0,pxA,pxB,pxC,pxD,mr:s&&s.muralRegions?s.muralRegions:null,draws:p.drawCalls,tri:p.tris,ready:!!window.__astra.ready,view:window.__astra.cam.viewIndex};})()`;

console.log("== full-res (default) ==");
const full = run("", EXPR);
ok(full.data && full.data.has, "signage object present");
ok(full.data && full.data.ready && full.data.view === 31, "page ready at view 31");
ok(full.data && full.data.passes === 4 && full.data.pnames === "signage-atlasA,signage-atlasB,signage-atlasC,signage-atlasD" && full.data.quads === 144 && full.data.tris === 288, "4 passes (A/B/C/D) · 144 quads · 288 tris (got " + (full.data ? full.data.passes + "/" + full.data.quads + "/" + full.data.tris : "?") + ")");
ok(full.data && full.data.scale === 1 && full.data.aw === 2048 && full.data.ah === 2048 && full.data.bw === 2048 && full.data.bh === 2048 && full.data.cw === 2048 && full.data.ch === 2048 && full.data.dw === 2048 && full.data.dh === 2048, "full-res 2048² atlases A/B/C/D on desktop");
ok(full.data && full.data.pxA && full.data.pxA[3] === 255 && (full.data.pxA[0] + full.data.pxA[1] + full.data.pxA[2]) > 40, "atlas A painted (sign pixel " + JSON.stringify(full.data && full.data.pxA) + ")");
ok(full.data && full.data.pxB && full.data.pxB[3] === 255 && (full.data.pxB[0] + full.data.pxB[1] + full.data.pxB[2]) > 40, "atlas B painted (poster pixel " + JSON.stringify(full.data && full.data.pxB) + ")");
ok(full.data && full.data.pxC && full.data.pxC[3] === 255 && (full.data.pxC[0] + full.data.pxC[1] + full.data.pxC[2]) > 200, "atlas C painted (room-board pixel " + JSON.stringify(full.data && full.data.pxC) + ")");
ok(/\[signage\] 144 quads · 288 tris/.test(full.out) && /4 atlases 2048²/.test(full.out), "boot log reports 144 quads / 288 tris / 4 atlases 2048²");
const pxD = full.data && full.data.pxD;
ok(Array.isArray(pxD) && pxD.length === 5 && pxD.every((q) => q[3] === 255 && q[0] + q[1] + q[2] > 24) && pxD.filter((q) => q[0] + q[1] + q[2] > 120).length >= 2, "atlas D painted: plaques + frieze + directory + ring-chart probes opaque & non-black " + JSON.stringify(pxD && pxD.map((q) => q[0] + q[1] + q[2])));
const mr = full.data && full.data.mr || {};
ok(JSON.stringify(mr.plaque) === "[8,8,1000,172]" && JSON.stringify(mr.frieze) === "[8,196,1700,300]" && JSON.stringify(mr.dir) === "[8,828,440,480]" && JSON.stringify(mr.ring) === "[920,828,900,536]", "atlas D layout: plaque/frieze/dir/ring cells packed as designed " + JSON.stringify(mr));
ok(/\[signage\] failed/.test(full.out) === false && /\[exception\]/.test(full.out) === false, "no signage failure / page exception");
ok(/\[console\.(warning|error)\]/.test(full.out) === false, "no console warnings/errors");

console.log("== ?no=signage fallback ==");
const off = run("&no=signage", EXPR);
ok(off.data && off.data.has === false, "signage disabled by ?no=signage (SIGNAGE = null)");
ok(/\[signage\] failed/.test(off.out) === false && /\[exception\]/.test(off.out) === false, "fallback page has no exception");

console.log("== ?q=low half-res ==");
const low = run("&q=low", EXPR);
ok(low.data && low.data.has === true && low.data.scale === 0.5 && low.data.aw === 1024 && low.data.bw === 1024 && low.data.cw === 1024 && low.data.ch === 1024 && low.data.dw === 1024 && low.data.dh === 1024, "low quality uses 1024² atlases A/B/C/D (scale 0.5)");
ok(low.data && low.data.quads === 144 && low.data.tris === 288 && low.data.passes === 4, "low quality still draws all 144 quads / 288 tris in 4 passes");
ok(low.data && Array.isArray(low.data.pxD) && low.data.pxD.every((q) => q[3] === 255 && q[0] + q[1] + q[2] > 24), "low-quality atlas D is painted too");
ok(low.data && low.data.pxC && low.data.pxC[3] === 255 && (low.data.pxC[0] + low.data.pxC[1] + low.data.pxC[2]) > 200, "low-quality atlas C painted (room-board pixel " + JSON.stringify(low.data && low.data.pxC) + ")");
ok(/\[signage\] failed/.test(low.out) === false && /\[exception\]/.test(low.out) === false, "low quality page has no exception");

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ")");
process.exit(fail ? 1 : 0);
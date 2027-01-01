// Canvas 2D signage pipeline check (needs local Chrome; uses cielo/tools/shot.mjs over CDP).
//   node tools/signage-check.mjs [--file=ASTRA.html] [--gpu=default]
// Asserts: 4 atlases (A/B/C/D) · 150 quads / 300 tris, non-empty canvases, ?no=signage fallback,
// half-res atlases at ?q=low, and no signage errors in the page log.
// R27 B1: atlas C = 24 interior boards for the 8 walk-in ring-arcade shops (24 quads).
// R28: atlas D = 2 portal station plaques + 2 back-street end-wall triptychs (frieze + directory +
// ring chart each) = 8 quads.
// R29: atlas D repacked — ring0/1 (900x536), plaque0/1 (1000x172), gate0/1 (47 m star-gate lintels
// 1700x140, drawn as 2 quads each = 4), end frieze0/1 (1700x300), lookout0/1 (12 m hub-lookout
// lintels 1080x99 = 2 quads); the two directory boards moved to atlas B's last free row
// (dir0/1 → B [936,1544] / [1392,1544], same art/place). 144 → 150 quads / 288 → 300 tris.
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

// ---- independent R29 geometry contract (re-derived from ring-interior-plan + the placement)
const DEG = Math.PI / 180;
const DOCK_HA = Math.asin(35.2 / 646);            // PORT_HW 35.2 / R_OUT 646 (plan formulas)
const AF = [270 * DEG + DOCK_HA + 11.25 * DEG, 270 * DEG - DOCK_HA - 11.25 * DEG];  // aFar hall0 / hall1
const AP = [AF[0] - (0.0002 + 0.08 / 600), AF[1] + (0.0002 + 0.08 / 600)];          // overlay 0.08 m into the hall
const LOOKA = [(270 * DEG + DOCK_HA + AF[0]) / 2, (270 * DEG - DOCK_HA + AF[1]) / 2];
const GR = { r0: 570.5, r1: 617.5, y0: 2.55, y1: 6.45, split: 599.4188235294117 };
const LK = { r: 562.58, y0: 18.9, y1: 20.0, half: 6 / 562.58 };
const D_EXP = {
  ring0: [8, 8, 900, 536], ring1: [924, 8, 900, 536],
  plaque0: [8, 560, 1000, 172], plaque1: [1024, 560, 1000, 172],
  gate0: [8, 748, 1700, 140], gate1: [8, 904, 1700, 140],
  frieze0: [8, 1060, 1700, 300], frieze1: [8, 1376, 1700, 300],
  lookout0: [8, 1692, 1080, 99], lookout1: [8, 1807, 1080, 99],
};
const B_DIR_EXP = { dir0: [936, 1544, 440, 480], dir1: [1392, 1544, 440, 480] };

const EXPR = `(()=>{const s=window.__astra.signage;const p=window.__astra.perf;
 const grid=(cv,reg)=>{const k=cv.width/2048;const g=cv.getContext("2d");let aMin=255,mx=0,sum=0,n=0;for(let i=0;i<7;i++)for(let j=0;j<3;j++){const px=Math.round((reg[0]+reg[2]*(0.06+0.88*i/6))*k),py=Math.round((reg[1]+reg[3]*(0.2+0.6*j/2))*k);const d=g.getImageData(px,py,1,1).data;aMin=Math.min(aMin,d[3]);const t=d[0]+d[1]+d[2];mx=Math.max(mx,t);sum+=t;n++;}return {aMin,mx,mean:Math.round(sum/n)};};
 const cells={}; if(s){for(const [k,r] of Object.entries(s.atlasRegions.D)) cells["D:"+k]=grid(s.atlases.D,r); for(const [k,r] of Object.entries(s.atlasRegions.B)) cells["B:"+k]=grid(s.atlases.B,r); cells["A:hallSign0"]=grid(s.atlases.A,[8,8,768,100]); cells["C:room0"]=grid(s.atlases.C,[8,8,480,480]);}
 return {has:!!s,passes:s?s.passes.length:0,pnames:s?s.passes.map((x)=>x.name).join(","):"",pq:s?s.passes.map((x)=>x.quads+"/"+x.tris).join(","):"",quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:s?s.atlases.A.width:0,ah:s?s.atlases.A.height:0,bw:s&&s.atlases.B?s.atlases.B.width:0,bh:s&&s.atlases.B?s.atlases.B.height:0,cw:s&&s.atlases.C?s.atlases.C.width:0,ch:s&&s.atlases.C?s.atlases.C.height:0,dw:s&&s.atlases.D?s.atlases.D.width:0,dh:s&&s.atlases.D?s.atlases.D.height:0,cells,mr:s?s.muralRegions:null,regB:s&&s.atlasRegions?s.atlasRegions.B:null,regD:s&&s.atlasRegions?s.atlasRegions.D:null,gp:s?s.gatePanes:null,ll:s?s.lookoutLintels:null,draws:p.drawCalls,tri:p.tris,ready:!!window.__astra.ready,view:window.__astra.cam.viewIndex};})()`;

const rad = (c) => Math.hypot(c[0], c[2]);
const ang = (c) => { const a = Math.atan2(c[2], c[0]); return a < 0 ? a + Math.PI * 2 : a; };
const near = (a, b, e = 1e-4) => Math.abs(a - b) <= e;
function layoutOK(reg, exp) { return !!reg && Object.keys(exp).every((k) => reg[k] && reg[k].join(",") === exp[k].join(",")); }
function painted(cells, keys, minMx = 200) {
  return !!cells && keys.every((k) => cells[k] && cells[k].aMin === 255 && cells[k].mx >= minMx && cells[k].mean >= 18);
}

console.log("== full-res (default) ==");
const full = run("", EXPR);
const d = full.data;
ok(d && d.has, "signage object present");
ok(d && d.ready && d.view === 31, "page ready at view 31");
ok(d && d.passes === 4 && d.pnames === "signage-atlasA,signage-atlasB,signage-atlasC,signage-atlasD" && d.quads === 150 && d.tris === 300, "4 passes (A/B/C/D) · 150 quads · 300 tris (got " + (d ? d.passes + "/" + d.quads + "/" + d.tris : "?") + ")");
ok(d && d.pq === "64/128,50/100,24/48,12/24", "per-pass quads/tris: A 64/128 (28 hall signs + 28 plates + 8 arcade signs) · B 50/100 (28 shop-window + 20 back-street posters + 2 directory boards) · C 24/48 · D 12/24 (2 plaques + 2 ring charts + 4 gate panes + 2 end friezes + 2 lookout lintels) — got " + (d && d.pq) + ")");
ok(d && d.scale === 1 && d.aw === 2048 && d.ah === 2048 && d.bw === 2048 && d.bh === 2048 && d.cw === 2048 && d.ch === 2048 && d.dw === 2048 && d.dh === 2048, "full-res 2048² atlases A/B/C/D on desktop");
ok(/\[signage\] 150 quads · 300 tris/.test(full.out) && /4 atlases 2048²/.test(full.out), "boot log reports 150 quads / 300 tris / 4 atlases 2048²");
// ---- atlas layouts (R29 repack)
ok(layoutOK(d && d.regD, D_EXP), "atlas D layout (R29 repack): ring0/1 [8,8]/[924,8] · plaque0/1 [8,560]/[1024,560] · gate0/1 [8,748]/[8,904] · frieze0/1 [8,1060]/[8,1376] · lookout0/1 [8,1692]/[8,1807] " + JSON.stringify(d && d.regD));
ok(d && d.regD && Object.keys(d.regD).join(",") === Object.keys(D_EXP).join(","), "atlas D regions in shelf order: " + (d && d.regD ? Object.keys(d.regD).join(",") : "?"));
ok(layoutOK(d && d.regB, B_DIR_EXP), "atlas B: the two directory boards sit in the last row's free cells — dir0 [936,1544] · dir1 [1392,1544] (440×480)");
ok(d && d.regB && d.regB.poster0 && d.regB.poster0.join(",") === "8,8,448,496" && d.regB.poster13 && d.regB.poster13.join(",") === "472,1544,448,496", "atlas B: the 14 posters keep their R27 cells (poster0 [8,8] … poster13 [472,1544])");
ok(d && d.mr && JSON.stringify(d.mr.plaque) === "[8,560,1000,172]" && JSON.stringify(d.mr.frieze) === "[8,1060,1700,300]" && JSON.stringify(d.mr.ring) === "[8,8,900,536]" && JSON.stringify(d.mr.gate0) === "[8,748,1700,140]" && JSON.stringify(d.mr.gate1) === "[8,904,1700,140]" && JSON.stringify(d.mr.lookout0) === "[8,1692,1080,99]" && JSON.stringify(d.mr.lookout1) === "[8,1807,1080,99]", "muralRegions exposes the R28 + R29 D cells (plaque/frieze/ring/gate0/gate1/lookout0/lookout1)");
const cells = d && d.cells;
ok(painted(cells, ["A:hallSign0", "C:room0"]), "atlas A hall sign + atlas C room board still painted");
ok(painted(cells, Object.keys(D_EXP).map((k) => "D:" + k)), "atlas D: all 10 cells painted (grid probes: opaque + bright content) " + (cells ? Object.keys(D_EXP).map((k) => k + ":" + cells["D:" + k].mx).join(" ") : ""));
const bkeys = Array.from({ length: 14 }, (_, k) => "B:poster" + k).concat(["B:dir0", "B:dir1"]);
ok(painted(cells, bkeys), "atlas B: 14 posters + 2 directory boards all painted (grid probes) " + (cells ? ["dir0", "dir1"].map((k) => k + ":" + cells["B:" + k].mx).join(" ") : ""));

// ---- R29 · star-gate lintels: 2 halls × 2 panes = 4 quads
const gp = (d && d.gp) || [];
ok(gp.length === 4, "star-gate lintel: 4 quads (2 halls × 2 panes) — got " + gp.length);
const byH = [0, 1].map((h) => gp.filter((q) => q.hall === h).sort((a, b) => a.r0 - b.r0));
ok(byH.every((a) => a.length === 2 && near(a[0].r0, GR.r0, 1e-9) && near(a[0].r1, a[1].r0, 1e-9) && near(a[1].r1, GR.r1, 1e-9) && near(a[0].r1, GR.split, 1e-9)), "each hall: two coplanar panes tile r 570.5..617.5 with a single seam at r≈599.42 (no gap / overlap)");
ok(gp.every((q) => near(q.y0, GR.y0, 1e-9) && near(q.y1, GR.y1, 1e-9) && q.corners.every((c) => near(c[1], GR.y0, 1e-9) || near(c[1], GR.y1, 1e-9))), "lintel band y 2.55..6.45 (above keystone top 2.5, below brass belt 6.5)");
ok(gp.every((q) => q.corners.every((c) => { const r = rad(c); return near(r, q.rL, 2e-3) || near(r, q.rR, 2e-3); })), "every lintel corner sits on r 570.5..617.5 (between the pillars at r 570 / 618)");
ok(gp.every((q) => q.corners.every((c) => near(ang(c), AP[q.hall], 2e-5))), "lintel plane = aP = aFar − dir·(0.0002 + 0.08/600): 8 cm in front of the far wall, clear of the brass belts");
ok(byH.every((a) => a.every((q) => { const dir = q.dir; const c = q.corners; const left = c[0], right = c[1]; const u0 = q.u0, u1 = q.u1; const span = (q.r1 - q.r0) / (GR.r1 - GR.r0); return dir * (rad(left) - rad(right)) > 0 && u0 < u1 && near(u1 - u0, span, 2e-5) && near(u0, dir > 0 ? (GR.r1 - rad(left)) / (GR.r1 - GR.r0) : (rad(left) - GR.r0) / (GR.r1 - GR.r0), 1e-4); })), "viewer left→right = −dir·r and UV u rises left→right at the same rate (text unmirrored; dir +1 hall0, dir −1 hall1)");
const uI = byH.map((a) => a.map((q) => [q.u0, q.u1]).sort((x, y) => x[0] - y[0]));
ok(uI.every((u) => u[0][0] === 0 && near(u[1][1], 1, 1e-9) && near(u[0][1], u[1][0], 1e-5) && !(u[0][1] === u[1][0] && u[0][1] === 0)), "the two panes share one 1700×140 cell: contiguous UV covering u 0..1 exactly once per hall (seam at u≈0.385 hall0 / 0.615 hall1 — the quiet gap beside the emblem) " + JSON.stringify(uI));

// ---- R29 · hub-lookout lintels: 2 halls × 1 quad = 2 quads
const ll = (d && d.ll) || [];
ok(ll.length === 2, "hub-lookout lintel: 2 quads (one per hall) — got " + ll.length);
ok(ll.every((q) => near(q.r, LK.r, 1e-9) && near(q.y0, LK.y0, 1e-9) && near(q.y1, LK.y1, 1e-9) && near(q.halfArc, LK.half, 1e-9) && near(q.a, LOOKA[q.hall], 1e-9)), "lintel r = 562.58 (8 cm in front of the glow band at 562.5), y 18.9..20.0, halfArc = 6/562.58, centred on the lookout mouth (lookA)");
ok(ll.every((q) => { const c = q.corners; return near(ang(c[0]), q.a + q.halfArc, 1e-9) && near(ang(c[1]), q.a - q.halfArc, 1e-9) && near(rad(c[0]), LK.r, 1e-6) && near(c[0][1], LK.y0, 1e-9) && near(c[2][1], LK.y1, 1e-9); }), "viewer side (+r): left edge = angle + halfArc, right edge = angle − halfArc → u left→right, 12 m arc (" + (2 * LK.half * LK.r).toFixed(2) + " m)");
ok(ll.length === 2 && near(ll[0].corners[0][0], -ll[1].corners[1][0], 1e-6) && near(ll[0].corners[0][2], ll[1].corners[1][2], 1e-6) && near(ll[0].corners[1][0], -ll[1].corners[0][0], 1e-6) && near(ll[0].corners[1][2], ll[1].corners[0][2], 1e-6), "the two lintels are x-mirrors across the hub axis (hall0 +x, hall1 −x; left↔right swap)");

ok(/\[signage\] failed/.test(full.out) === false && /\[exception\]/.test(full.out) === false, "no signage failure / page exception");
ok(/\[console\.(warning|error)\]/.test(full.out) === false, "no console warnings/errors");

console.log("== ?no=signage fallback ==");
const off = run("&no=signage", EXPR);
ok(off.data && off.data.has === false, "signage disabled by ?no=signage (SIGNAGE = null)");
ok(/\[signage\] failed/.test(off.out) === false && /\[exception\]/.test(off.out) === false, "fallback page has no exception");

console.log("== ?q=low half-res ==");
const low = run("&q=low", EXPR);
ok(low.data && low.data.has === true && low.data.scale === 0.5 && low.data.aw === 1024 && low.data.bw === 1024 && low.data.cw === 1024 && low.data.ch === 1024 && low.data.dw === 1024 && low.data.dh === 1024, "low quality uses 1024² atlases A/B/C/D (scale 0.5)");
ok(low.data && low.data.quads === 150 && low.data.tris === 300 && low.data.passes === 4, "low quality still draws all 150 quads / 300 tris in 4 passes");
ok(low.data && painted(low.data.cells, Object.keys(D_EXP).map((k) => "D:" + k)) && painted(low.data.cells, ["B:dir0", "B:dir1", "C:room0"]), "low-quality atlas B/C/D painted too (incl. dir boards in B, gate/lookout cells in D)");
ok(/\[signage\] 150 quads · 300 tris/.test(low.out) && /4 atlases 1024²/.test(low.out), "low-quality boot log reports 150 quads / 300 tris / 4 atlases 1024²");
ok(/\[signage\] failed/.test(low.out) === false && /\[exception\]/.test(low.out) === false, "low quality page has no exception");

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ")");
process.exit(fail ? 1 : 0);

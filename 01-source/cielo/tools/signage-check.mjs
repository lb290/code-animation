// CIELO Canvas 2D signage check (R27 · B2 → R28 · 大道长街 → R29 · 地标占位升级). Needs local
// Chrome; drives the page through 01-source/cielo/tools/shot.mjs over an independent CDP port
// (default 9341, so it never collides with ASTRA's signage-check on 9333).
//   node tools/signage-check.mjs [--file=CIELO.html] [--gpu=default] [--port=9341]
// Asserts: 3 atlases / 3 passes / 66 quads / 132 tris (5 terrace boards + 26 double-faced lamp
// banners = 52 faces + 4 promenade boards + 5 R29 landmark paintings); atlas A unchanged (5
// terrace cells, transparent cutout); atlas B painted (5 flags + 4 boards, transparent cutout,
// exact shelf layout); atlas C (R29) transparent ground + 5 full-bleed cells, exact shelf layout,
// dark/bright pixel probes per cell, and each landmark quad re-derived from the opera.js /
// station.js source constants (centre, size, facing, right-hand order, 0.06 m stand-off in front
// of its placeholder, curtain/stage/sun/frame/clock clearances);
// banner placement against city.js geometry (lamp list, arm/post clearance, tree crowns, y range,
// double-face z offset and right-handed UV order); promenade board clearances (road edge,
// balustrade, plaza apron, topiary, benches, planters, lamps, trees) and facing; ?no=signage
// fallback (+3 draw calls), half-res atlases at ?q=low / ?touch=1, day/dusk/night dimming, a
// stage-view (view 57) smoke run, and no signage-related warnings/exceptions.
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
// R29: 61→66 quads and 122→132 tris (+5 single-faced landmark quads: curtain, frieze, station
// name board, departures mural, ring-map mural); the old R27/R28 numbers moved by the new pass only.
const N_QUADS = 66, N_TRIS = 132, N_FLAGS = 52, N_BOARDS = 4, N_TERRACE = 5, N_LANDMARKS = 5, ATLAS = 2048;
let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { pass++; console.log("  PASS " + msg); } else { fail++; console.log("  FAIL " + msg); } };
// CIELO has always logged these two diagnostic warnings at boot (pre-R27 lantern / billboard
// sanity warnings); they are the only console warnings a clean page may contain.
const BASELINE_WARN = /^\[console\.warning\] \[main\] big (static lantern|billboard)\b/;

// Wait for window.__cielo.ready inside the page (boot time varies with GPU/atlas painting) instead
// of a fixed sleep; then let two frames run so perf.drawCalls / uDim reflect the live frame.
const awaitReady = (expr) => "(async()=>{const t0=performance.now();while(!(window.__cielo&&window.__cielo.ready)&&performance.now()-t0<20000){await new Promise(r=>setTimeout(r,120));}await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return " + expr + ";})()";
function run(extra, expr, wait = 2500) {
  const r = spawnSync(process.execPath, [SHOT, "--port=" + PORT, "--url=" + base + extra, "--w=1280", "--h=720", "--gpu=" + GPU, "--do=wait:" + wait, "--do=eval:" + awaitReady(expr)], { cwd: ROOT, encoding: "utf8", timeout: 180000 });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  let data = null;
  for (const line of out.split(/\r?\n/)) {
    const i = line.indexOf("eval → ");
    if (i >= 0) { try { data = JSON.parse(line.slice(i + 7)); } catch { /* keep null */ } }
  }
  return { out, data, status: r.status };
}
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

// ---- the page probe: everything the assertions need, read out of the live page in one eval.
const EXPR = "(()=>{const s=window.__cielo.signage;const A=s?s.atlases.A:null;const B=s?s.atlases.B:null;const C=s?s.atlases.C:null;const gA=A?A.getContext('2d'):null;const gB=B?B.getContext('2d'):null;const gC=C?C.getContext('2d'):null;const kA=A?A.width/2048:1;const kC=C?C.width/2048:1;const px=(g,x,y,k)=>{const d=g.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;return [d[0],d[1],d[2],d[3]];};const cell=(g,reg,k)=>px(g,reg[0]+reg[2]/2,reg[1]+reg[3]/2,k);const RA=s?s.regions:{};const RB=s?s.regionsB:{};const RC=s?s.regionsC:{};const pA={};const pB={};const pC={};const cB={};const fB={};const aB={};if(gA){for(const k in RA)pA[k]=cell(gA,RA[k],kA);}if(gB){for(const k in RB){const r=RB[k];pB[k]=cell(gB,r,kA);cB[k]=[px(gB,r[0]+2,r[1]+2,kA)[3],px(gB,r[0]+r[2]-3,r[1]+2,kA)[3],px(gB,r[0]+2,r[1]+r[3]-3,kA)[3],px(gB,r[0]+r[2]-3,r[1]+r[3]-3,kA)[3]];}for(const k of ['flag-opera','flag-ring','flag-bloom','flag-star','flag-market']){const r=RB[k];fB[k]={strap:px(gB,r[0]+86,r[1]+18,kA),gap:px(gB,r[0]+160,r[1]+6,kA),kicker:px(gB,r[0]+160,r[1]+96,kA),mid:px(gB,r[0]+160,r[1]+340,kA),hem:px(gB,r[0]+80,r[1]+r[3]-40,kA)};}for(const k of ['board-guide','board-ring','board-opera','board-market']){const r=RB[k];aB[k]={paper:px(gB,r[0]+r[2]/2,r[1]+420,kA),head:px(gB,r[0]+r[2]/2,r[1]+40,kA),foot:px(gB,r[0]+r[2]/2,r[1]+636,kA)};}}const CQ={curtain:{sky:[640,140],moon:[742,335],band:[440,730],rule:[640,717]},stationName:{bg:[560,24],gold:[980,6],emblem:[132,56]},departures0:{dark:[600,500],gold:[500,152],emblem:[62,60]},ringMap:{dark:[630,380],ring:[130,362],emblem:[62,60]},operaFrieze:{dark:[450,12],gold:[62,30]}};if(gC){for(const k in CQ){const r=RC[k];pC[k]={};for(const q in CQ[k]){const o=CQ[k][q];pC[k][q]=px(gC,r[0]+o[0],r[1]+o[1],kC);}}}const P=s?s.passes:[];return {has:!!s,passes:P.map(p=>({name:p.name,tex:!!p.tex,quads:p.quads,tris:p.tris})),pnames:P.map(p=>p.name).join(','),sameTex:!!(P.length>1&&(P[0].tex===P[1].tex||(P.length>2&&(P[0].tex===P[2].tex||P[1].tex===P[2].tex)))),sameCanvas:!!(A&&(A===B||A===C||B===C)),quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:s?s.atlasWidth:0,awA:A?A.width:0,ahA:A?A.height:0,awB:B?B.width:0,ahB:B?B.height:0,awC:C?C.width:0,ahC:C?C.height:0,bgA:gA?px(gA,3,3,kA):null,bgB:gB?px(gB,3,3,kA):null,bgC:gC?px(gC,3,3,kC):null,emptyC:gC?[px(gC,1300,500,kC),px(gC,1700,1500,kC),px(gC,1000,1980,kC)]:null,cornerC:gC?Object.keys(RC).reduce((o,k)=>{const r=RC[k];o[k]=[px(gC,r[0]+1,r[1]+1,kC)[3],px(gC,r[0]+r[2]-2,r[1]+1,kC)[3],px(gC,r[0]+1,r[1]+r[3]-2,kC)[3],px(gC,r[0]+r[2]-2,r[1]+r[3]-2,kC)[3]];return o;},{}):null,keysA:Object.keys(RA).join(','),keysB:Object.keys(RB).join(','),keysC:Object.keys(RC).join(','),regA:RA,regB:RB,regC:RC,pA,pB,pC,cB,fB,aB,lm:s?s.landmarks:null,lmr:s?s.landmarkRegions:null,boards:s?s.boards:null,banners:s?s.banners:null,avenue:s?s.avenueBoards:null,lampZ:s?s.lampZ:null,uDim:s?+Number(s.uDim).toFixed(4):null,night:+window.__cielo.daynight.night.toFixed(3),quality:window.__cielo.quality(),touch:!!window.__cielo.isTouch,ready:!!window.__cielo.ready,view:window.__cielo.cam.viewIndex,draws:window.__cielo.perf.drawCalls,tri:window.__cielo.perf.tris,worldTris:window.__cielo.world.tris};})()";

// ---- independent geometry contract (re-derived from city.js / layout.js, not imported from signage.js)
const PLAZA_Z = -46, CANAL_Z = -232;
const LAMP_X = 12.2, TREE_X = 10.4, TOPIARY_X = 14.8, BENCH_X = 12.6, PLANTER_X = 8.6;
const LAMPS = [];
for (let z = 82; z > -204; z -= 19) { if (Math.abs(z - PLAZA_Z) < 30) continue; if (Math.abs(z - CANAL_Z) < 24) continue; LAMPS.push(+z.toFixed(2)); }
const TREES = [];
for (let z = 84; z > -206; z -= 9.5) { const d2p = (z - PLAZA_Z) * (z - PLAZA_Z) + TREE_X * TREE_X; if (d2p < 48 * 48) continue; if (Math.abs(z - CANAL_Z) < 22) continue; TREES.push(+z.toFixed(2)); }
const TOPIARY = [];
for (let z = 70; z > -200; z -= 34) { if (Math.abs(z - PLAZA_Z) < 52) continue; TOPIARY.push(+z.toFixed(2)); }
const PLANTERS = [], BENCHES = [];
for (let z = 78; z > -204; z -= 26) { if (Math.abs(z - PLAZA_Z) < 50) continue; PLANTERS.push(+z.toFixed(2)); if (Math.abs(z - PLAZA_Z) > 60) BENCHES.push(+(z - 13).toFixed(2)); }
// banner contract: 320×680 px @ 1000/3 px/m; arm y 4.00..4.10, z ±0.05; post r 0.140→0.085 over y 0.17..4.77
const FL = { w: 0.96, h: 2.04, bottomY: 2.08, topY: 4.12, zOff: 0.16, armY0: 4.0, armY1: 4.1, armZ: 0.05, lanternY0: 4.24 };
const POST_R = (y) => 0.14 - ((y - 0.17) / 4.6) * (0.14 - 0.085);
// promenade board contract: 440×720 px @ 450 px/m; outer walk x 13..19.5; balustrade centre ±19.6, plinth ±0.23, piers ±0.29; plaza apron R 46
const AV = {
  cellW: 440, cellH: 720, ppm: 450, x: 16.5, baseY: 0.06,
  list: [
    { name: "guide", z: 46, yaw: 14, side: 1 },
    { name: "ring", z: 41, yaw: 14, side: -1 },
    { name: "opera", z: 18, yaw: 12, side: 1 },
    { name: "market", z: 8, yaw: 12, side: -1 },
  ],
};
const near = (x, z, cx, cz) => Math.hypot(x - cx, z - cz);
function rectDist(px, pz, rx, rz, hx, hz) { const dx = Math.max(Math.abs(px - rx) - hx, 0), dz = Math.max(Math.abs(pz - rz) - hz, 0); return Math.hypot(dx, dz); }
const r3 = (v) => Math.abs(v) < 1e-9 ? 0 : +v.toFixed(3);
const cor = (b) => (b && b.faces ? b.faces[0].corners.concat(b.faces[1].corners) : (b && b.corners ? b.corners : []));

// ---- R29 landmark contract (re-derived from opera.js / station.js / layout.js, NOT imported from signage.js)
// opera house anchor L.opera = { x: 104, z: -58, rot: 0 }; local (lx, ly, lz) → world (104 - lz, ly, -58 + lx)
const OP = { ax: 104, az: -58 };
const STG = { z0: -21.0, z1: -14.5, h: 26.0 };          // opera.js STAGE (FY = POD = 3.6)
const COL_Z = 30.2, COL_TOP = 18.35, ENT_TOP = 21.35;   // opera.js buildPortico
const ZF = -126, HZ0 = -161.5;                          // station.js footprint front / ticket hall back wall
// atlas C shelf order (Atlas packer, PAD 8): curtain 1260×1016 → departures0 760×660 → ringMap 760×660 → stationName 1960×112 → operaFrieze 1940×60
const C_EXP = {
  curtain: [8, 8, 1260, 1016], departures0: [8, 1040, 760, 660], ringMap: [784, 1040, 760, 660],
  stationName: [8, 1716, 1960, 112], operaFrieze: [8, 1844, 1940, 60],
};
const LM_ORDER = ["curtain", "operaFrieze", "stationName", "departures0", "ringMap"];
const LM_EXP = {
  curtain: { region: "curtain", center: [124.0, 13.8, -58.0], right: [0, 0, 1], normal: [-1, 0, 0], w: 25.2, h: 20.4, cell: [1260, 1016], pxPerM: 50, y0: 3.6, y1: 24.0 },
  operaFrieze: { region: "operaFrieze", center: [72.06, 19.7, -58.0], right: [0, 0, 1], normal: [-1, 0, 0], w: 38.8, h: 1.2, cell: [1940, 60], pxPerM: 50, y0: 19.1, y1: 20.3 },
  stationName: { region: "stationName", center: [58.0, 18.4, -125.96], right: [1, 0, 0], normal: [0, 0, 1], w: 28.0, h: 1.6, cell: [1960, 112], pxPerM: 70, y0: 17.6, y1: 19.2 },
  departures0: { region: "departures0", center: [40.0, 11.7, -160.94], right: [1, 0, 0], normal: [0, 0, 1], w: 7.6, h: 6.6, cell: [760, 660], pxPerM: 100, y0: 8.4, y1: 15.0 },
  ringMap: { region: "ringMap", center: [41.8, 13.4, -125.98], right: [1, 0, 0], normal: [0, 0, 1], w: 6.0, h: 5.21, cell: [760, 660], pxPerM: 126.7, y0: 10.795, y1: 16.005 },
};

console.log("== full-res avenue (default, view 2 大道长街) ==");
const full = run("&view=2", EXPR);
const d = full.data;
const notReady = anomalies(full.out);
ok(!!d && d.has, "signage object present on window.__cielo.signage");
ok(!!d && d.ready && d.view === 2, "page ready at view 2 (大道长街)");
ok(!!d && d.passes.length === 3 && d.pnames === "cielo-terrace,cielo-avenue,cielo-landmarks", "3 passes: cielo-terrace + cielo-avenue + cielo-landmarks (got " + (d && d.pnames) + ")");
ok(!!d && d.passes[0].quads === 5 && d.passes[0].tris === 10 && d.passes[1].quads === 56 && d.passes[1].tris === 112 && d.passes[2].quads === 5 && d.passes[2].tris === 10, "pass A = 5 quads / 10 tris · pass B = 56 quads / 112 tris · pass C = 5 quads / 10 tris (got " + (d ? d.passes.map((p) => p.quads + "/" + p.tris).join(" · ") : "?") + ")");
ok(!!d && d.quads === N_QUADS && d.tris === N_TRIS, N_QUADS + " quads · " + N_TRIS + " tris in total (got " + (d ? d.quads + "/" + d.tris : "?") + ")");
ok(!!d && d.passes.every((p) => p.tex) && !d.sameTex, "each pass owns its own uploaded texture");
ok(!!d && d.scale === 1 && d.aw === ATLAS && d.awA === ATLAS && d.awB === ATLAS && d.awC === ATLAS && d.ahA === ATLAS && d.ahB === ATLAS && d.ahC === ATLAS, "full-res: 3 atlases of " + ATLAS + "² on desktop");
ok(!!d && !d.sameCanvas, "atlases A, B and C are three distinct canvases");
ok(!!d && d.keysA === "guide,notice,tea,poster,label", "atlas A regions unchanged: " + (d && d.keysA));
ok(!!d && ["guide", "notice", "tea", "poster", "label"].every((k) => d.pA[k] && d.pA[k][3] === 255 && d.pA[k][0] + d.pA[k][1] + d.pA[k][2] > 150), "atlas A: all 5 terrace cells painted (opaque, non-dark centres)");
ok(!!d && d.bgA && d.bgA[3] === 0, "atlas A background is a transparent cutout: " + JSON.stringify(d && d.bgA));
const B_EXP = {
  "flag-opera": [8, 8, 320, 680], "flag-ring": [344, 8, 320, 680], "flag-bloom": [680, 8, 320, 680], "flag-star": [1016, 8, 320, 680], "flag-market": [1352, 8, 320, 680],
  "board-guide": [8, 704, 440, 720], "board-ring": [464, 704, 440, 720], "board-opera": [920, 704, 440, 720], "board-market": [1376, 704, 440, 720],
};
const keysB = Object.keys(B_EXP);
ok(!!d && d.keysB === keysB.join(","), "atlas B regions: 5 flags + 4 boards in shelf order (" + (d && d.keysB) + ")");
const layoutOK = !!d && keysB.every((k) => d.regB[k] && d.regB[k].join(",") === B_EXP[k].join(","));
ok(layoutOK, "atlas B cell layout: flags 320×680 at y=8 (x 8/344/680/1016/1352), boards 440×720 at y=704 (x 8/464/920/1376)");
let overlap = 0, oob = 0;
if (d && d.regB) {
  const rs = keysB.map((k) => d.regB[k]);
  for (const r of rs) { if (r[0] < 8 || r[1] < 8 || r[0] + r[2] > ATLAS - 8 || r[1] + r[3] > ATLAS - 8) oob++; }
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) overlap++; }
}
ok(oob === 0 && overlap === 0, "atlas B cells stay inside the 2048² canvas with 8 px padding and do not overlap (" + overlap + " overlaps, " + oob + " out of bounds)");
ok(!!d && d.bgB && d.bgB[3] === 0, "atlas B background is a transparent cutout: " + JSON.stringify(d && d.bgB));
ok(!!d && keysB.every((k) => d.pB[k] && d.pB[k][3] === 255 && d.pB[k][0] + d.pB[k][1] + d.pB[k][2] > 150), "atlas B: all 9 cells painted (opaque, non-dark centres)");
ok(!!d && keysB.every((k) => d.cB[k] && d.cB[k].every((a) => a === 0)), "atlas B: every cell has transparent corners (cutout art, no dark boxes)");
ok(!!d && keysB.filter((k) => k.startsWith("flag-")).every((k) => d.fB[k].strap[3] === 255 && d.fB[k].gap[3] === 0), "flag cells: opaque iron strap at the hanger, transparent gap between the straps (cutout around the lamp arm)");
ok(!!d && keysB.filter((k) => k.startsWith("flag-")).every((k) => d.fB[k].kicker[3] === 255 && d.fB[k].mid[3] === 255 && d.fB[k].hem[3] === 255), "flag cells: cloth is opaque at kicker / title / hem probes (full 1.92 m cloth + gold hem)");
ok(!!d && keysB.filter((k) => k.startsWith("board-")).every((k) => d.aB[k].head[3] === 255 && d.aB[k].paper[3] === 255 && d.aB[k].foot[3] === 255), "board cells: header band, paper panel and brass footer are all painted");

// ---- terrace boards unchanged (R27 contract)
const TERR = [
  { name: "guide", x: 7.2, z: 94.4, w: 560 / 430, h: 880 / 430 },
  { name: "notice", x: 5.6, z: 109.6, w: 496 / 420, h: 720 / 420 },
  { name: "tea", x: -9.75, z: 92.35, w: 384 / 430, h: 600 / 430 },
  { name: "poster", x: -5.05, z: 87.35, w: 360 / 450, h: 520 / 450 },
  { name: "label", x: -3.45, z: 88.12, w: 300 / 440, h: 240 / 440 },
];
const tb = d && d.boards ? d.boards : [];
ok(tb.length === N_TERRACE && TERR.every((t, i) => tb[i] && tb[i].name === t.name && tb[i].x === t.x && tb[i].z === t.z && Math.abs(tb[i].y - 30.035) < 1e-6), "R27 terrace boards: same 5 names, same x/z on the deck (base y 30.035)");
ok(TERR.every((t, i) => tb[i] && Math.abs(tb[i].w - t.w) < 0.002 && Math.abs(tb[i].h - t.h) < 0.002), "R27 terrace boards: same world sizes (" + tb.map((b) => b.w + "×" + b.h).join(" · ") + ")");

// ---- lamp-post banners: 26 lamps × 2 faces
const bn = d && d.banners ? d.banners : [];
ok(!!d && d.lampZ && d.lampZ.join(",") === LAMPS.join(","), "lamp list = city.js buildStreetLife filters → 13 z per side (" + (d && d.lampZ ? d.lampZ.join(",") : "?") + ")");
ok(bn.length === 26 && bn.filter((b) => b.side === "W").length === 13 && bn.filter((b) => b.side === "E").length === 13, "26 banners placed (13 west at x=-12.2, 13 east at x=+12.2)");
ok(bn.every((b) => b.faces && b.faces.length === 2 && b.faces[0].side === "front" && b.faces[1].side === "back"), "every banner has a front (+Z) and a back (−Z) face → 52 banner quads");
const lampKey = (b) => (b.side === "W" ? "-" : "+") + b.lampZ;
const wantLampKeys = new Set(LAMPS.flatMap((z) => ["-" + z, "+" + z]));
ok(bn.length === 26 && bn.every((b) => wantLampKeys.has(lampKey(b))) && new Set(bn.map(lampKey)).size === 26, "one banner per real lamp: every (±12.2, z) from the legal list, each exactly once");
ok(bn.every((b) => Math.abs(Math.abs(b.x) - LAMP_X) < 1e-9 && b.x === (b.side === "E" ? LAMP_X : -LAMP_X)), "banner x is centred on the lamp post: x = ±12.2 (exact)");
ok(bn.every((b) => b.w === FL.w && b.h === FL.h && b.bottomY === FL.bottomY && Math.abs(b.topY - FL.topY) < 1e-9), "banner face = 0.96 m × 2.04 m, cloth bottom y 2.08 (top y 4.12)");
ok(bn.every((b) => b.faces[0].corners.every((c) => Math.abs(c[1] - FL.bottomY) < 1e-3 || Math.abs(c[1] - FL.topY) < 1e-3)), "every banner vertex is on the contract y band [2.08, 4.12]");
ok(bn.every((b) => Math.abs(b.topY - FL.armY1) - 0.12 < 1e-6 && b.topY > FL.armY1 && b.bottomY > 1.9), "banner top 4.12 overlaps the cross-arm (y 4.00–4.10) by a 0.12 m painted hanger; nothing floats, nothing dips below 2 m");
ok(bn.every((b) => Math.abs(b.faces[0].z - (b.lampZ + FL.zOff)) < 1e-9 && Math.abs(b.faces[1].z - (b.lampZ - FL.zOff)) < 1e-9), "double-face z offset: front = lamp z + 0.16, back = lamp z − 0.16");
const postClr = FL.zOff - POST_R(FL.bottomY);
ok(postClr > 0.02 && FL.zOff > FL.armZ + 0.08, "banner plane clears the post (r≈" + POST_R(FL.bottomY).toFixed(3) + " at y 2.08 → gap " + postClr.toFixed(3) + " m) and the arm depth (±0.05 → gap " + (FL.zOff - FL.armZ).toFixed(2) + " m) — the ±0.075 offset would have cut through the tapered post");
ok(FL.topY <= FL.lanternY0 - 0.1, "banner top (4.12) stays clear of the lantern box (starts y 4.24)");
const nearestTree = bn.reduce((m, b) => Math.min(m, ...TREES.map((z) => near(b.x, b.lampZ, b.side === "E" ? TREE_X : -TREE_X, z))), 99);
ok(nearestTree > 0.48 + 1.85 * 1.1, "no banner intersects a tree crown: nearest lamp→crown centre " + nearestTree.toFixed(2) + " m > 0.48 + 2.04 m");
const f0 = bn.every((b) => {
  const fr = b.faces[0], bk = b.faces[1];
  const [a, c2, c3, c4] = fr.corners, [e, f, g, h] = bk.corners;
  const okF = fr.normal[0] === 0 && fr.normal[1] === 0 && fr.normal[2] === 1 && fr.right[0] === 1 && fr.right[2] === 0 && a[0] < c2[0] && a[1] < c3[1] && Math.abs(c2[1] - a[1]) < 1e-9 && Math.abs(a[0] - (b.x - 0.48)) < 1e-3 && Math.abs(c2[0] - (b.x + 0.48)) < 1e-3;
  const okB = bk.normal[0] === 0 && bk.normal[1] === 0 && bk.normal[2] === -1 && bk.right[0] === -1 && bk.right[2] === 0 && e[0] > f[0] && Math.abs(e[0] - (b.x + 0.48)) < 1e-3 && Math.abs(f[0] - (b.x - 0.48)) < 1e-3;
  const zs = [a, c2, c3, c4].every((p) => Math.abs(p[2] - fr.z) < 1e-3) && [e, f, g, h].every((p) => Math.abs(p[2] - bk.z) < 1e-3);
  return okF && okB && zs;
});
ok(f0, "front face (viewer at +Z) orders left→right along +X (right = +X); back face (viewer at −Z) along −X (right = −X) → text unmirrored on both sides");
const themes = ["opera", "ring", "bloom", "star", "market"];
ok(bn.every((b) => themes.includes(b.theme) && b.region === "flag-" + b.theme), "banner themes come from the 5 atlas B flag regions");
const themeCount = {}; for (const t of themes) themeCount[t] = bn.filter((b) => b.theme === t).length;
ok(themes.every((t) => themeCount[t] === 5 || themeCount[t] === 6), "theme rotation balances across 26 lamps: " + themes.map((t) => t + "×" + themeCount[t]).join(" "));
let adjSame = 0, oppSame = 0;
for (const side of ["W", "E"]) { const arr = bn.filter((b) => b.side === side).sort((a, b) => b.lampZ - a.lampZ); for (let i = 1; i < arr.length; i++) if (arr[i].theme === arr[i - 1].theme) adjSame++; }
for (const z of LAMPS) { const w = bn.find((b) => b.side === "W" && b.lampZ === z), e = bn.find((b) => b.side === "E" && b.lampZ === z); if (w && e && w.theme === e.theme) oppSame++; }
ok(adjSame === 0 && oppSame === 0, "no two neighbouring lamps on one side share a theme, and the two lamps opposite each other never match (" + adjSame + "/" + oppSame + ")");
ok(bn.every((b) => b.faces.every((f) => f.corners.every((c) => c[1] > 2.0 && c[1] < 4.2))), "all 52 banner corners within y 2.08..4.12");

// ---- promenade boards (4)
const av = d && d.avenue ? d.avenue : [];
ok(av.length === N_BOARDS && av.map((b) => b.name).join(",") === AV.list.map((b) => b.name).join(","), "avenueBoard list: " + av.map((b) => b.name).join(","));
const avSpec = AV.list.map((s) => av.find((b) => b.name === s.name) || { x: NaN, z: NaN, y: NaN, baseY: NaN, w: NaN, h: NaN, yaw: NaN, facing: [NaN, NaN, NaN], right: [NaN, NaN, NaN], corners: [] });
ok(avSpec.every((a, i) => a && a.x === AV.list[i].side * AV.x && a.z === AV.list[i].z && Math.abs(a.baseY - AV.baseY) < 1e-9 && Math.abs(a.y - AV.baseY) < 1e-9), "4 boards at x = ±16.5, z = 46 / 41 / 18 / 8, standing on the walk at base y 0.06");
ok(avSpec.every((a) => Math.abs(a.w - AV.cellW / AV.ppm) < 0.002 && Math.abs(a.h - AV.cellH / AV.ppm) < 0.002 && a.w === 0.978 && a.h === 1.6), "board size: 440×720 px @ 450 px/m → 0.978 m × 1.600 m");
ok(avSpec.every((a, i) => a.yaw === AV.list[i].yaw && a.facing[2] > 0.95 && Math.abs(a.facing[2] - Math.cos((a.yaw * Math.PI) / 180)) < 1e-3 && Math.sign(a.facing[0]) === -AV.list[i].side && Math.abs(a.facing[0] - -AV.list[i].side * Math.sin((a.yaw * Math.PI) / 180)) < 1e-3), "boards face the approaching visitor (+Z) with a 12–14° inward yaw toward the road (main normal z ≥ 0.97)");
ok(avSpec.every((a) => a.right[0] > 0.97 && Math.abs(a.right[2] + a.facing[0]) < 1e-3 && Math.abs(a.right[0] - Math.cos((a.yaw * Math.PI) / 180)) < 1e-2), "viewer's right = up × facing = (nz, 0, −nx) points +X on all four boards → text reads left-to-right (not mirrored)");
const bk = avSpec.map((a) => (a && a.corners) || []);
const bkOK = bk.length === N_BOARDS && bk.every((c) => c.length === 4);
ok(bkOK && bk.every((c) => c.length === 4 && Math.abs(c[0][1] - AV.baseY) < 1e-9 && Math.abs(c[1][1] - AV.baseY) < 1e-9 && Math.abs(c[2][1] - (AV.baseY + 1.6)) < 2e-3 && Math.abs(c[3][1] - (AV.baseY + 1.6)) < 2e-3), "board quads: bottom edge on the paving (y 0.06), top edge 1.66 m");
const allC = bk.flat();
const minRoad = Math.min(...allC.map((c) => Math.abs(c[0]) - 13));                 // carriageway edge |x| = 13
const minBal = Math.min(...allC.map((c) => 19.31 - Math.abs(c[0])));               // balustrade pier inner face 19.6 − 0.29
const minApron = Math.min(...allC.map((c) => near(c[0], c[2], 0, PLAZA_Z) - 46)); // plaza paved apron R = 46
const minTop = Math.min(...allC.map((c) => Math.min(...TOPIARY.map((z) => near(c[0], c[2], TOPIARY_X, z) - 0.65))));
const minBench = Math.min(...allC.map((c) => Math.min(...BENCHES.map((z) => rectDist(c[0], c[2], BENCH_X, z, 0.95, 0.45)))));
const minPlanter = Math.min(...allC.map((c) => Math.min(...PLANTERS.map((z) => rectDist(c[0], c[2], PLANTER_X, z, 0.95, 0.95)))));
const minLamp = Math.min(...allC.map((c) => Math.min(...LAMPS.map((z) => near(c[0], c[2], LAMP_X, z) - 0.34))));
const minTree = Math.min(...allC.map((c) => Math.min(...TREES.map((z) => near(c[0], c[2], TREE_X, z) - 2.04))));
ok(bkOK && minRoad > 0.15, "boards stay on the outer walk, off the carriageway: nearest corner " + minRoad.toFixed(2) + " m outside |x| = 13");
ok(bkOK && minBal > 0.10, "boards do not reach the balustrade: nearest corner " + minBal.toFixed(2) + " m inside the plinth/pier face at |x| ≈ 19.31");
ok(bkOK && minApron > 0.2, "boards stand north of the plaza apron (R 46): nearest corner " + minApron.toFixed(2) + " m outside");
ok(bkOK && minTop > 0.3, "clear of every topiary (x ±14.8): nearest corner " + minTop.toFixed(2) + " m");
ok(bkOK && minBench > 0.3, "clear of every bench (x ±12.6): nearest corner " + minBench.toFixed(2) + " m");
ok(bkOK && minPlanter > 0.3, "clear of every planter (x ±8.6): nearest corner " + minPlanter.toFixed(2) + " m");
ok(bkOK && minLamp > 0.3, "clear of every lamp post (x ±12.2): nearest corner " + minLamp.toFixed(2) + " m");
ok(bkOK && minTree > 0.2, "clear of every tree crown (x ±10.4, max r 2.04): nearest corner " + minTree.toFixed(2) + " m");
ok(avSpec.every((a) => near(a.x, a.z, 0, PLAZA_Z) > 46 + 1 && Math.abs(a.x) > 13 && Math.abs(a.x) < 19.3), "all four boards sit on the walk strip 13 < |x| < 19.3, outside the plaza");

// ================================================================ R29 · atlas C (landmarks) + the five paintings
const kC = Object.keys(C_EXP);
ok(!!d && d.keysC === kC.join(","), "atlas C regions: 5 cells in shelf order (" + (d && d.keysC) + ")");
const cLayoutOK = !!d && kC.every((k) => d.regC[k] && d.regC[k].join(",") === C_EXP[k].join(","));
ok(cLayoutOK, "atlas C cell layout: curtain 1260×1016 @ [8,8]; departures0 760×660 @ [8,1040]; ringMap 760×660 @ [784,1040]; stationName 1960×112 @ [8,1716]; operaFrieze 1940×60 @ [8,1844]");
let cOverlap = 0, cOob = 0;
if (d && d.regC) {
  const rs = kC.map((k) => d.regC[k]);
  for (const r of rs) { if (r[0] < 8 || r[1] < 8 || r[0] + r[2] > ATLAS - 8 || r[1] + r[3] > ATLAS - 8) cOob++; }
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) { const a = rs[i], b = rs[j]; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) cOverlap++; }
}
ok(cOverlap === 0 && cOob === 0, "atlas C cells stay inside the 2048² canvas with 8 px padding and do not overlap (" + cOverlap + " overlaps, " + cOob + " out of bounds)");
ok(!!d && d.bgC && d.bgC[3] === 0 && d.emptyC.every((p) => p[3] === 0), "atlas C background and the unused shelf area are a transparent cutout: " + JSON.stringify(d && d.bgC) + " · " + JSON.stringify(d && d.emptyC));
ok(!!d && kC.every((k) => d.cornerC[k] && d.cornerC[k].every((a) => a === 255)), "atlas C: all 5 cells are full-bleed — opaque at all four cell corners (they replace opaque placeholders, not cut-out boards)");
const dark = (p, m) => !!p && p[3] === 255 && p[0] + p[1] + p[2] < m;
const bright = (p, m) => !!p && p[3] === 255 && p[0] + p[1] + p[2] >= m;
ok(!!d && dark(d.pC.curtain.sky, 240) && bright(d.pC.curtain.moon, 560), "C1 curtain probes: night sky dark " + JSON.stringify(d && d.pC.curtain.sky) + ", moon bright " + JSON.stringify(d && d.pC.curtain.moon));
ok(!!d && dark(d.pC.curtain.band, 200) && bright(d.pC.curtain.rule, 420), "C1 curtain probes: title-cartouche band dark " + JSON.stringify(d && d.pC.curtain.band) + ", gold rule bright " + JSON.stringify(d && d.pC.curtain.rule));
ok(!!d && dark(d.pC.stationName.bg, 240) && bright(d.pC.stationName.gold, 420) && bright(d.pC.stationName.emblem, 420), "C3 station board probes: cobalt ground dark " + JSON.stringify(d && d.pC.stationName.bg) + ", gold border + ring emblem bright");
ok(!!d && dark(d.pC.departures0.dark, 200) && bright(d.pC.departures0.gold, 400) && bright(d.pC.departures0.emblem, 500), "C4a departures probes: navy table ground dark " + JSON.stringify(d && d.pC.departures0.dark) + ", gold rule + sun emblem bright");
ok(!!d && dark(d.pC.ringMap.dark, 200) && bright(d.pC.ringMap.ring, 420) && bright(d.pC.ringMap.emblem, 420), "C4b ring-map probes: navy ground dark " + JSON.stringify(d && d.pC.ringMap.dark) + ", gold track + ring emblem bright");
ok(!!d && dark(d.pC.operaFrieze.dark, 240) && bright(d.pC.operaFrieze.gold, 500), "C6 frieze probes: cobalt ground dark " + JSON.stringify(d && d.pC.operaFrieze.dark) + ", gold sun emblem bright");
// ---- the five quads themselves: contract exported by signage.js, re-derived here from opera.js / station.js
const lm = d && d.lm ? d.lm : [];
const lmr = d && d.lmr ? d.lmr : {};
ok(lm.length === N_LANDMARKS && lm.map((m) => m.name).join(",") === LM_ORDER.join(","), "landmarks list: " + lm.map((m) => m.name).join(",") + " (" + N_LANDMARKS + " single-faced quads, one per painting)");
ok(LM_ORDER.every((n) => lmr[n] === LM_EXP[n].region), "landmarkRegions maps each landmark name to its atlas C region: " + JSON.stringify(lmr));
ok(LM_ORDER.every((n, i) => { const m = lm[i], e = LM_EXP[n]; return !!m && m.region === e.region && m.center.join(",") === e.center.join(",") && Math.abs(m.w - e.w) < 1e-9 && Math.abs(m.h - e.h) < 1e-9 && m.cell.join(",") === e.cell.join(",") && m.pxPerM === e.pxPerM; }), "landmark centres / sizes / cells: curtain (124.00, 13.8, −58) 25.2×20.4 · frieze (72.06, 19.7, −58) 38.8×1.2 · station name (58, 18.4, −125.96) 28×1.6 · departures (40, 11.7, −160.94) 7.6×6.6 · ring map (41.8, 13.4, −125.98) 6.0×5.21");
ok(LM_ORDER.every((n, i) => { const m = lm[i], e = LM_EXP[n]; return !!m && m.right.join(",") === e.right.join(",") && m.normal.join(",") === e.normal.join(",") && m.up.join(",") === "0,1,0"; }), "landmark orientation: cloth normals face their viewers (curtain / frieze −X; station / departures +Z); viewer's right = world +Z for the opera walls (viewer at x < 124 / x < 72 looks +X) and +X for the station walls (viewer at z > −126 looks −Z) → text reads left-to-right, never mirrored");
ok(LM_ORDER.every((n, i) => {
  const m = lm[i], e = LM_EXP[n];
  if (!m) return false;
  const [cx, cy, cz] = e.center, hw = e.w / 2, hh = e.h / 2;
  const exp = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [
    +(cx + e.right[0] * hw * sx).toFixed(4), +(cy + hh * sy).toFixed(4), +(cz + e.right[2] * hw * sx).toFixed(4),
  ]);
  const cor = m.corners || [];
  return cor.length === 4 && cor.every((c, k) => Math.abs(c[0] - exp[k][0]) < 2e-3 && Math.abs(c[1] - exp[k][1]) < 2e-3 && Math.abs(c[2] - exp[k][2]) < 2e-3);
}), "every landmark corner list = [BL, BR, TR, TL] from the front: centre + right·(w/2)·sx + up·(h/2)·sy, rounded to 0.1 mm");
ok(LM_ORDER.every((n, i) => { const m = lm[i], e = LM_EXP[n]; return !!m && Math.abs(m.y0 - e.y0) < 1e-9 && Math.abs(m.y1 - e.y1) < 1e-9 && Math.abs((m.y0 + m.y1) / 2 - e.center[1]) < 1e-9; }), "landmark vertical spans: curtain y 3.6..24.0 (the full painted opening) · frieze 19.1..20.3 · station name 17.6..19.2 · departures 8.4..15.0 · ring map 10.795..16.005");
// ---- C1 · opera stage backdrop — re-derived from opera.js STAGE / buildStageDetail
const stageBackX = OP.ax - (STG.z0 + 0.70);             // painted backdrop qZp at local z0+0.70 → world x 124.30
const skyBandX = OP.ax - (STG.z0 + 0.74);               // second sky band → 124.26
const sunFrontX = OP.ax - (STG.z0 + 0.86 + 0.08);       // golden sun ellipsoid: centre z0+0.86, z-radius 0.08 → frontmost x 124.06
const maskFrontX = OP.ax - (STG.z0 + 1.30);             // side masking flats local z0+1.0..1.3 → front x 123.70 (cover only |lx| 11.4..12.6)
const curtainX = OP.ax - (-14.85);                      // parted velvet curtain plane local z -14.85 → world x 118.85
const c1 = lm[0] || {};
ok(!!c1.center && c1.center[0] === 124.0 && c1.corners.every((c) => Math.abs(c[0] - 124.0) < 1e-9), "C1 cloth stands at world x = 124.00 = 104 − (STAGE.z0 + 1.00) — a vertical plane 5.15 m behind the velvet curtain (world x 118.85), across world z −70.6..−45.4");
ok(stageBackX - 124.0 > 0.1 && sunFrontX - 124.0 > 0.055 && sunFrontX - 124.0 < 0.065, "C1 sits in front of every stage placeholder: painted backdrop x " + stageBackX.toFixed(2) + ", sky band " + skyBandX.toFixed(2) + ", golden sun front x " + sunFrontX.toFixed(2) + " (0.06 m clear of the sun — no z-fight, nothing peeks out); the side masking flats (front x " + maskFrontX.toFixed(2) + ") overlap only the cloth's outer 1.2 m beyond the painted backdrop");
ok(curtainX < 124.0 - 1 && Math.abs(curtainX - 118.85) < 1e-9, "C1 cloth (x " + c1.center[0].toFixed(2) + ") stays behind the parted proscenium curtain (x " + curtainX.toFixed(2) + "): the drapes frame the painting and nothing pokes through the cloth; the old gold top bar (y 23.9..24.1, x 124.2..124.4) is covered where it overlaps and only its top 0.1 m remains as stage-house trim");
// ---- C6 · opera portico frieze — re-derived from buildPortico
const goldBarX = OP.ax - (COL_Z + 1.68);                // 13 old gold bars at local z COL_Z+1.63..1.68 → front x 72.12
const panelX = OP.ax - (COL_Z + 1.63);                  // dark bronze panel front → 72.17
const friezeFaceX = OP.ax - (COL_Z + 1.60);             // stone frieze block face → 72.20
const c6 = lm[1] || {};
ok(Math.abs(goldBarX - 72.12) < 1e-9 && c6.center && c6.center[0] === 72.06 && goldBarX - 72.06 > 0.055 && goldBarX - 72.06 < 0.065, "C6 frieze at world x 72.06 sits 0.06 m in front of the 13 old gold bars (x 72.12), 0.11 m in front of the dark panel (72.17) and 0.14 m in front of the stone frieze (72.20)");
ok(!!c6.center && c6.center[1] === 19.7 && c6.corners.every((c) => (Math.abs(c[1] - 19.1) < 1e-9 || Math.abs(c[1] - 20.3) < 1e-9) && (Math.abs(c[2] + 77.4) < 1e-9 || Math.abs(c[2] + 38.6) < 1e-9)), "C6 covers exactly the frieze block: y 19.1..20.3 (COL_TOP+0.75 .. ENT_TOP−1.05) × world z −77.4..−38.6 (local x ±19.4); the architrave below and cornice above keep their original stone");
// ---- C3 · station name board — re-derived from station.js
const barsZ = ZF - 0.02, innerGoldZ = ZF - 0.06, boardFrontZ = ZF - 0.08;   // 13 gold bars ZF−0.06..−0.02; inner frame ZF−0.12..−0.06; dark board ZF−0.44..−0.08
const c3 = lm[2] || {};
ok(!!c3.center && c3.center[2] === -125.96 && c3.center[2] > barsZ + 0.055 && c3.center[2] < barsZ + 0.065 && c3.corners.every((c) => Math.abs(c[2] + 125.96) < 1e-9), "C3 name board at z −125.96 stands 0.06 m in front of the 13 gold bars (ZF−0.02 = −126.02) and 0.12 m in front of the dark board (ZF−0.08 = −126.08) — the whole old assembly (frame + bars) is behind the painting");
ok(!!c3.corners && c3.corners.every((c) => (Math.abs(c[0] - 44) < 1e-9 || Math.abs(c[0] - 72) < 1e-9) && (Math.abs(c[1] - 17.6) < 1e-9 || Math.abs(c[1] - 19.2) < 1e-9)), "C3 exactly covers the old board 44..72 × y 17.6..19.2 (28.0 × 1.6 m); the clock (y 24.6, r 3.1 → bottom 21.5) and the pilaster tops (y 16.6) stay clear below/above");
// ---- C4a · ticket-hall DEPARTURES mural — re-derived from station.js
const oldRuleZ = HZ0 + 0.55;                            // old gold rule HZ0+0.4..0.55 → front z −160.95
const muralBarsZ = HZ0 + 0.50;                          // gold bars HZ0+0.42..0.50 → front −161.00
const blueFieldZ = HZ0 + 0.40;                          // blue field −161.10
const frameZ = HZ0 + 0.42;                              // gold frame front −161.08
const c4a = lm[3] || {};
ok(!!c4a.center && c4a.center[0] === 40 && c4a.center[1] === 11.7 && c4a.center[2] === -160.94 && (-160.94) - oldRuleZ > 0.005 && (-160.94) - oldRuleZ < 0.015 && (-160.94) - muralBarsZ > 0.055, "C4a departures mural at (40, 11.7, −160.94) stands in front of the old gold rule (HZ0+0.55 = −160.95, 1 cm), the gold bars (−161.00, 6 cm) and the blue field (−161.10); the gold frame front is −161.08");
ok(!!c4a.corners && c4a.corners.every((c) => Math.abs(Math.abs(c[0] - 40) - 3.8) < 1e-9 && (Math.abs(c[1] - 8.4) < 1e-9 || Math.abs(c[1] - 15.0) < 1e-9)) && c4a.corners.every((c) => Math.abs(c[2] + 160.94) < 1e-9), "C4a quad fills the left frame opening cx±3.8 × y 8.4..15.0: x 36.2..43.8, 7.6 × 6.6 m at z −160.94");
ok(4.2 - 3.8 > 0.35 && 15.4 - 15.0 > 0.35 && 8.4 - 8.0 > 0.35, "C4a leaves the outer gold frame (cx±4.2 / y 8.0..15.4) visible all round: 0.4 m gold margin on all four sides (the physical frame is never covered)");
ok(58 - 3.0 - 43.8 > 10 && 45.88 - 43.8 > 2 && 48.875 - 2.3 - 43.8 > 2, "C4a clears the big wall clock (58, 12.4, r 3.0) by 11.2 m, the ticket-wall pilaster at x 46.6 (face 45.88) by 2.08 m and the x 48.875 window (face 46.575) by 2.78 m");
// ---- C4b · ring-line map — R29 decision: moved from the buried ticket-hall right frame (76, −160.94,
// which sits behind STAIRS[1]: solid core wall x 67.5..82 / z −160.9..−151.1, invisible even in the
// R28 baseline) to the plain wall bay LEFT of the station front, between the pilasters at x 37.8 / 45.8.
const rm = lm[4] || {};
const bayL = 45.8 - 0.95, bayR = 37.8 + 0.95;           // gold-cap inner faces → 44.85 / 38.75
const shaftL = 45.8 - 0.8, shaftR = 37.8 + 0.8;         // pilaster shaft inner faces → 45.0 / 38.6
const pilasterFrontZ = ZF - 0.06, corniceFrontZ = ZF - 0.05, wallFaceZ = ZF - 0.5;   // −126.06 / −126.05 / −126.50
ok(!!rm.center && rm.center.join(",") === "41.8,13.4,-125.98" && rm.w === 6.0 && rm.h === 5.21 && rm.pxPerM === 126.7 && rm.cell.join(",") === "760,660", "C4b ringMap quad at (41.8, 13.4, −125.98): 6.0 × 5.21 m (760×660 px @ 126.7 px/m — the same 760:660 aspect as the ring-map cell), normal +Z, right +X");
ok(!lm.some((m) => Math.abs(m.center[0] - 76) < 1e-6 && Math.abs(m.center[2] + 160.94) < 1e-6), "the old ticket-hall right-frame position (76, 11.7, −160.94) is retired — no invisible quad is left behind (5 landmarks total)");
ok(!!rm.corners && rm.corners.every((c) => (Math.abs(c[0] - 38.8) < 1e-9 || Math.abs(c[0] - 44.8) < 1e-9) && (Math.abs(c[1] - 10.795) < 1e-9 || Math.abs(c[1] - 16.005) < 1e-9) && Math.abs(c[2] + 125.98) < 1e-9), "C4b corners: x 38.8..44.8, y 10.795..16.005, all on the station-front plane z −125.98");
ok(38.8 - shaftR > 0.15 && shaftL - 44.8 > 0.15 && bayL - 44.8 > 0.04 && 38.8 - bayR > 0.04, "C4b fits inside the left bay between the pilasters at x 37.8 / 45.8: 0.2 m clear of the shafts (38.6 / 45.0) and 0.05 m clear of the gold capitals (caps reach y 16.6, x 38.75 / 44.85) — neither pilaster nor capital is covered");
ok(16.6 - 16.005 > 0.55 && 17.6 - 16.005 > 1.5 && 38.8 - 36.25 > 2 && 46.575 - 44.8 > 1.7 && 58 - 3.0 - 44.8 > 9, "C4b top (16.005) stays below the cornice / capital band (16.6, 0.59 m clear) and the station name board (17.6); the quad clears the west portal (face 36.25) by 2.55 m, the x 48.875 window (face 46.575) by 1.775 m and the clock (disc from 55.0) by 10.2 m");
ok(-125.98 > pilasterFrontZ && -125.98 > corniceFrontZ && -125.98 > wallFaceZ && (-125.98 - pilasterFrontZ) > 0.05 && (-125.98 - pilasterFrontZ) < 0.1, "C4b plane z −125.98 clears the pilaster front (ZF−0.06 = −126.06, 0.08 m) and the cornice front (ZF−0.05 = −126.05, 0.07 m) and sits 0.52 m in front of the recessed bay wall face (ZF−0.50 = −126.50): nothing in the bay can z-fight or poke through it");
ok(rm.normal && rm.normal.join(",") === "0,0,1" && rm.right && rm.right.join(",") === "1,0,0" && rm.center[0] > 22.5 && rm.center[0] < 93.5, "C4b faces +Z like the station name board (viewer on the boulevard at z > −126: right = +X); after the move the ring map is finally in view — view 45 looks straight at it");
ok(!!d && d.lm && d.lm.every((m) => m.normal.length === 3 && m.right.length === 3 && Math.abs(m.normal[0] * m.right[0] + m.normal[2] * m.right[2]) < 1e-9), "all five landmarks are single-faced wall quads: right ⊥ normal (no double-faced flags, no reversed back side)");

ok(!!d && d.uDim === 1, "daytime uDim = 1 (" + (d && d.uDim) + ")");
ok(!!d && d.tri === d.worldTris && d.tri === 2163136, "world geometry untouched (static tris " + (d && d.tri) + ")");
ok(/\[signage\] 66 quads · 132 tris · \d+ ms · 3 atlases 2048²/.test(full.out), "boot log: [signage] 66 quads · 132 tris · N ms · 3 atlases 2048²");
ok(/\[signage\] 66 quads/.test(full.out) && !/\[signage\] failed/.test(full.out), "no signage failure");
ok(notReady.length === 0, "no unexpected warnings / exceptions on full-res page" + (notReady.length ? ": " + notReady.slice(0, 3).join(" | ") : ""));

console.log("== ?no=signage fallback ==");
const off = run("&view=2&no=signage", EXPR);
ok(!!off.data && off.data.has === false, "signage disabled by ?no=signage (window.__cielo.signage === null)");
ok(!/\[signage\] 61 quads/.test(off.out) && !/\[signage\] failed/.test(off.out), "no signage boot line / failure when disabled");
ok(anomalies(off.out).length === 0, "fallback page is clean" + (anomalies(off.out).length ? ": " + anomalies(off.out).slice(0, 3).join(" | ") : ""));
ok(!!full.data && !!off.data && full.data.draws === off.data.draws + 3, "signage costs exactly +3 draw calls (3 atlases): " + (off.data && off.data.draws) + " → " + (full.data && full.data.draws));
ok(!!off.data && off.data.tri === 2163136, "fallback keeps the same world geometry (static tris " + (off.data && off.data.tri) + ")");

console.log("== ?q=low half-res ==");
const low = run("&view=2&q=low", EXPR);
ok(!!low.data && low.data.has === true && low.data.scale === 0.5 && low.data.awA === 1024 && low.data.awB === 1024 && low.data.ahB === 1024 && low.data.awC === 1024 && low.data.ahC === 1024, "low quality uses three 1024² atlases (scale 0.5)");
ok(!!low.data && low.data.quads === N_QUADS && low.data.passes.length === 3 && low.data.tris === N_TRIS && low.data.banners.length === 26 && low.data.avenue.length === 4 && low.data.lm.length === N_LANDMARKS, "low quality still draws all " + N_QUADS + " quads in 3 passes (5 terrace boards + 26 banners + 4 avenue boards + 5 landmarks)");
ok(/\[signage\] 66 quads · 132 tris · \d+ ms · 3 atlases 1024²/.test(low.out), "low-quality boot log reports 3 atlases 1024²");
ok(!!low.data && keysB.every((k) => low.data.pB[k] && low.data.pB[k][3] === 255 && low.data.pB[k][0] + low.data.pB[k][1] + low.data.pB[k][2] > 150) && ["guide", "notice", "tea", "poster", "label"].every((k) => low.data.pA[k] && low.data.pA[k][3] === 255), "low-res atlases A and B are painted too");
ok(!!low.data && dark(low.data.pC.curtain.sky, 260) && bright(low.data.pC.curtain.moon, 520) && bright(low.data.pC.stationName.gold, 380) && dark(low.data.pC.departures0.dark, 230) && bright(low.data.pC.ringMap.ring, 380) && dark(low.data.pC.operaFrieze.dark, 260) && bright(low.data.pC.operaFrieze.gold, 480), "low-res atlas C is painted too: all five cells still show their dark grounds + bright gold/ivory marks at 1024²");
ok(anomalies(low.out).length === 0, "low-quality page is clean" + (anomalies(low.out).length ? ": " + anomalies(low.out).slice(0, 3).join(" | ") : ""));

console.log("== ?touch=1 half-res ==");
const touch = run("&view=2&touch=1", EXPR);
ok(!!touch.data && touch.data.has === true && touch.data.touch === true && touch.data.scale === 0.5 && touch.data.awA === 1024 && touch.data.awB === 1024 && touch.data.awC === 1024 && touch.data.ahC === 1024, "touch devices get three 1024² atlases (scale 0.5)");
ok(!!touch.data && touch.data.quads === N_QUADS && touch.data.passes.length === 3 && touch.data.lm.length === N_LANDMARKS, "touch still draws all " + N_QUADS + " quads in 3 passes (including all five landmarks)");
ok(anomalies(touch.out).length === 0, "touch-mode page is clean" + (anomalies(touch.out).length ? ": " + anomalies(touch.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=dusk ==");
const dusk = run("&view=2&tod=dusk", EXPR);
ok(!!dusk.data && dusk.data.has === true && dusk.data.night > 0.2 && dusk.data.night < 0.3, "dusk look active (night ≈ 0.24, got " + (dusk.data && dusk.data.night) + ")");
ok(!!dusk.data && Math.abs(dusk.data.uDim - 0.9184) < 0.01, "dusk uDim ≈ 0.92 (got " + (dusk.data && dusk.data.uDim) + ")");
ok(!!dusk.data && dusk.data.quads === N_QUADS && dusk.data.passes.length === 3 && dusk.data.awA === ATLAS && dusk.data.awB === ATLAS && dusk.data.awC === ATLAS, "dusk still draws " + N_QUADS + " quads from all three " + ATLAS + "² atlases");
ok(anomalies(dusk.out).length === 0, "dusk page is clean" + (anomalies(dusk.out).length ? ": " + anomalies(dusk.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=night ==");
const night = run("&view=2&tod=night", EXPR);
ok(!!night.data && night.data.has === true && night.data.night > 0.95, "night look active (night ≈ 1.0, got " + (night.data && night.data.night) + ")");
ok(!!night.data && Math.abs(night.data.uDim - 0.66) < 0.01, "night uDim ≈ 0.66 — banners and boards dim so they do not read as lightboxes (got " + (night.data && night.data.uDim) + ")");
ok(!!night.data && night.data.quads === N_QUADS && night.data.passes.length === 3 && night.data.awA === ATLAS && night.data.awB === ATLAS && night.data.awC === ATLAS, "night still draws " + N_QUADS + " quads from all three " + ATLAS + "² atlases");
ok(anomalies(night.out).length === 0, "night page is clean" + (anomalies(night.out).length ? ": " + anomalies(night.out).slice(0, 3).join(" | ") : ""));

console.log("== view 57 · 歌剧院舞台 (stage-view smoke) ==");
const stage = run("&view=57", EXPR);
ok(!!stage.data && stage.data.has === true && stage.data.ready && stage.data.view === 57, "stage view (view 57 歌剧院舞台) boots with signage present");
ok(!!stage.data && stage.data.quads === N_QUADS && stage.data.tris === N_TRIS && stage.data.passes.length === 3 && stage.data.lm.length === N_LANDMARKS, "stage view still draws 66 quads / 132 tris in 3 passes (the R29 paintings live in pass C)");
ok(!!stage.data && stage.data.uDim === 1 && stage.data.tri === 2163136 && Math.abs(stage.data.lm[0].center[0] - 124.0) < 1e-9 && Math.abs(stage.data.lm[0].y1 - 24.0) < 1e-9, "stage view: daytime uDim 1, world geometry untouched (2,163,136 tris), curtain quad x 124.00 × y 3.6..24.0");
ok(anomalies(stage.out).length === 0, "stage-view page is clean" + (anomalies(stage.out).length ? ": " + anomalies(stage.out).slice(0, 3).join(" | ") : ""));

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ", port " + PORT + ")");
process.exit(fail ? 1 : 0);

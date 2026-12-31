// CIELO Canvas 2D signage check (R27 · B2 → R28 · 大道长街). Needs local Chrome; drives the page
// through 01-source/cielo/tools/shot.mjs over an independent CDP port (default 9341, so it never
// collides with ASTRA's signage-check on 9333).
//   node tools/signage-check.mjs [--file=CIELO.html] [--gpu=default] [--port=9341]
// Asserts: 2 atlases / 2 passes / 61 quads / 122 tris (5 terrace boards + 26 double-faced lamp
// banners = 52 faces + 4 promenade boards); atlas A unchanged (5 terrace cells, transparent
// cutout); atlas B painted (5 flags + 4 boards, transparent cutout, exact shelf layout);
// banner placement against city.js geometry (lamp list, arm/post clearance, tree crowns, y range,
// double-face z offset and right-handed UV order); promenade board clearances (road edge,
// balustrade, plaza apron, topiary, benches, planters, lamps, trees) and facing; ?no=signage
// fallback (+2 draw calls), half-res atlases at ?q=low / ?touch=1, day/dusk/night dimming, and no
// signage-related warnings/exceptions.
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
const N_QUADS = 61, N_TRIS = 122, N_FLAGS = 52, N_BOARDS = 4, N_TERRACE = 5, ATLAS = 2048;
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
const EXPR = "(()=>{const s=window.__cielo.signage;const A=s?s.atlases.A:null;const B=s?s.atlases.B:null;const gA=A?A.getContext('2d'):null;const gB=B?B.getContext('2d'):null;const kA=A?A.width/2048:1;const px=(g,x,y,k)=>{const d=g.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;return [d[0],d[1],d[2],d[3]];};const cell=(g,reg,k)=>px(g,reg[0]+reg[2]/2,reg[1]+reg[3]/2,k);const RA=s?s.regions:{};const RB=s?s.regionsB:{};const pA={};const pB={};const cB={};const fB={};const aB={};if(gA){for(const k in RA)pA[k]=cell(gA,RA[k],kA);}if(gB){for(const k in RB){const r=RB[k];pB[k]=cell(gB,r,kA);cB[k]=[px(gB,r[0]+2,r[1]+2,kA)[3],px(gB,r[0]+r[2]-3,r[1]+2,kA)[3],px(gB,r[0]+2,r[1]+r[3]-3,kA)[3],px(gB,r[0]+r[2]-3,r[1]+r[3]-3,kA)[3]];}for(const k of ['flag-opera','flag-ring','flag-bloom','flag-star','flag-market']){const r=RB[k];fB[k]={strap:px(gB,r[0]+86,r[1]+18,kA),gap:px(gB,r[0]+160,r[1]+6,kA),kicker:px(gB,r[0]+160,r[1]+96,kA),mid:px(gB,r[0]+160,r[1]+340,kA),hem:px(gB,r[0]+80,r[1]+r[3]-40,kA)};}for(const k of ['board-guide','board-ring','board-opera','board-market']){const r=RB[k];aB[k]={paper:px(gB,r[0]+r[2]/2,r[1]+420,kA),head:px(gB,r[0]+r[2]/2,r[1]+40,kA),foot:px(gB,r[0]+r[2]/2,r[1]+636,kA)};}}const P=s?s.passes:[];return {has:!!s,passes:P.map(p=>({name:p.name,tex:!!p.tex,quads:p.quads,tris:p.tris})),pnames:P.map(p=>p.name).join(','),sameTex:!!(P.length===2&&P[0].tex===P[1].tex),sameCanvas:!!(A&&A===B),quads:s?s.quads:0,tris:s?s.tris:0,scale:s?s.scale:0,aw:s?s.atlasWidth:0,awA:A?A.width:0,ahA:A?A.height:0,awB:B?B.width:0,ahB:B?B.height:0,bgA:gA?px(gA,3,3,kA):null,bgB:gB?px(gB,3,3,kA):null,keysA:Object.keys(RA).join(','),keysB:Object.keys(RB).join(','),regA:RA,regB:RB,pA,pB,cB,fB,aB,boards:s?s.boards:null,banners:s?s.banners:null,avenue:s?s.avenueBoards:null,lampZ:s?s.lampZ:null,uDim:s?+Number(s.uDim).toFixed(4):null,night:+window.__cielo.daynight.night.toFixed(3),quality:window.__cielo.quality(),touch:!!window.__cielo.isTouch,ready:!!window.__cielo.ready,view:window.__cielo.cam.viewIndex,draws:window.__cielo.perf.drawCalls,tri:window.__cielo.perf.tris,worldTris:window.__cielo.world.tris};})()";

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

console.log("== full-res avenue (default, view 2 大道长街) ==");
const full = run("&view=2", EXPR);
const d = full.data;
const notReady = anomalies(full.out);
ok(!!d && d.has, "signage object present on window.__cielo.signage");
ok(!!d && d.ready && d.view === 2, "page ready at view 2 (大道长街)");
ok(!!d && d.passes.length === 2 && d.pnames === "cielo-terrace,cielo-avenue", "2 passes: cielo-terrace + cielo-avenue (got " + (d && d.pnames) + ")");
ok(!!d && d.passes[0].quads === 5 && d.passes[0].tris === 10 && d.passes[1].quads === 56 && d.passes[1].tris === 112, "pass A = 5 quads / 10 tris · pass B = 56 quads / 112 tris (got " + (d ? d.passes.map((p) => p.quads + "/" + p.tris).join(" · ") : "?") + ")");
ok(!!d && d.quads === N_QUADS && d.tris === N_TRIS, N_QUADS + " quads · " + N_TRIS + " tris in total (got " + (d ? d.quads + "/" + d.tris : "?") + ")");
ok(!!d && d.passes.every((p) => p.tex) && !d.sameTex, "each pass owns its own uploaded texture");
ok(!!d && d.scale === 1 && d.aw === ATLAS && d.awA === ATLAS && d.awB === ATLAS && d.ahA === ATLAS && d.ahB === ATLAS, "full-res: 2 atlases of " + ATLAS + "² on desktop");
ok(!!d && !d.sameCanvas, "atlas A and atlas B are two distinct canvases");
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

ok(!!d && d.uDim === 1, "daytime uDim = 1 (" + (d && d.uDim) + ")");
ok(!!d && d.tri === d.worldTris && d.tri === 2163136, "world geometry untouched (static tris " + (d && d.tri) + ")");
ok(/\[signage\] 61 quads · 122 tris · \d+ ms · 2 atlases 2048²/.test(full.out), "boot log: [signage] 61 quads · 122 tris · N ms · 2 atlases 2048²");
ok(/\[signage\] 61 quads/.test(full.out) && !/\[signage\] failed/.test(full.out), "no signage failure");
ok(notReady.length === 0, "no unexpected warnings / exceptions on full-res page" + (notReady.length ? ": " + notReady.slice(0, 3).join(" | ") : ""));

console.log("== ?no=signage fallback ==");
const off = run("&view=2&no=signage", EXPR);
ok(!!off.data && off.data.has === false, "signage disabled by ?no=signage (window.__cielo.signage === null)");
ok(!/\[signage\] 61 quads/.test(off.out) && !/\[signage\] failed/.test(off.out), "no signage boot line / failure when disabled");
ok(anomalies(off.out).length === 0, "fallback page is clean" + (anomalies(off.out).length ? ": " + anomalies(off.out).slice(0, 3).join(" | ") : ""));
ok(!!full.data && !!off.data && full.data.draws === off.data.draws + 2, "signage costs exactly +2 draw calls (2 atlases): " + (off.data && off.data.draws) + " → " + (full.data && full.data.draws));
ok(!!off.data && off.data.tri === 2163136, "fallback keeps the same world geometry (static tris " + (off.data && off.data.tri) + ")");

console.log("== ?q=low half-res ==");
const low = run("&view=2&q=low", EXPR);
ok(!!low.data && low.data.has === true && low.data.scale === 0.5 && low.data.awA === 1024 && low.data.awB === 1024 && low.data.ahB === 1024, "low quality uses two 1024² atlases (scale 0.5)");
ok(!!low.data && low.data.quads === N_QUADS && low.data.passes.length === 2 && low.data.tris === N_TRIS && low.data.banners.length === 26 && low.data.avenue.length === 4, "low quality still draws all " + N_QUADS + " quads (26 banners + 4 avenue boards + 5 terrace boards)");
ok(/\[signage\] 61 quads · 122 tris · \d+ ms · 2 atlases 1024²/.test(low.out), "low-quality boot log reports 2 atlases 1024²");
ok(!!low.data && keysB.every((k) => low.data.pB[k] && low.data.pB[k][3] === 255 && low.data.pB[k][0] + low.data.pB[k][1] + low.data.pB[k][2] > 150) && ["guide", "notice", "tea", "poster", "label"].every((k) => low.data.pA[k] && low.data.pA[k][3] === 255), "low-res atlases A and B are painted too");
ok(anomalies(low.out).length === 0, "low-quality page is clean" + (anomalies(low.out).length ? ": " + anomalies(low.out).slice(0, 3).join(" | ") : ""));

console.log("== ?touch=1 half-res ==");
const touch = run("&view=2&touch=1", EXPR);
ok(!!touch.data && touch.data.has === true && touch.data.touch === true && touch.data.scale === 0.5 && touch.data.awA === 1024 && touch.data.awB === 1024, "touch devices get two 1024² atlases (scale 0.5)");
ok(!!touch.data && touch.data.quads === N_QUADS && touch.data.passes.length === 2, "touch still draws all " + N_QUADS + " quads in 2 passes");
ok(anomalies(touch.out).length === 0, "touch-mode page is clean" + (anomalies(touch.out).length ? ": " + anomalies(touch.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=dusk ==");
const dusk = run("&view=2&tod=dusk", EXPR);
ok(!!dusk.data && dusk.data.has === true && dusk.data.night > 0.2 && dusk.data.night < 0.3, "dusk look active (night ≈ 0.24, got " + (dusk.data && dusk.data.night) + ")");
ok(!!dusk.data && Math.abs(dusk.data.uDim - 0.9184) < 0.01, "dusk uDim ≈ 0.92 (got " + (dusk.data && dusk.data.uDim) + ")");
ok(!!dusk.data && dusk.data.quads === N_QUADS && dusk.data.passes.length === 2 && dusk.data.awA === ATLAS && dusk.data.awB === ATLAS, "dusk still draws " + N_QUADS + " quads from both " + ATLAS + "² atlases");
ok(anomalies(dusk.out).length === 0, "dusk page is clean" + (anomalies(dusk.out).length ? ": " + anomalies(dusk.out).slice(0, 3).join(" | ") : ""));

console.log("== ?tod=night ==");
const night = run("&view=2&tod=night", EXPR);
ok(!!night.data && night.data.has === true && night.data.night > 0.95, "night look active (night ≈ 1.0, got " + (night.data && night.data.night) + ")");
ok(!!night.data && Math.abs(night.data.uDim - 0.66) < 0.01, "night uDim ≈ 0.66 — banners and boards dim so they do not read as lightboxes (got " + (night.data && night.data.uDim) + ")");
ok(!!night.data && night.data.quads === N_QUADS && night.data.passes.length === 2 && night.data.awA === ATLAS && night.data.awB === ATLAS, "night still draws " + N_QUADS + " quads from both atlases");
ok(anomalies(night.out).length === 0, "night page is clean" + (anomalies(night.out).length ? ": " + anomalies(night.out).slice(0, 3).join(" | ") : ""));

console.log("\n" + pass + " PASS / " + fail + " FAIL · signage-check (" + FILE + ", port " + PORT + ")");
process.exit(fail ? 1 : 0);

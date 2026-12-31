// ============================================================================
// ring-interior.js — ASTRA · ROUND 21 · 环带内部 / THE RING INTERIOR
// OWNER: agent "ring-interior".  Contract: ring-interior-plan.js (RP) + palette.js C.
//
// WHAT THIS FILE BUILDS
//   环带（空心管）里两座可飞入的站厅，贴着 270° 对接港隧道两侧的切面（A0 / A1）：
//     · ringHall   环带主厅：45 m 净高的大厅，两层夹层看台、两排黄铜柱、店铺立面、
//                  吊灯、长椅、花池、横幅；朝 hub 的内墙是一整排发光内窗。
//     · ringStreet 环带内街：同尺寸骨架，做成货运内街（货箱、龙门吊、卷帘货门、
//                  市集摊位、月台线）。
//   每座厅在隧道侧墙上有一个 12 m × 10 m 的真门洞（门洞本身在 station-ring.js 的
//   切面墙上开，洞的尺寸从 ring-interior-plan 读）。门洞下沿 = 厅地面 = 隧道装卸
//   月台顶面 y=-19.2，从月台能直接走进来。
//
// FRAME: 世界坐标直接建模（与 station-ring.js 一致）：P(a,r,y)=(cos a·r, y, sin a·r)。
//   厅内用 t/r/y：t=0 是门洞端，t=1 是远端（见 plan）。所有面都显式给"朝房间内"的
//   法线（引擎不开背面剔除，法线错了就是黑面）。
// DETERMINISM: own mulberry32(0x57A12101); 不用 Math.random / Date。
// 预算：本模块 ≤150k tri；点光 ≤8；静态 billboard ≤24。
// ============================================================================
import { box, cylinder, sphere, lathe, bar3, m4, mulc, mixc, rgb, mulberry32, TAU } from './engine.js';
import { C } from './palette.js';
import { RP, hallAngle, hallPoint, backAngle, doorRect } from './ring-interior-plan.js';

const PI = Math.PI;
const SEED = 0x57A12101;   // 本模块自己的种子（不碰共享 rng）
const RAD = (a) => [Math.cos(a), 0, Math.sin(a)];
const TNG = (a) => [-Math.sin(a), 0, Math.cos(a)];
const P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// ---------------------------------------------------------------- 色板（就地取 palette，不新造风格）
const CL = {
  floorA: mixc(C.ivoryDark, C.marble, 0.55),
  floorB: mixc(C.ivoryShade, C.panel, 0.40),
  floorIn: mixc(C.panelDark, C.marble, 0.30),
  carpet: mixc(rgb('#12303a'), C.cyanGlow, 0.10),
  wain: mixc(C.ivoryDark, C.panel, 0.42),
  wall: mixc(C.ivoryShade, C.panel, 0.38),
  wallD: mixc(C.ivoryDark, C.panel, 0.48),
  cornice: mixc(C.ivory, C.ivoryShade, 0.45),
  brass: C.brass,
  brassHi: C.brassHi,
  brassD: C.brassDark,
  beam: mixc(C.brassDark, C.ivoryShade, 0.34),
  steel: C.steel,
  steelD: C.panelDeep,
  recess: C.panelDark,
  warm: C.warmGlow,
  warmD: mulc(C.warmGlow, 0.72),
  cyan: C.cyanGlow,
  cyanD: mulc(C.cyanGlow, 0.78),
  hatch: rgb('#7b8294'),
  tank: rgb('#c9cdd6'),
  warn: rgb('#ff5a4a'),
  market: rgb('#c88a4a'),
  velvet: rgb('#5a1f2c'),
  deck: mixc(C.panel, C.steelDark, 0.45),
};
const M = {
  floor: [0.035, 0.22],
  carpet: [0.05, 0.10],
  wall: [0.025, 0.30],
  wallD: [0.03, 0.22],
  wain: [0.04, 0.24],
  cornice: [0.03, 0.34],
  brass: [0.06, 0.86],
  brassHi: [0.08, 0.92],
  brassD: [0.05, 0.62],
  beam: [0.025, 0.26],
  steel: [0.03, 0.30],
  steelD: [0.03, 0.18],
  recess: [0.045, 0.12],
  glow: [0.88, 0.20],       // 灯罩 / 招牌（可 bloom）
  glowSoft: [0.46, 0.16],   // 窗内暖光（压暗一档，免得整面墙发白）
  panelGlow: [0.60, 0.20],  // 天花采光板 / 檐口灯带
  win: [0.50, 0.55],        // 拱窗玻璃
  deck: [0.03, 0.30],
  hatch: [0.03, 0.24],
  market: [0.05, 0.20],
  velvet: [0.06, 0.10],
  warn: [0.88, 0.06],
};

// ---------------------------------------------------------------- 基础面元
// 环向曲面：半径 r，从 (a0,y0) 扫到 (a1,y1)，法线 (nr,ny)（nr 是径向分量）
function surf(b, a0, a1, r0, y0, r1, y1, col, mat, nr, ny) {
  const p00 = P(a0, r0, y0), p10 = P(a1, r0, y0), p11 = P(a1, r1, y1), p01 = P(a0, r1, y1);
  if (nr === 0) {
    const N = [0, ny, 0];
    b.quad(p00, p10, p11, p01, col, mat, N);
    return;
  }
  const n00 = [Math.cos(a0) * nr, ny, Math.sin(a0) * nr];
  const n10 = [Math.cos(a1) * nr, ny, Math.sin(a1) * nr];
  b.tri(p00, p10, p11, col, mat, n00, n10, n10);
  b.tri(p00, p11, p01, col, mat, n00, n10, n00);
}
// 竖直环壁：半径 r，y0..y1，法线径向 nr（+1 朝外 / −1 朝内）
function revWall(b, a0, a1, r, y0, y1, col, mat, nr) { surf(b, a0, a1, r, y0, r, y1, col, mat, nr, 0); }
// 水平环带：r0..r1，a0..a1，高度 y，法线 ny
function annulus(b, a0, a1, r0, r1, y, col, mat, ny) {
  b.quad(P(a0, r0, y), P(a1, r0, y), P(a1, r1, y), P(a0, r1, y), col, mat, [0, ny, 0]);
}
function sweep(a0, a1, n, fn) {
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    fn(a0 + (a1 - a0) * t0, a0 + (a1 - a0) * t1, i);
  }
}
// 局部盒/柱：局部 +X = 径向朝外、+Z = 环向（角度增大）、+Y = 上。
function at(b, a, r, y) {
  b.push(m4.mul(m4.translate([Math.cos(a) * r, y, Math.sin(a) * r]), m4.rotY(-a)));
}
// 平直径向墙（法线朝 dir·切向），r0..r1 × y0..y1；hole 存在时拆成 4 块
function radialFace(b, a, r0, r1, y0, y1, col, mat, dir, hole) {
  const N = mulc(TNG(a), dir);
  const q = (ra, rb, ya, yb, c, m2) => {
    if (rb - ra < 1e-4 || yb - ya < 1e-4) return;
    b.quad(P(a, ra, ya), P(a, rb, ya), P(a, rb, yb), P(a, ra, yb), c, m2 || mat, N);
  };
  if (!hole) { q(r0, r1, y0, y1, col); return; }
  q(r0, r1, y0, hole.y0, col);
  q(r0, r1, hole.y1, y1, col);
  q(r0, hole.r0, hole.y0, hole.y1, col);
  q(hole.r1, r1, hole.y0, hole.y1, col);
}
// 门洞内壁（墙厚揭示）：从角度 a（厅侧）到 a2（隧道侧/切面）
function doorReveal(b, a, a2, hole, col, mat) {
  for (const [rr, sg] of [[hole.r0, -1], [hole.r1, 1]]) {
    const N = [Math.cos(a) * sg, 0, Math.sin(a) * sg];
    b.quad(P(a, rr, hole.y0), P(a2, rr, hole.y0), P(a2, rr, hole.y1), P(a, rr, hole.y1), col, mat, N);
  }
  b.quad(P(a, hole.r0, hole.y1), P(a, hole.r1, hole.y1), P(a2, hole.r1, hole.y1), P(a2, hole.r0, hole.y1), col, mat, [0, -1, 0]);
  b.quad(P(a, hole.r0, hole.y0), P(a, hole.r1, hole.y0), P(a2, hole.r1, hole.y0), P(a2, hole.r0, hole.y0), mulc(col, 1.12), mat, [0, 1, 0]);
}
// 门洞贴脸：在平面 a 上（面向 tdir），贴脸带在洞外沿（不侵入洞）
function doorTrim(b, a, hole, tdir, bandW, col, mat) {
  const N = mulc(TNG(a), tdir);
  const q = (r0, r1, y0, y1) => {
    if (r1 - r0 < 1e-4 || y1 - y0 < 1e-4) return;
    b.quad(P(a, r0, y0), P(a, r1, y0), P(a, r1, y1), P(a, r0, y1), col, mat, N);
  };
  q(hole.r0 - bandW, hole.r0, hole.y0, hole.y1 + bandW);      // 左竖
  q(hole.r1, hole.r1 + bandW, hole.y0, hole.y1 + bandW);      // 右竖
  q(hole.r0 - bandW, hole.r1 + bandW, hole.y1, hole.y1 + bandW); // 上横
  q(hole.r0 - bandW, hole.r1 + bandW, hole.y0 - bandW, hole.y0); // 下横
}

// ---------------------------------------------------------------- 1. 地面
function buildFloor(b, h) {
  const yF = h.H.yFloor, H = h.H;
  const nT = 60;
  const freight = h.variant === 'freight';
  // 主厅：大理石 + 中央地毯；内街：深色钢板月台 + 导流线（货运不铺地毯）
  const bands = freight ? [
    [H.rIn, 574.0, CL.floorIn],
    [574.0, 598.0, CL.deck],
    [598.0, 618.0, mulc(CL.deck, 1.16)],
    [618.0, H.rOut, CL.deck],
  ] : [
    [H.rIn, 570.5, CL.floorIn],
    [570.5, 596.0, CL.floorA],
    [596.0, 616.0, CL.carpet],
    [616.0, H.rOut, CL.floorB],
  ];
  sweep(h.a0, h.a1, nT, (a0, a1, i) => {
    for (let k = 0; k < bands.length; k++) {
      const [r0, r1, c0] = bands[k];
      let c = c0;
      if (k === 0 || k === 3) c = mulc(c0, 0.93 + 0.07 * ((i + k) % 2));
      else if (k === 2) c = mulc(c0, 0.96 + 0.04 * (i % 2));
      else c = mulc(c0, 0.955 + 0.045 * ((i * 2 + k) % 2));
      b.quad(P(a0, r0, yF), P(a1, r0, yF), P(a1, r1, yF), P(a0, r1, yF), c,
        (k === 2 && !freight) ? M.carpet : (freight && k > 0 ? M.deck : M.floor), [0, 1, 0]);
    }
  });
  // 黄铜镶边：沿环向三条 + 中央地毯双线
  for (const rr of [570.5, 596.0, 616.0]) {
    sweep(h.a0, h.a1, nT, (a0, a1) => revWall(b, a0, a1, rr, yF, yF + 0.05, CL.brassD, M.brassD, 1));
  }
  if (!freight) {
    for (const rr of [596.0, 616.0]) {
      sweep(h.a0, h.a1, 2, (a0, a1) => revWall(b, a0, a1, rr - 0.24, yF, yF + 0.08, CL.brass, M.brass, 1));
    }
  } else {
    // 货运月台：钢板分缝 + 两侧危险色边线
    for (let i = 1; i < 12; i++) {
      const a = hallAngle(h, i / 12), dA = 0.14 / 600;
      b.quad(P(a - dA, 574, yF + 0.014), P(a + dA, 574, yF + 0.014),
        P(a + dA, H.rOut - 1, yF + 0.014), P(a - dA, H.rOut - 1, yF + 0.014), mulc(CL.deck, 0.72), M.deck, [0, 1, 0]);
    }
    for (const [rr, col] of [[575.0, CL.warn], [641.0, CL.warn]]) {
      sweep(h.a0, h.a1, 36, (a0, a1) => revWall(b, a0, a1, rr, yF, yF + 0.05, col, M.warn, 0));
    }
  }
  // 横向分格细线
  for (let i = 1; i < 10; i++) {
    const a = hallAngle(h, i / 10), dA = 0.09 / 600;
    for (const [r0, r1] of [[570.5, 596], [596, 616], [616, H.rOut - 1]]) {
      b.quad(P(a - dA, r0, yF + 0.012), P(a + dA, r0, yF + 0.012),
        P(a + dA, r1, yF + 0.012), P(a - dA, r1, yF + 0.012), CL.brass, M.brass, [0, 1, 0]);
    }
  }
  // 地板底板（外侧实体感）
  sweep(h.a0, h.a1, 24, (a0, a1) => annulus(b, a0, a1, H.rIn, H.rOut, yF - H.slabT, mulc(CL.floorB, 0.55), M.steelD, -1));
  // 地板端面（门洞端）
  revWall(b, h.a0, h.a0 + (h.a1 - h.a0) * 1e-5, H.rIn, yF - H.slabT, yF, CL.brassD, M.brassD, -1);
  // 门洞门槛黄铜踏面
  const dr = doorRect();
  const aD = hallAngle(h, 0.006), dAt = 0.12 / 600;
  b.quad(P(aD - dAt, dr.r0, yF + 0.015), P(aD + dAt, dr.r0, yF + 0.015),
    P(aD + dAt, dr.r1, yF + 0.015), P(aD - dAt, dr.r1, yF + 0.015), CL.brassHi, M.brassHi, [0, 1, 0]);
}

// ---------------------------------------------------------------- 2. 天花
function buildCeiling(b, h) {
  const yC = h.H.yCeil, H = h.H;
  const nT = 48;
  // 顶板（法线朝下）
  sweep(h.a0, h.a1, nT, (a0, a1, i) => {
    for (const [r0, r1] of [[H.rIn, 586], [586, 622], [622, H.rOut]]) {
      b.quad(P(a0, r0, yC), P(a1, r0, yC), P(a1, r1, yC), P(a0, r1, yC),
        mulc(CL.wallD, 0.86 + 0.05 * ((i + (r0 > 600 ? 1 : 0)) % 2)), M.beam, [0, -1, 0]);
    }
  });
  // 7 根径向主梁
  for (let k = 1; k <= 7; k++) {
    const a = hallAngle(h, k / 8);
    at(b, a, (H.rIn + H.rOut) / 2, yC - 0.4);
    box(b, H.rOut - H.rIn - 2.0, 0.8, 1.15, CL.beam, M.beam, { bottomCol: CL.brassD });
    b.pop();
  }
  // 3 条环向次梁（凸出 0.75 m）
  for (const rr of [580, 601, 622]) {
    sweep(h.a0, h.a1, 24, (a0, a1) => {
      annulus(b, a0, a1, rr - 0.55, rr + 0.55, yC - 0.78, CL.beam, M.beam, -1);
      revWall(b, a0, a1, rr - 0.55, yC - 0.78, yC, mulc(CL.wallD, 0.9), M.beam, -1);
      revWall(b, a0, a1, rr + 0.55, yC - 0.78, yC, mulc(CL.wallD, 0.9), M.beam, 1);
      revWall(b, a0, a1, rr - 0.55, yC - 0.78, yC - 0.70, CL.brassD, M.brassD, 1);
    });
  }
  // 中央采光带：暖光面板成列
  sweep(h.a0, h.a1, 36, (a0, a1, i) => {
    if (i % 2) return;
    annulus(b, a0, a1, 596.2, 615.8, yC - 0.02, i % 4 ? CL.warmD : CL.warm, M.panelGlow, -1);
  });
  // 沿内/外墙顶部的暖光檐口灯带
  for (const [rr, nr] of [[H.rIn + 0.55, 1], [H.rOut - 0.55, -1]]) {
    sweep(h.a0, h.a1, 36, (a0, a1) => revWall(b, a0, a1, rr, yC - 1.35, yC - 1.05, CL.warm, M.panelGlow, nr));
  }
  // 收边线脚
  for (const rr of [H.rIn + 0.4, H.rOut - 0.4]) {
    sweep(h.a0, h.a1, 24, (a0, a1) => {
      annulus(b, a0, a1, rr - 0.4, rr + 0.4, yC - 1.5, CL.cornice, M.cornice, -1);
      revWall(b, a0, a1, rr + (rr < 600 ? 0.4 : -0.4), yC - 1.5, yC - 1.1, CL.brass, M.brass, rr < 600 ? 1 : -1);
    });
  }
}

// ---------------------------------------------------------------- 拱形灯窗（画在半径 r 的竖面上，法线朝 dir=+1 径向朝外/−1 朝内）
function archWindow(b, a, r, dir, hw, y0, y1, rise, col, mat, seg) {
  const dA = hw / r;
  const spring = y1 - rise;
  const N = [Math.cos(a) * dir, 0, Math.sin(a) * dir];
  // 玻璃矩形 + 拱顶扇面
  b.quad(P(a - dA, r, y0), P(a + dA, r, y0), P(a + dA, r, spring), P(a - dA, r, spring), col, mat, N);
  for (let i = 0; i < seg; i++) {
    const t0 = (PI * i) / seg, t1 = (PI * (i + 1)) / seg;
    const pa = P(a + dA * Math.cos(t0), r, spring + rise * Math.sin(t0));
    const pb = P(a + dA * Math.cos(t1), r, spring + rise * Math.sin(t1));
    b.tri(P(a, r, spring), pa, pb, col, mat, N, N, N);
  }
  // 窗棂：1 根竖挺 + 1 根横梃（否则拱窗就是一块发光板）
  {
    const rm = r - dir * 0.03;
    const mw = 0.10 / r;
    b.quad(P(a - mw, rm, y0 + 0.4), P(a + mw, rm, y0 + 0.4), P(a + mw, rm, spring), P(a - mw, rm, spring), CL.brass, M.brass, N);
    const ty = y0 + (spring - y0) * 0.60;
    b.quad(P(a - dA, rm, ty), P(a + dA, rm, ty), P(a + dA, rm, ty + 0.20), P(a - dA, rm, ty + 0.20), CL.brass, M.brass, N);
    b.tri(P(a, rm, spring), P(a - dA, rm, spring + rise * 0.32), P(a, rm, spring + rise * 0.72), CL.brass, M.brass, N, N, N);
    b.tri(P(a, rm, spring), P(a, rm, spring + rise * 0.72), P(a + dA, rm, spring + rise * 0.32), CL.brass, M.brass, N, N, N);
  }
  // 黄铜窗框：两条竖边 + 窗台 + 拱环
  for (const s of [-1, 1]) {
    const aa = a + s * dA;
    b.quad(P(aa, r - dir * 0.02, y0), P(aa, r - dir * 0.02, spring),
      P(aa, r - dir * 0.16, spring), P(aa, r - dir * 0.16, y0), CL.brass, M.brass,
      mulc(TNG(aa), s));
  }
  b.quad(P(a - dA - 0.2 / r, r - dir * 0.18, y0 - 0.28), P(a + dA + 0.2 / r, r - dir * 0.18, y0 - 0.28),
    P(a + dA + 0.2 / r, r - dir * 0.02, y0), P(a - dA - 0.2 / r, r - dir * 0.02, y0), CL.cornice, M.cornice, [0, 1, 0]);
  for (let i = 0; i < seg; i++) {
    const t0 = (PI * i) / seg, t1 = (PI * (i + 1)) / seg;
    const R = hw + 0.22;
    const pa = P(a + (R / r) * Math.cos(t0), r - dir * 0.06, spring + ((rise * R) / hw) * Math.sin(t0));
    const pb = P(a + (R / r) * Math.cos(t1), r - dir * 0.06, spring + ((rise * R) / hw) * Math.sin(t1));
    b.tri(P(a, r - dir * 0.06, spring), pa, pb, CL.brass, M.brass, N, N, N);
  }
}

// 黄铜栏杆（沿环向，半径 r，基高 y）；cut = {a0,a1} 时该角度段不装栏杆（观景口前留通道）
function balustrade(b, h, r, y, height, cut) {
  const n = 40;
  sweep(h.a0, h.a1, n, (a0, a1, i) => {
    const am = (a0 + a1) / 2;
    if (cut && am > cut.a0 && am < cut.a1) return;
    revWall(b, a0, a1, r, y + height - 0.12, y + height, CL.brassHi, M.brassHi, 1);
    revWall(b, a0, a1, r, y + height * 0.55, y + height * 0.62, CL.brassD, M.brassD, 1);
    if (i % 2) return;
    at(b, am, r, y + height * 0.5);
    box(b, 0.14, height * 0.9, 0.14, CL.brass, M.brass);
    b.pop();
  });
}

// 直跑楼梯：沿环向爬升；顶部接一块 landing 板到看台边
function buildStairs(b, h, t0, r, y0, y1, steps, colStep, colTrim) {
  const rise = (y1 - y0) / steps;
  const runArc = 11.0;
  const a0 = hallAngle(h, t0);
  const dir = Math.sign(h.a1 - h.a0) || 1;
  const dA = (runArc / r) * dir;
  for (let i = 0; i < steps; i++) {
    const a = a0 + dA * ((i + 0.5) / steps);
    const yc = y0 + rise * (i + 1) - rise / 2;
    at(b, a, r, yc);
    box(b, 3.6, rise, (runArc / steps) + 0.08, i % 2 ? colStep : mulc(colStep, 1.05), M.floor);
    b.pop();
  }
  // 顶部 landing（接到看台外沿）
  const aTop = a0 + dA;
  const rO = h.H.rIn + h.H.mezzD;
  annulus(b, Math.min(aTop, aTop + dir * 0.006), Math.max(aTop, aTop + dir * 0.006), rO - 0.2, r + 1.9, y1, CL.floorB, M.floor, 1);
  // 两侧扶手
  for (const s of [-1, 1]) {
    const rr = r + s * 1.9;
    bar3(b, P(a0, rr, y0 + 0.9), P(aTop, rr, y1 + 0.9), 0.16, 0.16, colTrim, M.brass);
  }
}

// 径向平面上的圆盘（钟盘等）
function discRadial(b, a, rc, yc, R, col, mat, dir, seg = 16) {
  const N = mulc(TNG(a), dir);
  for (let i = 0; i < seg; i++) {
    const t0 = (TAU * i) / seg, t1 = (TAU * (i + 1)) / seg;
    b.tri(P(a, rc, yc), P(a, rc + R * Math.cos(t0), yc + R * Math.sin(t0)),
      P(a, rc + R * Math.cos(t1), yc + R * Math.sin(t1)), col, mat, N, N, N);
  }
}

// ---------------------------------------------------------------- 3. 内墙（朝 hub）+ 内窗 + 夹层看台
function buildInnerWall(b, h) {
  const H = h.H;
  const { rIn, yFloor: yF, yCeil: yC } = H;
  const nT = 48;
  // Round 23：环心观景口——内墙要在 y 4..17.2、宽 22 m 的区间上开洞。
  const LK = h.rp.LOOK;
  const look = { a: h.lookA, ha: h.lookHalf, y0: LK.y0, y1: LK.y1, rM: LK.rMouth, rB: LK.rBack, rW: LK.rWall };
  const cA = look.a - look.ha, cB = look.a + look.ha;
  const lo = Math.min(h.a0, h.a1), hi = Math.max(h.a0, h.a1), dirA = Math.sign(h.a1 - h.a0) || 1;
  const inLook = (a) => a > cA - 1e-9 && a < cB + 1e-9;
  const zones = [
    [yF, -17.6, CL.wain, M.wain],
    [-17.6, 2.2, CL.wall, M.wall],
    [2.2, 22.6, CL.wall, M.wall],
    [22.6, yC, CL.cornice, M.cornice],
  ];
  // 房间在 r > rIn 一侧 → 法线 +1；跨越洞口的层要按三段建（洞两侧 + 洞上方）
  for (const [y0, y1, c, m2] of zones) {
    if (y0 <= look.y0 && y1 >= look.y1 && y1 - y0 > 1) {
      const span = (s0, s1, ya, yb) => {
        if (s1 - s0 < 1e-6 || yb - ya < 1e-4) return;
        const n = Math.max(1, Math.round(nT * (s1 - s0) / (hi - lo)));
        const b0 = dirA > 0 ? s0 : s1, b1 = dirA > 0 ? s1 : s0;
        sweep(b0, b1, n, (x0, x1) => revWall(b, x0, x1, rIn, ya, yb, c, m2, 1));
      };
      for (const [s0, s1] of [[lo, cA], [cA, cB], [cB, hi]]) {
        if (s0 >= cA - 1e-9 && s1 <= cB + 1e-9) { span(s0, s1, y0, look.y0); span(s0, s1, look.y1, y1); }
        else span(s0, s1, y0, y1);
      }
    } else {
      sweep(h.a0, h.a1, nT, (a0, a1) => revWall(b, a0, a1, rIn, y0, y1, c, m2, 1));
    }
  }
  sweep(h.a0, h.a1, nT, (a0, a1) => {
    revWall(b, a0, a1, rIn, yF, yF + 1.1, CL.brassD, M.brassD, 1);
    revWall(b, a0, a1, rIn, -17.6, -17.35, CL.brass, M.brass, 1);
    revWall(b, a0, a1, rIn, 22.6, 22.95, CL.brass, M.brass, 1);
    revWall(b, a0, a1, rIn, 23.5, 23.9, CL.brassHi, M.brassHi, 1);
  });
  // 壁柱 16 根
  for (let k = 0; k < 16; k++) {
    const a = hallAngle(h, 0.035 + (0.93 * k) / 15);
    if (inLook(a)) continue;                      // R23：观景口位置不立壁柱
    at(b, a, rIn + 0.5, (yF + yC) / 2);
    box(b, 0.95, yC - yF, 1.15, mulc(CL.wallD, 1.02), M.wall, { topCol: CL.cornice });
    b.pop();
    at(b, a, rIn + 0.5, yC - 1.2);
    box(b, 1.25, 0.9, 1.5, CL.brass, M.brass, { topCol: CL.brassHi });
    b.pop();
    at(b, a, rIn + 0.5, yF + 1.4);
    box(b, 1.2, 0.7, 1.45, CL.brassD, M.brassD);
    b.pop();
  }
  // 内窗两排（夹在壁柱之间，玻璃法线朝房间 +1）
  for (let k = 0; k < 15; k++) {
    const tc = 0.09 + (0.82 * k) / 14;
    const a = hallAngle(h, tc);
    if (!inLook(a)) archWindow(b, a, rIn + 0.05, 1, 2.1, 8.2, 21.2, 3.0, k % 5 === 2 ? CL.cyan : CL.warm, M.win, 5);
    archWindow(b, a, rIn + 0.05, 1, 1.7, -15.4, -6.8, 2.2, k % 4 === 1 ? CL.cyan : CL.warmD, M.win, 4);
  }
  // 浅龛
  for (let k = 0; k < 8; k++) {
    const a = hallAngle(h, 0.06 + (0.88 * k) / 7);
    if (inLook(a)) continue;
    const dA = 1.6 / rIn;
    b.quad(P(a - dA, rIn + 0.02, 3.0), P(a + dA, rIn + 0.02, 3.0), P(a + dA, rIn + 0.02, 6.6), P(a - dA, rIn + 0.02, 6.6), CL.recess, M.recess, [1, 0, 0]);
    b.quad(P(a - dA * 1.12, rIn + 0.35, 3.2), P(a + dA * 1.12, rIn + 0.35, 3.2), P(a + dA * 1.12, rIn + 0.35, 3.55), P(a - dA * 1.12, rIn + 0.35, 3.55), CL.brass, M.brass, [1, 0, 0]);
  }
  // 墙板线脚：腰线 + 两侧各 12 组窄框（打破整面大白墙）
  sweep(h.a0, h.a1, nT, (a0, a1) => revWall(b, a0, a1, rIn + 0.03, -15.6, -15.34, CL.brassD, M.brassD, 1));
  for (let k = 0; k < 12; k++) {
    const a = hallAngle(h, 0.055 + (0.89 * k) / 11);
    if (inLook(a)) continue;
    const dA = 1.05 / rIn, lw = 0.10 / rIn;
    for (const [yy0, yy1] of [[2.7, 6.6], [-18.9, -16.6]]) {
      const q = (x0, x1, ya, yb) => b.quad(P(x0, rIn + 0.03, ya), P(x1, rIn + 0.03, ya), P(x1, rIn + 0.03, yb), P(x0, rIn + 0.03, yb), CL.brassD, M.brassD, [1, 0, 0]);
      q(a - dA, a + dA, yy0, yy0 + 0.12);
      q(a - dA, a + dA, yy1 - 0.12, yy1);
      q(a - dA, a - dA + lw, yy0, yy1);
      q(a + dA - lw, a + dA, yy0, yy1);
    }
  }
  // 两层夹层看台
  for (let li = 0; li < H.mezzY.length; li++) {
    const y = H.mezzY[li];
    const rO = rIn + H.mezzD;
    const mt = H.mezzT;
    sweep(h.a0, h.a1, nT, (a0, a1) => {
      annulus(b, a0, a1, rIn, rO, y, CL.floorB, M.floor, 1);
      annulus(b, a0, a1, rIn, rO, y - mt, mulc(CL.wallD, 0.8), M.beam, -1);
      revWall(b, a0, a1, rO, y - mt, y, CL.brassD, M.brassD, 1);
    });
    // 上夹层（y=+4）在观景口前留出通道：不装那一段栏杆
    const railCut = Math.abs(y - 4.0) < 1e-6 ? { a0: look.a - look.ha, a1: look.a + look.ha } : null;
    balustrade(b, h, rO - 0.1, y, 1.15, railCut);
    // 看台下的连拱柱
    for (let k = 0; k < 16; k++) {
      const a = hallAngle(h, 0.035 + (0.93 * k) / 15);
      at(b, a, rO - 0.55, y - mt - 1.9);
      box(b, 0.5, 3.6, 1.0, mulc(CL.wallD, 0.95), M.wall);
      b.pop();
    }
    // 看台底暖光灯带
    sweep(h.a0, h.a1, 24, (a0, a1) => revWall(b, a0, a1, rO - 0.35, y - mt - 0.06, y - mt + 0.02, CL.warm, M.panelGlow, 0));
  }
  // 两段楼梯（地面 → 下层看台）
  buildStairs(b, h, 0.155, rIn + H.mezzD + 2.1, yF, H.mezzY[0], 34, CL.wallD, CL.brass);
  buildStairs(b, h, 0.845, rIn + H.mezzD + 2.1, yF, H.mezzY[0], 34, CL.wallD, CL.brass);
  // 环心观景台（阳台 + 栏杆 + 洞口内壁 + 望远镜/长椅/花池 + 灯带）
  buildLookout(b, h, look);
}

// ---------------------------------------------------------------- 3b. 环心观景台（Round 23）
// 上夹层（y=+4）的整面内墙开一个 22 m × 13.2 m 的口，穿过 2 m 墙厚与内拱廊背墙，
// 阳台从厅内墙（562.5）伸到内拱廊口（554），站在这里正对 hub：穹顶 / 辐条 / 脊柱。
function buildLookout(b, h, look) {
  const dir = h.dir;
  const a0 = look.a - look.ha, a1 = look.a + look.ha;
  const y0 = look.y0, y1 = look.y1, rM = look.rM, rB = look.rB, rW = look.rW;
  const nSeg = 18;
  // 阳台板（顶面 / 板底 / 外沿）+ 板底暖光灯带
  sweep(a0, a1, nSeg, (x0, x1) => {
    annulus(b, x0, x1, rM, rW, y0, CL.floorB, M.floor, 1);
    annulus(b, x0, x1, rM, rW, y0 - 0.55, mulc(CL.wallD, 0.8), M.beam, -1);
    revWall(b, x0, x1, rM, y0 - 0.55, y0, CL.brassD, M.brassD, -1);
    revWall(b, x0, x1, rB + 0.15, y0 - 0.52, y0 - 0.44, CL.warm, M.panelGlow, 0);
  });
  // 栏杆（沿内拱廊口 rM+0.55）
  sweep(a0, a1, 22, (x0, x1, i) => {
    revWall(b, x0, x1, rM + 0.55, y0 + 1.02, y0 + 1.14, CL.brassHi, M.brassHi, 1);
    revWall(b, x0, x1, rM + 0.55, y0 + 0.52, y0 + 0.60, CL.brassD, M.brassD, 1);
    if (i % 2) return;
    at(b, (x0 + x1) / 2, rM + 0.55, y0 + 0.5);
    box(b, 0.13, 1.0, 0.13, CL.brass, M.brass);
    b.pop();
  });
  // 洞口侧壁（rB..rW 的墙厚）+ 顶面（法线朝下）
  for (const aa of [a0, a1]) {
    const sg = aa === a0 ? 1 : -1;
    b.quad(P(aa, rB, y0), P(aa, rW, y0), P(aa, rW, y1), P(aa, rB, y1), CL.brassD, M.brassD, mulc(TNG(aa), sg));
  }
  b.quad(P(a0, rB, y1), P(a1, rB, y1), P(a1, rW, y1), P(a0, rW, y1), CL.brassD, M.brassD, [0, -1, 0]);
  // 厅内一侧的黄铜贴脸 + 门楣发光牌
  const NC = [Math.cos(look.a), 0, Math.sin(look.a)];
  const dR = 1.1 / rW, dY = 1.1;
  const band = (x0, x1, ya, yb, col, mat) => b.quad(P(x0, rW, ya), P(x1, rW, ya), P(x1, rW, yb), P(x0, rW, yb), col, mat, NC);
  band(a0 - dR, a0, y0 - dY, y1 + dY, CL.brass, M.brass);
  band(a1, a1 + dR, y0 - dY, y1 + dY, CL.brass, M.brass);
  band(a0 - dR, a1 + dR, y1, y1 + dY, CL.brass, M.brass);
  band(a0 - dR, a1 + dR, y0 - dY, y0, CL.brassD, M.brassD);
  band(look.a - 6 / rW, look.a + 6 / rW, y1 + 1.7, y1 + 2.8, CL.warm, M.panelGlow);
  // 顶部暖光灯带（洞口内）
  sweep(a0, a1, nSeg, (x0, x1) => revWall(b, x0, x1, rB + 0.2, y1 - 0.9, y1 - 0.78, CL.warm, M.glowSoft, 0));
  // 望远镜 2 台（黄铜筒 + 三条腿，镜筒朝 hub）
  for (const s of [-1, 1]) {
    const a = look.a + (s * 3.4) / rM;
    at(b, a, rM + 1.7, y0 + 0.55);
    cylinder(b, 8, 0.26, 0.20, 1.0, CL.brassD, M.brassD, { y0: -0.5, caps: false });
    b.pop();
    for (let i = 0; i < 3; i++) {
      const aa = a + ((i / 3) * TAU * 0.55) / rM;
      bar3(b, [Math.cos(a) * (rM + 1.7), y0 + 0.1, Math.sin(a) * (rM + 1.7)],
        [Math.cos(aa) * (rM + 1.45), y0, Math.sin(aa) * (rM + 1.45)], 0.09, 0.09, CL.brassD, M.brassD);
    }
    at(b, a, rM + 1.7, y0 + 1.62);
    b.push(m4.rotZ(-PI / 2));
    cylinder(b, 9, 0.24, 0.30, 1.7, CL.brass, M.brass, { y0: -0.85, caps: true });
    b.pop();
    b.pop();
  }
  // 长椅 2 + 花池 2（靠洞口的墙侧）
  for (const s of [-1, 1]) {
    const a = look.a + (s * 6.2) / rB;
    at(b, a, rB - 0.9, y0 + 0.55);
    box(b, 1.5, 0.16, 3.0, mulc(CL.velvet, 1.12), M.velvet, { topCol: CL.brassD });
    b.pop();
    at(b, a, rB - 0.15, y0 + 1.0);
    box(b, 0.16, 0.9, 3.0, CL.velvet, M.velvet);
    b.pop();
    const ap = look.a + (s * 8.6) / rB;
    at(b, ap, rB - 0.8, y0 + 0.55);
    cylinder(b, 8, 0.85, 0.95, 0.9, CL.brassD, M.brassD, { caps: false });
    b.pop();
    at(b, ap, rB - 0.8, y0 + 1.1);
    sphere(b, 0.8, s > 0 ? C.leaf : C.leafLight, M.wall, { rings: 3, seg: 6, jitter: 0.1 });
    b.pop();
  }
}

// ---------------------------------------------------------------- 4. 外墙（朝太空）+ 店铺 / 舷窗
function buildOuterWall(b, h) {
  const H = h.H;
  const { rOut, yFloor: yF, yCeil: yC } = H;
  const nT = 48;
  // 房间在 r < rOut 一侧 → 法线 −1
  const zones = [
    [yF, -17.8, CL.wain, M.wain],
    [-17.8, -7.6, CL.wallD, M.wallD],
    [-7.6, 7.0, CL.wall, M.wall],
    [7.0, 17.7, CL.wall, M.wall],
    [17.7, yC, CL.cornice, M.cornice],
  ];
  for (const [y0, y1, c, m2] of zones) sweep(h.a0, h.a1, nT, (a0, a1) => revWall(b, a0, a1, rOut, y0, y1, c, m2, -1));
  sweep(h.a0, h.a1, nT, (a0, a1) => {
    revWall(b, a0, a1, rOut, yF, yF + 1.1, CL.brassD, M.brassD, -1);
    for (const yy of [-17.8, -7.6, 7.0, 17.7]) revWall(b, a0, a1, rOut, yy, yy + 0.38, CL.brass, M.brass, -1);
    revWall(b, a0, a1, rOut, 23.6, 24.0, CL.brassHi, M.brassHi, -1);
  });
  // 壁柱 14 根
  for (let k = 0; k < 14; k++) {
    const a = hallAngle(h, 0.035 + (0.93 * k) / 13);
    at(b, a, rOut - 0.42, (yF + yC) / 2);
    box(b, 0.75, yC - yF, 0.95, mulc(CL.wallD, 1.01), M.wall, { topCol: CL.cornice });
    b.pop();
  }
  // ---- 店铺立面（-17.8..-7.6）：14 间
  for (let k = 0; k < 14; k++) {
    const tc = 0.03 + (0.94 * (k + 0.5)) / 14;
    const a = hallAngle(h, tc);
    const hw = 3.1 / rOut;
    const accent = k % 3 === 1 ? CL.cyan : CL.warm;
    b.quad(P(a - hw, rOut - 0.02, -17.2), P(a + hw, rOut - 0.02, -17.2),
      P(a + hw, rOut - 0.02, -10.2), P(a - hw, rOut - 0.02, -10.2), CL.recess, M.recess, [-1, 0, 0]);
    b.quad(P(a - hw * 0.92, rOut - 0.10, -16.9), P(a + hw * 0.92, rOut - 0.10, -16.9),
      P(a + hw * 0.92, rOut - 0.10, -10.6), P(a - hw * 0.92, rOut - 0.10, -10.6), accent, M.glowSoft, [-1, 0, 0]);
    for (const s of [-1, 0, 1]) {
      // R28: mullion rods used to peek 0.29 m above the poster top (-10.64). They now stop at
      // -10.70, i.e. behind the poster — no tri change, just a shorter box.
      at(b, a + (s * hw) / 1.35, rOut - 0.26, -13.925);
      box(b, 0.22, 6.45, 0.20, CL.brass, M.brass);
      b.pop();
    }
    at(b, a, rOut - 0.26, -13.2);
    box(b, 0.18, 0.18, hw * rOut * 1.5, CL.brassD, M.brassD);
    b.pop();
    // 招牌横带（发光 + 黄铜框）
    at(b, a, rOut - 0.40, -9.55);
    box(b, 0.30, 1.15, 6.0, CL.brassHi, M.brassHi);
    b.pop();
    b.quad(P(a - hw, rOut - 0.60, -9.7), P(a + hw, rOut - 0.60, -9.7),
      P(a + hw, rOut - 0.60, -8.9), P(a - hw, rOut - 0.60, -8.9), k % 2 ? CL.warm : CL.cyan, M.glow, [-1, 0, 0]);
    // 雨棚
    at(b, a, rOut - 1.0, -9.0);
    box(b, 1.9, 0.14, 6.6, mulc(accent, 0.9), M.wallD);
    b.pop();
    at(b, a, rOut - 1.9, -9.1);
    box(b, 0.12, 0.26, 6.4, CL.brass, M.brass);
    b.pop();
    // 店门凹缝
    at(b, a, rOut - 0.05, -17.0);
    box(b, 0.12, 6.2, 1.6, CL.recess, M.recess);
    b.pop();
  }
  // ---- 上排"真窗"：与外舷窗 0.75° 网格对齐（发光玻璃贴在墙面上）
  const winY = 13.2, hh = H.winHh, hwW = H.winHw;
  const lo = Math.min(h.a0, h.a1) + 1.2 / 600, hi = Math.max(h.a0, h.a1) - 1.2 / 600;
  for (let k = 0; k < 40; k++) {
    const A = H.winPhase + k * H.winGrid;
    if (A < lo || A > hi) continue;
    const dA = hwW / rOut;
    b.quad(P(A - dA, rOut - 0.02, winY - hh), P(A + dA, rOut - 0.02, winY - hh),
      P(A + dA, rOut - 0.02, winY + hh), P(A - dA, rOut - 0.02, winY + hh), CL.recess, M.recess, [-1, 0, 0]);
    b.quad(P(A - dA, rOut - 0.12, winY - hh + 0.35), P(A + dA, rOut - 0.12, winY - hh + 0.35),
      P(A + dA, rOut - 0.12, winY + hh - 0.35), P(A - dA, rOut - 0.12, winY + hh - 0.35),
      k % 7 === 3 ? CL.cyan : CL.warm, M.win, [-1, 0, 0]);
    for (const s of [-1, 1]) {
      const aa = A + s * dA;
      b.quad(P(aa, rOut - 0.02, winY - hh), P(aa, rOut - 0.02, winY + hh),
        P(aa, rOut - 0.20, winY + hh), P(aa, rOut - 0.20, winY - hh), CL.brass, M.brass, mulc(TNG(aa), s));
    }
    for (const yy of [winY - hh, winY + hh]) {
      b.quad(P(A - dA, rOut - 0.02, yy - 0.2), P(A + dA, rOut - 0.02, yy - 0.2),
        P(A + dA, rOut - 0.02, yy + 0.2), P(A - dA, rOut - 0.02, yy + 0.2), CL.brass, M.brass, [-1, 0, 0]);
    }
    // 窗棂（竖挺 + 横梃）
    {
      const rm = rOut - 0.16, mw = 0.09 / rOut;
      b.quad(P(A - mw, rm, winY - hh + 0.3), P(A + mw, rm, winY - hh + 0.3),
        P(A + mw, rm, winY + hh - 0.3), P(A - mw, rm, winY + hh - 0.3), CL.brass, M.brass, [-1, 0, 0]);
      b.quad(P(A - dA, rm, winY - 0.1), P(A + dA, rm, winY - 0.1),
        P(A + dA, rm, winY + 0.1), P(A - dA, rm, winY + 0.1), CL.brass, M.brass, [-1, 0, 0]);
    }
    // 山花 + 窗台
    b.quad(P(A - dA * 1.15, rOut - 0.2, winY + hh + 0.3), P(A + dA * 1.15, rOut - 0.2, winY + hh + 0.3),
      P(A + dA * 1.15, rOut - 0.2, winY + hh + 0.95), P(A - dA * 1.15, rOut - 0.2, winY + hh + 0.95), CL.brassHi, M.brassHi, [-1, 0, 0]);
    b.quad(P(A - dA * 1.2, rOut - 1.0, winY - hh - 0.45), P(A + dA * 1.2, rOut - 1.0, winY - hh - 0.45),
      P(A + dA * 1.2, rOut - 0.02, winY - hh - 0.15), P(A - dA * 1.2, rOut - 0.02, winY - hh - 0.15), CL.cornice, M.cornice, [0, 1, 0]);
  }
  // ---- -7.4..6.8 的中段墙板线脚（14 组窄框，和店铺/窗排形成节奏）
  for (let k = 0; k < 14; k++) {
    const a = hallAngle(h, 0.045 + (0.91 * k) / 13);
    const dA = 1.5 / rOut, lw = 0.11 / rOut;
    const q = (x0, x1, ya, yb) => b.quad(P(x0, rOut - 0.03, ya), P(x1, rOut - 0.03, ya), P(x1, rOut - 0.03, yb), P(x0, rOut - 0.03, yb), CL.brassD, M.brassD, [-1, 0, 0]);
    const yb0 = -6.9, yb1 = 6.3;
    q(a - dA, a + dA, yb0, yb0 + 0.16);
    q(a - dA, a + dA, yb1 - 0.16, yb1);
    q(a - dA, a - dA + lw, yb0, yb1);
    q(a + dA - lw, a + dA, yb0, yb1);
  }
  // ---- 7.0..17.7 的墙面浅龛
  for (let k = 0; k < 12; k++) {
    const a = hallAngle(h, 0.06 + (0.88 * k) / 11);
    const dA = 1.15 / rOut;
    b.quad(P(a - dA, rOut - 0.03, 8.4), P(a + dA, rOut - 0.03, 8.4),
      P(a + dA, rOut - 0.03, 16.4), P(a - dA, rOut - 0.03, 16.4), CL.recess, M.recess, [-1, 0, 0]);
    b.quad(P(a - dA * 0.72, rOut - 0.10, 8.8), P(a + dA * 0.72, rOut - 0.10, 8.8),
      P(a + dA * 0.72, rOut - 0.10, 16.0), P(a - dA * 0.72, rOut - 0.10, 16.0), k % 4 === 2 ? CL.cyanD : CL.warmD, M.glowSoft, [-1, 0, 0]);
  }
}

// ---------------------------------------------------------------- 5. 门洞（隧道一侧的墙 + 门套）
function buildPortal(b, h) {
  const H = h.H;
  const dr = doorRect();
  const dir = Math.sign(h.a1 - h.a0) || 1;      // 厅从 aDoor 朝 dir 方向延伸
  const aFace = h.aDoor + dir * (H.wallT / 600);
  // 厅一侧整面墙（门洞留洞），法线朝厅内 = dir
  radialFace(b, aFace, H.rIn, H.rOut, H.yFloor, H.yCeil, mulc(CL.wall, 0.98), M.wall, dir, dr);
  for (const rr of [572, 610]) {
    at(b, aFace, rr, (H.yFloor + H.yCeil) / 2);
    box(b, 1.1, H.yCeil - H.yFloor, 1.7, CL.wallD, M.wall, { topCol: CL.cornice });
    b.pop();
  }
  radialFace(b, aFace + dir * (0.35 / 600), H.rIn, H.rOut, H.yCeil - 2.2, H.yCeil - 1.6, CL.brass, M.brass, dir, null);
  radialFace(b, aFace + dir * (0.35 / 600), H.rIn, H.rOut, H.yFloor + 1.2, H.yFloor + 1.55, CL.brassD, M.brassD, dir, null);
  // 端墙装饰：门两侧发光壁龛 + 门楣上方的墙板 + 两道黄铜腰带（45 m 高的墙不能全白）
  for (const [rr, y0, y1] of [[570.0, -14.6, -3.2], [614.0, -14.6, -3.2]]) {
    const dA = 1.7 / rr;                     // 角度半宽（不是半径偏移！）
    const N = mulc(TNG(aFace), dir);
    b.quad(P(aFace - dA, rr, y0), P(aFace + dA, rr, y0), P(aFace + dA, rr, y1), P(aFace - dA, rr, y1), CL.recess, M.recess, N);
    b.quad(P(aFace - dA * 0.72, rr, y0 + 0.5), P(aFace + dA * 0.72, rr, y0 + 0.5),
      P(aFace + dA * 0.72, rr, y1 - 0.4), P(aFace - dA * 0.72, rr, y1 - 0.4), CL.warmD, M.glowSoft, N);
    // 半圆拱顶（扇面）
    for (let i = 0; i < 6; i++) {
      const t0 = (PI * i) / 6, t1 = (PI * (i + 1)) / 6;
      b.tri(P(aFace, rr, y1), P(aFace + dA * Math.cos(t0), rr, y1 + 1.1 * Math.sin(t0)),
        P(aFace + dA * Math.cos(t1), rr, y1 + 1.1 * Math.sin(t1)), CL.recess, M.recess, N, N, N);
    }
    // 黄铜贴脸（洞外沿）
    b.quad(P(aFace - dA * 1.12, rr, y0 - 0.2), P(aFace + dA * 1.12, rr, y0 - 0.2),
      P(aFace + dA * 1.12, rr, y0), P(aFace - dA * 1.12, rr, y0), CL.brass, M.brass, N);
  }
  // 门楣上方的黄铜框墙板
  {
    const q = (r0, r1, y0, y1) => b.quad(P(aFace, r0, y0), P(aFace, r1, y0), P(aFace, r1, y1), P(aFace, r0, y1), CL.brassD, M.brassD, mulc(TNG(aFace), dir));
    q(578, 606, -7.2, -6.9); q(578, 606, -2.0, -1.7);
    q(578, 578.35, -7.2, -1.7); q(605.65, 606, -7.2, -1.7);
    b.quad(P(aFace, 580.5, -6.6), P(aFace, 603.5, -6.6), P(aFace, 603.5, -2.5), P(aFace, 580.5, -2.5), CL.recess, M.recess, mulc(TNG(aFace), dir));
    b.quad(P(aFace, 584, -5.6), P(aFace, 600, -5.6), P(aFace, 600, -5.2), P(aFace, 584, -5.2), CL.warm, M.panelGlow, mulc(TNG(aFace), dir));
  }
  // 高处的两道黄铜腰带 + 檐下灯带
  for (const yy of [6.5, 18.5]) radialFace(b, aFace, H.rIn + 0.5, H.rOut - 0.5, yy, yy + 0.45, CL.brass, M.brass, dir, null);
  radialFace(b, aFace, H.rIn + 0.5, H.rOut - 0.5, H.yCeil - 1.2, H.yCeil - 0.95, CL.warm, M.panelGlow, dir, null);
  // 门洞内壁 + 厅侧门框贴脸
  doorReveal(b, aFace, h.aDoor + dir * 0.00015, dr, CL.brass, M.brass);
  doorTrim(b, aFace + dir * (0.06 / 600), dr, dir, 0.55, CL.brassHi, M.brassHi);
  // 门楣上方发光门牌（门洞中心 r 592）
  const aSign = aFace + dir * (0.3 / 600);
  const rs = (dr.r0 + dr.r1) / 2;
  b.quad(P(aSign, rs - 3.4, dr.y1 + 1.0), P(aSign, rs + 3.4, dr.y1 + 1.0),
    P(aSign, rs + 3.4, dr.y1 + 2.0), P(aSign, rs - 3.4, dr.y1 + 2.0),
    h.variant === 'grand' ? CL.warm : CL.cyan, M.glow, mulc(TNG(aSign), dir));
  // 门两侧灯柱（厅内）
  for (const rr of [dr.r0 - 1.9, dr.r1 + 1.9]) {
    at(b, aFace + dir * (0.9 / 600), rr, H.yFloor + 2.6);
    box(b, 0.7, 4.6, 0.7, CL.brassD, M.brassD);
    b.pop();
    at(b, aFace + dir * (0.9 / 600), rr, H.yFloor + 5.0);
    sphere(b, 0.45, mulc(CL.warm, 1.3), M.glow, { rings: 3, seg: 6, jitter: 0 });
    b.pop();
  }
  // ---- 隧道一侧：黄铜门套（从港口看进来是一扇"发光的门"）
  const aTun = h.aDoor - dir * (0.22 / 600);
  for (const rr of [dr.r0, dr.r1]) {
    at(b, aTun, rr, (dr.y0 + dr.y1) / 2);
    box(b, 0.9, dr.y1 - dr.y0 + 1.6, 0.9, CL.brass, M.brass, { topCol: CL.brassHi });
    b.pop();
  }
  at(b, aTun, (dr.r0 + dr.r1) / 2, dr.y1 + 0.55);
  box(b, dr.r1 - dr.r0 + 1.8, 1.0, 0.9, CL.brass, M.brass, { topCol: CL.brassHi });
  b.pop();
  for (const rr of [dr.r0 - 0.85, dr.r1 + 0.85]) {
    b.quad(P(aTun, rr, dr.y0), P(aTun, rr, dr.y1 + 1.2),
      P(aTun + dir * (0.35 / 600), rr, dr.y1 + 1.2), P(aTun + dir * (0.35 / 600), rr, dr.y0), CL.cyan, M.glow, mulc(TNG(aTun), -dir));
  }
}

// ---------------------------------------------------------------- 6. 远端墙（星门 → 后街）
// Round 22：星门从"假门 + 发光板"改成**真通道**——18 m 宽 × 18.6 m 高的洞口，门后接后街；
// 钟盘移到门楣上方，星尘挪到后街尽头的星图龛里。
function buildFarWall(b, h) {
  const H = h.H, B = h.rp.BACK;
  const dir = h.dir || Math.sign(h.a1 - h.a0) || 1;
  const aF = h.aFar - dir * 0.0002;
  const faceDir = -dir;
  const gate = { r0: B.gateR0, r1: B.gateR1, y0: B.gateY0, y1: B.gateY1 };
  radialFace(b, aF, H.rIn, H.rOut, H.yFloor, H.yCeil, CL.wall, M.wall, faceDir, gate);
  // 壁柱（让开星门 592..610）
  for (const rr of [570, 618, 636]) {
    at(b, aF + dir * 0.0006, rr, (H.yFloor + H.yCeil) / 2);
    box(b, 1.0, H.yCeil - H.yFloor, 1.9, CL.wallD, M.wall, { topCol: CL.cornice });
    b.pop();
  }
  // 高处腰带 + 檐下灯带（都在星门之上）
  for (const yy of [6.5, 18.5]) radialFace(b, aF + dir * 0.0006, H.rIn + 0.5, H.rOut - 0.5, yy, yy + 0.45, CL.brass, M.brass, faceDir, null);
  radialFace(b, aF + dir * 0.0006, H.rIn, H.rOut, H.yCeil - 2.0, H.yCeil - 1.45, CL.brass, M.brass, faceDir, null);
  radialFace(b, aF + dir * 0.0006, H.rIn, H.rOut, H.yFloor + 1.2, H.yFloor + 1.6, CL.brassD, M.brassD, faceDir, gate);
  // 星门门套（黄铜贴脸，全部在洞口外沿）
  const N = mulc(TNG(aF), faceDir);
  const band = (r0, r1, y0, y1, col, mat) => b.quad(P(aF, r0, y0), P(aF, r1, y0), P(aF, r1, y1), P(aF, r0, y1), col, mat, N);
  band(gate.r0 - 1.6, gate.r0, H.yFloor, gate.y1 + 1.6, CL.brassHi, M.brassHi);
  band(gate.r1, gate.r1 + 1.6, H.yFloor, gate.y1 + 1.6, CL.brassHi, M.brassHi);
  band(gate.r0 - 1.9, gate.r1 + 1.9, gate.y1, gate.y1 + 1.6, CL.brass, M.brass);
  band(gate.r0 - 2.2, gate.r1 + 2.2, gate.y1 + 1.6, gate.y1 + 2.1, CL.brassD, M.brassD);
  // 拱心石
  at(b, aF, (gate.r0 + gate.r1) / 2, gate.y1 + 1.9);
  box(b, 3.2, 2.4, 0.5, CL.brassHi, M.brassHi);
  b.pop();
  // 门楣上方的钟盘（原星门里的钟，移到实墙上）
  const rc = (gate.r0 + gate.r1) / 2, aC = aF - dir * 0.0012, yCk = gate.y1 + 9.6;
  discRadial(b, aC, rc, yCk, 2.3, CL.cornice, M.cornice, faceDir, 20);
  discRadial(b, aC, rc, yCk, 2.5, CL.brassHi, M.brassHi, faceDir, 20);
  discRadial(b, aC - dir * 0.0004, rc, yCk, 2.15, mixc(CL.cornice, CL.warm, 0.18), M.cornice, faceDir, 20);
  for (const [dr, dy, w] of [[1.5, 0.35, 0.16], [0.25, 1.5, 0.14]]) {
    b.quad(P(aC - dir * 0.0006, rc - w, yCk - w), P(aC - dir * 0.0006, rc + w, yCk - w),
      P(aC - dir * 0.0006, rc + dr + w, yCk + dy + w), P(aC - dir * 0.0006, rc + dr - w, yCk + dy - w), CL.brassD, M.brassD, N);
  }
  // 两侧假门（保留：给 45 m 高的墙一点节奏）
  for (const rr of [575.5, 626.5]) {
    b.quad(P(aF, rr - 2.2, H.yFloor + 0.4), P(aF, rr + 2.2, H.yFloor + 0.4), P(aF, rr + 2.2, H.yFloor + 7.6), P(aF, rr - 2.2, H.yFloor + 7.6), CL.recess, M.recess, N);
    b.quad(P(aF, rr - 1.9, H.yFloor + 0.7), P(aF, rr + 1.9, H.yFloor + 0.7), P(aF, rr + 1.9, H.yFloor + 7.3), P(aF, rr - 1.9, H.yFloor + 7.3), CL.warmD, M.glowSoft, N);
  }
  // 星门洞内壁（墙厚揭示）+ 门槛
  doorReveal(b, aF, h.backA0 + dir * (B.wallT / 600), gate, CL.brass, M.brass);
  b.quad(P(aF + dir * (B.wallT * 0.5 / 600), gate.r0, H.yFloor + 0.02),
    P(aF + dir * (B.wallT * 0.5 / 600), gate.r1, H.yFloor + 0.02),
    P(aF + dir * (B.wallT * 1.0 / 600), gate.r1, H.yFloor + 0.02),
    P(aF + dir * (B.wallT * 1.0 / 600), gate.r0, H.yFloor + 0.02), CL.brassHi, M.brassHi, [0, 1, 0]);
}
// ---------------------------------------------------------------- 7. 柱列 / 结构
function buildColumns(b, h) {
  const H = h.H;
  for (const rowR of [584, 620]) {
    for (let k = 0; k < 9; k++) {
      const t = 0.09 + (0.82 * k) / 8;
      const a = hallAngle(h, t);
      at(b, a, rowR, H.yFloor + 0.6);
      box(b, 2.5, 1.2, 2.5, CL.brassD, M.brassD, { topCol: CL.brass });
      b.pop();
      const hh = H.yCeil - H.yFloor - 2.2;
      at(b, a, rowR, H.yFloor + 1.2 + hh / 2);
      cylinder(b, 10, 1.05, 0.86, hh, mulc(CL.wall, 1.03), M.wall, { y0: -hh / 2, caps: false });
      b.pop();
      for (const f of [0.3, 0.64]) {
        at(b, a, rowR, H.yFloor + (H.yCeil - H.yFloor) * f);
        cylinder(b, 10, 1.02, 1.02, 0.35, CL.brass, M.brass, { y0: -0.18, caps: false });
        b.pop();
      }
      at(b, a, rowR, H.yCeil - 1.5);
      box(b, 2.3, 1.1, 2.3, CL.brass, M.brass, { topCol: CL.brassHi, bottomCol: CL.brassD });
      b.pop();
      at(b, a, rowR, H.yFloor + 1.7);
      sphere(b, 0.32, mulc(CL.warm, 1.2), M.glow, { rings: 3, seg: 6, jitter: 0 });
      b.pop();
    }
  }
  // 两条环向檐梁
  for (const rr of [584, 620]) {
    sweep(h.a0, h.a1, 36, (a0, a1) => {
      annulus(b, a0, a1, rr - 0.85, rr + 0.85, H.yCeil - 2.6, CL.brassD, M.brassD, -1);
      revWall(b, a0, a1, rr - 0.85, H.yCeil - 2.6, H.yCeil - 1.9, CL.brass, M.brass, -1);
      revWall(b, a0, a1, rr + 0.85, H.yCeil - 2.6, H.yCeil - 1.9, CL.brass, M.brass, 1);
    });
  }
  // 横向连梁（跨两排柱，每 3 跨一道）
  for (let k = 0; k < 3; k++) {
    const a = hallAngle(h, 0.2 + 0.3 * k);
    at(b, a, (584 + 620) / 2, H.yCeil - 3.3);
    box(b, 620 - 584 - 1.6, 0.55, 0.85, CL.brassD, M.brassD);
    b.pop();
  }
}

// ---------------------------------------------------------------- 8. 陈设
function buildPropsGrand(b, h) {
  const H = h.H, yF = H.yFloor;
  // 长椅 8 张
  for (let k = 0; k < 8; k++) {
    const t = 0.1 + (0.8 * k) / 7;
    const a = hallAngle(h, t);
    const rr = 603 + (k % 2) * 4;
    // 座面（沿环向 4.4 m）+ 靠背（径向一侧）
    at(b, a, rr, yF + 0.52);
    box(b, 1.8, 0.18, 4.4, mulc(CL.velvet, 1.15), M.velvet, { topCol: mulc(CL.velvet, 1.3) });
    b.pop();
    at(b, a, rr + 0.82, yF + 1.05);
    box(b, 0.18, 1.05, 4.4, CL.velvet, M.velvet, { topCol: CL.brassD });
    b.pop();
    at(b, a, rr + 0.86, yF + 1.62);
    box(b, 0.26, 0.12, 4.5, CL.brass, M.brass);
    b.pop();
    // 4 条黄铜腿 + 两端扶手
    for (const st of [-1.7, 1.7]) {
      at(b, a + (st / rr), rr, yF + 0.28);
      box(b, 1.6, 0.56, 0.14, CL.brassD, M.brassD);
      b.pop();
    }
    for (const s of [-1, 1]) {
      at(b, a + (s * 2.15) / rr, rr, yF + 0.95);
      box(b, 1.9, 0.12, 0.14, CL.brass, M.brass);
      b.pop();
    }
  }
  // 花池 6 个
  for (let k = 0; k < 6; k++) {
    const t = 0.12 + (0.76 * k) / 5;
    const a = hallAngle(h, t);
    const rr = k % 2 ? 574 : 631;
    at(b, a, rr, yF + 0.55);
    cylinder(b, 8, 1.35, 1.5, 1.1, CL.brassD, M.brassD, { caps: false });
    b.pop();
    at(b, a, rr, yF + 1.15);
    cylinder(b, 8, 1.2, 1.2, 0.25, C.soil, M.wallD, { caps: true });
    b.pop();
    at(b, a, rr, yF + 2.1);
    cylinder(b, 6, 0.16, 0.12, 1.9, mulc(CL.brassD, 0.8), M.brassD, { caps: false });
    b.pop();
    for (const [dy, s] of [[2.9, 1.0], [3.7, 0.85], [4.3, 0.6]]) {
      at(b, a, rr, yF + dy);
      sphere(b, s, k % 2 ? C.leaf : C.leafLight, M.wall, { rings: 3, seg: 6, jitter: 0.12 });
      b.pop();
    }
  }
  // 服务亭 4 个
  for (let k = 0; k < 4; k++) {
    const t = 0.16 + (0.68 * k) / 3;
    const a = hallAngle(h, t);
    at(b, a, 629, yF + 1.4);
    box(b, 4.2, 2.8, 5.0, mulc(C.ivoryShade, 0.95), M.wall, { topCol: CL.brass });
    b.pop();
    at(b, a, 629, yF + 3.2);
    box(b, 4.8, 0.3, 5.6, CL.brassHi, M.brassHi);
    b.pop();
    at(b, a, 629, yF + 3.9);
    sphere(b, 0.5, mulc(CL.warm, 1.25), M.glow, { rings: 3, seg: 6, jitter: 0 });
    b.pop();
    const dA = 1.9 / 631.6;
    b.quad(P(a - dA, 631.6, yF + 2.0), P(a + dA, 631.6, yF + 2.0), P(a + dA, 631.6, yF + 2.9), P(a - dA, 631.6, yF + 2.9), CL.warm, M.glow, [-1, 0, 0]);
  }
  // 吊灯 5 盏
  for (let k = 0; k < 5; k++) {
    const t = 0.15 + (0.7 * k) / 4;
    const a = hallAngle(h, t);
    const yTop = H.yCeil - 2.4;
    at(b, a, 601, yTop - 7.0);
    cylinder(b, 6, 0.10, 0.10, 14.0, CL.brassD, M.brassD, { y0: -7.0, caps: false });
    b.pop();
    at(b, a, 601, yTop - 14.2);
    lathe(b, [[2.2, 0], [2.6, 0.35], [2.0, 0.9], [0.9, 1.5]], 12, CL.brass, M.brass, { smooth: false });
    b.pop();
    for (let j = 0; j < 6; j++) {
      const aa = a + ((j / 6) * TAU * 1.6) / 601;
      at(b, aa, 601, yTop - 13.6);
      sphere(b, 0.44, mulc(CL.warm, 1.35), M.glow, { rings: 3, seg: 6, jitter: 0 });
      b.pop();
    }
  }
  // 横幅 6 面
  for (let k = 0; k < 6; k++) {
    const t = 0.14 + (0.72 * k) / 5;
    const a = hallAngle(h, t);
    for (const rr of [578, 626]) {
      at(b, a, rr, H.yCeil - 9.2);
      box(b, 0.08, 5.6, 1.9, k % 2 ? CL.velvet : mulc(CL.cyanD, 0.7), M.velvet);
      b.pop();
      at(b, a, rr, H.yCeil - 6.35);
      box(b, 0.16, 0.16, 2.3, CL.brass, M.brass);
      b.pop();
    }
  }
  // 行李 / 货箱（入口附近）
  for (let k = 0; k < 4; k++) {
    const a = hallAngle(h, 0.03 + k * 0.012);
    at(b, a, 578 + k * 9, yF + 0.9);
    box(b, 1.2, 1.6, 2.6, CL.hatch, M.hatch, { topCol: CL.tank });
    b.pop();
  }
}

function buildPropsFreight(b, h) {
  const H = h.H, yF = H.yFloor;
  // 集装箱 8 组
  for (let k = 0; k < 8; k++) {
    const t = 0.09 + (0.82 * k) / 7;
    const a = hallAngle(h, t);
    const rr = 630 - (k % 2) * 5;
    const hgt = 2.6 + (k % 3) * 0.4;
    at(b, a, rr, yF + hgt / 2);
    box(b, 5.6, hgt, 2.6, k % 3 === 0 ? CL.tank : k % 3 === 1 ? CL.hatch : mulc(CL.hatch, 0.85), M.hatch, { topCol: CL.tank });
    b.pop();
    for (let j = -1; j <= 1; j++) {
      at(b, a + (j * 1.3) / rr, rr, yF + hgt / 2);
      box(b, 5.7, 0.16, 0.16, CL.brassD, M.brassD);
      b.pop();
    }
    if (k % 2 === 0) {
      at(b, a, rr, yF + hgt + 1.2);
      box(b, 4.6, 2.2, 2.3, mulc(CL.hatch, 0.92), M.hatch);
      b.pop();
    }
  }
  // 龙门吊 2 台
  for (const t of [0.32, 0.7]) {
    const a = hallAngle(h, t);
    for (const rr of [586, 632]) {
      at(b, a, rr, H.yFloor + 8.0);
      box(b, 0.9, 16.0, 0.9, CL.steel, M.steel, { topCol: CL.brassD });
      b.pop();
      at(b, a, rr, H.yFloor + 0.5);
      box(b, 1.8, 1.0, 1.8, CL.brassD, M.brassD);
      b.pop();
    }
    at(b, a, 609, H.yFloor + 16.2);
    box(b, 48.0, 1.0, 1.5, CL.steel, M.steel, { topCol: CL.brass });
    b.pop();
    at(b, a, 609, H.yFloor + 15.6);
    box(b, 47.0, 0.3, 0.35, CL.brass, M.brass);
    b.pop();
    // 小车 + 吊缆 + 吊钩
    at(b, a, 612, H.yFloor + 14.9);
    box(b, 2.6, 1.4, 2.2, CL.brassD, M.brassD, { topCol: CL.brass });
    b.pop();
    at(b, a, 612, H.yFloor + 13.8);
    box(b, 2.8, 0.5, 2.4, CL.warn, M.warn);
    b.pop();
    at(b, a, 612, H.yFloor + 9.0);
    box(b, 0.16, 9.0, 0.16, CL.steelD, M.steelD);
    b.pop();
    at(b, a, 612, H.yFloor + 4.1);
    box(b, 1.1, 0.9, 1.1, CL.brass, M.brass);
    b.pop();
  }
  // 市集摊位 5 个
  for (let k = 0; k < 5; k++) {
    const t = 0.1 + (0.78 * k) / 4;
    const a = hallAngle(h, t);
    at(b, a, 573, yF + 1.2);
    box(b, 3.0, 2.4, 3.4, mulc(CL.market, 0.9 + 0.1 * (k % 2)), M.market);
    b.pop();
    at(b, a, 573, yF + 3.1);
    box(b, 4.2, 0.22, 4.6, k % 2 ? CL.warm : CL.cyan, M.glowSoft);
    b.pop();
    at(b, a, 573, yF + 2.7);
    box(b, 0.8, 0.5, 0.9, CL.tank, M.hatch);
    b.pop();
  }
  // 地面货盘 6 处
  for (let k = 0; k < 6; k++) {
    const t = 0.12 + (0.75 * k) / 5;
    const a = hallAngle(h, t);
    const rr = k % 2 ? 590 : 618;
    at(b, a, rr, yF + 0.45);
    box(b, 3.2, 0.9, 3.2, CL.brassD, M.brassD);
    b.pop();
    at(b, a, rr, yF + 1.3);
    box(b, 2.6, 0.8, 2.6, k % 2 ? CL.hatch : CL.tank, M.hatch);
    b.pop();
  }
  // 地面月台导流线
  for (const [rr, col] of [[572, CL.warn], [592, CL.warm], [626, CL.cyan]]) {
    sweep(h.a0, h.a1, 36, (a0, a1) => revWall(b, a0, a1, rr, yF, yF + 0.05, col, M.glowSoft, 0));
  }
  // 悬挂货牌 4 面
  for (let k = 0; k < 4; k++) {
    const t = 0.18 + (0.64 * k) / 3;
    const a = hallAngle(h, t);
    at(b, a, 609, yF + 9.0);
    box(b, 2.8, 1.6, 0.14, CL.hatch, M.hatch, { topCol: CL.warn });
    b.pop();
  }
}

// ---------------------------------------------------------------- 6b. 后街（星门后面那条街，Round 22）
// 截面比主厅小：r 574..636、净高 25.6 m（地面 −19.2 / 天花 +6.4），环向 ≈78.5 m。
// 两侧店铺立面 + 中央水池 + 长椅/花池/灯柱 + 吊灯；尽头是星图龛；近端是星门洞（真通道）。
function buildBackStreet(b, h) {
  const B = h.rp.BACK;
  const dir = h.dir;
  const a0 = h.backA0, a1 = h.backA1;
  const yF = B.yFloor, yC = B.yCeil;
  const rI = B.rIn, rO = B.rOut, rM = (rI + rO) / 2;
  const nT = 36;
  // ---- 地面：深色石板 + 中央黄铜导流线 + 两侧边线
  sweep(a0, a1, nT, (x0, x1, i) => {
    for (const [r0, r1, c] of [[rI, rI + 8, mulc(CL.deck, 0.92)], [rI + 8, rO - 8, mulc(CL.deck, 1.12)], [rO - 8, rO, mulc(CL.deck, 0.92)]]) {
      b.quad(P(x0, r0, yF), P(x1, r0, yF), P(x1, r1, yF), P(x0, r1, yF), mulc(c, 0.96 + 0.04 * (i % 2)), M.deck, [0, 1, 0]);
    }
  });
  // 地面黄铜圆章（每 1/5 一枚，压在中央带；水平圆盘，法线朝上）
  for (let k = 0; k < 5; k++) {
    const a = backAngle(h, 0.1 + 0.2 * k);
    const cx = Math.cos(a) * 601, cz = Math.sin(a) * 601;
    for (let i = 0; i < 14; i++) {
      const t0 = (TAU * i) / 14, t1 = (TAU * (i + 1)) / 14;
      b.tri([cx, yF + 0.02, cz],
        [cx + 1.5 * Math.cos(t0), yF + 0.02, cz + 1.5 * Math.sin(t0)],
        [cx + 1.5 * Math.cos(t1), yF + 0.02, cz + 1.5 * Math.sin(t1)],
        CL.brassD, M.brassD, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    }
  }
  for (const [rr, col, m2] of [[rI + 1.4, CL.brassD, M.brassD], [601, CL.brass, M.brass], [rO - 1.4, CL.brassD, M.brassD]]) {
    sweep(a0, a1, nT, (x0, x1) => revWall(b, x0, x1, rr, yF, yF + 0.05, col, m2, 0));
  }
  // ---- 天花：深色板 + 径向梁 + 两条环梁 + 中央暖光带
  sweep(a0, a1, nT, (x0, x1, i) => b.quad(P(x0, rI, yC), P(x1, rI, yC), P(x1, rO, yC), P(x0, rO, yC),
    mulc(CL.wallD, 0.86 + 0.05 * (i % 2)), M.beam, [0, -1, 0]));
  for (let k = 1; k <= 4; k++) {
    const a = backAngle(h, k / 5);
    at(b, a, rM, yC - 0.35);
    box(b, rO - rI - 1.6, 0.7, 0.95, CL.beam, M.beam, { bottomCol: CL.brassD });
    b.pop();
  }
  for (const rr of [rI + 6, rO - 6]) {
    sweep(a0, a1, 18, (x0, x1) => {
      annulus(b, x0, x1, rr - 0.4, rr + 0.4, yC - 0.5, CL.beam, M.beam, -1);
      revWall(b, x0, x1, rr - 0.4, yC - 0.5, yC, mulc(CL.wallD, 0.9), M.beam, -1);
      revWall(b, x0, x1, rr + 0.4, yC - 0.5, yC, mulc(CL.wallD, 0.9), M.beam, 1);
    });
  }
  sweep(a0, a1, 24, (x0, x1, i) => { if (!(i % 2)) annulus(b, x0, x1, 595, 607, yC - 0.03, i % 4 ? CL.warmD : CL.warm, M.panelGlow, -1); });
  // ---- 两侧墙 + 墙裙/檐口 + 店铺立面（各 5 间）
  // Round 25：后街朝 hub 的内墙（r=rI=574）在 4 个店铺位置开 **4.0 m × 6.4 m 真门洞**，
  // 门后是 ring-arcade 模块建的 8 间可进入店铺。墙/墙裙按洞分段建，洞上方补门楣 + 黄铜门套 + 招牌 + 雨棚；
  // 外墙（r=rO）不动。门洞尺寸/位置只从 ring-interior-plan 的 ARCADE 读（ring-arcade-check 会打穿门射线验证）。
  const ARC = h.rp.ARCADE;
  const shops = ARC.rooms.filter((r) => r.hallKey === h.key);
  for (const [rr, nr] of [[rI, 1], [rO, -1]]) {
    const cut = rr === rI && shops.length > 0;
    const segs = [];
    if (cut) {
      let a = a0;
      for (const r of shops) { if (r.d0 > a) segs.push([a, r.d0]); a = r.d1; }
      if (a < a1) segs.push([a, a1]);
    } else segs.push([a0, a1]);
    for (const [s0, s1] of segs) {
      const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / (0.20 * PI / 180)));
      sweep(s0, s1, n, (x0, x1) => {
        revWall(b, x0, x1, rr, yF, yC, rr === rI ? CL.wall : mulc(CL.wall, 0.97), M.wall, nr);
        revWall(b, x0, x1, rr, yF, yF + 1.0, CL.brassD, M.brassD, nr);
        revWall(b, x0, x1, rr, yC - 0.45, yC, CL.brass, M.brass, nr);
      });
    }
    if (cut) {
      const yy1 = yF + ARC.doorH;                 // 门楣下沿（地面 + 6.4 m）
      for (const r of shops) {
        // 洞上方：门楣整面墙 + 檐口继续
        revWall(b, r.d0, r.d1, rr, yy1, yC, CL.wall, M.wall, nr);
        revWall(b, r.d0, r.d1, rr, yC - 0.45, yC, CL.brass, M.brass, nr);
        // 黄铜门套（贴街面，不侵入洞口）
        const w = 0.36 / rr;
        revWall(b, r.d0 - w, r.d0, rr + 0.03, yF, yy1 + 0.36, CL.brassHi, M.brassHi, nr);
        revWall(b, r.d1, r.d1 + w, rr + 0.03, yF, yy1 + 0.36, CL.brassHi, M.brassHi, nr);
        revWall(b, r.d0 - w, r.d1 + w, rr + 0.03, yy1, yy1 + 0.36, CL.brassHi, M.brassHi, nr);
        // 门槛（黄铜条，与地面齐平）
        b.quad(P(r.d0, rr - 0.45, yF + 0.02), P(r.d1, rr - 0.45, yF + 0.02),
          P(r.d1, rr + 0.45, yF + 0.02), P(r.d0, rr + 0.45, yF + 0.02), CL.brassD, M.brassD, [0, 1, 0]);
        // 门楣上的发光招牌（颜色按店铺主题：货运侧偏青、主厅侧偏暖）
        const sA = (r.d0 + r.d1) / 2;
        const sHw = (r.d1 - r.d0) * 1.12;
        const signCol = r.theme === 'office' || r.theme === 'parts' ? CL.cyan : CL.warm;
        b.quad(P(sA - sHw, rr + 0.06, yy1 + 0.8), P(sA + sHw, rr + 0.06, yy1 + 0.8),
          P(sA + sHw, rr + 0.06, yy1 + 2.2), P(sA - sHw, rr + 0.06, yy1 + 2.2), signCol, M.win,
          [Math.cos(sA) * nr, 0, Math.sin(sA) * nr]);
        // 雨棚（黄铜杆 + 帆布）
        at(b, sA, rr + nr * 1.5, yy1 + 2.75);
        box(b, 2.4, 0.14, 5.2, mulc(CL.wallD, 0.95), M.wallD, { topCol: CL.brass });
        b.pop();
        at(b, sA, rr + nr * 2.35, yy1 + 2.55);
        box(b, 0.14, 0.26, 5.2, CL.brass, M.brass);
        b.pop();
      }
    }
    for (let k = 0; k < 5; k++) {
      const u = 0.10 + (0.80 * k) / 4;
      const a = backAngle(h, u);
      const dA = 3.1 / rr;
      const N = [nr, 0, 0];
      const Nw = [Math.cos(a) * nr, 0, Math.sin(a) * nr];
      b.quad(P(a - dA, rr + nr * 0.02, yF + 0.5), P(a + dA, rr + nr * 0.02, yF + 0.5),
        P(a + dA, rr + nr * 0.02, yF + 7.2), P(a - dA, rr + nr * 0.02, yF + 7.2), CL.recess, M.recess, [nr, 0, 0]);
      b.quad(P(a - dA * 0.84, rr + nr * 0.12, yF + 0.9), P(a + dA * 0.84, rr + nr * 0.12, yF + 0.9),
        P(a + dA * 0.84, rr + nr * 0.12, yF + 6.7), P(a - dA * 0.84, rr + nr * 0.12, yF + 6.7),
        k % 2 ? CL.warmD : CL.cyanD, M.win, Nw);
      // 招牌 + 雨棚（黄铜杆 + 帆布）
      b.quad(P(a - dA, rr + nr * 0.5, yF + 7.5), P(a + dA, rr + nr * 0.5, yF + 7.5),
        P(a + dA, rr + nr * 0.5, yF + 8.3), P(a - dA, rr + nr * 0.5, yF + 8.3), k % 3 === 1 ? CL.cyan : CL.warm, M.glow, Nw);
      at(b, a, rr + nr * 1.1, yF + 7.3);
      box(b, 2.2, 0.12, 6.4, mulc(CL.wallD, 0.95), M.wallD);
      b.pop();
      at(b, a, rr + nr * 2.15, yF + 7.05);
      box(b, 0.16, 0.3, 6.4, CL.brass, M.brass);
      b.pop();
      void N;
    }
  }
  // ---- 中央水池（黄铜盆 + 发光水面 + 三层喷柱）
  {
    const a = backAngle(h, 0.46);
    at(b, a, 601, yF + 0.45);
    cylinder(b, 16, 4.2, 4.5, 0.9, CL.brassD, M.brassD, { caps: false });
    b.pop();
    at(b, a, 601, yF + 0.86);
    cylinder(b, 16, 3.9, 3.9, 0.10, mulc(CL.cyanD, 1.05), M.glowSoft, { caps: true });
    b.pop();
    at(b, a, 601, yF + 2.0);
    cylinder(b, 8, 0.7, 0.5, 2.6, CL.brass, M.brass, { caps: false });
    b.pop();
    for (const [dy, rr, ss] of [[2.7, 2.1, 0.9], [3.5, 1.4, 0.7], [4.2, 0.8, 0.5]]) {
      at(b, a, 601, yF + dy);
      cylinder(b, 12, rr, rr - 0.15, 0.16, CL.brassHi, M.brassHi, { caps: false });
      b.pop();
      at(b, a, 601, yF + dy + 0.55);
      sphere(b, ss, mulc(CL.warm, 1.15), M.glow, { rings: 3, seg: 6, jitter: 0 });
      b.pop();
    }
  }
  // ---- 长椅 4（两侧交替）+ 花池 4 + 灯柱 6
  for (let k = 0; k < 4; k++) {
    const a = backAngle(h, 0.30 + 0.42 * (k / 3));
    const rr = k % 2 ? 586 : 616;
    at(b, a, rr, yF + 0.5);
    box(b, 1.6, 0.16, 3.2, mulc(CL.velvet, 1.12), M.velvet, { topCol: CL.brassD });
    b.pop();
    at(b, a, rr + (k % 2 ? -0.7 : 0.7), yF + 1.0);
    box(b, 0.16, 0.95, 3.2, CL.velvet, M.velvet, { topCol: CL.brass });
    b.pop();
    for (const s of [-1.2, 1.2]) {
      at(b, a + s / rr, rr, yF + 0.26);
      box(b, 1.4, 0.52, 0.14, CL.brassD, M.brassD);
      b.pop();
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = backAngle(h, 0.16 + 0.22 * k);
    const rr = k % 2 ? 583 : 619;
    at(b, a, rr, yF + 0.5);
    cylinder(b, 8, 1.15, 1.3, 1.0, CL.brassD, M.brassD, { caps: false });
    b.pop();
    at(b, a, rr, yF + 4.0);
    sphere(b, 0.9, k % 2 ? C.leaf : C.leafLight, M.wall, { rings: 3, seg: 6, jitter: 0.1 });
    b.pop();
  }
  for (let k = 0; k < 6; k++) {
    const u = 0.08 + 0.84 * (k / 5);
    const a = backAngle(h, u);
    const rr = k % 2 ? 579 : 623;
    at(b, a, rr, yF + 2.6);
    cylinder(b, 8, 0.24, 0.18, 5.2, CL.brassD, M.brassD, { y0: -2.6, caps: false });
    b.pop();
    at(b, a, rr, yF + 5.4);
    sphere(b, 0.42, mulc(CL.warm, 1.3), M.glow, { rings: 3, seg: 6, jitter: 0 });
    b.pop();
    at(b, a, rr, yF + 6.0);
    lathe(b, [[0.6, 0], [0.3, 0.5], [0.08, 0.95]], 8, CL.brassHi, M.brass, { smooth: false });
    b.pop();
  }
  // ---- 吊灯 5 盏（横跨街道的吊杆 + 灯笼）
  for (let k = 0; k < 5; k++) {
    const u = 0.12 + 0.76 * (k / 4);
    const a = backAngle(h, u);
    at(b, a, 601, yC - 1.1);
    box(b, 44, 0.12, 0.12, CL.brassD, M.brassD);
    b.pop();
    at(b, a, 601, yC - 2.2);
    lathe(b, [[0.9, 0], [1.1, 0.35], [0.75, 0.9], [0.3, 1.3]], 10, CL.brass, M.brass, { smooth: false });
    b.pop();
    at(b, a, 601, yC - 3.2);
    sphere(b, 0.4, mulc(CL.warm, 1.3), M.glow, { rings: 3, seg: 6, jitter: 0 });
    b.pop();
  }
  // ---- 街面小摊 / 货箱 / 吊招牌（让后街不空）
  for (let k = 0; k < 3; k++) {
    const u = 0.24 + 0.26 * k;
    const a = backAngle(h, u);
    const rr = k % 2 ? 583 : 620;
    at(b, a, rr, yF + 1.3);
    box(b, 2.6, 2.6, 2.2, mulc(CL.market, 0.92 + 0.08 * (k % 2)), M.market, { topCol: CL.brass });
    b.pop();
    at(b, a, rr, yF + 2.9);
    box(b, 3.2, 0.18, 2.8, k % 2 ? CL.warm : CL.cyan, M.glowSoft);
    b.pop();
    for (const s of [-0.8, 0.8]) {
      at(b, a + s / rr, rr, yF + 0.3);
      box(b, 0.5, 0.6, 0.5, CL.hatch, M.hatch);
      b.pop();
    }
  }
  for (let k = 0; k < 5; k++) {
    const a = backAngle(h, 0.14 + 0.72 * (k / 4));
    const rr = k % 2 ? 578 : 628;
    at(b, a, rr, yF + 0.7);
    box(b, 1.3, 1.4, 1.3, k % 2 ? CL.hatch : CL.tank, M.hatch, { topCol: CL.tank });
    b.pop();
  }
  for (let k = 0; k < 3; k++) {
    const a = backAngle(h, 0.3 + 0.2 * k);
    at(b, a, 601, yC - 4.4);
    box(b, 5.4, 1.2, 0.16, CL.hatch, M.hatch, { topCol: CL.warn });
    b.pop();
  }
  // ---- 尽头墙：星图龛（星尘点 + 黄铜圆环 + 长椅）
  const aEnd = a1 - dir * 0.0002;
  radialFace(b, aEnd, rI, rO, yF, yC, CL.wall, M.wall, -dir, null);
  for (const [rr, nc] of [[rI + 4, 1], [rO - 4, -1]]) {
    at(b, aEnd + dir * 0.0006, rr, (yF + yC) / 2);
    box(b, 1.0, yC - yF, 1.8, CL.wallD, M.wall, { topCol: CL.cornice });
    b.pop();
    void nc;
  }
  radialFace(b, aEnd + dir * 0.0006, rI, rO, yC - 1.6, yC - 1.15, CL.brass, M.brass, -dir, null);
  radialFace(b, aEnd + dir * 0.0006, rI, rO, yF + 1.0, yF + 1.36, CL.brassD, M.brassD, -dir, null);
  {
    const N = mulc(TNG(aEnd), -dir);
    const rc2 = 601, hw2 = 8.4, yb = yF + 1.8, ht2 = 12.4;
    b.quad(P(aEnd, rc2 - hw2, yb), P(aEnd, rc2 + hw2, yb), P(aEnd, rc2 + hw2, yb + ht2), P(aEnd, rc2 - hw2, yb + ht2), mixc(CL.recess, C.cyanGlow, 0.12), M.recess, N);
    // 黄铜边框
    for (const [r0, r1, y0, y1] of [[rc2 - hw2 - 0.5, rc2 - hw2, yb, yb + ht2], [rc2 + hw2, rc2 + hw2 + 0.5, yb, yb + ht2],
      [rc2 - hw2 - 0.5, rc2 + hw2 + 0.5, yb + ht2, yb + ht2 + 0.45], [rc2 - hw2 - 0.5, rc2 + hw2 + 0.5, yb - 0.45, yb]]) {
      b.quad(P(aEnd - dir * 0.00025, r0, y0), P(aEnd - dir * 0.00025, r1, y0),
        P(aEnd - dir * 0.00025, r1, y1), P(aEnd - dir * 0.00025, r0, y1), CL.brass, M.brass, N);
    }
    const g = mulberry32(SEED ^ 0x9e37);
    for (let i = 0; i < 64; i++) {
      const gx = rc2 - hw2 * 0.92 + g() * hw2 * 1.84;
      const gy = yb + 0.6 + g() * (ht2 - 1.4);
      const s = 0.07 + g() * 0.14;
      b.quad(P(aEnd - dir * 0.0003, gx - s, gy - s), P(aEnd - dir * 0.0003, gx + s, gy - s),
        P(aEnd - dir * 0.0003, gx + s, gy + s), P(aEnd - dir * 0.0003, gx - s, gy + s), i % 3 ? CL.cyan : CL.warm, i % 5 ? M.glow : M.win, N);
    }
    // 黄铜圆环（星图罗盘边）
    for (let i = 0; i < 24; i++) {
      const t0 = (TAU * i) / 24, t1 = (TAU * (i + 1)) / 24;
      const R = 3.0;
      const p0 = [rc2 + R * Math.cos(t0), yb + 4.8 + R * Math.sin(t0)];
      const p1 = [rc2 + R * Math.cos(t1), yb + 4.8 + R * Math.sin(t1)];
      b.quad(P(aEnd - dir * 0.0005, p0[0], p0[1]), P(aEnd - dir * 0.0005, p1[0], p1[1]),
        P(aEnd - dir * 0.0005, p1[0], p1[1] + 0.18), P(aEnd - dir * 0.0005, p0[0], p0[1] + 0.18), CL.brass, M.brass, N);
    }
    // 龛前长椅
    at(b, aEnd - dir * (1.6 / 600), 601, yF + 0.5);
    box(b, 1.6, 0.16, 4.4, mulc(CL.velvet, 1.1), M.velvet, { topCol: CL.brassD });
    b.pop();
  }
  // ---- 近端墙（后街一侧，带星门洞）
  const aN = a0 + dir * (B.wallT / 600);
  radialFace(b, aN, rI, rO, yF, yC, mulc(CL.wall, 0.97), M.wall, dir, { r0: B.gateR0, r1: B.gateR1, y0: B.gateY0, y1: B.gateY1 });
  doorTrim(b, aN + dir * (0.06 / 600), { r0: B.gateR0, r1: B.gateR1, y0: B.gateY0, y1: B.gateY1 }, dir, 0.5, CL.brassHi, M.brassHi);
}

// ---------------------------------------------------------------- 9. 灯光 / 光斑
// 点光预算：每座厅 3 盏 + 后街 1 盏 = 8（模块上限 8）。
function buildHallLights(ctx, h) {
  const add = (t, r, y, col, range, int) => ctx.points.push({ p: hallPoint(h, t, r, y), col, range, int });
  add(0.16, 592, 2.0, mulc(C.warmGlow, 0.95), 240, 0.72);
  add(0.52, 601, 6.0, mulc(C.warmGlow, 0.9), 280, 0.80);
  add(0.86, 596, 2.0, mulc(C.cyanGlow, 0.85), 240, 0.62);
  const lan = (t, r, y, size, col, alpha, shape = 1) => ctx.lanterns.push({ p: hallPoint(h, t, r, y), size, rot: 0, alpha, shape, col });
  for (let k = 0; k < 3; k++) lan(0.2 + 0.3 * k, 601, 10.6, 5.2, mulc(C.warmGlow, 1.1), 0.42);
  lan(0.06, 601, 0.2, 3.4, mulc(h.variant === 'grand' ? C.warmGlow : C.cyanGlow, 1.0), 0.38);
  lan(0.5, 601, 19.0, 8.0, mulc(C.warmGlow, 1.0), 0.22);
}
function buildBackLights(ctx, h) {
  const B = h.rp.BACK;
  const add = (u, r, y, col, range, int) => {
    const a = backAngle(h, u);
    ctx.points.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], col, range, int });
  };
  add(0.5, 601, -6.0, mulc(C.warmGlow, 0.92), 190, 0.60);
  const lan = (u, r, y, size, col, alpha, shape = 1) => {
    const a = backAngle(h, u);
    ctx.lanterns.push({ p: [Math.cos(a) * r, y, Math.sin(a) * r], size, rot: 0, alpha, shape, col });
  };
  lan(0.24, 601, B.yCeil - 3.2, 3.0, mulc(C.warmGlow, 1.05), 0.36);
  lan(0.5, 601, B.yCeil - 3.2, 3.4, mulc(C.warmGlow, 1.05), 0.38);
  lan(0.76, 601, B.yCeil - 3.2, 3.0, mulc(C.warmGlow, 1.05), 0.36);
  lan(0.92, 601, -12.0, 4.0, mulc(C.cyanGlow, 0.95), 0.26);
}

// ---------------------------------------------------------------- 9b. 室内浮尘（动态 billboard，Round 22）
// 两座厅 + 后街里慢慢漂的暖/青小光点（和太空光尘同一套系统，但只在这个封闭空间里）。
function buildDust(ctx, rp) {
  if (!ctx.bbDyn) return;
  const rnd = mulberry32(SEED ^ 0x5eed);
  const motes = [];
  for (const h of rp.HALLS) {
    for (let i = 0; i < 230; i++) {
      const inBack = i % 4 === 3;
      const a = inBack ? backAngle(h, rnd()) : hallAngle(h, rnd());
      const rin = inBack ? rp.BACK.rIn + 3 : rp.HALL.rIn + 4;
      const rout = inBack ? rp.BACK.rOut - 3 : rp.HALL.rOut - 4;
      const r = rin + rnd() * (rout - rin);
      const yTop = inBack ? rp.BACK.yCeil - 2 : rp.HALL.yCeil - 2;
      const y = rp.HALL.yFloor + 2.5 + rnd() * (yTop - rp.HALL.yFloor - 3);
      motes.push({
        x: Math.cos(a) * r, y, z: Math.sin(a) * r,
        sz: 0.22 + rnd() * 0.55,
        al: 0.10 + rnd() * 0.16,
        w1: 0.02 + rnd() * 0.05, w2: 0.015 + rnd() * 0.04,
        ph: rnd() * TAU,
        a1: 0.5 + rnd() * 1.8, a2: 0.4 + rnd() * 1.4,
        col: rnd() < 0.62 ? mulc(C.warmGlow, 1.0) : mulc(C.cyanGlow, 0.95),
      });
    }
  }
  ctx.bbDyn.push({
    name: 'ringDust',
    additive: true,
    fill(t, bb) {
      for (const m of motes) {
        bb.add(m.x + Math.sin(t * m.w1 + m.ph) * m.a1,
          m.y + Math.sin(t * m.w2 + m.ph * 1.7) * m.a2,
          m.z + Math.cos(t * m.w1 * 0.83 + m.ph) * m.a1,
          m.sz, m.ph, m.al, 0, m.col);
      }
    },
  });
}

// ---------------------------------------------------------------- 10. 入口
export function buildRingInterior(b, ctx) {
  const rp = RP();
  const H = rp.HALL;
  for (const hh of rp.HALLS) {
    const h = { H, rp, key: hh.key, name: hh.name, side: hh.side, variant: hh.variant,
      aDoor: hh.aDoor, aFar: hh.aFar, a0: hh.aDoor, a1: hh.aFar,
      dir: hh.dir, backA0: hh.backA0, backA1: hh.backA1, backMid: hh.backMid, backHalfArc: hh.backHalfArc,
      lookA: hh.lookA, lookHalf: hh.lookHalf };
    const rnd = mulberry32(SEED ^ (h.side > 0 ? 0x2a : 0x35));
    buildFloor(b, h);
    buildCeiling(b, h);
    buildInnerWall(b, h);
    buildOuterWall(b, h);
    buildPortal(b, h);
    buildFarWall(b, h);
    buildBackStreet(b, h);
    buildColumns(b, h);
    if (h.variant === 'grand') buildPropsGrand(b, h); else buildPropsFreight(b, h);
    buildHallLights(ctx, h);
    buildBackLights(ctx, h);
    void rnd;
  }
  buildDust(ctx, rp);
}

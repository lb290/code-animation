// ============================================================================
// ring-arcade.js — ASTRA · ROUND 25 · 环带店铺 / THE RING ARCADE SHOPS
// OWNER: agent "ring-arcade".  Contract: ring-interior-plan.js 的 ARCADE + palette C.
//
// 用户委托（2026-12-02）：「把环形可以进入的房间增加更多」。
// 环带主厅 / 环带内街（R21）已经有两条后街（R22），这一轮在后街**朝 hub 的内墙**上开 4 道门洞，
// 门后是 4 间可进入的街边小店——两座厅各 4 间，共 **8 间可进入的房间**：
//   主厅侧：星图书店 / 环心咖啡 / 钟表铺 / 花房
//   内街侧：调度室 / 热食摊 / 零件铺 / 织补铺
// 房间尺度：环向 ≈11.3 m × 径向 11.5 m（r 562.5..574）× 净高 9.6 m（y −19.2..−9.6），
// 和"街边小店"一个量级；门洞 4.0 m × 6.4 m（下沿 = 地面，没有门槛），从街上直接走/飞进去。
//
// FRAME: 世界坐标直接建模（和 ring-interior 同一套）：P(a,r,y) = (cos a·r, y, sin a·r)。
//   房间角度范围 a0..a1 与门洞角度 d0..d1 全部来自 ring-interior-plan.js 的 ARCADE（不各算一份）。
// 分工：**门洞、门套、招牌、雨棚在 ring-interior.js**（那是后街墙的一部分）；
//   本模块只建门后的房间：地面 / 天花 / 侧墙 / 内墙 / 门内侧墙 / 陈设 / 灯。
// DETERMINISM: 自己的 mulberry32(0x25A7C0DE ^ 房间序号)，不用 Math.random / Date。
// 预算：本模块 ≤90k tri；点光 ≤8（每间 1 盏）；静态 billboard ≤24。
// ============================================================================
import { box, cylinder, sphere, lathe, m4, mulc, mixc, rgb, mulberry32, TAU, disc } from './engine.js';
import { C } from './palette.js';
import { RP } from './ring-interior-plan.js';

const PI = Math.PI;
const SEED = 0x25A7C0DE;
const P = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// ---------------------------------------------------------------- 色板 / 材质
// 环站血统：象牙白墙 + 黄铜收边 + 深色石头地面；每个主题只换主色和木色。
const CL = {
  wall: mixc(C.ivoryDark, C.panelDark, 0.62),
  wallD: mixc(C.panelDark, C.steelDark, 0.52),
  cornice: mixc(C.ivoryShade, C.brassDark, 0.18),
  base: mixc(C.ivoryDark, rgb('#4a3826'), 0.42),
  brass: C.brass,
  brassHi: C.brassHi,
  brassD: C.brassDark,
  deck: mixc(C.panel, C.steelDark, 0.42),
  stone: mixc(C.panel, rgb('#6a6250'), 0.55),
  ceiling: mixc(C.panelDark, C.panel, 0.55),
  beam: mixc(C.brassDark, C.ivoryShade, 0.30),
  recess: C.panelDark,
  cream: mixc(C.ivory, C.warmGlow, 0.06),
  paper: rgb('#e9e3d0'),
  wood: rgb('#6b4a2c'),
  woodD: rgb('#4a3018'),
  velvet: rgb('#5a1f2c'),
  soil: C.soil,
  leaf: C.leaf,
  leafL: C.leafLight,
  steel: C.steel,
  steelD: C.steelDark,
  glass: C.glass,
  cyan: C.cyanGlow,
  cyanD: mulc(C.cyanGlow, 0.6),
  warm: C.warmGlow,
  amber: C.amber,
  ember: C.ember,
  pink: C.bloomPink,
  red: rgb('#c2452f'),
  warn: rgb('#ff5a4a'),
};
const M = {
  floor: [0.030, 0.20], floorB: [0.026, 0.24], stone: [0.032, 0.18],
  wall: [0.030, 0.26], wallD: [0.030, 0.20], base: [0.040, 0.22], cornice: [0.030, 0.32],
  beam: [0.025, 0.22], ceiling: [0.024, 0.18], recess: [0.045, 0.12],
  brass: [0.06, 0.84], brassHi: [0.08, 0.92], brassD: [0.05, 0.62],
  wood: [0.035, 0.18], woodD: [0.03, 0.14],
  paper: [0.05, 0.10], fabric: [0.04, 0.12], velvet: [0.05, 0.10],
  glass: [0.42, 0.55], panelGlow: [0.58, 0.20], glow: [0.90, 0.18], glowSoft: [0.48, 0.16],
  panelDim: [0.30, 0.18],
  leaf: [0.03, 0.16], steel: [0.03, 0.30], steelD: [0.03, 0.20],
  warn: [0.88, 0.06], paint: [0.05, 0.14],
};

// 每个主题的主色（灯光 / 展示板 / 门内招牌）
const TH = {
  book:   { light: C.warmGlow, warm: rgb('#c98a4a'), floor: rgb('#5a4126'), floorB: rgb('#6b4e2e') },
  cafe:   { light: C.warmGlow, warm: rgb('#b8723c'), floor: rgb('#4a3a2c'), floorB: rgb('#5e4a36') },
  clock:  { light: C.cyanGlow, warm: C.brassHi, floor: rgb('#3a3f52'), floorB: rgb('#464c62') },
  bloom:  { light: C.warmGlow, warm: C.leafLight, floor: rgb('#6a6354'), floorB: rgb('#7d7564') },
  office: { light: C.cyanGlow, warm: C.cyanGlow, floor: rgb('#2f3646'), floorB: rgb('#3a4256') },
  noodle: { light: C.amber, warm: C.ember, floor: rgb('#4a4038'), floorB: rgb('#5a4c40') },
  parts:  { light: C.cyanGlow, warm: C.steel, floor: rgb('#2f3442'), floorB: rgb('#3a4050') },
  tailor: { light: C.warmGlow, warm: rgb('#d9a0a8'), floor: rgb('#4a3a34'), floorB: rgb('#5a4840') },
};

// ---------------------------------------------------------------- 基础面元（与 ring-interior 同款）
function surf(b, a0, a1, r0, y0, r1, y1, col, mat, nr, ny) {
  const p00 = P(a0, r0, y0), p10 = P(a1, r0, y0), p11 = P(a1, r1, y1), p01 = P(a0, r1, y1);
  if (nr === 0) { b.quad(p00, p10, p11, p01, col, mat, [0, ny, 0]); return; }
  const n00 = [Math.cos(a0) * nr, ny, Math.sin(a0) * nr];
  const n10 = [Math.cos(a1) * nr, ny, Math.sin(a1) * nr];
  b.tri(p00, p10, p11, col, mat, n00, n10, n10);
  b.tri(p00, p11, p01, col, mat, n00, n10, n00);
}
function revWall(b, a0, a1, r, y0, y1, col, mat, nr) { surf(b, a0, a1, r, y0, r, y1, col, mat, nr, 0); }
function annulus(b, a0, a1, r0, r1, y, col, mat, ny) {
  b.quad(P(a0, r0, y), P(a1, r0, y), P(a1, r1, y), P(a0, r1, y), col, mat, [0, ny, 0]);
}
function sweep(a0, a1, n, fn) {
  for (let i = 0; i < n; i++) {
    const t0 = i / n, t1 = (i + 1) / n;
    fn(a0 + (a1 - a0) * t0, a0 + (a1 - a0) * t1, i);
  }
}
function at(b, a, r, y) { b.push(m4.mul(m4.translate(P(a, r, y)), m4.rotY(-a))); }
// 平直径向墙（法线 = TNG(a)·dir）
function radialFace(b, a, r0, r1, y0, y1, col, mat, dir) {
  if (r1 - r0 < 1e-4 || y1 - y0 < 1e-4) return;
  const N = mulc([-Math.sin(a), 0, Math.cos(a)], dir);
  b.quad(P(a, r0, y0), P(a, r1, y0), P(a, r1, y1), P(a, r0, y1), col, mat, N);
}
// 地面上沿半径方向的一条窄条（从 r0 到 r1，角度 a±hw）
function radialStrip(b, a, hw, r0, r1, y, col, mat) {
  b.quad(P(a - hw, r0, y), P(a + hw, r0, y), P(a + hw, r1, y), P(a - hw, r1, y), col, mat, [0, 1, 0]);
}
// 本地盒（+X 径向 / +Z 环向 / +Y 上）
function bx(b, a, r, y, dx, dy, dz, col, mat, opts) { at(b, a, r, y); box(b, dx, dy, dz, col, mat, opts); b.pop(); }
function cy(b, a, r, y, seg, r0, r1, h, col, mat, opts) { at(b, a, r, y); cylinder(b, seg, r0, r1, h, col, mat, opts); b.pop(); }
function sp(b, a, r, y, rad, col, mat, opts) { at(b, a, r, y); sphere(b, rad, col, mat, opts); b.pop(); }
// 环向偏移（du 米）/ 径向偏移的简写
const aoff = (a, du, r) => a + du / r;

// ---------------------------------------------------------------- 房间壳体
// 地面 / 天花 / 内墙（r=rIn，朝房间 +r）/ 两侧墙 / 门内侧墙（r=rOut−0.10，朝房间 −r）
// 门洞角度 d0..d1、门高 doorH 全部来自契约。
function buildShell(b, room, A, th) {
  const { a0, a1, d0, d1 } = room;
  const { rIn, rOut, yFloor: yF, yCeil: yC } = A;
  const yTop = yF + A.doorH;
  const w = a1 - a0;

  // ---- 地面：深色石板 + 8 条环向拼板 + 中央过道 + 门槛线
  annulus(b, a0, a1, rIn, rOut, yF, th.floor, M.stone, 1);
  sweep(a0, a1, 8, (x0, x1, i) => annulus(b, x0, x1, rIn + 0.55, rOut - 0.55, yF + 0.012,
    i % 2 ? th.floorB : mulc(th.floor, 0.92), M.floorB, 1));
  radialStrip(b, room.angle, 0.62 / A.rIn, rIn + 0.4, rOut - 0.2, yF + 0.018, mulc(CL.brassD, 0.9), M.brassD);
  radialStrip(b, room.angle, 0.10 / A.rIn, rIn + 0.4, rOut - 0.2, yF + 0.026, CL.brassHi, M.brassHi);
  for (const rr of [rIn + 0.28, rOut - 0.28]) revWall(b, a0, a1, rr, yF, yF + 0.02, CL.brassD, M.brassD, 0);
  // 门口铜门槛（门内侧）
  b.quad(P(d0, rOut - 0.9, yF + 0.02), P(d1, rOut - 0.9, yF + 0.02), P(d1, rOut - 0.1, yF + 0.02), P(d0, rOut - 0.1, yF + 0.02), CL.brass, M.brass, [0, 1, 0]);

  // ---- 天花：深色板 + 4 根径向梁 + 2 块发光顶板 + 一圈檐口
  annulus(b, a0, a1, rIn, rOut, yC, CL.ceiling, M.ceiling, -1);
  for (let k = 0; k < 4; k++) {
    const a = a0 + w * (0.14 + 0.24 * k);
    bx(b, a, (rIn + rOut) / 2, yC - 0.34, rOut - rIn - 0.7, 0.68, 0.46, CL.beam, M.beam, { topCol: CL.brassD });
  }
  for (const [u0, u1] of [[0.10, 0.27], [0.32, 0.47], [0.53, 0.68], [0.73, 0.90]]) {
    const s0 = a0 + w * u0, s1 = a0 + w * u1;
    annulus(b, s0, s1, rIn + 2.6, rOut - 2.6, yC - 0.05, mulc(mixc(C.ivoryShade, C.warmGlow, 0.35), 0.85), M.panelDim, -1);
    annulus(b, s0 - 0.004, s0, rIn + 2.0, rOut - 2.0, yC - 0.04, CL.brassD, M.brassD, -1);
    annulus(b, s1, s1 + 0.004, rIn + 2.0, rOut - 2.0, yC - 0.04, CL.brassD, M.brassD, -1);
  }
  for (const rr of [rIn + 0.35, rOut - 0.35]) annulus(b, a0, a1, rr - 0.28, rr + 0.28, yC - 0.02, CL.brassD, M.brassD, -1);

  // ---- 内墙（r = rIn，法线 +r 朝房间）：墙裙 + 主墙 + 檐口 + 展示板
  revWall(b, a0, a1, rIn, yF, yF + 1.25, CL.base, M.base, 1);
  revWall(b, a0, a1, rIn, yF + 1.25, yC - 0.8, CL.wall, M.wall, 1);
  revWall(b, a0, a1, rIn, yC - 0.8, yC, CL.cornice, M.cornice, 1);
  revWall(b, a0, a1, rIn + 0.02, yF + 1.25, yF + 1.34, CL.brassD, M.brassD, 1);
  revWall(b, a0, a1, rIn + 0.02, yC - 0.9, yC - 0.82, CL.brass, M.brass, 1);
  // 背墙中央的凹龛 + 黄铜框：主题招牌 / 星图 / 菜单放在这里（各主题自己填内容）
  {
    const sA = room.angle, sHw = w * 0.26, yy0 = yF + 2.35, yy1 = yC - 1.45;
    revWall(b, sA - sHw, sA + sHw, rIn + 0.04, yy0, yy1, CL.recess, M.recess, 1);
    const fw = 0.11 / rIn, fd = 0.14;
    revWall(b, sA - sHw - fw, sA - sHw, rIn + 0.09, yy0 - fd, yy1 + fd, CL.brassHi, M.brassHi, 1);
    revWall(b, sA + sHw, sA + sHw + fw, rIn + 0.09, yy0 - fd, yy1 + fd, CL.brassHi, M.brassHi, 1);
    revWall(b, sA - sHw - fw, sA + sHw + fw, rIn + 0.09, yy1, yy1 + fd, CL.brassHi, M.brassHi, 1);
    revWall(b, sA - sHw - fw, sA + sHw + fw, rIn + 0.09, yy0 - fd, yy0, CL.brassHi, M.brassHi, 1);
    // 龛前的长条台（收银/展示），台面黄铜
    bx(b, sA, rIn + 0.62, yF + 1.05, 0.82, 0.16, sHw * 2 * rIn * 0.94, CL.woodD, M.woodD, { topCol: CL.brassD });
    bx(b, sA, rIn + 0.62, yF + 0.52, 0.70, 1.0, 0.30, CL.woodD, M.woodD);
    bx(b, sA, rIn + 0.62, yF + 0.52, 0.70, 1.0, sHw * 2 * rIn * 0.9, CL.woodD, M.woodD);
  }
  // 内墙两侧壁柱（结构感）
  for (const u of [0.055, 0.945]) {
    const a = a0 + w * u;
    bx(b, a, rIn + 0.30, (yF + yC) / 2, 0.55, yC - yF, 0.75, mulc(CL.wallD, 1.02), M.wall, { topCol: CL.cornice });
    bx(b, a, rIn + 0.30, yF + 0.55, 0.68, 0.55, 0.9, CL.brassD, M.brassD);
    bx(b, a, rIn + 0.30, yC - 0.55, 0.68, 0.50, 0.9, CL.brass, M.brass);
  }

  // ---- 两侧墙（径向平面）：墙裙 + 主墙 + 檐口 + 壁柱
  for (const [sa, dir] of [[a0, 1], [a1, -1]]) {
    radialFace(b, sa, rIn, rOut, yF, yC, CL.wall, M.wall, dir);
    radialFace(b, sa + dir * (0.02 / ((rIn + rOut) / 2)), rIn, rOut, yF, yF + 1.25, CL.base, M.base, dir);
    radialFace(b, sa + dir * (0.02 / ((rIn + rOut) / 2)), rIn, rOut, yC - 0.8, yC, CL.cornice, M.cornice, dir);
    // 竖向木护墙板线脚：每 2.4 m 一道
    for (let k = 0; k < 4; k++) {
      const rb = rIn + 1.0 + k * 2.55;
      radialFace(b, sa + dir * (0.030 / ((rIn + rOut) / 2)), rb, rb + 0.08, yF + 1.25, yC - 0.8, CL.wallD, M.wallD, dir);
    }
    // 两根壁柱把长墙分三段
    const rmid = (rIn + rOut) / 2;
    for (const rr of [rIn + 2.4, rOut - 2.4]) {
      const aa = sa + (dir * 0.26) / rmid;
      at(b, aa, rr, (yF + yC) / 2);
      box(b, 0.55, yC - yF, 0.55, mulc(CL.wall, 1.04), M.wall, { topCol: CL.cornice });
      b.pop();
      at(b, aa, rr, yF + 0.62);
      box(b, 0.72, 0.62, 0.72, CL.brassD, M.brassD);
      b.pop();
      at(b, aa, rr, yC - 0.62);
      box(b, 0.72, 0.50, 0.72, CL.brass, M.brass);
      b.pop();
    }
  }

  // ---- 门内侧墙（r = rOut − 0.10，法线 −r）：洞左右 + 门楣 + 黄铜贴脸
  const rF = rOut - 0.10;
  revWall(b, a0, d0, rF, yF, yC, CL.wallD, M.wallD, -1);
  revWall(b, d1, a1, rF, yF, yC, CL.wallD, M.wallD, -1);
  revWall(b, d0, d1, rF, yTop, yC, CL.wallD, M.wallD, -1);
  revWall(b, a0, d0, rF, yF, yF + 1.25, CL.base, M.base, -1);
  revWall(b, d1, a1, rF, yF, yF + 1.25, CL.base, M.base, -1);
  revWall(b, a0, a1, rF, yC - 0.8, yC, CL.cornice, M.cornice, -1);
  // 门洞内套（0.10 m 墙厚的黄铜贴脸）
  const bw = 0.30 / rOut;
  revWall(b, d0 - bw, d0, rF - 0.03, yF, yTop + 0.30, CL.brassHi, M.brassHi, -1);
  revWall(b, d1, d1 + bw, rF - 0.03, yF, yTop + 0.30, CL.brassHi, M.brassHi, -1);
  revWall(b, d0 - bw, d1 + bw, rF - 0.03, yTop, yTop + 0.30, CL.brassHi, M.brassHi, -1);
  for (const [dd, dir] of [[d0, 1], [d1, -1]]) radialFace(b, dd, rF - 0.02, rOut, yF, yTop, CL.brassD, M.brassD, dir);
  b.quad(P(d0, rF - 0.02, yTop), P(d1, rF - 0.02, yTop), P(d1, rOut, yTop), P(d0, rOut, yTop), CL.brassD, M.brassD, [0, -1, 0]);
  // 门内一侧的橱窗（发光，替代"挂画"）
  {
    const s0 = d1 + (a1 - d1) * 0.16, s1 = a1 - (a1 - d1) * 0.16;
    revWall(b, s0, s1, rF + 0.02, yF + 2.0, yF + 5.2, th.warm, M.glowSoft, -1);
    revWall(b, s0 - 0.004, s0, rF + 0.03, yF + 1.85, yF + 5.35, CL.brassD, M.brassD, -1);
    revWall(b, s1, s1 + 0.004, rF + 0.03, yF + 1.85, yF + 5.35, CL.brassD, M.brassD, -1);
  }
}

// ---------------------------------------------------------------- 灯具
function roomLight(ctx, room, A, th, idx) {
  const r = (A.rIn + A.rOut) / 2;
  ctx.points.push({ p: P(room.angle, r, A.yCeil - 1.6), col: mulc(th.light, 1.0), range: 46, int: 1.25 });
  // 两枚静态光斑：吊灯罩 + 门内暖光（billboard 由 main 统一相机朝向）
  ctx.lanterns.push({ p: P(room.angle, r, A.yCeil - 1.95), size: 2.2, rot: 0, alpha: 0.42, shape: 1, col: mulc(th.light, 1.0) });
  ctx.lanterns.push({ p: P(room.angle, A.rOut - 1.6, A.yFloor + 3.4), size: 1.4, rot: 0, alpha: 0.26, shape: 4, col: mulc(th.light, 0.9) });
  void idx;
}

// ---------------------------------------------------------------- 每个主题的陈设
// 通用小件（全部 local frame：+X 径向 / +Z 环向 / +Y 上）
function pendant(b, a, r, yTop, col, drop, shade) {
  cy(b, a, r, yTop - drop / 2, 6, 0.035, 0.035, drop, CL.brassD, M.brassD);
  cy(b, a, r, yTop - drop - 0.15, 10, shade, shade * 0.30, 0.32, CL.brass, M.brass, { caps: false });
  sp(b, a, r, yTop - drop - 0.33, 0.15, col, M.glow, { rings: 3, seg: 6 });
}
function stool(b, a, r, y, col) {
  cy(b, a, r, y + 0.30, 8, 0.22, 0.19, 0.58, col, M.velvet);
  cy(b, a, r, y + 0.61, 10, 0.25, 0.25, 0.08, col, M.velvet);
  cy(b, a, r, y + 0.07, 8, 0.27, 0.23, 0.06, CL.steelD, M.steelD);
}
function tableRound(b, a, r, y, rad, topCol) {
  cy(b, a, r, y + 0.86, 14, rad, rad, 0.09, CL.brassHi, M.brassHi, { topCol });
  cy(b, a, r, y + 0.42, 8, 0.08, 0.08, 0.86, CL.brassD, M.brassD);
  cy(b, a, r, y + 0.05, 10, rad * 0.52, rad * 0.46, 0.08, CL.brassD, M.brassD);
}
function crate(b, a, r, y, s, col) { bx(b, a, r, y + s / 2, s, s, s, col, M.wood, { topCol: CL.woodD }); }
function plantPot(b, a, r, y, s, leafCol) {
  cy(b, a, r, y + s * 0.42, 10, s * 0.42, s * 0.52, s * 0.84, CL.amber, M.wood);
  sp(b, a, r, y + s * 1.25, s * 0.62, leafCol, M.leaf, { rings: 3, seg: 7, jitter: 0.22, seed: Math.round(s * 97) });
}
// 后墙置物架：两块侧板 + 背板 + 层板；items(shelfIndex, y, du) 往层板上摆东西
function shelfUnit(b, a, r, y0, width, height, levels, col, mat, items) {
  const hw = width / 2;
  bx(b, aoff(a, -hw, r), r, y0 + height / 2, 0.42, height, 0.12, col, mat);
  bx(b, aoff(a, hw, r), r, y0 + height / 2, 0.42, height, 0.12, col, mat);
  bx(b, a, r + 0.03, y0 + height / 2, 0.10, height, width, mulc(col, 0.8), mat);
  bx(b, a, r, y0 + height + 0.05, 0.5, 0.10, width + 0.12, CL.brassD, M.brassD, { topCol: CL.brass });
  for (let s = 0; s < levels; s++) {
    const yy = y0 + 0.75 + s * ((height - 0.9) / levels);
    bx(b, a, r, yy, 0.44, 0.07, width, col, mat);
    if (items) items(s, yy, a);
  }
}

function propsBook(b, room, A, th, rnd) {
  const { a0, a1 } = room; const w = a1 - a0;
  const { rIn, rOut, yFloor: yF, yCeil: yC } = A;
  // 后墙两侧书架（各 2.3 m 宽 × 4 层），中间凹龛留给"星图古卷"
  for (const u of [0.13, 0.87]) {
    const a = a0 + w * u;
    shelfUnit(b, a, rIn + 0.42, yF + 0.15, 2.4, 5.6, 5, CL.wood, M.wood, (s, yy) => {
      let du = -1.05;
      while (du < 1.0) {
        const bw = 0.13 + rnd() * 0.10;
        const col = [CL.red, CL.paper, CL.amber, CL.velvet, CL.paper, CL.leaf, CL.paper, C.cyanGlow][Math.floor(rnd() * 8)];
        bx(b, aoff(a, du + bw / 2, rIn + 0.66), rIn + 0.66, yy + 0.24 + rnd() * 0.10, 0.26, 0.44 + rnd() * 0.26, bw, col, M.paper);
        du += bw + 0.02;
      }
      // 每层一盏很轻的暖光条，把书脊打出来
      bx(b, a, rIn + 0.52, yy + 0.10, 0.05, 0.04, 2.1, CL.warm, M.panelDim);
    });
  }
  // 凹龛里的星图古卷：黄铜立架 + 两片摊开的"星图页"
  {
    const sA = room.angle;
    // 龛壁上钉一幅星图：小光点 + 几条黄铜连线
    {
      const g = mulberry32(SEED ^ 0x7b00);
      for (let k = 0; k < 26; k++) {
        const aa = sA + (g() - 0.5) * w * 0.44, yy = yF + 2.8 + g() * 3.6;
        bx(b, aa, rIn + 0.10, yy, 0.02, 0.06 + g() * 0.06, 0.06 + g() * 0.06, g() > 0.4 ? CL.paper : CL.warm, M.glowSoft);
      }
    }
    cy(b, sA, rIn + 0.7, yF + 1.55, 8, 0.10, 0.10, 1.5, CL.brassD, M.brassD);
    bx(b, sA, rIn + 0.72, yF + 2.45, 0.30, 0.10, 2.6, CL.woodD, M.woodD);
    bx(b, sA, rIn + 0.60, yF + 2.70, 0.22, 0.52, 2.4, CL.paper, M.paper);
    for (let k = 0; k < 9; k++) {
      const aa = aoff(sA, -1.0 + k * 0.25, rIn + 0.49);
      bx(b, aa, rIn + 0.49, yF + 2.55 + (k % 3) * 0.16, 0.02, 0.08, 0.08, CL.cyan, M.glowSoft);
    }
  }
  // 中央阅读桌 + 4 张凳子 + 摊开的书 + 台灯
  bx(b, room.angle, rIn + 4.3, yF + 0.92, 1.5, 0.12, 3.0, CL.wood, M.wood, { topCol: CL.woodD });
  for (const [du, dr] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) {
    bx(b, aoff(room.angle, du, rIn + 4.3), rIn + 4.3 + dr, yF + 0.46, 0.10, 0.92, 0.10, CL.woodD, M.woodD);
  }
  for (const du of [-1.85, 1.85]) stool(b, aoff(room.angle, du, rIn + 4.3), rIn + 4.3, yF, CL.velvet);
  bx(b, room.angle, rIn + 4.2, yF + 1.04, 0.40, 0.05, 0.60, CL.paper, M.paper);
  bx(b, aoff(room.angle, 0.6, rIn + 4.3), rIn + 4.3, yF + 1.26, 0.24, 0.06, 0.24, CL.brassD, M.brassD);
  cy(b, aoff(room.angle, 0.6, rIn + 4.3), rIn + 4.3, yF + 1.48, 6, 0.05, 0.04, 0.42, CL.brassD, M.brassD);
  bx(b, aoff(room.angle, 0.6, rIn + 4.3), rIn + 4.3, yF + 1.76, 0.32, 0.15, 0.32, CL.warm, M.glow);
  // 左侧：梯子 + 推车书堆；右侧：书堆 + 绿植 + 地毯
  {
    const la = aoff(room.angle, -3.0, rIn + 1.5);
    for (const [du, hh] of [[-0.25, 3.4], [0.25, 3.4]]) bx(b, aoff(la, du, rIn + 1.6), rIn + 1.6, yF + hh / 2, 0.10, hh, 0.10, CL.woodD, M.woodD);
    for (let k = 0; k < 5; k++) bx(b, la, rIn + 1.6, yF + 0.5 + k * 0.62, 0.30, 0.07, 0.7, CL.wood, M.wood);
  }
  for (const [du, s] of [[2.7, 0.5], [3.2, 0.42], [2.95, 0.38]]) crate(b, aoff(room.angle, du, rIn + 2.0), rIn + 2.0, yF + (s === 0.5 ? 0 : 0.5), s, CL.wood);
  plantPot(b, aoff(room.angle, -3.2, rIn + 6.6), rIn + 6.6, yF, 0.9, CL.leafL);
  pendant(b, aoff(room.angle, -0.6, rIn + 3.2), rIn + 3.2, yC, CL.warm, 1.7, 0.62);
  pendant(b, aoff(room.angle, 1.2, rIn + 5.6), rIn + 5.6, yC, CL.warm, 1.5, 0.52);
  b.quad(P(room.angle - 0.9 / rIn, rIn + 2.4, yF + 0.03), P(room.angle + 0.9 / rIn, rIn + 2.4, yF + 0.03),
    P(room.angle + 0.9 / rIn, rIn + 6.6, yF + 0.03), P(room.angle - 0.9 / rIn, rIn + 6.6, yF + 0.03), CL.velvet, M.velvet, [0, 1, 0]);
  void rOut;
}

function propsCafe(b, room, A, th, rnd) {
  const { a0 } = room; const w = room.a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：菜单板（暗光）+ 杯架
  {
    const sA = room.angle;
    const nhw = w * 0.20;
    revWall(b, sA - nhw, sA + nhw, rIn + 0.14, yF + 2.6, yF + 6.6, CL.recess, M.recess, 1);
    revWall(b, sA - nhw * 0.86, sA + nhw * 0.86, rIn + 0.16, yF + 3.4, yF + 5.6, mulc(C.amber, 0.52), M.panelDim, 1);
    for (let k = 0; k < 3; k++) bx(b, sA, rIn + 0.5, yF + 4.0 + k * 0.55, 0.24, 0.06, 0.6, CL.paper, M.paper);
    for (let k = 0; k < 5; k++) cy(b, aoff(sA, -0.6 + k * 0.3, rIn + 0.36), rIn + 0.36, yF + 3.0, 7, 0.09, 0.11, 0.24, CL.paper, M.paper);
  }
  // 吧台（左前，环向长 4.6 m）+ 台面 + 正面灯带
  const ka = a0 + w * 0.26;
  bx(b, ka, rIn + 2.6, yF + 0.58, 1.9, 1.10, 4.8, CL.wood, M.wood, { topCol: CL.woodD });
  bx(b, ka, rIn + 1.75, yF + 1.16, 2.1, 0.10, 5.0, CL.woodD, M.woodD, { topCol: CL.brassD });
  bx(b, ka, rIn + 1.82, yF + 0.36, 0.05, 0.08, 4.4, CL.warm, M.panelGlow);
  // 咖啡机 + 磨豆机 + 杯子
  bx(b, aoff(ka, 1.4, rIn + 2.6), rIn + 2.6, yF + 1.55, 0.62, 0.56, 0.9, CL.steel, M.steel, { topCol: CL.brassD });
  cy(b, aoff(ka, 1.6, rIn + 2.6), rIn + 2.6, yF + 1.88, 8, 0.10, 0.08, 0.20, CL.brass, M.brass);
  cy(b, aoff(ka, 1.95, rIn + 2.6), rIn + 2.6, yF + 1.92, 8, 0.10, 0.08, 0.20, CL.brass, M.brass);
  bx(b, aoff(ka, -0.4, rIn + 2.6), rIn + 2.6, yF + 1.50, 0.45, 0.45, 0.5, CL.brassD, M.brassD);
  for (let k = 0; k < 7; k++) cy(b, aoff(ka, -1.6 + k * 0.2, rIn + 2.6), rIn + 2.6, yF + 1.62, 7, 0.09, 0.11, 0.22, CL.paper, M.paper);
  // 后墙左侧置物架（杯子/豆罐）
  shelfUnit(b, a0 + w * 0.10, rIn + 0.42, yF + 0.15, 2.0, 4.6, 3, CL.wood, M.wood, (s, yy, aa) => {
    for (let k = 0; k < 4; k++) cy(b, aoff(aa, -0.8 + k * 0.55, rIn + 0.42), rIn + 0.42, yy + 0.18, 7, 0.10, 0.12, 0.26, CL.paper, M.paper);
    bx(b, aa, rIn + 0.30, yy + 0.10, 0.04, 0.04, 1.7, CL.warm, M.panelDim);
    void s;
  });
  // 两张圆桌 + 四张凳子
  for (const [u, dr] of [[0.62, 4.8], [0.84, 3.8]]) {
    const a = a0 + w * u;
    tableRound(b, a, rIn + dr, yF, 0.62, CL.brass);
    for (const du of [-0.9, 0.9]) stool(b, aoff(a, du, rIn + dr), rIn + dr, yF, CL.velvet);
    cy(b, aoff(a, 0.18, rIn + dr), rIn + dr, yF + 1.02, 7, 0.07, 0.09, 0.16, CL.paper, M.paper);
  }
  // 三盏吊灯 + 门口绿植 + 外卖纸杯堆
  for (const du of [-1.4, 0, 1.4]) pendant(b, aoff(ka, du, rIn + 3.2), rIn + 3.2, yC, CL.warm, 1.5, 0.5);
  plantPot(b, aoff(room.angle, 3.3, rIn + 6.8), rIn + 6.8, yF, 0.8, CL.leafL);
  for (let k = 0; k < 4; k++) cy(b, aoff(room.angle, -3.3 + k * 0.06, rIn + 5.4), rIn + 5.4, yF + 0.09 + k * 0.16, 7, 0.09, 0.11, 0.15, CL.paper, M.paper);
  void rnd;
}

function propsClock(b, room, A, th, rnd) {
  const { a0 } = room; const w = room.a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：主钟（黄铜大表盘 + 钟摆）+ 放射状黄铜线
  {
    const sA = room.angle;
    at(b, sA, rIn + 0.24, yF + 4.7); b.push(m4.rotZ(PI / 2));
    cylinder(b, 24, 1.05, 1.05, 0.18, CL.brass, M.brass, { caps: true }); b.pop(); b.pop();
    at(b, sA, rIn + 0.36, yF + 4.7); b.push(m4.rotZ(PI / 2));
    cylinder(b, 24, 0.92, 0.92, 0.05, CL.paper, M.paper, { caps: true }); b.pop(); b.pop();
    bx(b, sA, rIn + 0.42, yF + 4.85, 0.04, 0.72, 0.05, CL.brassD, M.brassD);
    bx(b, aoff(sA, 0.38, rIn + 0.42), rIn + 0.42, yF + 4.70, 0.04, 0.05, 0.62, CL.brassD, M.brassD);
    for (let k = 0; k < 12; k++) {
      const aa = aoff(sA, -0.92 + k * 0.167, rIn + 0.42);
      bx(b, aa, rIn + 0.42, yF + 5.55, 0.02, 0.10, 0.05, CL.brassD, M.brassD);
    }
    // 钟摆
    cy(b, sA, rIn + 0.30, yF + 2.9, 6, 0.04, 0.04, 2.2, CL.brassD, M.brassD);
    cy(b, sA, rIn + 0.30, yF + 1.75, 12, 0.30, 0.26, 0.10, CL.brassHi, M.brassHi);
  }
  // 后墙两侧：挂钟层架（大小不一）
  for (const u of [0.13, 0.87]) {
    const a = a0 + w * u;
    shelfUnit(b, a, rIn + 0.42, yF + 0.15, 2.1, 5.6, 3, CL.woodD, M.woodD, (s, yy, aa) => {
      const rad = 0.26 + (s % 3) * 0.10;
      at(b, aa, rIn + 0.50, yy + 0.55); b.push(m4.rotZ(PI / 2));
      cylinder(b, 16, rad, rad, 0.12, CL.brass, M.brass, { caps: true }); b.pop(); b.pop();
      at(b, aa, rIn + 0.58, yy + 0.55); b.push(m4.rotZ(PI / 2));
      cylinder(b, 16, rad * 0.84, rad * 0.84, 0.04, CL.paper, M.paper, { caps: true }); b.pop(); b.pop();
    });
  }
  // 工作台（右侧）+ 台灯 + 工具 + 立钟（左侧）
  const ta = a0 + w * 0.80;
  bx(b, ta, rIn + 3.4, yF + 0.92, 1.5, 0.12, 3.0, CL.wood, M.wood, { topCol: CL.woodD });
  for (const [du, dr] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) bx(b, aoff(ta, du, rIn + 3.4), rIn + 3.4 + dr, yF + 0.46, 0.10, 0.88, 0.10, CL.woodD, M.woodD);
  bx(b, aoff(ta, 0.5, rIn + 3.4), rIn + 3.4, yF + 1.12, 0.46, 0.26, 0.6, CL.steel, M.steel);
  for (const du of [-0.8, -0.55, -0.3]) cy(b, aoff(ta, du, rIn + 3.4), rIn + 3.4, yF + 1.05, 6, 0.05, 0.05, 0.16, CL.brass, M.brass);
  bx(b, aoff(ta, -0.4, rIn + 3.4), rIn + 3.4, yF + 1.42, 0.16, 0.5, 0.16, CL.brassD, M.brassD);
  bx(b, aoff(ta, -0.4, rIn + 3.4), rIn + 3.4, yF + 1.74, 0.30, 0.12, 0.30, CL.warm, M.glow);
  bx(b, a0 + w * 0.10, rIn + 2.6, yF + 1.7, 0.75, 3.4, 1.0, CL.woodD, M.woodD, { topCol: CL.wood });
  bx(b, a0 + w * 0.10, rIn + 3.05, yF + 3.1, 0.12, 0.6, 0.55, CL.paper, M.paper);
  for (let k = 0; k < 6; k++) bx(b, aoff(a0 + w * 0.10, -0.2 + k * 0.08, rIn + 3.12), rIn + 3.12, yF + 2.9 + (k % 3) * 0.10, 0.02, 0.06, 0.05, CL.brassD, M.brassD);
  cy(b, a0 + w * 0.10, rIn + 2.2, yF + 0.9, 10, 0.22, 0.20, 0.12, CL.brass, M.brass);
  // 吊灯 + 地上的齿轮座（不挂在半空）
  for (const [du, rad] of [[-2.2, 0.55], [2.2, 0.42]]) {
    const aa = aoff(room.angle, du, rIn + 6.4);
    cy(b, aa, rIn + 6.4, yF + rad, 14, rad, rad, rad * 0.22, CL.brassD, M.brassD);
  }
  pendant(b, room.angle, rIn + 3.4, yC, CL.warm, 1.6, 0.55);
  void rnd;
}

function propsBloom(b, room, A, th, rnd) {
  const { a0, a1 } = room; const w = a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：三层花台（每层 3 盆）
  {
    const sA = room.angle;
    for (let s = 0; s < 3; s++) {
      const yy = yF + 0.55 + s * 0.85, hw = 1.45 - s * 0.20;
      bx(b, sA, rIn + 0.62 + s * 0.16, yy, 0.55 + s * 0.28, 0.10, hw * 2, CL.wood, M.wood, { topCol: CL.woodD });
      for (const du of [-1, 0, 1]) {
        const aa = aoff(sA, du * hw * 0.62, rIn + 0.62 + s * 0.16);
        cy(b, aa, rIn + 0.62 + s * 0.16, yy + 0.18, 8, 0.16, 0.20, 0.30, CL.amber, M.wood);
        sp(b, aa, rIn + 0.62 + s * 0.16, yy + 0.46, 0.22 + rnd() * 0.08, s % 2 ? CL.leaf : CL.leafL, M.leaf, { rings: 3, seg: 6, jitter: 0.24, seed: s * 3 + du * 10 });
      }
    }
  }
  // 龛内中央的大花瓮（进门第一眼的"花房"）+ 背光花架
  {
    const sA = room.angle;
    revWall(b, sA - 0.024, sA + 0.024, rIn + 0.12, yF + 2.6, yF + 5.9, mulc(C.leafDark || C.leaf, 0.9), M.panelDim, 1);
    for (let k = 0; k < 4; k++) {
      const yy = yF + 2.9 + k * 0.7;
      for (let j = -2; j <= 2; j++) sp(b, aoff(sA, j * 0.28, rIn + 0.22), rIn + 0.22, yy, 0.10, k % 2 ? CL.leafL : CL.leaf, M.glowSoft, { rings: 2, seg: 5, jitter: 0.1, seed: k * 5 + j });
    }
    cy(b, sA, rIn + 0.85, yF + 0.62, 12, 0.52, 0.62, 1.15, CL.amber, M.wood);
    sp(b, sA, rIn + 0.85, yF + 1.95, 0.78, CL.leaf, M.leaf, { rings: 3, seg: 8, jitter: 0.24, seed: 31 });
    sp(b, sA, rIn + 0.85, yF + 2.55, 0.50, CL.leafL, M.leaf, { rings: 3, seg: 7, jitter: 0.22, seed: 37 });
    sp(b, aoff(sA, 0.55, rIn + 0.9), rIn + 0.9, yF + 2.15, 0.30, C.bloomPink, M.leaf, { rings: 3, seg: 6, jitter: 0.18, seed: 41 });
    sp(b, aoff(sA, -0.5, rIn + 0.9), rIn + 0.9, yF + 2.35, 0.26, C.bloomYellow, M.leaf, { rings: 3, seg: 6, jitter: 0.18, seed: 43 });
    sp(b, sA, rIn + 1.1, yF + 6.4, 0.24, CL.warm, M.glow, { rings: 3, seg: 6 });
  }
  // 两侧墙的花架（三层）
  for (const [sa, dir] of [[a0, 1], [a1, -1]]) {
    const rmid = (rIn + A.rOut) / 2;
    for (let s = 0; s < 3; s++) {
      const yy = yF + 1.1 + s * 1.15;
      for (let k = 0; k < 3; k++) {
        const rr = rIn + 1.8 + k * 2.6;
        const aa = sa + (dir * (0.55 + s * 0.22)) / rmid;
        bx(b, aa, rr, yy, 0.5, 0.10, 1.5, CL.wood, M.wood);
        cy(b, aa, rr, yy + 0.16, 8, 0.14, 0.18, 0.26, CL.amber, M.wood);
        sp(b, aa, rr, yy + 0.42, 0.20, k % 2 ? CL.leaf : CL.leafL, M.leaf, { rings: 3, seg: 6, jitter: 0.22, seed: s * 7 + k });
      }
    }
  }
  // 地面大花盆 + 吊挂花篮 + 浇水壶 + 种子箱
  for (const [du, dr] of [[-2.9, 2.4], [2.9, 2.4], [-2.9, 6.8], [2.9, 6.8]]) {
    plantPot(b, aoff(room.angle, du, rIn + dr), rIn + dr, yF, 0.95, CL.leaf);
    sp(b, aoff(room.angle, du, rIn + dr), rIn + dr, yF + 1.55, 0.36, CL.leafL, M.leaf, { rings: 3, seg: 6, jitter: 0.2, seed: 5 + du });
  }
  for (const u of [0.30, 0.55, 0.80]) {
    const a = a0 + w * u;
    cy(b, a, rIn + 5.6, yC - 0.55, 5, 0.03, 0.03, 1.1, CL.brassD, M.brassD);
    cy(b, a, rIn + 5.6, yC - 1.25, 8, 0.26, 0.34, 0.32, CL.amber, M.wood);
    sp(b, a, rIn + 5.6, yC - 1.05, 0.36, CL.leaf, M.leaf, { rings: 3, seg: 6, jitter: 0.24, seed: 11 + u * 10 });
  }
  bx(b, aoff(room.angle, 2.4, rIn + 5.2), rIn + 5.2, yF + 0.30, 0.32, 0.55, 0.55, CL.steel, M.steel);
  for (const du of [1.9, 2.15]) crate(b, aoff(room.angle, du, rIn + 5.5), rIn + 5.5, yF, 0.42, CL.wood);
  pendant(b, room.angle, rIn + 3.2, yC, CL.warm, 1.4, 0.5);
}

function propsOffice(b, room, A, th, rnd) {
  const { a0 } = room; const w = room.a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：星图大屏（暗青 + 网格 + 星点）
  {
    const sA = room.angle, hw = w * 0.24;
    revWall(b, sA - hw, sA + hw, rIn + 0.15, yF + 2.5, yF + 6.4, mulc(CL.cyanD, 0.8), M.panelDim, 1);
    for (let k = 1; k < 6; k++) revWall(b, sA - hw, sA + hw, rIn + 0.17, yF + 2.5 + (3.9 * k) / 6 - 0.012, yF + 2.5 + (3.9 * k) / 6 + 0.012, CL.cyan, M.glowSoft, 1);
    for (let k = 1; k < 8; k++) revWall(b, sA - hw + 2 * hw * (k / 8) - 0.00006, sA - hw + 2 * hw * (k / 8) + 0.00006, rIn + 0.17, yF + 2.5, yF + 6.4, CL.cyan, M.glowSoft, 1);
    const g = mulberry32(SEED ^ 0x51ce);
    for (let k = 0; k < 18; k++) {
      const aa = sA - hw * 0.9 + g() * hw * 1.8, yy = yF + 2.9 + g() * 3.1;
      bx(b, aa, rIn + 0.18, yy, 0.02, 0.07, 0.07, g() > 0.5 ? CL.warm : CL.cyan, M.glowSoft);
    }
  }
  // 三张调度台（朝星图大屏）
  for (const [u, dr] of [[0.26, 4.8], [0.5, 4.2], [0.74, 4.8]]) {
    const a = a0 + w * u;
    bx(b, a, rIn + dr, yF + 0.74, 1.0, 0.10, 2.0, CL.steel, M.steel, { topCol: CL.steelLight });
    bx(b, a, rIn + dr, yF + 0.40, 0.9, 0.62, 1.9, CL.steelD, M.steelD);
    for (let k = 0; k < 3; k++) bx(b, aoff(a, -0.6 + k * 0.6, rIn + dr + 0.1), rIn + dr + 0.1, yF + 1.42, 0.16, 0.60, 1.3, CL.cyan, M.panelGlow);
    for (let k = 0; k < 3; k++) bx(b, aoff(a, -0.55 + k * 0.55, rIn + dr - 0.2), rIn + dr - 0.2, yF + 0.86, 0.5, 0.06, 0.45, CL.recess, M.recess);
    // 转椅
    cy(b, a, rIn + dr + 1.5, yF + 0.28, 8, 0.26, 0.24, 0.5, CL.velvet, M.velvet);
    bx(b, a, rIn + dr + 1.5, yF + 0.82, 0.5, 0.55, 0.16, CL.velvet, M.velvet);
    void rnd;
  }
  // 两侧储物柜 + 状态灯板
  for (const [sa, dir] of [[a0, 1], [room.a1, -1]]) {
    const rmid = (rIn + A.rOut) / 2;
    for (let k = 0; k < 3; k++) {
      const rr = rIn + 1.7 + k * 1.9, aa = sa + (dir * 0.42) / rmid;
      bx(b, aa, rr, yF + 1.1, 0.80, 2.2, 1.7, CL.steelD, M.steelD, { topCol: CL.steel });
      bx(b, aa + (dir * 0.42) / rmid, rr, yF + 1.9, 0.03, 0.22, 0.34, CL.brass, M.brass);
    }
    // 状态灯板
    const ba = sa + (dir * 0.5) / rmid;
    for (let k = 0; k < 6; k++) bx(b, ba, rIn + 1.4 + k * 1.2, yF + 4.9, 0.05, 0.14, 0.14, k % 3 ? CL.cyan : CL.warn, M.glowSoft);
  }
  // 角落：咖啡壶 / 纸箱 / 警示灯 + 吊灯
  cy(b, aoff(room.angle, 2.5, rIn + 7.0), rIn + 7.0, yF + 0.35, 8, 0.22, 0.18, 0.62, CL.steel, M.steel);
  for (const [du, dr] of [[-2.4, 6.6], [-2.0, 6.9]]) crate(b, aoff(room.angle, du, rIn + dr), rIn + dr, yF, 0.7, CL.woodD);
  sp(b, aoff(room.angle, -2.7, rIn + 1.2), rIn + 1.2, yF + 6.6, 0.16, CL.warn, M.warn, { rings: 3, seg: 6 });
  pendant(b, room.angle, rIn + 4.4, yC, CL.cyan, 1.5, 0.5);
  pendant(b, aoff(room.angle, 2.2, rIn + 6.4), rIn + 6.4, yC, CL.cyan, 1.3, 0.42);
}

function propsNoodle(b, room, A, th, rnd) {
  const { a0 } = room; const w = room.a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：三块菜单牌（暖光）+ 灯笼
  {
    const sA = room.angle, hw = w * 0.22;
    revWall(b, sA - hw, sA + hw, rIn + 0.16, yF + 2.6, yF + 6.2, CL.recess, M.recess, 1);
    for (let k = 0; k < 3; k++) {
      const aa = sA + (k - 1) * hw * 0.62;
      revWall(b, aa - hw * 0.22, aa + hw * 0.22, rIn + 0.20, yF + 3.0, yF + 5.6, mulc(C.amber, 0.9), M.panelDim, 1);
      for (let r2 = 0; r2 < 3; r2++) bx(b, aa, rIn + 0.26, yF + 3.4 + r2 * 0.6, 0.03, 0.06, hw * 0.8 * rIn, CL.paper, M.paper);
      revWall(b, aa - hw * 0.24, aa - hw * 0.22, rIn + 0.22, yF + 2.95, yF + 5.65, CL.brassD, M.brassD, 1);
      revWall(b, aa + hw * 0.22, aa + hw * 0.24, rIn + 0.22, yF + 2.95, yF + 5.65, CL.brassD, M.brassD, 1);
    }
    sp(b, sA, rIn + 0.9, yF + 6.9, 0.34, CL.ember, M.glow, { rings: 3, seg: 7 });
  }
  // 柜台 + 两口大锅 + 排烟罩
  const ka = a0 + w * 0.44;
  bx(b, ka, rIn + 3.3, yF + 0.58, 1.6, 1.10, 5.0, CL.steelD, M.steelD, { topCol: CL.steel });
  bx(b, ka, rIn + 2.55, yF + 1.16, 1.8, 0.10, 5.2, CL.brass, M.brass, { topCol: CL.brassHi });
  for (const du of [-1.3, 0.3]) {
    cy(b, aoff(ka, du, rIn + 3.2), rIn + 3.2, yF + 1.42, 12, 0.52, 0.56, 0.44, CL.brassD, M.brassD);
    cy(b, aoff(ka, du, rIn + 3.2), rIn + 3.2, yF + 1.66, 12, 0.44, 0.46, 0.10, CL.amber, M.glowSoft);
  }
  bx(b, ka, rIn + 1.6, yF + 1.15, 0.9, 2.3, 3.4, CL.steel, M.steel);
  bx(b, ka, rIn + 1.2, yF + 2.9, 0.55, 3.2, 3.6, CL.steelD, M.steelD, { topCol: CL.brassD });
  // 后墙左侧的碗柜 + 右侧的灶台杂物架
  shelfUnit(b, a0 + w * 0.12, rIn + 0.42, yF + 0.15, 1.9, 4.4, 3, CL.woodD, M.woodD, (s, yy, aa) => {
    for (let k = 0; k < 4; k++) cy(b, aoff(aa, -0.7 + k * 0.5, rIn + 0.42), rIn + 0.42, yy + 0.16, 7, 0.13, 0.16, 0.16, CL.paper, M.paper);
    void s;
  });
  // 四张高脚凳 + 两张小桌
  for (const du of [-2.1, -1.1, 0.9, 1.9]) {
    const a = aoff(ka, du, rIn + 4.4);
    cy(b, a, rIn + 4.4, yF + 0.36, 8, 0.22, 0.20, 0.72, CL.velvet, M.velvet);
    cy(b, a, rIn + 4.4, yF + 0.74, 10, 0.26, 0.26, 0.08, CL.velvet, M.velvet);
    cy(b, a, rIn + 4.4, yF + 0.10, 8, 0.30, 0.26, 0.06, CL.steelD, M.steelD);
  }
  for (const du of [-2.4, 2.4]) {
    const a = aoff(ka, du, rIn + 6.4);
    tableRound(b, a, rIn + 6.4, yF, 0.5, CL.wood);
    cy(b, aoff(a, 0.1, rIn + 6.4), rIn + 6.4, yF + 0.98, 7, 0.07, 0.09, 0.12, CL.paper, M.paper);
  }
  // 吊灯 + 货箱
  for (const du of [-1.6, 0, 1.6]) pendant(b, aoff(ka, du, rIn + 3.0), rIn + 3.0, yC, CL.amber, 1.4, 0.48);
  crate(b, aoff(room.angle, 2.5, rIn + 2.2), rIn + 2.2, yF, 0.8, CL.woodD);
  crate(b, aoff(room.angle, 2.5, rIn + 2.2), rIn + 2.2, yF + 0.8, 0.6, CL.wood);
  void rnd;
}

function propsParts(b, room, A, th, rnd) {
  const { a0 } = room; const w = room.a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：工具板（挂满工具）+ 大齿轮
  {
    const sA = room.angle, hw = w * 0.22;
    revWall(b, sA - hw, sA + hw, rIn + 0.16, yF + 2.6, yF + 6.4, CL.recess, M.recess, 1);
    for (let k = 0; k < 5; k++) {
      const yy = yF + 3.1 + k * 0.62;
      for (let j = 0; j < 7; j++) {
        const aa = aoff(sA, -hw * 0.8 * rIn + (j / 6) * 1.6 * hw * rIn, rIn + 0.22);
        if ((k + j) % 3 === 0) cy(b, aa, rIn + 0.22, yy, 6, 0.05, 0.05, 0.34, CL.steel, M.steel);
        else bx(b, aa, rIn + 0.22, yy, 0.06, 0.10 + (j % 2) * 0.10, 0.16, CL.brassD, M.brassD);
      }
    }
    at(b, sA, rIn + 0.30, yF + 6.1); b.push(m4.rotZ(PI / 2));
    cylinder(b, 16, 0.55, 0.55, 0.12, CL.brassD, M.brassD, { caps: true }); b.pop(); b.pop();
  }
  // 后墙两侧：零件架（货箱 + 轴承 + 齿轮）
  for (const u of [0.13, 0.87]) {
    const a = a0 + w * u;
    shelfUnit(b, a, rIn + 0.42, yF + 0.15, 2.1, 5.4, 4, CL.steelD, M.steelD, (s, yy, aa) => {
      for (let k = 0; k < 4; k++) {
        const ba = aoff(aa, -0.75 + k * 0.5, rIn + 0.42);
        if ((s + k) % 3 === 0) cy(b, ba, rIn + 0.42, yy + 0.22, 10, 0.18, 0.18, 0.38, CL.brassD, M.brassD);
        else bx(b, ba, rIn + 0.42, yy + 0.20, 0.34, 0.32, 0.40, (s + k) % 2 ? CL.steel : CL.warn, M.steel);
      }
    });
  }
  // 工作台 + 台钳 + 工具 + 发动机部件 + 油桶 + 货箱
  const ta = a0 + w * 0.30;
  bx(b, ta, rIn + 4.4, yF + 0.92, 1.6, 0.14, 3.2, CL.wood, M.wood, { topCol: CL.woodD });
  for (const [du, dr] of [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]]) bx(b, aoff(ta, du, rIn + 4.4), rIn + 4.4 + dr, yF + 0.46, 0.12, 0.88, 0.12, CL.steelD, M.steelD);
  bx(b, aoff(ta, -0.9, rIn + 4.4), rIn + 4.4, yF + 1.18, 0.5, 0.4, 0.55, CL.steel, M.steel);
  for (const du of [0.4, 0.7, 1.0]) cy(b, aoff(ta, du, rIn + 4.4), rIn + 4.4, yF + 1.08, 6, 0.05, 0.05, 0.24, CL.brass, M.brass);
  cy(b, a0 + w * 0.70, rIn + 4.8, yF + 0.62, 14, 0.9, 0.9, 1.1, CL.steelD, M.steelD);
  for (const du of [-0.8, 0.8]) cy(b, aoff(a0 + w * 0.70, du, rIn + 4.8), rIn + 4.8, yF + 0.62, 8, 0.16, 0.16, 0.9, CL.brassD, M.brassD);
  for (let k = 0; k < 3; k++) crate(b, aoff(room.angle, 2.6 + (k % 2) * 0.12, rIn + 6.8), rIn + 6.8, yF + k * 0.5, 0.8 - k * 0.05, k % 2 ? CL.warn : CL.woodD);
  cy(b, aoff(room.angle, -2.6, rIn + 6.6), rIn + 6.6, yF + 0.55, 12, 0.34, 0.34, 1.1, CL.warn, M.warn);
  for (const [du, yy, rad] of [[-1.7, 2.4, 0.36], [-0.7, 3.1, 0.26]]) {
    const aa = aoff(room.angle, du, rIn + 0.16);
    at(b, aa, rIn + 0.16, yF + yy); b.push(m4.rotZ(PI / 2));
    cylinder(b, 12, rad, rad, 0.10, CL.brassD, M.brassD, { caps: true }); b.pop(); b.pop();
  }
  pendant(b, room.angle, rIn + 4.2, yC, CL.cyan, 1.5, 0.5);
  void rnd; void th;
}

function propsTailor(b, room, A, th, rnd) {
  const { a0, a1 } = room; const w = a1 - a0;
  const { rIn, yFloor: yF, yCeil: yC } = A;
  // 凹龛：试衣镜（黄铜框 + 发光镜面）
  {
    const sA = room.angle, mhw = w * 0.15;
    revWall(b, sA - mhw, sA + mhw, rIn + 0.18, yF + 2.5, yF + 6.4, mixc(C.glass, C.panelDark, 0.55), M.panelDim, 1);
    const fw = 0.11 / rIn;
    revWall(b, sA - mhw - fw, sA - mhw, rIn + 0.20, yF + 2.35, yF + 6.55, CL.brassHi, M.brassHi, 1);
    revWall(b, sA + mhw, sA + mhw + fw, rIn + 0.20, yF + 2.35, yF + 6.55, CL.brassHi, M.brassHi, 1);
    revWall(b, sA - mhw - fw, sA + mhw + fw, rIn + 0.20, yF + 6.35, yF + 6.55, CL.brassHi, M.brassHi, 1);
    revWall(b, sA - mhw - fw, sA + mhw + fw, rIn + 0.20, yF + 2.35, yF + 2.5, CL.brassHi, M.brassHi, 1);
  }
  // 左侧布卷架 + 右侧挂衣杆与衣件
  bx(b, a0 + w * 0.20, rIn + 0.75, yF + 1.0, 0.9, 0.12, 3.2, CL.wood, M.wood);
  bx(b, a0 + w * 0.20, rIn + 0.75, yF + 3.4, 0.9, 0.12, 3.2, CL.wood, M.wood);
  for (const du of [-1.2, -0.6, 0, 0.6, 1.2]) {
    const a = aoff(a0 + w * 0.20, du, rIn + 0.75);
    at(b, a, rIn + 0.75, yF + 1.55);
    b.push(m4.rotX(PI / 2));
    cylinder(b, 10, 0.24, 0.24, 0.8, [CL.red, CL.velvet, CL.paper, C.cyanGlow, CL.brassD][Math.floor(rnd() * 5)], M.fabric, { caps: true });
    b.pop(); b.pop();
  }
  const railA = a0 + w * 0.72;
  for (const yy of [yF + 4.8, yF + 5.3]) {
    at(b, railA, rIn + 1.1, yy);
    b.push(m4.rotX(PI / 2));
    cylinder(b, 6, 0.05, 0.05, 4.4, CL.brass, M.brass);
    b.pop(); b.pop();
  }
  for (let k = 0; k < 6; k++) {
    const a = aoff(railA, -1.2 + k * 0.5, rIn + 1.1);
    bx(b, a, rIn + 1.1, yF + 4.0, 0.12, 1.5, 0.5, k % 2 ? CL.velvet : CL.paper, M.fabric);
    bx(b, a, rIn + 1.1, yF + 4.65, 0.14, 0.12, 0.46, CL.brassD, M.brassD);
  }
  // 裁缝台 + 缝纫机 + 线轴 + 凳子 + 人体模特
  const ta = a0 + w * 0.50;
  bx(b, ta, rIn + 4.4, yF + 0.92, 1.5, 0.12, 3.0, CL.wood, M.wood, { topCol: CL.woodD });
  for (const [du, dr] of [[-1.2, -0.5], [1.2, -0.5], [-1.2, 0.5], [1.2, 0.5]]) bx(b, aoff(ta, du, rIn + 4.4), rIn + 4.4 + dr, yF + 0.46, 0.10, 0.88, 0.10, CL.woodD, M.woodD);
  bx(b, aoff(ta, 0.5, rIn + 4.4), rIn + 4.4, yF + 1.16, 0.5, 0.30, 0.6, CL.steelD, M.steelD, { topCol: CL.brassD });
  for (let k = 0; k < 8; k++) cy(b, aoff(ta, -1.2 + k * 0.28, rIn + 4.0), rIn + 4.0, yF + 1.05, 6, 0.05, 0.05, 0.22, [CL.red, CL.paper, C.cyanGlow, CL.brass][k % 4], M.fabric);
  stool(b, aoff(ta, 0, rIn + 6.0), rIn + 6.0, yF, CL.velvet);
  // 地毯 + 吊灯 + 布料堆
  b.quad(P(ta - 0.9 / rIn, rIn + 2.6, yF + 0.03), P(ta + 0.9 / rIn, rIn + 2.6, yF + 0.03),
    P(ta + 0.9 / rIn, rIn + 6.6, yF + 0.03), P(ta - 0.9 / rIn, rIn + 6.6, yF + 0.03), CL.velvet, M.velvet, [0, 1, 0]);
  pendant(b, ta, rIn + 3.4, yC, CL.warm, 1.5, 0.55);
  for (const du of [-2.5, 2.5]) bx(b, aoff(room.angle, du, rIn + 6.0), rIn + 6.0, yF + 0.12, 0.55, 0.24, 0.9, [CL.velvet, CL.paper][du > 0 ? 0 : 1], M.fabric);
}

const PROPS = { book: propsBook, cafe: propsCafe, clock: propsClock, bloom: propsBloom, office: propsOffice, noodle: propsNoodle, parts: propsParts, tailor: propsTailor };

// ---------------------------------------------------------------- 入口
export function buildRingArcade(b, ctx) {
  const rp = RP();
  const A = rp.ARCADE;
  A.rooms.forEach((room, idx) => {
    const th = TH[room.theme] || TH.book;
    const rnd = mulberry32((SEED ^ Math.imul(idx + 1, 0x9e3779b9)) >>> 0);
    buildShell(b, room, A, th);
    (PROPS[room.theme] || propsBook)(b, room, A, th, rnd);
    roomLight(ctx, room, A, th, idx);
  });
}

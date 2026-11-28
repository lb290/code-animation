// room-astral.js — ROUND 17 · 「星语阁 THE ASTRAL STUDY」的室内内容模块。
//
// 只负责这一间房的**局部坐标**内容；外壳（墙/门洞/大窗/地台/顶板/线脚）由 room-shell.js 提供，
// 世界摆放由 world.js 用 R.frame() 完成（Round 17 的房在「星海长廊」上，必须用 R.toWorld）。
// 局部坐标：x ∈ [-20, 20]，y ∈ [0, 18]，z ∈ [0, 26]
//   z = 0 房门墙（长廊），z = 26 大窗墙（外面是银河带与玫瑰星云）
//
// 美术方向（参考 80481527_p0.jpg）：占星术士的阁楼书房 —— 深靛蓝织纹墙 + 绯红丝绒 + 黄铜/深木
// + 水晶蓝紫辉光。签名件：①玻璃标本罩（黄铜座 + 玻璃圆顶 + 发光蓝晶）②星辉水晶座（黄铜三脚 +
// 自发光蓝晶柱）③彩绘玻璃屏风（拱形木框 4 扇，蓝/紫/玫红/琥珀 12 格）。家具：深木大书桌（沙漏 3、
// 水晶球 3、星图册、卷轴、羽毛笔、墨水瓶）、两张绯红翼背椅、落地书架 2 面 + 标本罐、余烬壁炉、
// 粉紫水晶球吊灯、星图手稿 10 张 + 蓝图 4 张、黄铜浑天仪、星象地球仪、深红织花地毯、地上书摞、
// 三角烛台 2 座、黄铜望远镜。
//
// 尺度：40×26×18 m 是「巨厅」（大窗 30 m 宽），陈设按约 2.6~3× 人用尺度做。
import { box, cylinder, lathe, sphere, bar3, torus, disc, ellipsoid, tubePath,
         mulc, mixc, rgb, m4, TAU, mulberry32 } from './engine.js';
import { C } from './palette.js';
import { roomEntry } from './interiors-plan.js';
import { buildRoomShell } from './room-shell.js';

const R = roomEntry('astral');
const W = R.W, D = R.D, H = R.H;
const INX = W / 2 - 0.9;            // 侧墙内表面 x = ±19.1
const INZ = D - 0.9;                // 窗墙内表面 z = 25.1
let rnd = mulberry32(R.seed);
const rr = (a, b) => a + rnd() * (b - a);
const ri = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const pickc = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];

// ---------------------------------------------------------------- 调色板
const K = {
  wall: rgb('#46508b'), wallDk: rgb('#2f3963'), wallLt: rgb('#5762a4'), panel: rgb('#444e86'),
  velvet: rgb('#8e2438'), velvetDk: rgb('#5a1424'), velvetLt: rgb('#b23a52'), velvetDeep: rgb('#320a13'),
  brass: rgb('#c9a24e'), brassHi: rgb('#f0d69a'), brassDk: rgb('#7b5c2c'), copper: rgb('#b0714a'),
  wood: rgb('#7d5439'), woodDk: rgb('#553b2b'), woodLt: rgb('#a1734e'), woodRed: rgb('#6b3427'),
  iron: rgb('#23262e'), ironLt: rgb('#3a3e48'),
  paper: rgb('#e8dbb9'), paperDk: rgb('#c9b992'), bluePrint: rgb('#7d9cc6'), ink: rgb('#221f2a'),
  crystal: rgb('#78dcff'), crystalB: rgb('#4b86ff'), crystalV: rgb('#a274ee'), crystalP: rgb('#e07ad8'),
  glass: rgb('#a4d8ee'), glassDk: rgb('#4d7fa6'),
  ember: rgb('#ff8a3c'), emberHi: rgb('#ffd08a'), coal: rgb('#ff5a20'), emberDark: rgb('#3a1a10'),
  gold: rgb('#c79338'), goldHi: rgb('#f6dfa2'),
  stone: rgb('#494640'), marble: rgb('#cdc4b2'),
  rug: rgb('#7f2532'), rugDk: rgb('#5a1826'), rugField: rgb('#8f2c3a'), rugGold: rgb('#d0a765'),
  star: rgb('#eaf1ff'), leaf: rgb('#3d6b4f'), leafDk: rgb('#234434'), soil: rgb('#33281f'),
  foam: rgb('#d9d2c0'), sand: rgb('#d8b878'), rope: rgb('#4a3520'), ropeLt: rgb('#5a4228'),
  nightSky: rgb('#1d2551'),
};

// 材质 = [emissive, gloss]；结构 0.045~0.13，发光件 0.4~0.85，大面积发光 0.2~0.45
const M = {
  wall: [0.11, 0.17], wallDk: [0.095, 0.15], wallLt: [0.115, 0.19], panel: [0.1, 0.22],
  wainscot: [0.1, 0.32],
  velvet: [0.11, 0.055], velvetDk: [0.095, 0.05], velvetLt: [0.12, 0.06],
  brass: [0.06, 0.62], brassHi: [0.082, 0.72], brassDk: [0.055, 0.5],
  wood: [0.095, 0.32], woodDk: [0.088, 0.27], woodLt: [0.1, 0.35],
  iron: [0.09, 0.44],
  paper: [0.105, 0.08], blueprint: [0.125, 0.1],
  crystal: [0.5, 0.88], crystalSoft: [0.3, 0.72], glass: [0.13, 0.93], glassSoft: [0.2, 0.8],
  glowSmall: [0.76, 0.25], glowSoft: [0.36, 0.2], ember: [0.62, 0.14], flame: [0.85, 0.1],
  sand: [0.24, 0.2],
  stone: [0.06, 0.18], marble: [0.07, 0.36],
  rug: [0.12, 0.045], rugGold: [0.11, 0.2],
  ink: [0.062, 0.22], starDot: [0.62, 0.1],
  leaf: [0.05, 0.12], soil: [0.05, 0.1],
};

let ITEMS = 0;
const item = () => { ITEMS++; };

// ---------------------------------------------------------------- 小工具
const T3 = (x, y, z) => m4.translate([x, y, z]);
function at(b, x, y, z, fn) { b.push(T3(x, y, z)); fn(); b.pop(); }
function atY(b, x, y, z, ry, fn) { b.push(m4.mul(T3(x, y, z), m4.rotY(ry))); fn(); b.pop(); }
function atX(b, x, y, z, rx, fn) { b.push(m4.mul(T3(x, y, z), m4.rotX(rx))); fn(); b.pop(); }
function atZ(b, x, y, z, rz, fn) { b.push(m4.mul(T3(x, y, z), m4.rotZ(rz))); fn(); b.pop(); }
function BX(b, x, y, z, sx, sy, sz, col, mat, opts) { at(b, x, y, z, () => box(b, sx, sy, sz, col, mat, opts)); }
function CY(b, x, y, z, seg, rb, rt, h, col, mat, opts) { at(b, x, y, z, () => cylinder(b, seg, rb, rt, h, col, mat, opts || {})); }
function SP(b, x, y, z, r, col, mat, opts) { at(b, x, y, z, () => sphere(b, r, col, mat, opts || {})); }
function LT(b, x, y, z, prof, seg, col, mat, opts) { at(b, x, y, z, () => lathe(b, prof, seg, col, mat, opts || {})); }
function TR(b, x, y, z, Rr, r2, sR, sT, col, mat, axis) { at(b, x, y, z, () => torus(b, Rr, r2, sR, sT, col, mat, axis || 'y')); }
function DS(b, x, y, z, r, seg, col, mat, opts) { at(b, x, y, z, () => disc(b, r, seg, col, mat, opts || {})); }
function EL(b, x, y, z, rx, ry, rz, su, sv, col, mat, opts) { at(b, x, y, z, () => ellipsoid(b, rx, ry, rz, su, sv, col, mat, opts || {})); }
function TUB(b, pts, r, seg, col, mat, opts) { tubePath(b, pts, r, seg, col, mat, opts || {}); }
function BAR(b, p0, p1, w, h, col, mat, up) { bar3(b, p0, p1, w, h, col, mat, up); }

// 平面四边形（法线显式给）
function QXZ(b, x0, x1, z0, z1, y, col, mat, ny) {
  b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, mat, [0, ny || 1, 0]);
}
function QXY(b, x0, x1, y0, y1, z, col, mat, nz) {
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, mat, [0, 0, nz || 1]);
}
function QYZ(b, y0, y1, z0, z1, x, col, mat, nx) {
  b.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], col, mat, [nx || 1, 0, 0]);
}
// 竖直圆盘（贴在 z 墙上）
function DISCXY(b, cx, cy, z, r, seg, col, mat, nz) {
  const N = [0, 0, nz || 1];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([cx, cy, z], [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z],
      [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], col, mat, N, N, N);
  }
}
// 竖直八角星（贴在 z 墙上）
function STARXY(b, cx, cy, z, rOut, rIn, col, mat, nz) {
  const N = [0, 0, nz || 1];
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU, a1 = ((i + 0.5) / 8) * TAU, a2 = ((i + 1) / 8) * TAU;
    b.tri([cx, cy, z], [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, z],
      [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn, z], col, mat, N, N, N);
    b.tri([cx, cy, z], [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn, z],
      [cx + Math.cos(a2) * rOut, cy + Math.sin(a2) * rOut, z], col, mat, N, N, N);
  }
}
// 菱形（地面纹样）
function DF(b, cx, y, cz, rx, rz, col, mat) {
  b.quad([cx - rx, y, cz], [cx, y, cz - rz], [cx + rx, y, cz], [cx, y, cz + rz], col, mat, [0, 1, 0]);
}
// 八角星（地面）
function STXZ(b, cx, y, cz, rOut, rIn, col, mat) {
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU, a1 = ((i + 0.5) / 8) * TAU, a2 = ((i + 1) / 8) * TAU;
    b.tri([cx, y, cz], [cx + Math.cos(a0) * rOut, y, cz + Math.sin(a0) * rOut],
      [cx + Math.cos(a1) * rIn, y, cz + Math.sin(a1) * rIn], col, mat, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
    b.tri([cx, y, cz], [cx + Math.cos(a1) * rIn, y, cz + Math.sin(a1) * rIn],
      [cx + Math.cos(a2) * rOut, y, cz + Math.sin(a2) * rOut], col, mat, [0, 1, 0], [0, 1, 0], [0, 1, 0]);
  }
}
// 双面玻璃窗格
function PANE(b, x0, x1, y0, y1, z, col, em, gl) {
  const mt = [em, gl];
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, mt, [0, 0, -1]);
  b.quad([x1, y0, z - 0.04], [x0, y0, z - 0.04], [x0, y1, z - 0.04], [x1, y1, z - 0.04], mulc(col, 0.96), mt, [0, 0, 1]);
}

// ============================================================ 地面：深木拼板 + 黄铜嵌线 + 织花地毯
function buildRug(b, cx, cz, w, d, seed) {
  const y = 0.02;
  QXZ(b, cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, y, K.rugDk, M.rug);
  QXZ(b, cx - w / 2 + 0.35, cx + w / 2 - 0.35, cz - d / 2 + 0.35, cz + d / 2 - 0.35, y + 0.004, K.rug, M.rug);
  QXZ(b, cx - w / 2 + 0.8, cx + w / 2 - 0.8, cz - d / 2 + 0.8, cz + d / 2 - 0.8, y + 0.008, K.rugField, M.rug);
  // 双层金线边
  for (const t of [[0.9, 0.06], [1.35, 0.04]]) {
    const iw = w / 2 - t[0], id = d / 2 - t[0], th = t[1];
    QXZ(b, cx - iw, cx + iw, cz - id, cz - id + th, y + 0.012, K.rugGold, M.rugGold);
    QXZ(b, cx - iw, cx + iw, cz + id - th, cz + id, y + 0.012, K.rugGold, M.rugGold);
    QXZ(b, cx - iw, cx - iw + th, cz - id, cz + id, y + 0.012, K.rugGold, M.rugGold);
    QXZ(b, cx + iw - th, cx + iw, cz - id, cz + id, y + 0.012, K.rugGold, M.rugGold);
  }
  // 中央徽章：八角星 + 环
  const rm = Math.min(w, d) * 0.3;
  DS(b, cx, y + 0.016, cz, rm, 22, mulc(K.rugField, 1.1), M.rug);
  DS(b, cx, y + 0.02, cz, rm * 0.96, 22, K.rugDk, M.rug, { inner: rm * 0.8 });
  STXZ(b, cx, y + 0.024, cz, rm * 0.8, rm * 0.33, K.rugGold, M.rugGold);
  STXZ(b, cx, y + 0.028, cz, rm * 0.43, rm * 0.17, mixc(K.rugGold, K.velvetLt, 0.35), M.rugGold);
  // 四角纹样
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (w / 2 - 2.1), pz = cz + sz * (d / 2 - 2.1);
      DF(b, px, y + 0.014, pz, 1.15, 1.15, K.rugGold, M.rugGold);
      DF(b, px, y + 0.018, pz, 0.6, 0.6, K.rugField, M.rug);
      DF(b, px, y + 0.022, pz, 0.3, 0.3, K.rugGold, M.rugGold);
    }
  }
  // 重复菱形花带
  const n = Math.max(2, Math.floor(w / 1.3));
  for (let i = 0; i < n; i++) {
    const px = cx - w / 2 + 1.0 + i * ((w - 2.0) / (n - 1));
    DF(b, px, y + 0.014, cz - d / 2 + 1.75, 0.34, 0.5, K.rugGold, M.rugGold);
    DF(b, px, y + 0.014, cz + d / 2 - 1.75, 0.34, 0.5, K.rugGold, M.rugGold);
  }
  // 流苏
  for (const sz of [-1, 1]) {
    const z = cz + sz * (d / 2 + 0.05);
    for (let i = 0; i < 22; i++) {
      const px = cx - w / 2 + 0.5 + i * ((w - 1.0) / 21);
      BX(b, px, y + 0.04, z + sz * 0.12, 0.13, 0.05, 0.3, mulc(K.rugGold, 0.94), M.rugGold);
    }
  }
  void seed;
}

function buildFloor(b) {
  item(); // 1 深木拼板地板
  const shades = [K.woodDk, mulc(K.woodDk, 1.14), mulc(K.wood, 0.78), mulc(K.woodDk, 0.88)];
  for (let i = 0; i < 13; i++) {
    const z0 = i * 2, z1 = z0 + 2;
    const c = shades[i % 4];
    QXZ(b, -19.9, 19.9, z0, z1, 0.012, c, M.wood);
    QXZ(b, -19.9, 19.9, z0 + 1.94, z1, 0.02, mulc(c, 0.6), M.wood);
  }
  for (let x = -18.4; x <= 18.4; x += 3.2) {
    QXZ(b, x, x + 0.075, 0, 26, 0.018, mulc(K.woodDk, 0.66), M.wood);
  }

  item(); // 2 中央黄铜嵌线星盘
  const cy = 0.026;
  DS(b, 0, cy, 12.2, 7.4, 30, K.brassDk, M.brass);
  DS(b, 0, cy + 0.006, 12.2, 7.2, 30, mulc(K.woodDk, 0.9), M.wood, { inner: 7.0 });
  DS(b, 0, cy + 0.01, 12.2, 5.2, 26, K.brass, M.brass, { inner: 5.02 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    DF(b, Math.cos(a) * 6.1, cy + 0.014, 12.2 + Math.sin(a) * 6.1, 0.55, 0.55, K.brassHi, M.brass);
  }
  STXZ(b, 0, cy + 0.016, 12.2, 4.0, 1.6, K.brassDk, M.brass);

  item(); // 3 深红织花大地毯
  buildRug(b, 0, 13.6, 16.0, 10.2, 3);
  item(); // 4 门口小毯
  buildRug(b, -0.2, 3.6, 6.2, 4.2, 4);
  item(); // 5 壁炉前小毯
  buildRug(b, 14.2, 12.0, 5.2, 4.0, 5);
}

// ============================================================ 墙面：护墙板 + 靛蓝织纹分格 + 星图手稿
function wallPanel(b, nx, xFace, y0, y1, z0, z1) {
  const x = xFace;
  QYZ(b, y0, y1, z0, z1, x + nx * 0.005, K.panel, M.panel, nx);
  const t = 0.11;
  QYZ(b, y0, y0 + t, z0, z1, x + nx * 0.03, K.brassDk, M.brass, nx);
  QYZ(b, y1 - t, y1, z0, z1, x + nx * 0.03, K.brassDk, M.brass, nx);
  QYZ(b, y0, y1, z0, z0 + t, x + nx * 0.03, K.brassDk, M.brass, nx);
  QYZ(b, y0, y1, z1 - t, z1, x + nx * 0.03, K.brassDk, M.brass, nx);
  const cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hz = (z1 - z0) * 0.3, hy = (y1 - y0) * 0.28;
  b.quad([x + nx * 0.02, cy, cz - hz], [x + nx * 0.02, cy + hy, cz], [x + nx * 0.02, cy, cz + hz],
    [x + nx * 0.02, cy - hy, cz], mulc(K.wallLt, 0.96), M.panel, [nx, 0, 0]);
  b.quad([x + nx * 0.02, cy, cz - hz * 0.5], [x + nx * 0.02, cy + hy * 0.5, cz], [x + nx * 0.02, cy, cz + hz * 0.5],
    [x + nx * 0.02, cy - hy * 0.5, cz], mulc(K.brassDk, 0.9), M.panel, [nx, 0, 0]);
}

function buildWalls(b) {
  item(); // 6 深木护墙板 + 黄铜压条（两侧墙）
  for (const s of [-1, 1]) {
    const x = s * (INX - 0.02);
    QYZ(b, 0, 3.1, 0.2, 25.8, x, K.woodDk, M.wainscot, -s);
    QYZ(b, 3.1, 3.42, 0.2, 25.8, x + s * 0.03, K.brass, M.brass, -s);
    QYZ(b, 0, 0.34, 0.2, 25.8, x + s * 0.04, K.brassDk, M.brass, -s);
    for (let z = 0.2; z < 25.6; z += 3.2) {
      QYZ(b, 0.34, 3.1, z, z + 0.1, x + s * 0.05, mulc(K.woodLt, 0.9), M.wainscot, -s);
    }
    for (let i = 0; i < 5; i++) {
      const z0 = 1.2 + i * 4.9, z1 = z0 + 4.2;
      wallPanel(b, -s, s * (INX - 0.01), 3.9, 12.6, z0, z1);
    }
  }
  // 门墙
  item(); // 7 门墙靛蓝织纹墙
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 7.0 : -19.0, x1 = s > 0 ? 19.0 : -7.0;
    QXY(b, x0, x1, 0, 3.1, 0.02, K.woodDk, M.wainscot, 1);
    QXY(b, x0, x1, 3.1, 3.42, 0.05, K.brass, M.brass, 1);
    QXY(b, x0, x1, 0, 0.34, 0.06, K.brassDk, M.brass, 1);
    QXY(b, x0, x1, 3.9, 13.0, 0.03, K.panel, M.panel, 1);
    for (let i = 0; i < 3; i++) {
      const px0 = x0 + 0.4 + i * ((x1 - x0 - 0.8) / 3), px1 = px0 + (x1 - x0 - 0.8) / 3 - 0.3;
      QXY(b, px0, px1, 4.2, 12.6, 0.06, mulc(K.panel, 1.06), M.panel, 1);
      QXY(b, px0, px1, 4.2, 4.32, 0.09, K.brassDk, M.brass, 1);
      QXY(b, px0, px1, 12.48, 12.6, 0.09, K.brassDk, M.brass, 1);
      QXY(b, px0, px0 + 0.12, 4.2, 12.6, 0.09, K.brassDk, M.brass, 1);
      QXY(b, px1 - 0.12, px1, 4.2, 12.6, 0.09, K.brassDk, M.brass, 1);
      DF(b, (px0 + px1) / 2, 0.1, 0, 0, 0, K.panel, M.panel);
    }
  }
  // 窗墙两翼
  item(); // 8 窗墙两翼
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 15.4 : -19.0, x1 = s > 0 ? 19.0 : -15.4;
    QXY(b, x0, x1, 0, 3.1, INZ + 0.01, K.woodDk, M.wainscot, -1);
    QXY(b, x0, x1, 3.1, 3.42, INZ - 0.02, K.brass, M.brass, -1);
    QXY(b, x0, x1, 3.9, 14.2, INZ + 0.005, K.panel, M.panel, -1);
    for (let i = 0; i < 2; i++) {
      const px0 = x0 + 0.3 + i * 1.85, px1 = px0 + 1.6;
      QXY(b, px0, px1, 4.2, 13.6, INZ - 0.02, mulc(K.panel, 1.05), M.panel, -1);
    }
  }
}

// 星图 / 手稿 / 蓝图（贴在 x 面上）
function chartX(b, x, y, z, w, h, dir, kind) {
  const nx = dir;
  const base = kind === 2 ? K.bluePrint : K.paperDk;
  const mt = kind === 2 ? M.blueprint : M.paper;
  QYZ(b, y - h / 2, y + h / 2, z - w / 2, z + w / 2, x + nx * 0.025, base, mt, nx);
  QYZ(b, y - h / 2, y + h / 2, z - w / 2, z + w / 2, x + nx * 0.008, mulc(base, 0.72), mt, nx);
  SP(b, x + nx * 0.09, y + h / 2 - 0.18, z - w / 2 + 0.18, 0.11, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
  SP(b, x + nx * 0.09, y + h / 2 - 0.18, z + w / 2 - 0.18, 0.11, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
  const ink = kind === 2 ? rgb('#e8f0ff') : K.ink;
  const im = kind === 2 ? [0.3, 0.2] : M.ink;
  for (let k = 0; k < 3; k++) {
    const r = 0.32 + k * 0.36, seg = 14;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      b.quad([x + nx * 0.03, y + Math.sin(a0) * r * 0.8, z + Math.cos(a0) * r],
        [x + nx * 0.03, y + Math.sin(a1) * r * 0.8, z + Math.cos(a1) * r],
        [x + nx * 0.03, y + Math.sin(a1) * (r + 0.05) * 0.8, z + Math.cos(a1) * (r + 0.05)],
        [x + nx * 0.03, y + Math.sin(a0) * (r + 0.05) * 0.8, z + Math.cos(a0) * (r + 0.05)], ink, im, [nx, 0, 0]);
    }
  }
  for (let i = 0; i < 9; i++) {
    const py = y + h * 0.3 - i * 0.1;
    QYZ(b, py, py + 0.045, z - w * 0.34, z - w * 0.34 + rr(0.25, w * 0.5), x + nx * 0.04, ink, im, nx);
  }
  for (let i = 0; i < 5; i++) {
    const zz = z - w * 0.3 + i * (w * 0.15), yy = y - h * 0.28 + rr(-0.2, 0.2);
    const zz2 = zz + rr(-0.5, 0.5), yy2 = yy + rr(-0.5, 0.5);
    b.quad([x + nx * 0.035, yy, zz], [x + nx * 0.035, yy2, zz2],
      [x + nx * 0.035, yy2 + 0.03, zz2], [x + nx * 0.035, yy + 0.03, zz], ink, im, [nx, 0, 0]);
    SP(b, x + nx * 0.05, yy, zz, 0.075, ink, im, { rings: 2, seg: 5, jitter: 0 });
    SP(b, x + nx * 0.05, yy2, zz2, 0.075, ink, im, { rings: 2, seg: 5, jitter: 0 });
  }
}
// 星图（贴在 z 面上）
function chartZ(b, x, y, z, w, h, dir, kind) {
  const base = kind === 2 ? K.bluePrint : K.paperDk;
  const mt = kind === 2 ? M.blueprint : M.paper;
  QXY(b, x - w / 2, x + w / 2, y - h / 2, y + h / 2, z + dir * 0.02, base, mt, dir);
  QXY(b, x - w / 2, x + w / 2, y - h / 2, y + h / 2, z + dir * 0.006, mulc(base, 0.72), mt, dir);
  SP(b, x - w / 2 + 0.2, y + h / 2 - 0.18, z + dir * 0.09, 0.11, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
  SP(b, x + w / 2 - 0.2, y + h / 2 - 0.18, z + dir * 0.09, 0.11, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
  const ink = kind === 2 ? rgb('#e8f0ff') : K.ink;
  const im = kind === 2 ? [0.3, 0.2] : M.ink;
  for (let k = 0; k < 3; k++) {
    const r = 0.3 + k * 0.34, seg = 14;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
      b.quad([x + Math.cos(a0) * r, y + Math.sin(a0) * r * 0.85, z + dir * 0.03],
        [x + Math.cos(a1) * r, y + Math.sin(a1) * r * 0.85, z + dir * 0.03],
        [x + Math.cos(a1) * (r + 0.05), y + Math.sin(a1) * (r + 0.05) * 0.85, z + dir * 0.03],
        [x + Math.cos(a0) * (r + 0.05), y + Math.sin(a0) * (r + 0.05) * 0.85, z + dir * 0.03], ink, im, [0, 0, dir]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const py = y + h * 0.3 - i * 0.1;
    QXY(b, x - w * 0.34, x - w * 0.34 + rr(0.25, w * 0.5), py, py + 0.045, z + dir * 0.04, ink, im, dir);
  }
  for (let i = 0; i < 5; i++) {
    const xx = x - w * 0.3 + i * (w * 0.15), yy = y - h * 0.26 + rr(-0.2, 0.2);
    const xx2 = xx + rr(-0.5, 0.5), yy2 = yy + rr(-0.5, 0.5);
    b.quad([xx, yy, z + dir * 0.035], [xx2, yy2, z + dir * 0.035], [xx2, yy2 + 0.03, z + dir * 0.035],
      [xx, yy + 0.03, z + dir * 0.035], ink, im, [0, 0, dir]);
    SP(b, xx, yy, z + dir * 0.05, 0.075, ink, im, { rings: 2, seg: 5, jitter: 0 });
    SP(b, xx2, yy2, z + dir * 0.05, 0.075, ink, im, { rings: 2, seg: 5, jitter: 0 });
  }
}

function buildCharts(b) {
  item(); // 9 门墙星图手稿 6 张
  const doorCharts = [[-16.4, 8.2], [-13.0, 9.6], [-9.6, 7.4], [9.6, 8.0], [13.0, 9.8], [16.4, 7.6]];
  for (const [x, y] of doorCharts) chartZ(b, x, y, 0.05, rr(2.4, 3.4), rr(2.0, 2.8), 1, 1);
  item(); // 10 门墙蓝图 2 张
  chartZ(b, -11.3, 12.0, 0.06, 3.0, 2.2, 1, 2);
  chartZ(b, 11.3, 12.1, 0.06, 2.8, 2.2, 1, 2);

  item(); // 11 左墙星图 2 张
  chartX(b, -INX + 0.02, 8.6, 14.2, 3.0, 2.4, 1, 1);
  chartX(b, -INX + 0.02, 8.4, 17.6, 2.6, 2.2, 1, 1);
  item(); // 12 右墙蓝图 2 张
  chartX(b, INX - 0.02, 8.6, 16.4, 2.8, 2.3, -1, 2);
  chartX(b, INX - 0.02, 8.2, 19.4, 2.4, 2.1, -1, 1);
  item(); // 13 窗墙上沿星图 2 张
  chartZ(b, -17.0, 13.1, INZ, 2.6, 2.3, -1, 1);
  chartZ(b, 17.0, 13.1, INZ, 2.6, 2.3, -1, 2);
}

// ============================================================ 书
const BOOK_COLS = [rgb('#8b2635'), rgb('#2f3f7e'), rgb('#26675a'), rgb('#9c6a28'), rgb('#57336e'),
  rgb('#bd3c52'), rgb('#2e5890'), rgb('#a67c36'), rgb('#463040'), rgb('#6588a4'), rgb('#7a3226'),
  rgb('#3a5f48'), rgb('#c2864a'), rgb('#4a4a66'), rgb('#8f7c44'), rgb('#a8b0c4'), rgb('#c9a24e')];
function bookAt(b, x, y, z, w, h, d, col, ry) {
  atY(b, x, y + h / 2, z, ry || 0, () => {
    box(b, w, h, d, col, M.paper, { topCol: mulc(col, 1.18), bottomCol: mulc(col, 0.72) });
    b.quad([-w / 2 - 0.005, h * 0.18, d / 2], [w / 2 + 0.005, h * 0.18, d / 2],
      [w / 2 + 0.005, h * 0.26, d / 2], [-w / 2 - 0.005, h * 0.26, d / 2], K.brassDk, M.brass, [0, 0, 1]);
  });
}
function bookStack(b, x, z, n, sc) {
  let y = 0;
  const rot = rr(-0.5, 0.5);
  for (let i = 0; i < n; i++) {
    const w = rr(1.5, 2.0) * sc, d = rr(1.1, 1.5) * sc, h = rr(0.24, 0.4) * sc;
    bookAt(b, x + rr(-0.1, 0.1), y, z + rr(-0.1, 0.1), w, h, d, pickc(BOOK_COLS), rot + rr(-0.16, 0.16));
    y += h;
  }
  return y;
}

// ============================================================ 玻璃标本罩（签名件 ①）
function buildSpecimenDome(b, x, y, z, sc) {
  const s = sc;
  LT(b, x, y, z, [[0.62 * s, 0], [0.66 * s, 0.1 * s], [0.6 * s, 0.16 * s], [0.5 * s, 0.2 * s]], 14, K.brassDk, M.brass);
  TR(b, x, y + 0.2 * s, z, 0.52 * s, 0.05 * s, 16, 3, K.brass, M.brass, 'y');
  LT(b, x, y + 0.24 * s, z, [[0.5 * s, 0], [0.5 * s, 0.5 * s], [0.44 * s, 1.0 * s], [0.3 * s, 1.4 * s], [0.14 * s, 1.58 * s], [0.03 * s, 1.62 * s]],
    16, mixc(K.glassDk, K.crystalB, 0.28), [0.09, 0.95]);
  SP(b, x, y + 1.92 * s, z, 0.08 * s, K.brassHi, M.brass, { rings: 2, seg: 6, jitter: 0 });
  CY(b, x, y + 1.62 * s, z, 8, 0.05 * s, 0.04 * s, 0.26 * s, K.brass, M.brass, { y0: 0 });
  const cl = [[0, 0, 0.9, 0.34], [0.22, 0.12, 0.62, 0.2], [-0.2, -0.1, 0.5, 0.16]];
  for (const [ox, oz, hh, rw] of cl) {
    CY(b, x + ox * s, y + 0.2 * s, z + oz * s, 6, rw * s * 0.75, rw * s, hh * s, K.crystal, [0.6, 0.85], { y0: 0 });
    CY(b, x + ox * s, y + 0.2 * s + hh * s, z + oz * s, 6, rw * s, 0.02 * s, 0.34 * s, K.crystalB, [0.7, 0.8], { y0: 0 });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    CY(b, x + Math.cos(a) * 0.26 * s, y + 0.2 * s, z + Math.sin(a) * 0.26 * s, 5, 0.08 * s, 0.03 * s, rr(0.2, 0.45) * s,
      K.crystalB, [0.52, 0.8], { y0: 0 });
  }
  SP(b, x, y + 0.72 * s, z, 0.4 * s, mixc(K.crystal, K.star, 0.3), [0.36, 0.3], { rings: 3, seg: 6, jitter: 0 });
  BAR(b, [x - 0.4 * s, y + 0.34 * s, z + 0.2 * s], [x + 0.3 * s, y + 0.38 * s, z + 0.3 * s], 0.07 * s, 0.07 * s, K.foam, M.marble);
}

// ============================================================ 大书桌（深木 + 黄铜 + 绿罩台灯）
function buildDesk(b) {
  const dx = 6.0, dz = 13.4, ty = 2.12;
  item(); // 14 深木大书桌
  BX(b, dx, ty - 0.21, dz, 6.4, 0.42, 3.3, K.wood, M.wood, { topCol: mulc(K.woodLt, 0.98), bottomCol: K.woodDk });
  QXZ(b, dx - 2.85, dx + 2.85, dz - 1.42, dz + 1.42, ty + 0.012, mulc(K.velvetDk, 1.6), M.velvet);
  for (const s of [-1, 1]) {
    BX(b, dx + s * 3.18, ty - 0.21, dz, 0.1, 0.46, 3.36, K.brass, M.brass);
    BX(b, dx, ty - 0.21, dz + s * 1.64, 6.44, 0.46, 0.1, K.brass, M.brass);
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      LT(b, dx + sx * 2.72, 0, dz + sz * 1.22, [[0.44, 0], [0.44, 0.18], [0.3, 0.36], [0.26, 1.0], [0.38, 1.55], [0.42, 1.72]], 10, K.woodDk, M.wood);
      CY(b, dx + sx * 2.72, 0, dz + sz * 1.22, 10, 0.5, 0.46, 0.22, K.brass, M.brass, { y0: 0 });
    }
  }
  for (let i = 0; i < 3; i++) {
    const px = dx - 1.9 + i * 1.9;
    BX(b, px, 1.42, dz - 1.7, 1.66, 0.62, 0.12, mulc(K.woodLt, 0.92), M.wood);
    BX(b, px, 1.42, dz - 1.75, 1.5, 0.46, 0.06, K.woodDk, M.wood);
    TR(b, px, 1.44, dz - 1.82, 0.22, 0.055, 10, 2, K.brassHi, M.brass, 'z');
  }
  BAR(b, [dx - 2.6, 0.62, dz - 1.2], [dx + 2.6, 0.62, dz - 1.2], 0.16, 0.16, K.woodDk, M.wood);
  BAR(b, [dx - 2.6, 0.62, dz + 1.2], [dx + 2.6, 0.62, dz + 1.2], 0.16, 0.16, K.woodDk, M.wood);

  const top = ty + 0.02;
  item(); // 15 绿罩黄铜台灯（书桌主灯）
  atY(b, dx - 2.45, top, dz + 1.05, -0.25, () => {
    LT(b, 0, 0, 0, [[0.42, 0], [0.44, 0.1], [0.3, 0.2], [0.16, 0.26]], 12, K.brassDk, M.brass);
    TR(b, 0, 0.3, 0, 0.24, 0.05, 14, 3, K.brass, M.brass, 'y');
    BAR(b, [0, 0.3, 0], [0, 1.75, 0], 0.12, 0.12, K.brass, M.brass);
    atX(b, 0, 1.8, -0.12, 0.34, () => {
      LT(b, 0, 0, 0, [[0.72, 0], [0.76, 0.1], [0.62, 0.42], [0.2, 0.6]], 14, mixc(K.leafDk, K.woodDk, 0.35), [0.14, 0.8]);
      TR(b, 0, 0.02, 0, 0.74, 0.05, 16, 2, K.brass, M.brass, 'y');
      SP(b, 0, 0.06, 0, 0.22, mixc(K.paper, C.amber, 0.4), [0.62, 0.3], { rings: 3, seg: 6, jitter: 0 });
    });
    // 灯下摊开的纸
    QXZ(b, -0.75, 0.75, 0.35, 1.15, 0.02, K.paperDk, M.paper);
  });

  item(); // 16 桌上 3 只沙漏
  const HG = [[dx - 1.85, dz - 0.95, 1.0], [dx - 1.05, dz - 1.1, 0.8], [dx - 1.6, dz - 0.2, 0.72]];
  for (const [hx, hz, hs] of HG) {
    BX(b, hx, top + 0.1, hz, 0.24 * hs, 0.2, 0.24 * hs, K.woodDk, M.wood);
    BX(b, hx, top + 1.05 * hs, hz, 0.24 * hs, 0.14, 0.24 * hs, K.brassDk, M.brass);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      BAR(b, [hx + Math.cos(a) * 0.18 * hs, top + 0.2, hz + Math.sin(a) * 0.18 * hs],
        [hx + Math.cos(a) * 0.18 * hs, top + 0.98 * hs, hz + Math.sin(a) * 0.18 * hs], 0.045, 0.045, K.brass, M.brass);
    }
    LT(b, hx, top + 0.2, hz, [[0.03, 0], [0.18, 0.12], [0.19, 0.36], [0.06, 0.42]], 10, K.glass, M.glass);
    LT(b, hx, top + 0.95 * hs, hz, [[0.03, 0], [0.19, 0.06], [0.18, 0.3], [0.05, 0.42]], 10, K.glass, M.glass);
    DS(b, hx, top + 0.5 * hs, hz, 0.13, 8, K.sand, M.sand);
  }

  item(); // 17 桌上 3 颗水晶球（黄铜座）
  const CB = [[dx + 1.5, dz + 0.9, 0.5], [dx + 2.3, dz + 0.55, 0.38], [dx + 0.8, dz + 1.1, 0.32]];
  for (const [cx, cz, r] of CB) {
    LT(b, cx, top, cz, [[0.2, 0], [0.22, 0.1], [0.13, 0.2], [0.1, 0.34]], 10, K.brassDk, M.brass);
    TR(b, cx, top + 0.36, cz, 0.13, 0.035, 12, 2, K.brass, M.brass, 'y');
    EL(b, cx, top + 0.38 + r, cz, r, r, r, 14, 10, mixc(K.crystalV, K.glassDk, 0.45), [0.1, 0.9]);
    SP(b, cx, top + 0.38 + r, cz, r * 0.5, mixc(K.crystalP, K.crystalB, 0.4), [0.24, 0.4], { rings: 3, seg: 6, jitter: 0 });
    EL(b, cx - r * 0.25, top + 0.38 + r * 1.25, cz - r * 0.2, r * 0.26, r * 0.2, r * 0.26, 8, 5, K.star, [0.42, 0.5]);
  }

  item(); // 18 摊开的星图册 + 卷轴 + 羽毛笔 + 墨水瓶
  atY(b, dx + 0.2, top, dz + 0.1, -0.14, () => {
    BX(b, 0, 0.06, 0, 3.0, 0.12, 2.1, K.velvetDk, M.velvet, { topCol: mulc(K.velvetDk, 1.15) });
    QXZ(b, -1.42, 0.02, -0.96, 0.96, 0.13, K.paper, M.paper);
    QXZ(b, -0.02, 1.42, -0.96, 0.96, 0.13, K.paper, M.paper);
    for (let k = 0; k < 3; k++) {
      const r = 0.24 + k * 0.26, seg = 12;
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
        b.quad([-0.7 + Math.cos(a0) * r, 0.14, Math.sin(a0) * r * 0.8],
          [-0.7 + Math.cos(a1) * r, 0.14, Math.sin(a1) * r * 0.8],
          [-0.7 + Math.cos(a1) * (r + 0.03), 0.14, Math.sin(a1) * (r + 0.03) * 0.8],
          [-0.7 + Math.cos(a0) * (r + 0.03), 0.14, Math.sin(a0) * (r + 0.03) * 0.8], K.ink, M.ink, [0, 1, 0]);
      }
    }
    for (let i = 0; i < 6; i++) DF(b, rr(-1.2, 1.2), 0.145, rr(-0.8, 0.8), 0.05, 0.05, K.ink, M.ink);
    for (let i = 0; i < 5; i++) QXZ(b, 0.2, 0.2 + rr(0.4, 1.0), 0.24 + i * 0.13, 0.28 + i * 0.13, 0.145, K.ink, M.ink);
    for (let i = 0; i < 3; i++) {
      b.quad([-1.3 + i * 0.1, 0.14, -0.6], [-0.9 + i * 0.1, 0.14, -0.4],
        [-0.85 + i * 0.1, 0.14, -0.35], [-1.25 + i * 0.1, 0.14, -0.55], K.ink, M.ink, [0, 1, 0]);
    }
  });
  for (const [sx, sz] of [[dx - 2.9, dz + 0.85], [dx - 2.8, dz + 1.1]]) {
    atZ(b, sx, top + 0.14, sz, Math.PI / 2 - 0.2, () => {
      CY(b, 0, 0, 0, 10, 0.15, 0.15, 2.2, K.paperDk, M.paper, { y0: -1.1 });
      CY(b, 0, 0, 0, 10, 0.17, 0.17, 0.16, K.brassDk, M.brass, { y0: 1.05 });
    });
  }
  LT(b, dx - 1.05, top, dz - 1.1, [[0.28, 0], [0.3, 0.1], [0.2, 0.34], [0.15, 0.42]], 10, K.ink, [0.22, 0.6]);
  atY(b, dx - 1.0, top + 0.4, dz - 1.1, 0.5, () => {
    BAR(b, [0, 0, 0], [0, 1.9, 0.5], 0.055, 0.055, K.paper, M.paper);
    atX(b, 0, 1.75, 0.45, 0.3, () => {
      EL(b, 0, 0.2, 0, 0.16, 0.72, 0.06, 8, 5, mixc(K.paper, K.star, 0.45), [0.28, 0.3]);
      EL(b, 0, -0.32, 0, 0.1, 0.4, 0.05, 6, 4, mulc(K.paper, 1.1), [0.3, 0.3]);
    });
  });
  for (const sx of [dx + 2.75]) {
    CY(b, sx, top, dz + 1.2, 10, 0.17, 0.15, 0.1, K.brassDk, M.brass, { y0: 0 });
    CY(b, sx, top + 0.1, dz + 1.2, 10, 0.13, 0.12, 0.85, K.foam, M.paper, { y0: 0 });
    SP(b, sx, top + 1.0, dz + 1.2, 0.09, K.emberHi, [0.85, 0.2], { rings: 3, seg: 6, jitter: 0 });
  }

  item(); // 19 玻璃标本罩（签名件 ①）
  buildSpecimenDome(b, dx + 2.65, top, dz - 0.85, 1.0);

  item(); // 20 桌上小浑天仪（铜）
  atY(b, dx - 0.15, top + 0.05, dz + 1.25, 0.4, () => {
    LT(b, 0, 0, 0, [[0.34, 0], [0.36, 0.1], [0.2, 0.22], [0.12, 0.3]], 10, K.brassDk, M.brass);
    for (const [ax, tilt] of [['y', 0], ['y', 1.15], ['z', 0]]) {
      atX(b, 0, 0.95, 0, tilt, () => TR(b, 0, 0, 0, 0.52, 0.032, 18, 3, K.brassHi, M.brass, ax));
    }
    SP(b, 0, 0.95, 0, 0.16, mixc(K.crystalB, K.brass, 0.3), M.brass, { rings: 3, seg: 6, jitter: 0 });
  });
}

// ============================================================ 绯红翼背椅
function buildWingChair(b, x, z, ry, sc, dark) {
  const s = sc || 1;
  atY(b, x, 0, z, ry, () => {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        LT(b, sx * 0.8 * s, 0, sz * 0.66 * s, [[0.2 * s, 0], [0.18 * s, 0.2 * s], [0.14 * s, 0.8 * s], [0.18 * s, 1.0 * s]], 8, K.woodDk, M.wood);
        CY(b, sx * 0.8 * s, 0, sz * 0.66 * s, 8, 0.22 * s, 0.2 * s, 0.12 * s, K.brassDk, M.brass, { y0: 0 });
      }
    }
    BX(b, 0, 1.12 * s, 0, 2.3 * s, 0.34 * s, 1.9 * s, K.woodDk, M.wood);
    BX(b, 0, 1.36 * s, 0.06 * s, 2.1 * s, 0.3 * s, 1.72 * s, K.velvet, M.velvet, { topCol: mulc(K.velvetLt, 0.98) });
    BX(b, 0, 1.56 * s, 0.1 * s, 1.9 * s, 0.14 * s, 1.5 * s, K.velvetLt, M.velvet);
    atX(b, 0, 1.5 * s, -0.9 * s, -0.1, () => {
      BX(b, 0, 1.5 * s, 0, 2.3 * s, 2.9 * s, 0.34 * s, K.woodDk, M.wood);
      BX(b, 0, 1.5 * s, 0.2 * s, 2.0 * s, 2.5 * s, 0.3 * s, K.velvet, M.velvet);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 2; j++) {
          SP(b, -0.55 * s + i * 0.55 * s, (1.3 + j * 0.95) * s, 0.4 * s, 0.08 * s, K.velvetDk, M.velvet, { rings: 2, seg: 5, jitter: 0 });
        }
      }
      CY(b, 0, 2.95 * s, 0.18 * s, 12, 0.24 * s, 0.24 * s, 2.0 * s, K.velvetDk, M.velvet, { y0: 0 });
      for (let i = 0; i < 6; i++) {
        SP(b, -1.0 * s + i * 0.4 * s, 3.02 * s, 0.22 * s, 0.075 * s, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
      }
    });
    for (const sx of [-1, 1]) {
      BX(b, sx * 1.06 * s, 1.78 * s, 0.1 * s, 0.34 * s, 0.5 * s, 1.9 * s, K.woodDk, M.wood);
      CY(b, sx * 1.06 * s, 2.02 * s, 0.1 * s, 10, 0.2 * s, 0.2 * s, 1.9 * s, K.velvetDk, M.velvet, { y0: 0 });
      BX(b, sx * 0.98 * s, 2.5 * s, -0.62 * s, 0.26 * s, 1.9 * s, 1.0 * s, K.velvet, M.velvet);
      for (let i = 0; i < 5; i++) {
        SP(b, sx * 1.2 * s, (1.0 + i * 0.42) * s, -0.72 * s, 0.07 * s, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
      }
    }
    atY(b, 0.35 * s, 1.72 * s, -0.42 * s, 0.3, () => {
      BX(b, 0, 0, 0, 0.9 * s, 0.62 * s, 0.3 * s, dark ? K.velvetDk : K.velvetLt, M.velvet, { topCol: K.velvetLt });
      DF(b, 0, 0.34 * s, 0, 0.3 * s, 0.24 * s, K.brassDk, M.brass);
    });
  });
}

// ============================================================ 落地书架（彩色书脊 + 标本罐）
function buildBookcase(b, side, zc, len, seed) {
  const xw = side * (INX - 0.06);
  const depth = 1.85, hgt = 11.2;
  const inFace = xw - side * depth;
  const s = mulberry32(seed || 7);
  const rrr = (a, c) => a + s() * (c - a);
  item(); // 书架主体
  BX(b, xw, hgt / 2, zc, 0.34, hgt, len, K.woodDk, M.wood);
  BX(b, inFace + side * 0.12, hgt / 2, zc, 0.24, hgt, len, mulc(K.woodDk, 0.9), M.wood);
  for (const sz of [-1, 1]) BX(b, xw - side * depth * 0.5, hgt / 2, zc + sz * len / 2, depth, hgt, 0.24, K.woodDk, M.wood);
  BX(b, xw - side * depth * 0.5, hgt - 0.2, zc, depth + 0.2, 0.42, len + 0.3, K.wood, M.wood, { topCol: K.woodLt });
  BX(b, xw - side * depth * 0.5, 0.28, zc, depth + 0.15, 0.56, len + 0.2, K.woodDk, M.wood);
  BX(b, xw - side * depth * 0.5, hgt + 0.12, zc, depth + 0.3, 0.12, len + 0.4, K.brass, M.brass);
  for (const sz of [-1, 1]) BX(b, inFace + side * 0.1, 5.6, zc + sz * (len / 2 - 0.06), 0.16, 10.9, 0.14, K.brassDk, M.brass);

  const shY = [1.0, 3.05, 5.1, 7.15, 9.2];
  for (const sy of shY) BX(b, xw - side * depth * 0.5, sy, zc, depth - 0.1, 0.22, len - 0.4, K.wood, M.wood, { topCol: mulc(K.woodLt, 1.02) });

  let books = 0, jars = 0;
  const jarSlots = [[0, 0.32], [1, 0.68], [2, 0.2], [2, 0.75], [3, 0.5], [4, 0.3], [4, 0.72]];
  for (let si = 0; si < shY.length; si++) {
    let z = zc - len / 2 + 0.42;
    const zEnd = zc + len / 2 - 0.42;
    while (z < zEnd - 0.35) {
      const t = (z - (zc - len / 2)) / len;
      const skipJar = jarSlots.some(([jj, tt]) => jj === si && Math.abs(t - tt) < 0.07);
      if (skipJar) { z += 1.15; continue; }
      const w = rrr(0.2, 0.34), h = rrr(0.82, 1.18), d = rrr(0.85, 1.15);
      const col = BOOK_COLS[Math.floor(s() * BOOK_COLS.length)];
      const lean = s() < 0.1 ? rrr(0.12, 0.26) : 0;
      bookAt(b, inFace + side * 0.75, shY[si] + 0.11, z + w / 2, w, h, d, col, lean);
      z += w + 0.045;
      books++;
      if (books % 9 === 0) item();
    }
  }
  for (const [si, tt] of jarSlots) {
    const z = zc - len / 2 + tt * len;
    const y = shY[si] + 0.13;
    item();
    CY(b, inFace + side * 0.8, y, z, 12, 0.42, 0.4, 0.16, K.brassDk, M.brass, { y0: 0 });
    LT(b, inFace + side * 0.8, y + 0.16, z, [[0.42, 0], [0.44, 0.16], [0.44, 0.9], [0.36, 1.12], [0.3, 1.16]], 12, K.glass, [0.18, 0.9]);
    CY(b, inFace + side * 0.8, y + 1.3, z, 12, 0.34, 0.3, 0.18, K.brass, M.brass, { y0: 0 });
    SP(b, inFace + side * 0.8, y + 1.52, z, 0.1, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
    const kind = ri(0, 2);
    if (kind === 0) {
      BAR(b, [inFace + side * 0.8, y + 0.2, z], [inFace + side * 0.8, y + 0.98, z], 0.06, 0.06, K.leafDk, M.leaf);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        SP(b, inFace + side * 0.8 + Math.cos(a) * 0.18, y + 0.85 + (k % 2) * 0.2, z + Math.sin(a) * 0.18, 0.13,
          pickc([K.crystalP, K.crystalV, K.crystal]), [0.46, 0.3], { rings: 3, seg: 6, jitter: 0.1 });
      }
    } else if (kind === 1) {
      EL(b, inFace + side * 0.8, y + 0.62, z, 0.3, 0.16, 0.1, 8, 4, K.crystalB, [0.46, 0.6]);
      for (let k = 0; k < 3; k++) {
        BAR(b, [inFace + side * 0.8 - 0.3, y + 0.4 + k * 0.12, z - 0.2 + k * 0.2],
          [inFace + side * 0.8 + 0.3, y + 0.4 + k * 0.12, z - 0.2 + k * 0.2], 0.04, 0.04, K.crystal, [0.4, 0.3]);
      }
    } else {
      for (let k = 0; k < 3; k++) {
        CY(b, inFace + side * 0.8 - 0.12 + k * 0.12, y + 0.18, z + (k % 2) * 0.12, 5, 0.11, 0.04, rr(0.35, 0.6),
          pickc([K.crystal, K.crystalB, K.crystalV]), [0.55, 0.7], { y0: 0 });
      }
    }
    jars++;
  }
  return { books, jars };
}

// ============================================================ 壁炉（铸铁 + 余烬）
function buildFireplace(b) {
  const xw = INX - 0.02, zc = 12.0;
  item(); // 铸铁壁炉（烟囱胸墙，中间留真炉口）
  const openHW = 1.7, openH = 4.6;             // 炉口：z ±1.7，y 0..4.6
  BX(b, xw - 0.55, 10.8 - (10.8 - openH) / 2, zc, 1.1, 10.8 - openH, 5.6, mixc(K.wall, K.woodDk, 0.16), [0.088, 0.18]);   // 炉口上方
  for (const sz of [-1, 1]) {
    BX(b, xw - 0.55, openH / 2, zc + sz * (openHW + 0.55), 1.1, openH, 1.1, mixc(K.wall, K.woodDk, 0.16), [0.088, 0.18]);   // 两侧柱
    BX(b, xw - 1.16, openH / 2, zc + sz * (openHW + 0.55), 0.16, openH, 1.1, K.panel, M.panel);
  }
  BX(b, xw - 1.16, 10.8 - (10.8 - openH) / 2, zc, 0.16, 10.8 - openH, 5.2, K.panel, M.panel);
  for (const sz of [-1, 1]) BX(b, xw - 1.2, 5.4, zc + sz * 2.66, 0.3, 10.8, 0.34, K.brassDk, M.brass);
  BX(b, xw - 1.14, 10.55, zc, 0.34, 0.3, 5.5, K.brass, M.brass);
  // 炉膛内壁（黑膛 + 余烬砖）
  QYZ(b, 0, openH, zc - openHW - 0.1, zc + openHW + 0.1, xw + 0.02, rgb('#0d0b10'), [0.02, 0.12], -1);
  BX(b, xw + 0.0, openH / 2, zc, 0.12, openH, openHW * 2, rgb('#0d0b10'), [0.02, 0.12]);
  for (const sz of [-1, 1]) {
    BX(b, xw - 0.5, openH / 2, zc + sz * (openHW + 0.04), 1.05, openH, 0.2, rgb('#100c12'), [0.02, 0.12]);
  }
  // 铸铁炉口框：两根立柱 + 拱形过梁
  for (const sz of [-1, 1]) BX(b, xw - 0.72, openH / 2, zc + sz * (openHW + 0.12), 0.5, openH, 0.42, K.brassDk, M.brass);
  BX(b, xw - 0.72, openH + 0.15, zc, 0.52, 0.4, openHW * 2 + 0.7, K.brass, M.brass);
  const archR = 1.78;
  for (let i = 0; i < 10; i++) {
    const a0 = (i / 10) * Math.PI, a1 = ((i + 1) / 10) * Math.PI;
    const p0 = [xw - 1.0, 4.68 + Math.sin(a0) * archR * 0.62, zc - Math.cos(a0) * archR];
    const p1 = [xw - 1.0, 4.68 + Math.sin(a1) * archR * 0.62, zc - Math.cos(a1) * archR];
    b.quad([p0[0], p0[1], p0[2]], [p1[0], p1[1], p1[2]], [p1[0], p1[1] + 0.34, p1[2]], [p0[0], p0[1] + 0.34, p0[2]],
      K.iron, M.iron, [-1, 0, 0]);
  }
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      QYZ(b, 0.55 + j * 1.15, 0.55 + (j + 1) * 1.15 - 0.08, zc - 1.55 + i * 0.62, zc - 1.55 + (i + 1) * 0.62,
        xw + 0.04, mulc(K.ember, 0.34 + j * 0.08), [0.4, 0.18], -1);
    }
  }
  BX(b, xw - 1.35, 0.11, zc, 3.4, 0.22, 6.4, mixc(K.marble, K.stone, 0.35), M.marble);
  BX(b, xw - 1.38, 0.02, zc, 3.8, 0.16, 6.9, mulc(K.stone, 0.9), M.stone);
  for (const [dz, ry, ln] of [[-0.4, 0.2, 2.4], [0.4, -0.3, 2.2], [0.0, 0.9, 1.9]]) {
    atY(b, xw - 0.5, 0.52, zc + dz, ry, () => {
      CY(b, 0, 0, 0, 7, 0.24, 0.2, ln, rgb('#2a1a12'), M.woodDk, { y0: -ln / 2 });
    });
  }
  for (let i = 0; i < 7; i++) {
    SP(b, xw - 0.5 + rr(-0.12, 0.12), 0.4 + rr(0, 0.2), zc + rr(-1.35, 1.35), rr(0.28, 0.46),
      mixc(K.coal, K.ember, 0.4), [0.78, 0.2], { rings: 3, seg: 6, jitter: 0.2 });
  }
  item(); // 炉膛火焰（静态）
  for (let i = 0; i < 5; i++) {
    const fz = zc + rr(-1.2, 1.2), fh = rr(2.0, 3.6), fw = rr(0.4, 0.62);
    atY(b, xw - 0.45, 0.5, fz, rr(0, TAU), () => {
      b.quad([-fw, 0, 0], [fw, 0, 0], [fw * 0.4, fh * 0.6, 0], [-fw * 0.4, fh * 0.6, 0], K.ember, M.flame, [0, 0, 1]);
      b.tri([-fw * 0.4, fh * 0.6, 0], [fw * 0.4, fh * 0.6, 0], [0, fh, 0], K.emberHi, M.flame, [0, 0, 1], [0, 0, 1], [0, 0, 1]);
      b.quad([fw, 0, 0], [-fw, 0, 0], [-fw * 0.4, fh * 0.6, 0], [fw * 0.4, fh * 0.6, 0], K.ember, M.flame, [0, 0, -1]);
    });
  }
  item(); // 壁炉台 + 烛台 + 书
  BX(b, xw - 1.25, 5.02, zc, 0.7, 0.3, 6.2, K.woodDk, M.wood, { topCol: K.woodLt });
  BX(b, xw - 1.16, 5.2, zc, 0.52, 0.1, 6.3, K.brass, M.brass);
  for (const sz of [-2.1, 0, 2.1]) {
    CY(b, xw - 1.25, 5.25, zc + sz, 10, 0.2, 0.16, 0.1, K.brassDk, M.brass, { y0: 0 });
    CY(b, xw - 1.25, 5.35, zc + sz, 8, 0.12, 0.11, 0.7, K.foam, M.paper, { y0: 0 });
    SP(b, xw - 1.25, 6.12, zc + sz, 0.12, K.emberHi, [0.85, 0.2], { rings: 3, seg: 6, jitter: 0 });
  }
  BX(b, xw - 1.25, 5.3, zc + 0.9, 0.5, 0.2, 0.9, K.velvetDk, M.velvet);
  bookStack(b, xw - 1.25, zc - 0.9, 3, 0.5);
  BX(b, xw - 1.2, 7.4, zc, 0.2, 3.4, 4.0, K.brassDk, M.brass);
  QYZ(b, 5.8, 9.0, zc - 1.75, zc + 1.75, xw - 1.31, mixc(K.glassDk, K.wallDk, 0.4), [0.16, 0.85], -1);
  item(); // 火钳 / 炭桶
  BX(b, xw - 2.3, 0.9, zc - 3.3, 0.3, 1.8, 0.3, K.iron, M.iron);
  for (let i = 0; i < 3; i++) {
    BAR(b, [xw - 2.3 + 0.12, 0.2 + i * 0.1, zc - 3.3 - 0.15 + i * 0.15],
      [xw - 2.3 + 0.12, 2.3, zc - 3.3 - 0.25 + i * 0.25], 0.05, 0.05, K.ironLt, M.iron);
  }
  LT(b, xw - 2.5, 0, zc - 3.9, [[0.5, 0], [0.56, 0.1], [0.6, 0.75], [0.5, 0.9]], 10, K.iron, M.iron);
  for (let i = 0; i < 5; i++) {
    SP(b, xw - 2.5 + rr(-0.2, 0.2), 0.85, zc - 3.9 + rr(-0.2, 0.2), 0.14, rgb('#15151a'), M.iron, { rings: 2, seg: 5, jitter: 0.2 });
  }
}

// ============================================================ 星辉水晶座（签名件 ②）
function buildCrystalPedestal(b) {
  const x = -3.4, z = 23.4;
  item(); // 石基座 + 黄铜三脚架
  DS(b, x, 0.03, z, 2.1, 20, mulc(K.stone, 0.85), M.stone);
  DS(b, x, 0.12, z, 1.8, 20, K.brassDk, M.brass);
  DS(b, x, 0.2, z, 1.45, 20, mulc(K.stone, 1.05), M.stone);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.4;
    BAR(b, [x + Math.cos(a) * 1.35, 0.24, z + Math.sin(a) * 1.35],
      [x + Math.cos(a) * 0.42, 2.55, z + Math.sin(a) * 0.42], 0.26, 0.24, K.brass, M.brass);
    SP(b, x + Math.cos(a) * 1.35, 0.34, z + Math.sin(a) * 1.35, 0.2, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  }
  TR(b, x, 2.55, z, 0.75, 0.11, 20, 3, K.brass, M.brass, 'y');
  LT(b, x, 2.55, z, [[0.62, 0], [0.68, 0.14], [0.5, 0.34], [0.3, 0.46]], 16, K.brass, M.brass);
  item(); // 自发光蓝晶柱
  const CR = [[0, 0, 5.2, 0.55], [0.42, 0.3, 3.6, 0.34], [-0.4, 0.24, 3.0, 0.3], [0.15, -0.5, 2.4, 0.24]];
  for (const [ox, oz, hh, rw] of CR) {
    CY(b, x + ox, 2.9, z + oz, 6, rw, rw * 1.12, hh, K.crystal, [0.46, 0.85], { y0: 0 });
    CY(b, x + ox, 2.9 + hh, z + oz, 6, rw * 1.12, 0.02, 0.7, K.crystalB, [0.58, 0.8], { y0: 0 });
  }
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.7;
    CY(b, x + Math.cos(a) * 0.62, 2.95, z + Math.sin(a) * 0.62, 5, 0.16, 0.13, rr(1.1, 2.2),
      K.crystalV, [0.5, 0.82], { y0: 0 });
  }
  SP(b, x, 4.2, z, 1.0, mixc(K.crystalB, K.crystal, 0.4), [0.32, 0.3], { rings: 4, seg: 8, jitter: 0 });
  item(); // 悬浮碎晶 10 颗
  for (let k = 0; k < 10; k++) {
    const a = rr(0, TAU), r = rr(1.3, 3.0), yy = rr(3.2, 8.2);
    atY(b, x + Math.cos(a) * r, yy, z + Math.sin(a) * r, rr(0, TAU), () => {
      CY(b, 0, 0, 0, 5, 0.11, 0.02, rr(0.24, 0.6), pickc([K.crystal, K.crystalB, K.crystalV]), [0.5, 0.8], { y0: 0 });
    });
  }
  TR(b, x, 7.6, z, 1.6, 0.045, 22, 2, K.brassHi, M.brass, 'y');
  TR(b, x, 6.3, z, 2.0, 0.035, 22, 2, K.crystalV, [0.34, 0.4], 'y');
}

// ============================================================ 三角烛台
function buildCandelabra(b, x, z, sc) {
  const s = sc || 1;
  LT(b, x, 0, z, [[0.75 * s, 0], [0.8 * s, 0.12 * s], [0.4 * s, 0.32 * s], [0.26 * s, 0.9 * s], [0.34 * s, 1.1 * s]], 12, K.brassDk, M.brass);
  CY(b, x, 1.1 * s, z, 10, 0.2 * s, 0.18 * s, 2.2 * s, K.brass, M.brass, { y0: 0 });
  const topY = 3.3 * s;
  SP(b, x, topY - 0.2 * s, z, 0.22 * s, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5;
    const px = x + Math.cos(a) * 0.55 * s, pz = z + Math.sin(a) * 0.55 * s;
    BAR(b, [x, topY - 0.2 * s, z], [px, topY + 0.45 * s, pz], 0.09 * s, 0.09 * s, K.brass, M.brass);
    CY(b, px, topY + 0.4 * s, pz, 8, 0.28 * s, 0.24 * s, 0.12 * s, K.brassDk, M.brass, { y0: 0 });
    CY(b, px, topY + 0.52 * s, pz, 8, 0.13 * s, 0.12 * s, 0.85 * s, K.foam, M.paper, { y0: 0 });
    SP(b, px, topY + 1.4 * s, pz, 0.11 * s, K.emberHi, [0.85, 0.2], { rings: 3, seg: 6, jitter: 0 });
  }
}

// ============================================================ 彩绘玻璃屏风（签名件 ③，沿左墙）
function buildScreen(b) {
  // 局部建在 XY 面（朝 -z），再整体旋到左墙：屏面在 x = -17.3，沿 z 展开 11 m（z ≈ 11.6..22.6）
  atY(b, -17.0, 0, 16.2, -Math.PI / 2 + 0.34, () => {
    const x0 = -5.5, x1 = 5.5, spring = 7.6, rise = 1.5;
    const nPanel = 4, pw = (x1 - x0) / nPanel;
    const frameMat = mulc(K.woodDk, 0.88);
    item(); // 屏风木框（4 扇，微折）
    const panelZ = [];
    for (let i = 0; i < nPanel; i++) panelZ.push((i % 2 === 0 ? 0 : 0.34));
    for (let i = 0; i < nPanel; i++) {
      BX(b, x0 + pw * (i + 0.5), 0.28, panelZ[i], pw + 0.1, 0.56, 0.56, frameMat, M.wood, { topCol: K.woodLt });
      BX(b, x0 + pw * (i + 0.5), 0.06, panelZ[i], pw + 0.16, 0.16, 0.7, K.brassDk, M.brass);
    }
    for (let i = 0; i <= nPanel; i++) {
      const x = x0 + pw * i;
      const z = i === 0 ? panelZ[0] : (i === nPanel ? panelZ[nPanel - 1] : (panelZ[i - 1] + panelZ[i]) / 2);
      BX(b, x, 3.9, z, 0.26, 7.2, 0.5, frameMat, M.wood);
      BX(b, x, spring + 0.55, z, 0.3, rise * 0.9, 0.56, frameMat, M.wood);
    }
    for (const yy of [0.62, 3.05, 5.35, spring]) {
      for (let i = 0; i < nPanel; i++) {
        BX(b, x0 + pw * (i + 0.5), yy, panelZ[i], pw - 0.28, 0.24, 0.44, frameMat, M.wood);
        BX(b, x0 + pw * (i + 0.5), yy + 0.14, panelZ[i], pw - 0.3, 0.05, 0.5, K.brassDk, M.brass);
      }
    }
    item(); // 彩绘玻璃 12 格（签名件）
    const rows = [[0.72, 3.02], [3.14, 5.32], [5.46, spring]];
    const GLASS = [
      [mixc(K.crystalB, K.glassDk, 0.35), 0.22], [mixc(K.crystalV, K.glassDk, 0.4), 0.19],
      [mixc(K.crystalP, K.glassDk, 0.45), 0.18], [mixc(K.gold, K.glassDk, 0.4), 0.17],
      [mixc(K.crystalV, K.glassDk, 0.4), 0.19], [mixc(K.crystal, K.glassDk, 0.35), 0.2],
      [mixc(K.velvetLt, K.glassDk, 0.4), 0.17], [mixc(K.crystalB, K.glassDk, 0.35), 0.21],
      [mixc(K.crystalP, K.glassDk, 0.45), 0.18], [mixc(K.gold, K.glassDk, 0.4), 0.17],
      [mixc(K.crystalB, K.glassDk, 0.35), 0.22], [mixc(K.crystalV, K.glassDk, 0.4), 0.19],
    ];
    let gi = 0;
    for (let i = 0; i < nPanel; i++) {
      for (let r = 0; r < 3; r++) {
        const [g0, g1] = rows[r];
        const g = GLASS[gi % GLASS.length]; gi++;
        const cx = x0 + pw * (i + 0.5), zz = panelZ[i] + 0.03;
        PANE(b, cx - pw / 2 + 0.22, cx + pw / 2 - 0.22, g0, g1, zz, g[0], g[1], 0.75);
        if (r === 1) {
          const rr2 = Math.min(pw * 0.3, 0.62);
          for (let k = 0; k < 6; k++) {
            const a0 = (k / 6) * TAU, a1 = ((k + 1) / 6) * TAU;
            b.tri([cx, (g0 + g1) / 2, zz - 0.03],
              [cx + Math.cos(a0) * rr2, (g0 + g1) / 2 + Math.sin(a0) * rr2, zz - 0.03],
              [cx + Math.cos(a1) * rr2, (g0 + g1) / 2 + Math.sin(a1) * rr2, zz - 0.03], K.goldHi, [0.5, 0.3],
              [0, 0, -1], [0, 0, -1], [0, 0, -1]);
          }
        }
        for (let k = 0; k < 2; k++) {
          BX(b, cx, g0 + (g1 - g0) * (0.34 + k * 0.32), zz - 0.05, pw - 0.36, 0.05, 0.04, K.brassDk, M.brass);
        }
      }
    }
    item(); // 拱顶彩玻璃
    const cxS = (x0 + x1) / 2, half = (x1 - x0) / 2;
    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI * (i / 10), a1 = Math.PI * ((i + 1) / 10);
      const p0 = [cxS + Math.cos(a0) * half, spring + Math.sin(a0) * rise];
      const p1 = [cxS + Math.cos(a1) * half, spring + Math.sin(a1) * rise];
      const p0i = [cxS + Math.cos(a0) * (half - 0.05), spring + Math.sin(a0) * (rise - 0.05)];
      const p1i = [cxS + Math.cos(a1) * (half - 0.05), spring + Math.sin(a1) * (rise - 0.05)];
      const z = 0.2;
      b.quad([p0i[0], p0i[1], z - 0.04], [p1i[0], p1i[1], z - 0.04], [p1[0], p1[1], z - 0.04], [p0[0], p0[1], z - 0.04],
        mixc(K.crystalV, K.glass, 0.35), [0.18, 0.8], [0, 0, -1]);
      b.quad([p0[0], p0[1], z], [p1[0], p1[1], z], [p1i[0], p1i[1], z], [p0i[0], p0i[1], z],
        mixc(K.crystalV, K.glass, 0.35), [0.18, 0.8], [0, 0, 1]);
      BAR(b, [p0[0], p0[1], z - 0.16], [p1[0], p1[1], z - 0.16], 0.14, 0.2, frameMat, M.wood);
    }
  });
}

// ============================================================ 黄铜浑天仪
function buildArmillary(b) {
  const x = 15.3, z = 16.6;
  item(); // 浑天仪底座
  DS(b, x, 0.04, z, 2.2, 20, mulc(K.stone, 0.9), M.stone);
  LT(b, x, 0.1, z, [[1.5, 0], [1.4, 0.16], [0.9, 0.5], [0.55, 0.9], [0.42, 1.5], [0.5, 1.9], [0.34, 2.1]], 16, K.woodDk, M.wood);
  TR(b, x, 2.1, z, 0.55, 0.09, 18, 3, K.brass, M.brass, 'y');
  item(); // 浑天仪铜环
  const cy = 5.0;
  TR(b, x, cy, z, 2.55, 0.09, 26, 4, K.brassHi, M.brass, 'y');
  atX(b, x, cy, z, Math.PI / 2, () => TR(b, 0, 0, 0, 2.55, 0.085, 26, 4, K.brass, M.brass, 'y'));
  for (const tilt of [0.42, -0.42, 0.9, -0.9]) {
    atX(b, x, cy, z, Math.PI / 2 + tilt, () => TR(b, 0, 0, 0, 2.3, 0.07, 22, 3, K.brass, M.brass, 'y'));
  }
  TR(b, x, cy, z, 1.55, 0.07, 22, 3, mixc(K.brass, K.crystalB, 0.25), M.brass, 'y');
  BAR(b, [x, cy - 3.1, z], [x, cy + 3.1, z], 0.14, 0.14, K.brassHi, M.brass);
  SP(b, x, cy + 3.25, z, 0.2, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  SP(b, x, cy - 3.25, z, 0.2, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  item(); // 中心星象球
  EL(b, x, cy, z, 0.85, 0.85, 0.85, 14, 9, rgb('#20284f'), M.panel);
  for (let i = 0; i < 14; i++) {
    const a = rr(0, TAU), b2 = rr(-0.9, 0.9), rr2 = Math.sqrt(Math.max(0, 1 - b2 * b2)) * 0.86;
    SP(b, x + Math.cos(a) * rr2, cy + b2 * 0.86, z + Math.sin(a) * rr2, 0.055, K.brassHi, [0.5, 0.3], { rings: 2, seg: 4, jitter: 0 });
  }
  TR(b, x, cy, z, 0.95, 0.05, 18, 3, K.brass, M.brass, 'z');
}

// ============================================================ 星象地球仪
function buildGlobe(b) {
  const x = -15.0, z = 14.6;
  item(); // 地球仪木架
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.3;
    BAR(b, [x + Math.cos(a) * 1.25, 0, z + Math.sin(a) * 1.25], [x + Math.cos(a) * 0.16, 2.3, z + Math.sin(a) * 0.16],
      0.2, 0.2, K.woodDk, M.wood);
  }
  TR(b, x, 0.1, z, 1.3, 0.1, 20, 3, K.brassDk, M.brass, 'y');
  CY(b, x, 2.3, z, 12, 0.9, 0.6, 0.3, K.woodDk, M.wood, { y0: 0 });
  item(); // 星象球
  const gy = 4.0;
  EL(b, x, gy, z, 2.0, 2.0, 2.0, 18, 11, K.nightSky, M.panel);
  TR(b, x, gy, z, 2.28, 0.1, 24, 3, K.brass, M.brass, 'z');
  TR(b, x, gy, z, 2.34, 0.07, 24, 3, K.brassHi, M.brass, 'y');
  for (let k = 0; k < 4; k++) {
    atX(b, x, gy, z, (k / 4) * Math.PI, () => TR(b, 0, 0, 0, 2.22, 0.05, 20, 2, K.brassDk, M.brass, 'y'));
  }
  for (let i = 0; i < 34; i++) {
    const a = rr(0, TAU), b2 = rr(-1.3, 1.3), rr2 = Math.sqrt(Math.max(0, 1 - (b2 / 1.42) * (b2 / 1.42))) * 1.97;
    const px = x + Math.cos(a) * rr2, py = gy + b2, pz = z + Math.sin(a) * rr2;
    SP(b, px, py, pz, rr(0.06, 0.13), pickc([K.brassHi, K.goldHi, K.star]), [0.5, 0.3], { rings: 2, seg: 4, jitter: 0 });
    if (i % 3 === 0) {
      BAR(b, [px, py, pz], [x + Math.cos(a + 0.3) * rr2 * 0.95, gy + b2 * 0.9, z + Math.sin(a + 0.3) * rr2 * 0.95],
        0.045, 0.045, K.gold, [0.4, 0.3]);
    }
  }
  BAR(b, [x, gy - 2.5, z], [x, gy + 2.5, z], 0.1, 0.1, K.brass, M.brass);
  SP(b, x, gy + 2.6, z, 0.16, K.brassHi, M.brass, { rings: 2, seg: 5, jitter: 0 });
}

// ============================================================ 黄铜望远镜（窗边）
function buildTelescope(b) {
  const x = 12.4, z = 22.6;
  item(); // 望远镜三脚架
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.4;
    BAR(b, [x + Math.cos(a) * 1.9, 0, z + Math.sin(a) * 1.9], [x + Math.cos(a) * 0.2, 3.0, z + Math.sin(a) * 0.2],
      0.24, 0.22, K.woodDk, M.wood);
    CY(b, x + Math.cos(a) * 1.9, 0, z + Math.sin(a) * 1.9, 8, 0.3, 0.26, 0.16, K.brassDk, M.brass, { y0: 0 });
  }
  item(); // 镜筒
  atY(b, x, 3.0, z, 2.2, () => {
    atX(b, 0, 0, 0, -0.42, () => {
      CY(b, 0, 0, 0, 14, 0.36, 0.44, 6.4, K.brass, M.brass, { y0: 0 });
      for (const yy of [0.4, 2.2, 4.4, 6.0]) TR(b, 0, yy, 0, 0.44, 0.075, 16, 3, K.brassHi, M.brass, 'y');
      CY(b, 0, 6.35, 0, 12, 0.5, 0.34, 0.22, K.brassDk, M.brass, { y0: 0 });
      DS(b, 0, 6.56, 0, 0.3, 14, mixc(K.glass, K.crystal, 0.4), [0.42, 0.9]);
      CY(b, 0, -0.2, 0, 10, 0.2, 0.24, 0.5, K.brassDk, M.brass, { y0: -0.5 });
      CY(b, 0.5, 1.8, 0, 8, 0.12, 0.14, 1.8, K.brass, M.brass, { y0: 0 });
      TR(b, 0, 0.4, 0, 0.62, 0.06, 20, 3, K.brassHi, M.brass, 'z');
    });
  });
  item(); // 观测凳 + 星图
  BX(b, x + 2.9, 1.05, z + 0.6, 1.8, 0.22, 1.8, K.velvetDk, M.velvet, { topCol: K.velvet });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) BAR(b, [x + 2.9 + sx * 0.7, 0, z + 0.6 + sz * 0.7], [x + 2.9 + sx * 0.6, 1.0, z + 0.6 + sz * 0.6], 0.14, 0.14, K.woodDk, M.wood);
  BX(b, x + 2.9, 1.28, z - 0.45, 1.4, 0.08, 1.0, K.paperDk, M.paper);
}

// ============================================================ 粉紫水晶球吊灯
function buildChandelier(b) {
  const z = 12.4, yc = 13.0, X = -2.3;
  item(); // 顶盘 + 麻绳
  DS(b, X, 17.97, z, 1.5, 18, K.brassDk, M.brass);
  DS(b, X, 17.95, z, 1.1, 18, K.brass, M.brass, { inner: 0.8 });
  SP(b, X, 17.9, z, 0.3, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU;
    TUB(b, [[X + Math.cos(a) * 0.6, 17.85, z + Math.sin(a) * 0.6],
      [X + Math.cos(a) * 0.42, 17.0, z + Math.sin(a) * 0.42],
      [X + Math.cos(a) * 0.3, 15.9, z + Math.sin(a) * 0.3],
      [X + Math.cos(a) * 0.22, 14.7, z + Math.sin(a) * 0.22]], 0.07, 5, K.rope, M.wood);
  }
  TR(b, X, 14.35, z, 0.5, 0.08, 16, 3, K.brass, M.brass, 'y');
  item(); // 黄铜吊环 + 绳兜
  TR(b, X, 14.0, z, 0.6, 0.08, 18, 3, K.brass, M.brass, 'y');
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.3;
    TUB(b, [[X + Math.cos(a) * 0.55, 13.95, z + Math.sin(a) * 0.55],
      [X + Math.cos(a) * 0.42, 14.6, z + Math.sin(a) * 0.42],
      [X + Math.cos(a) * 0.34, 15.2, z + Math.sin(a) * 0.34]], 0.055, 4, K.ropeLt, M.wood);
  }
  item(); // 粉紫水晶球（主光源）
  EL(b, X, yc, z, 1.45, 1.45, 1.45, 18, 11, mixc(K.crystalP, K.glass, 0.55), [0.17, 0.94]);
  EL(b, X, yc, z, 1.27, 1.27, 1.27, 14, 9, mixc(K.crystalV, K.glassDk, 0.45), [0.22, 0.88]);
  EL(b, X, yc + 0.1, z, 0.72, 0.72, 0.72, 12, 8, mixc(K.star, K.crystalP, 0.5), [0.44, 0.5]);
  TR(b, X, yc + 1.32, z, 0.5, 0.07, 18, 3, K.brass, M.brass, 'y');
  CY(b, X, yc + 1.36, z, 10, 0.4, 0.3, 0.2, K.brass, M.brass, { y0: 0 });
  for (let k = 0; k < 22; k++) {
    const a = rr(0, TAU), b2 = rr(-0.95, 0.95), rr2 = Math.sqrt(Math.max(0, 1 - b2 * b2)) * 1.22;
    SP(b, X + Math.cos(a) * rr2, yc + b2 * 1.35, z + Math.sin(a) * rr2, rr(0.05, 0.1), K.star, [0.66, 0.2], { rings: 2, seg: 4, jitter: 0 });
  }
  TR(b, X, yc, z, 1.5, 0.055, 24, 3, K.brassDk, M.brass, 'y');
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.4;
    TUB(b, [[X + Math.cos(a) * 0.42, yc + 1.52, z + Math.sin(a) * 0.42],
      [X + Math.cos(a) * 1.16, yc + 0.92, z + Math.sin(a) * 1.16],
      [X + Math.cos(a) * 1.52, yc + 0.05, z + Math.sin(a) * 1.52]], 0.045, 4, K.ropeLt, M.wood);
  }
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5;
    TUB(b, [[X + Math.cos(a) * 0.7, yc - 1.25, z + Math.sin(a) * 0.7],
      [X + Math.cos(a) * 0.55, yc - 1.7, z + Math.sin(a) * 0.55],
      [X + Math.cos(a) * 0.45, yc - 2.05, z + Math.sin(a) * 0.45]], 0.035, 4, K.brass, M.brass);
    atY(b, X + Math.cos(a) * 0.45, yc - 2.2, z + Math.sin(a) * 0.45, rr(0, TAU), () => {
      CY(b, 0, 0, 0, 5, 0.16, 0.02, 0.75, K.crystalP, [0.5, 0.85], { y0: 0 });
    });
  }
}

// ============================================================ 顶棚：星图穹顶 + 铜肋
function buildCeiling(b) {
  item(); // 顶棚星图
  const cy = 17.94, cz = 12.2;
  DS(b, 0, cy, cz, 8.4, 30, rgb('#151a35'), M.wallDk);
  DS(b, 0, cy - 0.005, cz, 8.1, 30, rgb('#1c2244'), M.wallDk);
  DS(b, 0, cy - 0.01, cz, 6.6, 28, rgb('#191f3e'), M.wallDk, { inner: 6.58 });
  for (const rr2 of [7.9, 6.55, 5.1, 3.6]) {
    for (let i = 0; i < 40; i++) {
      const a0 = (i / 40) * TAU, a1 = ((i + 1) / 40) * TAU;
      b.quad([Math.cos(a0) * rr2, cy - 0.015, cz + Math.sin(a0) * rr2],
        [Math.cos(a1) * rr2, cy - 0.015, cz + Math.sin(a1) * rr2],
        [Math.cos(a1) * (rr2 + 0.07), cy - 0.015, cz + Math.sin(a1) * (rr2 + 0.07)],
        [Math.cos(a0) * (rr2 + 0.07), cy - 0.015, cz + Math.sin(a0) * (rr2 + 0.07)], K.brassDk, [0.1, 0.4], [0, -1, 0]);
    }
  }
  for (let i = 0; i < 90; i++) {
    const a = rr(0, TAU), r = Math.sqrt(rnd()) * 7.8;
    const px = Math.cos(a) * r, pz = cz + Math.sin(a) * r;
    const sz = rr(0.07, 0.18);
    b.quad([px - sz, cy - 0.02, pz], [px, cy - 0.02, pz - sz], [px + sz, cy - 0.02, pz], [px, cy - 0.02, pz + sz],
      pickc([K.star, K.brassHi, mixc(K.crystal, K.star, 0.4)]), [rr(0.3, 0.6), 0.1], [0, -1, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = rr(0, TAU), r = rr(1.5, 7.0);
    const p0 = [Math.cos(a) * r, cy - 0.02, cz + Math.sin(a) * r];
    const p1 = [Math.cos(a + 0.2) * (r + 1.1), cy - 0.02, cz + Math.sin(a + 0.2) * (r + 1.1)];
    BAR(b, p0, p1, 0.035, 0.02, K.brassDk, [0.16, 0.3]);
  }
  for (const z of [6.5, 13.0, 19.5]) {
    BX(b, 0, H - 0.62, z, W - 1.3, 0.1, 0.14, K.brassDk, M.brass);
  }
}

// ============================================================ 窗：彩绘侧格 + 拱顶玫瑰窗 + 窗帘 + 窗台
function buildWindow(b) {
  item(); // 拱顶玫瑰窗（y>13，避开 x=0,y=8 探针）
  const z = INZ + 0.5;
  const roseY = 14.8, roseR = 1.05;
  DISCXY(b, 0, roseY, z - 0.02, roseR, 20, mixc(K.crystalB, K.glass, 0.35), [0.2, 0.85], -1);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    atZ(b, Math.cos(a) * roseR * 0.5, roseY + Math.sin(a) * roseR * 0.5, z - 0.03, a, () => {
      b.quad([-0.45, 0, 0], [0.45, 0, 0], [0.38, 0.8, 0], [-0.38, 0.8, 0],
        pickc([mixc(K.crystal, K.glass, 0.35), mixc(K.crystalP, K.glass, 0.45), mixc(K.gold, K.glass, 0.4), mixc(K.crystalB, K.glass, 0.4)]), [0.2, 0.9], [0, 0, -1]);
    });
  }
  TR(b, 0, roseY, z - 0.04, roseR + 0.1, 0.09, 24, 3, K.brassDk, M.brass, 'z');
  TR(b, 0, roseY, z - 0.05, roseR * 0.5, 0.06, 18, 3, K.brass, M.brass, 'z');
  SP(b, 0, roseY, z - 0.08, 0.16, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });

  item(); // 侧窗格彩绘（|x|>10）
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const xa = s * (10.9 + k * 1.35), xb = xa + s * 1.18;
      const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      for (let r = 0; r < 3; r++) {
        const y0 = 3.0 + r * 2.3, y1 = y0 + 2.05;
        PANE(b, x0, x1, y0, y1, INZ + 0.42,
          pickc([mixc(K.crystalB, K.glass, 0.4), mixc(K.crystalV, K.glass, 0.45), mixc(K.crystalP, K.glass, 0.5), mixc(K.gold, K.glass, 0.5)]),
          r === 1 ? 0.17 : 0.13, 0.85);
        BX(b, (x0 + x1) / 2, y1 + 0.1, INZ + 0.42, x1 - x0 + 0.1, 0.12, 0.14, K.brassDk, M.brass);
      }
      BX(b, x0 - 0.05, 6.2, INZ + 0.42, 0.12, 9.6, 0.16, K.brassDk, M.brass);
    }
    for (let k = 0; k < 2; k++) {
      BX(b, s * (8.2 + k * 1.6), 7.0, INZ + 0.55, 0.1, 11.0, 0.14, K.brassDk, M.brass);
    }
    for (let k = 0; k < 4; k++) {
      const a = (0.24 + k * 0.22) * (s > 0 ? 1 : -1) + (s > 0 ? 0 : Math.PI);
      BAR(b, [0, 13.0, INZ + 0.45], [Math.cos(a) * 14.0, 15.4, INZ + 0.45], 0.09, 0.1, K.brassDk, M.brass);
    }
  }

  item(); // 绯红丝绒窗帘（2 幅）
  for (const s of [-1, 1]) {
    const cx = s * 17.0, z0 = D - 0.55;
    BAR(b, [cx - 2.3, 13.9, z0 + 0.2], [cx + 2.3, 13.9, z0 + 0.2], 0.16, 0.16, K.brass, M.brass);
    for (let k = 0; k < 7; k++) TR(b, cx - 1.9 + k * 0.63, 13.75, z0 + 0.2, 0.13, 0.035, 10, 2, K.brassHi, M.brass, 'y');
    for (let k = 0; k < 7; k++) {
      const px = cx - 2.0 + k * 0.66;
      const col = k % 2 === 0 ? K.velvet : K.velvetDk;
      BX(b, px, 7.0, z0 + 0.05 + (k % 2) * 0.12, 0.6, 13.6, 0.34, col, M.velvet);
    }
    BX(b, cx, 13.5, z0 + 0.1, 4.9, 0.5, 0.55, K.velvetLt, M.velvet);
    BX(b, cx, 13.86, z0 + 0.12, 5.1, 0.18, 0.6, K.brassDk, M.brass);
    BX(b, cx, 6.2, z0 + 0.3, 4.6, 0.42, 0.3, K.brassDk, M.brass);
    SP(b, cx - 2.35, 6.2, z0 + 0.42, 0.22, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
    SP(b, cx + 2.35, 6.2, z0 + 0.42, 0.22, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
  }

  item(); // 窗台陈设（书 + 水晶球 + 星盘 + 盆栽）
  for (const s of [-1, 1]) {
    BX(b, s * 12.2, 1.56, INZ - 0.55, 1.7, 0.35, 0.6, K.paperDk, M.paper);
    BX(b, s * 12.2, 1.9, INZ - 0.55, 1.5, 0.25, 0.5, K.velvetDk, M.velvet);
    LT(b, s * 14.4, 1.52, INZ - 0.6, [[0.22, 0], [0.24, 0.1], [0.14, 0.2], [0.1, 0.32]], 10, K.brassDk, M.brass);
    EL(b, s * 14.4, 2.15, INZ - 0.6, 0.3, 0.3, 0.3, 12, 8, mixc(K.crystalV, K.glassDk, 0.5), [0.1, 0.9]);
    SP(b, s * 14.4, 2.15, INZ - 0.6, 0.16, K.crystalP, [0.3, 0.4], { rings: 3, seg: 6, jitter: 0 });
    SP(b, s * 11.0, 1.85, INZ - 0.6, 0.24, K.brassHi, M.brass, { rings: 3, seg: 6, jitter: 0 });
    TR(b, s * 11.0, 1.85, INZ - 0.6, 0.32, 0.045, 16, 3, K.brass, M.brass, 'z');
    LT(b, s * 15.6, 1.52, INZ - 0.7, [[0.3, 0], [0.32, 0.1], [0.26, 0.5], [0.3, 0.56]], 10, K.iron, M.iron);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      BAR(b, [s * 15.6, 2.05, INZ - 0.7], [s * 15.6 + Math.cos(a) * 0.28, 2.5 + (k % 2) * 0.2, INZ - 0.7 + Math.sin(a) * 0.28],
        0.06, 0.06, K.leafDk, M.leaf);
      SP(b, s * 15.6 + Math.cos(a) * 0.3, 2.55 + (k % 2) * 0.2, INZ - 0.7 + Math.sin(a) * 0.3, 0.2, K.leaf,
        M.leaf, { rings: 2, seg: 4, jitter: 0.3 });
    }
  }
}

// ============================================================ 门墙：边柜 + 壁灯 + 衣帽架
function buildDoorWall(b) {
  item(); // 靠门墙的边柜
  const cx = -12.6, cz = 1.55;
  BX(b, cx, 1.35, cz, 5.0, 2.5, 1.75, K.woodDk, M.wood, { topCol: K.woodLt });
  BX(b, cx, 2.62, cz, 5.2, 0.24, 1.95, K.wood, M.wood, { topCol: K.woodLt });
  BX(b, cx, 0.3, cz, 5.1, 0.6, 1.9, mulc(K.woodDk, 0.86), M.wood);
  for (const sx of [-1, 1]) {
    BX(b, cx + sx * 1.3, 1.5, cz + 0.92, 1.9, 1.7, 0.1, K.wood, M.wood);
    for (let k = 0; k < 2; k++) {
      TR(b, cx + sx * 1.3, 1.1 + k * 0.85, cz + 1.0, 0.2, 0.05, 10, 2, K.brassHi, M.brass, 'z');
    }
    BX(b, cx + sx * 2.52, 1.5, cz, 0.12, 2.2, 1.8, K.brassDk, M.brass);
  }
  item(); // 边柜上：小标本罩 + 水晶球 + 烛台 + 书
  buildSpecimenDome(b, cx - 1.4, 2.74, cz, 0.62);
  LT(b, cx + 0.5, 2.74, cz + 0.2, [[0.26, 0], [0.28, 0.12], [0.18, 0.3], [0.1, 0.36]], 10, K.brassDk, M.brass);
  EL(b, cx + 0.5, 2.74 + 0.55, cz + 0.2, 0.3, 0.3, 0.3, 12, 8, mixc(K.crystalV, K.glassDk, 0.5), [0.1, 0.9]);
  CY(b, cx + 1.6, 2.74, cz - 0.1, 10, 0.16, 0.14, 0.9, K.foam, M.paper, { y0: 0 });
  SP(b, cx + 1.6, 2.74 + 1.02, cz - 0.1, 0.1, K.emberHi, [0.85, 0.2], { rings: 3, seg: 6, jitter: 0 });
  bookStack(b, cx + 2.0, cz + 0.3, 3, 0.55);
  item(); // 边柜上方星图织锦
  QXY(b, cx - 2.2, cx + 2.2, 6.0, 11.0, 0.09, mixc(K.velvetDk, K.wallDk, 0.4), M.velvet);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      QXY(b, cx - 1.6 + i * 1.07 - 0.34, cx - 1.6 + i * 1.07 + 0.34, 6.9 + j * 1.25 - 0.4, 6.9 + j * 1.25 + 0.4,
        0.11, K.brassDk, M.brass, 1);
    }
  }
  DISCXY(b, cx, 8.5, 0.13, 1.2, 18, K.brassDk, M.brass, 1);
  DISCXY(b, cx, 8.5, 0.15, 1.05, 18, mixc(K.velvetDk, K.brassDk, 0.4), M.velvet, 1);
  STARXY(b, cx, 8.5, 0.17, 0.9, 0.34, K.brassHi, M.brass, 1);
  BAR(b, [cx - 3.0, 12.0, 0.1], [cx + 3.0, 12.0, 0.1], 0.14, 0.14, K.brass, M.brass);

  item(); // 门两侧黄铜壁灯 ×2
  for (const s of [-1, 1]) {
    const x = s * 8.6;
    BX(b, x, 6.4, 0.16, 0.3, 1.2, 0.3, K.brassDk, M.brass);
    BAR(b, [x, 6.4, 0.3], [x, 6.9, 0.85], 0.14, 0.14, K.brass, M.brass);
    LT(b, x, 7.05, 0.9, [[0.1, 0], [0.42, 0.06], [0.3, 0.5], [0.16, 0.62]], 12, mixc(K.paper, K.gold, 0.3), [0.55, 0.3]);
    SP(b, x, 7.1, 0.9, 0.14, K.emberHi, [0.85, 0.2], { rings: 3, seg: 6, jitter: 0 });
    TR(b, x, 7.75, 0.9, 0.34, 0.05, 14, 2, K.brass, M.brass, 'y');
  }

  item(); // 门口衣帽架 + 斗篷 + 尖顶帽
  const hx = 17.2, hz = 1.8;
  CY(b, hx, 0, hz, 10, 0.42, 0.36, 0.18, K.woodDk, M.wood, { y0: 0 });
  CY(b, hx, 0.18, hz, 8, 0.16, 0.13, 4.0, K.woodDk, M.wood, { y0: 0 });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.2;
    BAR(b, [hx, 3.35, hz], [hx + Math.cos(a) * 0.75, 3.05, hz + Math.sin(a) * 0.75], 0.1, 0.1, K.brass, M.brass);
  }
  atY(b, hx + 0.5, 2.35, hz, 0.6, () => {
    BX(b, 0, 0, 0, 1.5, 2.1, 0.3, K.wallLt, M.velvet);
    BX(b, 0, 1.2, 0, 1.6, 0.5, 0.38, mulc(K.wallLt, 0.86), M.velvet);
    for (let k = 0; k < 3; k++) BX(b, -0.4 + k * 0.4, -0.2, 0.16, 0.3, 0.5, 0.08, mulc(K.wallLt, 1.1), M.velvet);
  });
  atY(b, hx + 0.3, 3.8, hz + 0.15, 0.4, () => {
    CY(b, 0, 0, 0, 12, 0.6, 0.6, 0.06, K.wallDk, M.velvet, { y0: 0 });
    CY(b, 0, 0.06, 0, 12, 0.42, 0.32, 0.8, K.wallDk, M.velvet, { y0: 0 });
    CY(b, 0, 0.86, 0, 10, 0.32, 0.02, 0.9, K.wallDk, M.velvet, { y0: 0 });
  });
}

// ============================================================ 其它：书摞 / 悬浮物 / 小几 / 椅子 / 抄写台
function buildProps(b) {
  item(); // 地上书摞 ×5
  const ST = [[-15.6, 4.2, 5, 1.0], [-9.6, 9.4, 4, 0.95], [3.4, 9.6, 6, 1.0], [13.6, 6.4, 5, 0.9], [-16.4, 12.6, 4, 0.85]];
  for (const [x, z, n, sc] of ST) bookStack(b, x, z, n, sc);

  item(); // 悬浮的书 3 本
  const FB = [[-4.6, 9.2, 15.4, 0.5], [-3.2, 10.6, 16.6, -0.3], [4.2, 8.4, 8.6, 1.1]];
  for (const [x, y, z, ry] of FB) {
    atY(b, x, y, z, ry, () => {
      BX(b, 0, 0, 0, 1.5, 0.22, 1.1, pickc(BOOK_COLS), M.paper, { topCol: K.paper });
      QXZ(b, -0.7, 0.7, -0.5, 0.5, 0.115, K.paper, M.paper);
    });
  }
  item(); // 悬浮星尘 22 颗
  for (let i = 0; i < 22; i++) {
    const x = rr(-13, 13), y = rr(6.5, 15.5), z = rr(5, 24);
    SP(b, x, y, z, rr(0.05, 0.11), pickc([K.star, K.crystal, K.crystalP, K.brassHi]), [rr(0.4, 0.62), 0.1],
      { rings: 2, seg: 4, jitter: 0 });
  }

  item(); // 桌旁小边几 + 茶具
  const tx = 2.2, tz = 16.8;
  LT(b, tx, 0, tz, [[0.32, 0], [0.34, 0.1], [0.2, 0.5], [0.16, 1.2], [0.9, 1.45], [0.95, 1.6], [0.86, 1.66]], 14, K.woodDk, M.wood);
  LT(b, tx, 1.68, tz, [[0.72, 0], [0.74, 0.06], [0.6, 0.12]], 14, K.wood, M.wood, { topCol: K.woodLt });
  LT(b, tx - 0.3, 1.78, tz, [[0.34, 0], [0.36, 0.1], [0.3, 0.5], [0.34, 0.56]], 12, K.foam, M.marble);
  CY(b, tx - 0.3, 2.4, tz, 10, 0.26, 0.3, 0.24, K.foam, M.marble, { y0: 0 });
  for (let k = 0; k < 2; k++) {
    CY(b, tx + 0.55, 1.78, tz - 0.3 + k * 0.6, 10, 0.2, 0.24, 0.28, K.foam, M.marble, { y0: 0 });
    CY(b, tx + 0.55, 1.78, tz - 0.3 + k * 0.6, 10, 0.34, 0.26, 0.05, K.foam, M.marble, { y0: 0 });
  }

  item(); // 壁炉前翼背椅
  buildWingChair(b, 14.6, 12.0, Math.PI / 2, 0.98, true);
  item(); // 书桌主椅
  buildWingChair(b, 6.0, 10.4, 0, 1.0, false);

  item(); // 高脚架盆栽
  LT(b, -16.6, 0, 8.9, [[0.5, 0], [0.52, 0.12], [0.24, 0.3], [0.18, 1.6], [0.62, 1.75], [0.66, 1.9]], 12, K.woodDk, M.wood);
  LT(b, -16.6, 1.9, 8.9, [[0.5, 0], [0.52, 0.1], [0.42, 0.55], [0.46, 0.6]], 12, K.iron, M.iron);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU;
    BAR(b, [-16.6, 2.4, 8.9], [-16.6 + Math.cos(a) * 0.5, 3.4 + (k % 3) * 0.3, 8.9 + Math.sin(a) * 0.5], 0.07, 0.07, K.leafDk, M.leaf);
    SP(b, -16.6 + Math.cos(a) * 0.55, 3.5 + (k % 3) * 0.3, 8.9 + Math.sin(a) * 0.55, rr(0.25, 0.4), K.leaf,
      M.leaf, { rings: 2, seg: 5, jitter: 0.3, seed: k + 3 });
  }

  item(); // 门边抄写台 + 高脚凳
  const wx = 12.8, wz = 4.6;
  BX(b, wx, 1.9, wz, 3.4, 0.3, 1.9, K.wood, M.wood, { topCol: K.woodLt });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) BAR(b, [wx + sx * 1.4, 0, wz + sz * 0.7], [wx + sx * 1.35, 1.85, wz + sz * 0.65], 0.18, 0.18, K.woodDk, M.wood);
  BX(b, wx, 2.2, wz, 3.0, 0.3, 1.5, K.paperDk, M.paper);
  CY(b, wx - 0.6, 2.06, wz + 0.6, 8, 0.14, 0.13, 0.3, K.ink, [0.22, 0.6], { y0: 0 });
  BAR(b, [wx + 0.3, 2.2, wz - 0.3], [wx + 1.0, 2.9, wz - 0.6], 0.06, 0.06, K.paper, M.paper);
  for (let k = 0; k < 2; k++) {
    CY(b, wx + 2.4 + k * 0.9, 0, wz + 0.9 - k * 1.4, 8, 0.34, 0.3, 1.1, K.woodDk, M.wood, { y0: 0 });
    CY(b, wx + 2.4 + k * 0.9, 1.0, wz + 0.9 - k * 1.4, 10, 0.5, 0.46, 0.2, K.velvetDk, M.velvet, { y0: 0 });
  }
}

// ============================================================ 灯光 / 光斑
function buildLights(ctx) {
  const P = (x, y, z) => R.toWorld([x, y, z]);
  // 6 盏分层点光：主灯 / 书桌灯 / 壁炉 / 水晶座 / 窗侧冷光 / 门口
  ctx.points.push({ p: P(-2.3, 12.4, 12.4), col: mixc(C.warmGlow, K.crystalP, 0.22), range: 52, int: 4.9 });
  ctx.points.push({ p: P(3.8, 4.1, 13.4), col: mulc(C.amber, 1.05), range: 24, int: 3.8 });
  ctx.points.push({ p: P(17.2, 2.6, 12.0), col: mulc(C.ember, 1.05), range: 26, int: 3.9 });
  ctx.points.push({ p: P(-3.4, 5.6, 23.4), col: mixc(K.crystalB, C.cyanGlow, 0.5), range: 28, int: 3.2 });
  ctx.points.push({ p: P(0, 9.6, 22.0), col: mixc(C.glass, C.cyanGlow, 0.4), range: 42, int: 3.0 });
  ctx.points.push({ p: P(-0.5, 5.2, 3.0), col: mulc(C.warmGlow, 0.95), range: 34, int: 3.8 });

  // 静态光斑（≤24）
  const L = (p, size, alpha, shape, col, rot) => ctx.lanterns.push({ p, size, rot: rot || 0, alpha, shape, col });
  L(P(-2.3, 13.0, 12.4), 5.0, 0.46, 1, mixc(C.warmGlow, K.crystalP, 0.35));
  L(P(-2.3, 13.0, 12.4), 1.8, 0.76, 0, mulc(C.warmGlow, 1.22));
  L(P(3.8, 4.0, 13.4), 1.0, 0.5, 0, mulc(C.amber, 0.98));
  L(P(17.2, 3.2, 12.0), 3.4, 0.46, 0, mulc(C.ember, 0.92));
  L(P(17.4, 2.2, 12.0), 1.5, 0.6, 0, mulc(C.ember, 1.3));
  L(P(-3.4, 6.2, 23.4), 3.6, 0.48, 1, mulc(K.crystalB, 1.02));
  L(P(-3.4, 6.2, 23.4), 1.5, 0.7, 0, mulc(C.cyanGlow, 1.02));
  L(P(0, 9.8, 24.4), 6.4, 0.26, 0, mixc(C.glass, C.cyanGlow, 0.45));
  L(P(-0.5, 6.2, 2.8), 2.4, 0.4, 1, mulc(C.warmGlow, 0.95));
  L(P(-8.6, 6.9, 1.0), 1.3, 0.45, 0, mulc(C.warmGlow, 1.0));
  L(P(8.6, 6.9, 1.0), 1.3, 0.45, 0, mulc(C.warmGlow, 1.0));
  L(P(-16.4, 5.4, 13.6), 4.0, 0.32, 0, mulc(K.crystalV, 0.98));
  L(P(-16.4, 6.0, 19.2), 3.4, 0.3, 0, mulc(K.crystalP, 0.98));
  L(P(-15.8, 3.5, 20.2), 1.2, 0.45, 0, mulc(C.amber, 0.95));
  L(P(8.6, 3.4, 13.0), 1.1, 0.5, 0, mulc(K.crystal, 1.0));
  L(P(18.35, 2.4, 12.0), 2.2, 0.5, 0, mulc(C.ember, 1.05));
  L(P(15.3, 6.4, 16.6), 2.0, 0.32, 0, mixc(K.brassHi, K.crystal, 0.3));
  L(P(-15.0, 4.2, 14.6), 1.1, 0.4, 0, mixc(K.goldHi, K.crystal, 0.35));
  L(P(12.4, 5.0, 22.6), 1.2, 0.36, 0, mixc(K.brassHi, C.warmGlow, 0.4));
  L(P(-2.3, 16.4, 12.4), 2.6, 0.22, 1, mixc(K.crystal, K.star, 0.4));
  L(P(17.9, 6.6, 12.0), 1.0, 0.4, 0, mulc(C.warmGlow, 0.95));
  L(P(18.2, 1.4, 8.6), 1.1, 0.38, 0, mulc(C.ember, 0.9));
  L(P(-17.6, 5.6, 16.4), 4.2, 0.3, 1, mulc(K.crystalV, 0.95));
  L(P(6.2, 5.4, 11.6), 2.6, 0.26, 1, mulc(C.warmGlow, 0.95));
}

// ============================================================ 主入口
export function buildAstralAssets(b, ctx) {
  ITEMS = 0;
  rnd = mulberry32(R.seed);       // 每次构建重置随机序列 → 确定性

  const S = {
    wallIn: K.wall, wallInMat: M.wall,
    wallOut: mixc(C.ivoryShade, K.wallDk, 0.35),
    floor: rgb('#483428'), floorTop: rgb('#523c30'), floorMat: M.wood,
    ceil: rgb('#2f3760'), ceilMat: [0.095, 0.14],
    trim: K.brass, trimMat: M.brass,
    skirting: K.woodDk, skirtingMat: M.wainscot,
    revCol: mixc(K.woodDk, K.brassDk, 0.3), revMat: [0.03, 0.3],
    pilasterZ: [24.7],
    pilasterCol: mixc(K.woodDk, K.brassDk, 0.25), pilasterMat: M.wainscot,
    beamCol: mulc(K.woodDk, 1.05), beamMat: M.wood,
    mullions: 4, transomY: 9.2,
    mullionCol: K.brass, mullionMat: M.brass,
    sillCol: mixc(K.marble, K.stone, 0.4), sillMat: M.marble,
    winBandCol: mulc(C.cyanGlow, 1.15),
    winBandMat: [0.6, 0.3],
  };
  buildRoomShell(b, ctx, R, S);

  buildFloor(b);
  buildWalls(b);
  buildCharts(b);
  buildDesk(b);
  buildBookcase(b, -1, 6.0, 9.0, 11);
  buildBookcase(b, 1, 4.6, 7.0, 23);
  buildFireplace(b);
  buildArmillary(b);
  buildGlobe(b);
  buildTelescope(b);
  buildScreen(b);
  buildCrystalPedestal(b);
  buildChandelier(b);
  buildCeiling(b);
  buildWindow(b);
  buildDoorWall(b);
  buildProps(b);

  buildLights(ctx);

  ctx.props.roomAstral = {
    items: ITEMS,
    tris: b.i.length / 3,
    sig: { dome: true, pedestal: true, screen: true },
    points: ctx.points.length,
    lanterns: ctx.lanterns.length,
  };
}

// 世界摆放（world.js 调这个）
export function buildAstralRoom(b, ctx) {
  b.push(R.frame());
  buildAstralAssets(b, ctx);
  b.pop();
}

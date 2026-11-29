// room-bloom.js — ROUND 17 · 「星花暖房 THE STARBLOOM CONSERVATORY」的室内内容模块。
//
// 只负责这一间房的**局部坐标**内容；外壳（墙/门洞/大窗/地台/顶板/线脚）由 room-shell.js 提供，
// 世界摆放由 world.js 用 R.frame() 完成。
// 局部坐标：x ∈ [-W/2, W/2] = ±20，y ∈ [0, 18]，z ∈ [0, 26]
//   z = 0 房门墙（长廊侧），z = 26 大窗墙（外面是银河带与玫瑰星云）
//
// 美术方向（参考 99749488_p0.jpg）：白铁骨架 + 花海（郁金香/大丽花/玫瑰/飞燕草）
// + 3.2 m 吊环花灯 + 星尘黑猫 + 菱形格星空窗；极繁但有秩序，明亮白里透粉。
// 尺度：房间 40×26×18 m 是"巨厅"（大窗 30 m 宽），陈设按约 2.6~3× 人用尺度做。
import { box, cylinder, lathe, sphere, bar3, torus, disc, ellipsoid, tubePath, extrudeXY,
         mulc, mixc, rgb, m4, TAU, mulberry32, catenary } from './engine.js';
import { C } from './palette.js';
import { roomEntry } from './interiors-plan.js';
import { buildRoomShell } from './room-shell.js';

const R = roomEntry('bloom');
const W = R.W, D = R.D, H = R.H;
const P = (x, y, z) => R.toWorld([x, y, z]);
let rnd = mulberry32(R.seed);
const rr = (a, b) => a + rnd() * (b - a);
const pickc = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];

// ---------------------------------------------------------------- 调色板（线性 rgb）
const K = {
  wall: rgb('#d7e3d9'), wallShade: rgb('#c1d0c5'),
  iron: rgb('#ece9dc'), ironDk: rgb('#cdd2c6'), ironShade: rgb('#b9c0b4'),
  floor: rgb('#cfc7b6'), floorLt: rgb('#ded6c5'), floorMint: rgb('#c7d5ca'), grout: rgb('#93a392'),
  wood: rgb('#96693f'), woodDk: rgb('#6a4a30'), woodLt: rgb('#ac7d50'),
  glass: rgb('#c8e2ea'), glassDk: rgb('#93bccc'), water: rgb('#b3dcdc'),
  silver: rgb('#c3ced2'), chrome: rgb('#dde7ec'), mintMetal: rgb('#9dbda7'),
  copper: rgb('#c08858'), verdigris: rgb('#79a98f'),
  leaf: rgb('#4f8a5f'), leafLt: rgb('#86bd80'), leafDk: rgb('#2f5c42'), leafSoft: rgb('#6ba86c'),
  pink: rgb('#ec9cb6'), pinkLt: rgb('#f3c4d2'), rose: rgb('#d95a80'), magenta: rgb('#c8386e'),
  red: rgb('#d8425a'), redDk: rgb('#9c2740'), coral: rgb('#ef8d6e'), orange: rgb('#f2a24f'),
  white: rgb('#efe9dd'), cream: rgb('#e9deca'), butter: rgb('#f2d79c'),
  blue: rgb('#6f83d8'), blueLt: rgb('#a3b2ec'), delphinium: rgb('#7b8ee0'),
  lilac: rgb('#c8aee2'), violet: rgb('#8f74b8'), peach: rgb('#f6c3a4'),
  catFur: rgb('#161a2e'), catFurLt: rgb('#242a44'),
  star: rgb('#eaf1ff'), starPink: rgb('#ffc7e0'), starCyan: rgb('#9fe8ff'), starGold: rgb('#ffe6a8'),
  soil: rgb('#4a3a2e'), pot: rgb('#e5dfd2'), terra: rgb('#c07c64'), paper: rgb('#ece4d1'),
  plum: rgb('#5e3f7e'), butterDeep: rgb('#e8b46a'),
};

// 材质 = [emissive, gloss]；结构 0.05~0.16，灯罩/星点 0.5~0.93
const M = {
  wall: [0.019, 0.20], iron: [0.024, 0.36], ironGlow: [0.14, 0.40],
  floor: [0.018, 0.55], tile: [0.017, 0.50],
  wood: [0.045, 0.34], woodDk: [0.04, 0.28], woodLt: [0.05, 0.40],
  glass: [0.075, 0.90], glassSoft: [0.10, 0.72], water: [0.09, 0.85],
  metal: [0.06, 0.80], chrome: [0.07, 0.90], silver: [0.075, 0.86], verdigris: [0.07, 0.50],
  leaf: [0.055, 0.14], leafLt: [0.062, 0.12], leafDk: [0.05, 0.12],
  flower: [0.16, 0.20], flowerLt: [0.17, 0.18], flowerDk: [0.13, 0.20],
  stem: [0.045, 0.15],
  glow: [0.30, 0.30], glowHi: [0.38, 0.20], glowSoft: [0.21, 0.25], lampShade: [0.30, 0.20],
  cat: [0.10, 0.30], catDk: [0.085, 0.26], starDot: [0.92, 0.12],
  porcelain: [0.055, 0.70], candle: [0.55, 0.30], paper: [0.06, 0.10],
  fabric: [0.07, 0.07], velvet: [0.08, 0.06], rug: [0.06, 0.05],
  soil: [0.045, 0.10], pot: [0.06, 0.35], terra: [0.055, 0.30],
  wax: [0.30, 0.25],
};

const PETAL_COLS = [rgb('#f2a9c0'), rgb('#fad4de'), rgb('#e0658a'), rgb('#ef8d6e'), rgb('#d8425a'), rgb('#d33f76'), rgb('#fbf8f3'), rgb('#f6dfa8')];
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
function TUB(b, pts, r, seg, col, mat) { tubePath(b, pts, r, seg, col, mat, {}); }
function BAR(b, p0, p1, w, h, col, mat, up) { bar3(b, p0, p1, w, h, col, mat, up); }
function QXZ(b, x0, x1, z0, z1, y, col, mat) { b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, mat, [0, 1, 0]); }
function QXY(b, x0, x1, y0, y1, z, col, mat, nz) { b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, mat, [0, 0, nz]); }
function QYZ(b, y0, y1, z0, z1, x, col, mat, nx) { b.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], col, mat, [nx, 0, 0]); }
function DISCXY(b, cx, cy, z, r, seg, col, mat, nz) {
  const N = [0, 0, nz];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([cx, cy, z], [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z],
      [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], col, mat, N, N, N);
  }
}
function DISCYZ(b, x, cy, cz, r, seg, col, mat, nx) {
  const N = [nx, 0, 0];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([x, cy, cz], [x, cy + Math.sin(a0) * r, cz + Math.cos(a0) * r],
      [x, cy + Math.sin(a1) * r, cz + Math.cos(a1) * r], col, mat, N, N, N);
  }
}
// 贴在 XY 平面（朝 ±Z）的星形，用于墙面/窗格装饰
function STARXY(b, cx, cy, z, rOut, rIn, pts, col, mat, nz) {
  const N = [0, 0, nz];
  for (let i = 0; i < pts * 2; i++) {
    const a0 = (i / (pts * 2)) * TAU - Math.PI / 2;
    const a1 = ((i + 1) / (pts * 2)) * TAU - Math.PI / 2;
    const r0 = i % 2 === 0 ? rOut : rIn, r1 = i % 2 === 0 ? rIn : rOut;
    b.tri([cx, cy, z], [cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0, z],
      [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1, z], col, mat, N, N, N);
  }
}

// ============================================================ 花 / 叶 / 植物基元
// 花头（扁平，像大丽花/玫瑰从上方看）：中心球 + 一圈花瓣（每片 2 三角）
function headFlat(b, x, y, z, r, col, mat, n) {
  n = n || 10;
  // 绒球主体：抖动球 + 一圈小花瓣，轮廓是圆的
  SP(b, x, y, z, r * 0.86, col, mat, { rings: 3, seg: 6, jitter: 0.26 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.25;
    const ca = Math.cos(a), sa = Math.sin(a);
    const wi = r * 0.10, wo = r * 0.18;
    const ix = x + ca * r * 0.6, iz = z + sa * r * 0.6;
    const ox = x + ca * r * 1.02, oz = z + sa * r * 1.02;
    b.quad([ix - sa * wi, y - r * 0.1, iz + ca * wi], [ix + sa * wi, y - r * 0.1, iz - ca * wi],
      [ox + sa * wo * 0.5, y - r * 0.34, oz - ca * wo * 0.5],
      [ox - sa * wo * 0.5, y - r * 0.34, oz + ca * wo * 0.5], mulc(col, 1.08 - (i % 2) * 0.07), mat);
  }
}
// 花头（半球，像牡丹/玫瑰）：绒球 + 两圈短花瓣
function headDome(b, x, y, z, r, col, mat) {
  SP(b, x, y + r * 0.12, z, r * 0.82, mixc(col, K.white, 0.12), mat, { rings: 3, seg: 7, jitter: 0.24 });
  for (let ring = 0; ring < 2; ring++) {
    const n = ring === 0 ? 10 : 6;
    const rad = ring === 0 ? r : r * 0.55;
    const yy = y + ring * r * 0.2;
    const colr = ring === 0 ? mulc(col, 0.94) : mulc(col, 1.16);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 0.5;
      const ca = Math.cos(a), sa = Math.sin(a);
      const wi = rad * 0.12, wo = rad * 0.22;
      const ix = x + ca * rad * 0.55, iz = z + sa * rad * 0.55;
      const ox = x + ca * rad, oz = z + sa * rad;
      b.quad([ix - sa * wi, yy - rad * 0.1, iz + ca * wi], [ix + sa * wi, yy - rad * 0.1, iz - ca * wi],
        [ox + sa * wo * 0.45, yy - rad * 0.3, oz - ca * wo * 0.45],
        [ox - sa * wo * 0.45, yy - rad * 0.3, oz + ca * wo * 0.45], colr, mat);
    }
  }
}
// 郁金香：4 片竖立花瓣围成杯
function headTulip(b, x, y, z, r, col, mat) {
  SP(b, x, y, z, r * 0.3, mulc(col, 0.9), mat, { rings: 2, seg: 4, jitter: 0.15 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5, ca = Math.cos(a), sa = Math.sin(a);
    const w = r * 0.42;
    b.quad([x - sa * w, y - r * 0.12, z + ca * w], [x + sa * w, y - r * 0.12, z - ca * w],
      [x + sa * w * 0.6, y + r * 1.1, z - ca * w * 0.6],
      [x - sa * w * 0.6, y + r * 1.1, z + ca * w * 0.6], col, mat);
  }
}
// 飞燕草：一根穗上的小球花
function headSpike(b, x, y, z, h, col, col2, mat) {
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    SP(b, x + Math.sin(i * 2.1) * 0.14, y + h * t, z + Math.cos(i * 1.7) * 0.14,
      0.2 * (1.15 - t * 0.6), i % 2 ? col : col2, mat, { rings: 2, seg: 4, jitter: 0.3 });
  }
}
// 小花（填充用，便宜）：中心球 + 5 片小花瓣
function miniBloom(b, x, y, z, r, col, mat) {
  SP(b, x, y, z, r * 0.35, mulc(col, 0.8), mat, { rings: 2, seg: 4, jitter: 0.2 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU, ca = Math.cos(a), sa = Math.sin(a);
    b.quad([x + ca * r * 0.15 - sa * r * 0.2, y, z + sa * r * 0.15 + ca * r * 0.2],
      [x + ca * r * 0.15 + sa * r * 0.2, y, z + sa * r * 0.15 - ca * r * 0.2],
      [x + ca * r + sa * r * 0.12, y - r * 0.12, z + sa * r - ca * r * 0.12],
      [x + ca * r - sa * r * 0.12, y - r * 0.12, z + sa * r + ca * r * 0.12], col, mat);
  }
}
// 一丛叶团
function foliage(b, x, y, z, r, n, cols, mat, seg) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, rad = Math.sqrt(rnd()) * r, yy = (rnd() - 0.45) * r * 0.9;
    SP(b, x + Math.cos(a) * rad, y + yy, z + Math.sin(a) * rad, r * (0.42 + rnd() * 0.4),
      pickc(cols), mat || M.leaf, { rings: 2, seg: seg || 4, jitter: 0.32 });
  }
}
// 花束：从瓶口 (x,y0,z) 发散；kind: 'flat' | 'dome' | 'tulip' | 'spike'
function bunch(b, x, y0, z, n, spread, hMin, hMax, kind, cols, rScale) {
  rScale = rScale || 1;
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, rad = Math.sqrt(rnd()) * spread;
    const tx = x + Math.cos(a) * rad, tz = z + Math.sin(a) * rad;
    const ty = y0 + hMin + rnd() * (hMax - hMin);
    const bx = x + Math.cos(a) * rad * 0.16, bz = z + Math.sin(a) * rad * 0.16;
    BAR(b, [bx, y0, bz], [tx, ty - 0.25, tz], 0.095, 0.095, K.leafDk, M.stem);
    const col = pickc(cols), r = (0.3 + rnd() * 0.2) * rScale;
    if (kind === 'tulip') headTulip(b, tx, ty, tz, r, col, M.flower);
    else if (kind === 'dome') headDome(b, tx, ty, tz, r, col, M.flower);
    else if (kind === 'spike') headSpike(b, tx, ty - 1.1 * rScale, tz, 1.5 * rScale, col, mulc(col, 1.2), M.flower);
    else headFlat(b, tx, ty, tz, r, col, M.flower);
  }
  for (let i = 0; i < 5; i++) {
    SP(b, x + (rnd() - 0.5) * spread * 1.3, y0 + 0.35 + rnd() * 1.1, z + (rnd() - 0.5) * spread * 1.3,
      0.44 * rScale, pickc([K.leaf, K.leafLt, K.leafDk]), M.leaf, { rings: 2, seg: 4, jitter: 0.45 });
  }
}
// 玻璃花瓶（细长颈）
function vaseGlass(b, x, y, z, r, h, col) {
  LT(b, x, y, z, [[r * 0.55, 0], [r * 0.95, h * 0.12], [r * 0.8, h * 0.5], [r * 0.55, h * 0.82], [r * 0.62, h]], 10, col || K.glass, M.glass, { smooth: true });
  LT(b, x, y, z, [[r * 0.5, 0.02], [r * 0.86, h * 0.1], [r * 0.7, h * 0.42]], 10, K.water, M.water, { smooth: true });
}
function vaseWhite(b, x, y, z, r, h, col) {
  LT(b, x, y, z, [[r * 0.6, 0], [r, h * 0.16], [r * 0.92, h * 0.55], [r * 0.7, h * 0.86], [r * 0.78, h]], 12, col || K.white, M.porcelain, { smooth: true });
}

// ============================================================ 地面：浅色石板 + 花瓣 + 圆形大理石章
function buildFloor(b) {
  item(); // 01 浅色石板地面（2 m 方格，浅薄荷勾缝）
  const y = 0.016;
  const TW = 38 / 16, TD = 26 / 11;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 11; j++) {
      const x0 = -19 + i * TW, z0 = j * TD;
      let col = rnd() < 0.5 ? K.floorLt : mixc(K.floorLt, K.floorMint, 0.45 + rnd() * 0.4);
      if (rnd() < 0.06) col = mixc(col, K.pinkLt, 0.4);
      QXZ(b, x0 + 0.055, x0 + TW - 0.055, z0 + 0.055, z0 + TD - 0.055, y, col, M.floor);
    }
  }
  item(); // 02 门口椭圆浅粉地毯
  atY(b, 0, 0.03, 4.2, 0, () => {
    b.push(m4.scale([1.9, 1, 1.15]));
    DS(b, 0, 0, 0, 4.2, 24, mixc(K.pinkLt, K.white, 0.45), M.rug);
    DS(b, 0, 0.012, 0, 3.7, 24, mixc(K.pink, K.white, 0.35), M.rug, { inner: 3.1 });
    DS(b, 0, 0.018, 0, 0.8, 12, mixc(K.rose, K.pinkLt, 0.55), M.rug);
    b.pop();
  });
  item(); // 03 圆桌下的薄荷大理石圆章
  DS(b, 11, 0.02, 10, 5.2, 28, mixc(K.floorMint, K.white, 0.5), M.tile);
  DS(b, 11, 0.026, 10, 5.2, 28, K.iron, M.tile, { inner: 4.8 });
  DS(b, 11, 0.03, 10, 3.0, 24, mixc(K.mintMetal, K.white, 0.6), M.tile, { inner: 2.7 });
  item(); // 04 地面上散落的花瓣
  const petalCols = [K.pink, K.pinkLt, K.rose, K.coral, K.red, K.magenta, K.white, K.butter];
  for (let i = 0; i < 34; i++) {
    let px, pz;
    do { px = rr(-18, 18); pz = rr(1, 25.2); } while (Math.abs(px) < 7 && pz < 8.5);
    const r = rr(0.14, 0.34);
    atY(b, px, 0.032, pz, rr(0, TAU), () => {
      b.push(m4.scale([1.5, 1, 0.75]));
      DS(b, 0, 0, 0, r, 3, pickc(PETAL_COLS), M.flowerLt);
      b.pop();
    });
  }
  item(); // 05 薄荷色地被草块（窗下一条）
  for (let i = 0; i < 9; i++) {
    const cx = -16 + i * 4, cz = 24.6;
    QXZ(b, cx - 1.9, cx + 1.9, cz - 1.0, cz + 0.9, 0.04, mixc(K.leafLt, K.floorMint, 0.6), M.leaf);
    for (let k = 0; k < 4; k++) {
      SP(b, cx + rr(-1.6, 1.6), 0.22, cz + rr(-0.8, 0.8), rr(0.25, 0.5), pickc([K.leaf, K.leafLt, K.leafSoft]), M.leaf, { rings: 2, seg: 3, jitter: 0.5 });
    }
  }
}

// ============================================================ 顶棚：白铁拱肋 + 天窗发光带
function buildCeiling(b) {
  item(); // 06 白铁拱肋（5 道）
  for (const rz of [5.0, 18.0]) {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const x = -18.8 + (i / 16) * 37.6;
      const t = x / 18.8;
      pts.push([x, 17.55 - 4.15 * t * t, rz]);
    }
    TUB(b, pts, 0.16, 5, K.iron, M.iron);
    // 拱肋两端的白色托座
    for (const s of [-1, 1]) {
      BX(b, s * 18.4, 13.6, rz, 0.7, 0.9, 0.55, K.iron, M.iron);
    }
  }
  item(); // 07 天窗：三带发光玻璃
  for (const [z0, z1] of [[7.4, 12.4], [14.1, 19.1], [20.4, 24.6]]) {
    const cz = (z0 + z1) / 2, dz = z1 - z0;
    BX(b, 0, 17.9, cz, 27.0, 0.12, dz, mixc(K.glass, K.white, 0.5), [0.12, 0.30]);
    for (const x of [-13.5, -9, -4.5, 0, 4.5, 9, 13.5]) {
      BX(b, x, 17.82, cz, 0.16, 0.1, dz + 0.1, K.iron, M.iron);
    }
    for (const zz of [z0, (z0 + z1) / 2, z1]) {
      BX(b, 0, 17.82, zz, 27.2, 0.12, 0.18, K.iron, M.iron);
    }
    // 玻璃上的小星点（让天花板像星空玻璃）
  }
  item(); // 08 顶棚纵向白铁檩条
  for (const x of [-16, -8, 0, 8, 16]) {
    BX(b, x, 17.62, 13, 0.2, 0.22, 26, K.iron, M.iron);
  }
  // ---- 吊篮绿植 5 个
  const baskets = [[-12.4, 14.8, 7.0], [9.6, 14.4, 6.2]];
  for (const [bx, by, bz] of baskets) {
    item(); // 09 吊篮
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      BAR(b, [bx, 17.55, bz], [bx + Math.cos(a) * 1.05, by + 0.55, bz + Math.sin(a) * 1.05], 0.06, 0.06, K.ironDk, M.metal);
    }
    LT(b, bx, by, bz, [[0.35, 0], [0.95, 0.1], [1.15, 0.55], [1.1, 0.75]], 10, K.white, M.porcelain, { smooth: true });
    TR(b, bx, by + 0.72, bz, 1.1, 0.07, 12, 3, K.iron, M.iron, 'y');
    foliage(b, bx, by + 0.95, bz, 1.15, 6, [K.leaf, K.leafLt, K.leafDk]);
    // 垂下来的藤
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.6;
      const sx = bx + Math.cos(a) * 1.0, sz = bz + Math.sin(a) * 1.0;
      const pts = [[sx, by + 0.7, sz], [sx + Math.cos(a) * 0.35, by - 0.9, sz + Math.sin(a) * 0.35],
        [sx + Math.cos(a) * 0.45 + 0.2, by - 1.9, sz + Math.sin(a) * 0.45 - 0.15]];
      TUB(b, pts, 0.032, 3, K.leafDk, M.stem);
      for (let q = 0; q < 3; q++) {
        SP(b, pts[1][0] + rr(-0.5, 0.5), by + 0.1 - q * 0.7, pts[1][2] + rr(-0.5, 0.5), 0.17,
          pickc([K.leaf, K.leafLt]), M.leaf, { rings: 2, seg: 3, jitter: 0.5 });
      }
      if (rnd() < 0.7) miniBloom(b, pts[2][0] + rr(-0.3, 0.3), pts[2][1] + 0.3, pts[2][2] + rr(-0.3, 0.3), 0.3,
        pickc([K.pink, K.pinkLt, K.white, K.rose]), M.flower);
    }
  }
  // ---- 白铁鸟笼花 3 个
  const cages = [[-16.4, 10.4, 7.6, 1.25], [16.2, 11.0, 18.6, 1.45], [-9.2, 10.6, 21.6, 1.15]];
  for (const [cx, cy, cz, cr] of cages) {
    item(); // 10 鸟笼花
    BAR(b, [cx, 17.55, cz], [cx, cy + cr * 1.85, cz], 0.07, 0.07, K.ironDk, M.metal);
    // 笼底盘
    DS(b, cx, cy - cr * 0.85, cz, cr * 1.05, 12, K.white, M.porcelain, { inner: cr * 0.25 });
    TR(b, cx, cy - cr * 0.85, cz, cr * 1.02, 0.06, 12, 3, K.iron, M.iron, 'y');
    // 竖条
    const nb = 6;
    for (let k = 0; k < nb; k++) {
      const a = (k / nb) * TAU;
      BAR(b, [cx + Math.cos(a) * cr, cy - cr * 0.8, cz + Math.sin(a) * cr],
        [cx + Math.cos(a) * cr * 0.92, cy + cr * 0.95, cz + Math.sin(a) * cr * 0.92], 0.055, 0.055, K.iron, M.iron);
    }
    TR(b, cx, cy + cr * 0.85, cz, cr * 0.95, 0.055, 12, 3, K.iron, M.iron, 'y');
    // 笼顶穹
    LT(b, cx, cy + cr * 0.9, cz, [[cr * 0.92, 0], [cr * 0.78, cr * 0.35], [cr * 0.4, cr * 0.7], [cr * 0.12, cr * 0.95]], 10, K.iron, M.iron, { smooth: true });
    TR(b, cx, cy + cr * 1.82, cz, 0.16, 0.045, 8, 3, K.ironDk, M.metal, 'z');
    // 笼里的花与叶
    LT(b, cx, cy - cr * 0.75, cz, [[cr * 0.5, 0], [cr * 0.62, cr * 0.35], [cr * 0.55, cr * 0.5]], 8, K.pot, M.pot, { smooth: true });
    foliage(b, cx, cy - cr * 0.1, cz, cr * 0.55, 4, [K.leaf, K.leafLt]);
    const cageCols = [[K.pink, K.pinkLt], [K.rose, K.magenta], [K.butter, K.white]];
    const cc = cageCols[cages.indexOf(cages.find((q) => q[0] === cx)) % 3] || [K.pink];
    for (let k = 0; k < 4; k++) {
      miniBloom(b, cx + rr(-cr * 0.5, cr * 0.5), cy + rr(0, cr * 0.6), cz + rr(-cr * 0.5, cr * 0.5), rr(0.28, 0.42), pickc(cc), M.flower);
    }
  }
}

// ============================================================ 签名件 ①：3.2 m 吊环花灯
function buildRingChandelier(b) {
  const cx = 0, cy = 10.15, cz = 15.0;
  item(); // 11 吊环花灯 · 白铁环与灯盘
  // 顶部花盘 + 三根吊索
  DS(b, cx, 17.72, cz, 1.05, 16, K.iron, M.iron);
  TR(b, cx, 17.70, cz, 1.02, 0.09, 16, 4, K.iron, M.iron, 'y');
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.4;
    BAR(b, [cx + Math.cos(a) * 0.7, 17.6, cz + Math.sin(a) * 0.7],
      [cx + Math.cos(a) * 1.55, cy + 0.12, cz + Math.sin(a) * 1.55], 0.075, 0.075, K.ironDk, M.metal);
  }
  // 主环（直径 3.2 m）
  TR(b, cx, cy, cz, 1.60, 0.17, 26, 6, K.iron, M.ironGlow, 'y');
  // 内圈挡板与环下灯盘
  LT(b, cx, cy - 0.42, cz, [[1.10, 0], [1.34, 0.16], [1.44, 0.34], [1.30, 0.46]], 22, K.white, M.ironGlow, { smooth: true });
  LT(b, cx, cy - 0.5, cz, [[0.02, 0], [0.75, 0.06], [1.18, 0.22], [1.34, 0.4]], 24, mixc(K.white, K.butter, 0.35), M.lampShade, { smooth: true });
  // 环下的小吊坠
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * TAU;
    SP(b, cx + Math.cos(a) * 1.6, cy - 0.26, cz + Math.sin(a) * 1.6, 0.12, K.iron, M.silver, { rings: 2, seg: 4 });
    SP(b, cx + Math.cos(a) * 1.6, cy - 0.46, cz + Math.sin(a) * 1.6, 0.075, K.starGold, M.starDot, { rings: 2, seg: 4 });
  }
  // 环心的暖白灯
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 1.0;
    BAR(b, [cx + Math.cos(a) * 0.5, cy - 0.45, cz + Math.sin(a) * 0.5],
      [cx, cy - 1.15, cz], 0.05, 0.05, K.ironDk, M.metal);
  }
  SP(b, cx, cy - 1.25, cz, 0.62, mulc(K.butter, 1.1), M.glowHi, { rings: 3, seg: 8, jitter: 0.04 });
  SP(b, cx, cy - 1.25, cz, 0.34, K.white, M.glowHi, { rings: 2, seg: 6, jitter: 0.03 });

  // ---- 环上的垂吊植物 10 丛
  item(); // 12 吊环花灯 · 环上垂吊植物
  const plantCols = [K.pink, K.pinkLt, K.white, K.rose, K.coral, K.lilac, K.butter];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.2;
    const px = cx + Math.cos(a) * 1.55, pz = cz + Math.sin(a) * 1.55;
    const py = cy + 0.2;
    foliage(b, px, py + 0.25, pz, 0.62, 6, [K.leaf, K.leafLt, K.leafSoft]);
    for (let q = 0; q < 2; q++) {
      miniBloom(b, px + rr(-0.55, 0.55), py + rr(0.3, 0.95), pz + rr(-0.55, 0.55), rr(0.24, 0.38), pickc(plantCols), M.flower);
    }
    // 垂下来的藤蔓 2 根（细茎 + 密集小叶团，避免"绿棍"）
    for (let q = 0; q < 1; q++) {
      const ox = rr(-0.35, 0.35), oz = rr(-0.35, 0.35), len = rr(0.5, 1.0);
      const pts = [[px + ox, py, pz + oz], [px + ox + rr(-0.3, 0.3), py - len * 0.55, pz + oz + rr(-0.3, 0.3)],
        [px + ox + rr(-0.45, 0.45), py - len, pz + oz + rr(-0.45, 0.45)]];
      TUB(b, pts, 0.035, 3, K.leafDk, M.stem);
      for (let s = 1; s < 4; s++) {
        const t = s / 4;
        SP(b, px + ox + (pts[2][0] - px - ox) * t + rr(-0.2, 0.2), py - len * t + rr(-0.12, 0.12), pz + oz + (pts[2][2] - pz - oz) * t + rr(-0.2, 0.2),
          0.24, pickc([K.leaf, K.leafLt, K.leafSoft]), M.leaf, { rings: 2, seg: 3, jitter: 0.5 });
        if (rnd() < 0.4) miniBloom(b, px + ox + (pts[2][0] - px - ox) * t, py - len * t - 0.12, pz + oz + (pts[2][2] - pz - oz) * t, 0.2, pickc(plantCols), M.flower);
      }
    }
    // 环上的大花头（让花环更像花）
    if (k % 2 === 0) {
      headDome(b, px, py + 0.5, pz, 0.3, pickc(plantCols), M.flower);
    }
  }
}

// ============================================================ 签名件 ③：菱形格星空窗（|x|>8，中间必须空）
// 线段裁剪：保留 inside(p) 为真的区间，端点二分到边界
function clipRuns(p0, p1, inside) {
  const N = 60;
  const runs = [];
  let cur = null;
  const pt = (t) => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = pt(t), ok = inside(p);
    if (ok && !cur) cur = { t0: t, t1: t };
    else if (ok) cur.t1 = t;
    else if (cur) { runs.push(cur); cur = null; }
  }
  if (cur) runs.push(cur);
  const refine = (tIn, tOut) => {
    let a = tIn, b = tOut;
    for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (inside(pt(m))) a = m; else b = m; }
    return a;
  };
  return runs.map((r) => {
    const t0 = r.t0 <= 0 ? 0 : refine(r.t0, r.t0 - 1 / N);
    const t1 = r.t1 >= 1 ? 1 : refine(r.t1, r.t1 + 1 / N);
    return [pt(t0), pt(t1)];
  });
}
function buildWindowWall(b) {
  const zf = 25.62;   // 菱形格贴在玻璃前 0.4 m
  const archY = (x) => 12.5 + 3.5 * Math.sqrt(Math.max(0, 1 - (x / 15) * (x / 15)));
  item(); // 13 菱形格白铁窗骨架（左右两侧）
  for (const s of [-1, 1]) {
    const inside = (p) => {
      const x = s * p[0]; // 翻到正侧比较
      return x > 8.0 && x < 15.0 && p[1] > 1.6 && p[1] < archY(Math.abs(p[0])) - 0.35;
    };
    // 两组 45° 斜撑
    for (let c = -14; c <= 12; c += 3.95) {
      const p0 = [s * 6.5, 6.5 + c], p1 = [s * 16, -3.5 + c];
      for (const [q0, q1] of clipRuns(p0, p1, inside)) {
        BAR(b, [q0[0], q0[1], zf], [q1[0], q1[1], zf], 0.13, 0.16, K.iron, M.iron, [0, 0, 1]);
      }
    }
    for (let c = -12; c <= 15; c += 3.95) {
      const p0 = [s * 6.5, -3.5 + c], p1 = [s * 16, 6.5 + c];
      for (const [q0, q1] of clipRuns(p0, p1, inside)) {
        BAR(b, [q0[0], q0[1], zf], [q1[0], q1[1], zf], 0.13, 0.16, K.iron, M.iron, [0, 0, 1]);
      }
    }
    // 边框：x=±8 / ±15 竖挺 + 窗台横档 + 拱顶弧档
    BAR(b, [s * 8.05, 1.6, zf], [s * 8.05, archY(8.05) - 0.3, zf], 0.2, 0.22, K.iron, M.iron, [0, 0, 1]);
    BAR(b, [s * 14.95, 1.6, zf], [s * 14.95, archY(14.95) - 0.2, zf], 0.2, 0.22, K.iron, M.iron, [0, 0, 1]);
    BAR(b, [s * 8.05, 1.72, zf], [s * 14.95, 1.72, zf], 0.2, 0.24, K.iron, M.iron);
    // 拱顶小弧
    for (let i = 0; i < 6; i++) {
      const x0 = s * (8.05 + i * 1.15), x1 = s * (8.05 + (i + 1) * 1.15);
      BAR(b, [x0, Math.min(archY(8.05 + i * 1.15) - 0.2, 16.2), zf], [x1, Math.min(archY(8.05 + (i + 1) * 1.15) - 0.2, 16.2), zf], 0.16, 0.18, K.iron, M.iron, [0, 0, 1]);
    }
    // 菱形格上的小星点（只在外侧窗格，纯装饰）
    for (let k = 0; k < 7; k++) {
      const sx = s * rr(8.8, 14.4), sy = rr(2.6, Math.min(11.5, archY(Math.abs(sx)) - 0.8));
      STARXY(b, sx, sy, zf + 0.16, rr(0.22, 0.42), rr(0.08, 0.16), 4, pickc([K.star, K.starPink, K.starCyan]), M.starDot, 1);
    }
  }
  item(); // 14 窗台花盆 + 玻璃小瓶（一排）
  const sillY = 1.5;
  for (let i = 0; i < 6; i++) {
    const px = -14.5 + i * 5.1;
    if (Math.abs(px) < 2.2) continue;
    LT(b, px, sillY, 25.1, [[0.34, 0], [0.46, 0.16], [0.42, 0.55], [0.5, 0.62]], 8, pickc([K.pot, K.white, K.glassDk]), i % 3 === 0 ? M.glassSoft : M.pot, { smooth: true });
    foliage(b, px, sillY + 0.95, 25.1, 0.5, 3, [K.leaf, K.leafLt, K.leafDk]);
    for (let k = 0; k < 3; k++) {
      miniBloom(b, px + rr(-0.42, 0.42), sillY + 1.15 + rr(0, 0.5), 25.1 + rr(-0.35, 0.35), rr(0.18, 0.3),
        pickc([K.pink, K.white, K.pinkLt, K.rose, K.butter]), M.flower);
    }
  }
  // 窗台两端的玻璃长颈瓶
  for (const s of [-1, 1]) {
    vaseGlass(b, s * 14.9, sillY, 25.0, 0.65, 2.4, K.glass);
    bunch(b, s * 14.9, sillY + 2.25, 25.0, 6, 0.55, 0.3, 1.3, 'tulip', [K.pinkLt, K.white], 0.85);
  }
  item(); // 15 两侧窗格的垂吊藤帘
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const bx = s * (9.8 + k * 2.6), bz = 25.35;
      const pts = [[bx, 15.4 - k * 0.3, bz], [bx + s * 0.4, 12.4 - k * 0.4, bz - 0.3], [bx + s * 0.2, 9.0 - k * 0.5, bz - 0.2]];
      TUB(b, pts, 0.06, 3, K.leafDk, M.stem);
      for (let q = 0; q < 3; q++) {
        const t = q / 3;
        SP(b, bx + s * rr(-0.4, 0.7), 15.2 - t * 5.6 - k * 0.3, bz - 0.3 + rr(-0.3, 0.3), rr(0.16, 0.3),
          pickc([K.leaf, K.leafLt, K.leafSoft]), M.leaf, { rings: 2, seg: 3, jitter: 0.5 });
      }
      for (let q = 0; q < 3; q++) {
        miniBloom(b, bx + s * rr(-0.3, 0.8), rr(10.0, 14.5), bz - 0.4, 0.24, pickc([K.pink, K.white]), M.flower);
      }
    }
  }
}

// ============================================================ 中央 14 m 长木桌 + 桌面陈设 + 星尘黑猫
function buildCat(b, x, y, z) {
  item(); // 16 星尘黑猫（深蓝黑毛 + 星点）
  const rx = 1.5, ry = 0.5, rz = 0.56;
  EL(b, x, y + ry * 0.9, z, rx, ry, rz, 12, 7, K.catFur, M.cat);
  // 头（朝 -x 抬一点）
  SP(b, x - rx * 0.98, y + ry * 1.35, z + 0.06, 0.55, K.catFur, M.cat, { rings: 5, seg: 8, jitter: 0.1 });
  // 口鼻
  SP(b, x - rx * 1.32, y + ry * 1.1, z + 0.06, 0.3, K.catFurLt, M.catDk, { rings: 3, seg: 6, jitter: 0.12 });
  // 耳朵
  for (const s of [-1, 1]) {
    at(b, x - rx * 0.9, y + ry * 1.8, z + s * 0.32, () => {
      cylinder(b, 5, 0.26, 0.02, 0.5, K.catFur, M.cat, { y0: 0 });
    });
    SP(b, x - rx * 0.92, y + ry * 1.85, z + s * 0.33, 0.11, mixc(K.pink, K.white, 0.4), M.catDk, { rings: 2, seg: 4 });
  }
  // 眼睛（青绿微光）
  for (const s of [-1, 1]) {
    SP(b, x - rx * 1.4, y + ry * 1.46, z + s * 0.26, 0.1, K.starCyan, M.glowHi, { rings: 2, seg: 4 });
  }
  // 收起来的四条腿
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      EL(b, x + q * 0.9 * (s > 0 ? 1 : 0.75), y + ry * 0.34, z + s * 0.44, 0.42, 0.18, 0.19, 6, 4, K.catFurLt, M.catDk);
    }
  }
  // 卷起来的尾巴
  TUB(b, [[x + rx * 0.92, y + ry * 1.0, z + 0.1], [x + rx * 1.25, y + ry * 1.3, z + 0.45],
    [x + rx * 1.15, y + ry * 1.9, z + 0.8], [x + rx * 0.75, y + ry * 2.15, z + 0.72],
    [x + rx * 0.55, y + ry * 1.95, z + 0.4]], 0.17, 4, K.catFur, M.cat);
  // 身上的星点：撒在背脊与侧面（30~50 颗）
  const starCols = [K.star, K.starPink, K.starCyan, K.starGold];
  for (let i = 0; i < 30; i++) {
    const th = rnd() * TAU, ph = Math.acos(1 - 2 * rnd() * 0.66);
    const sc = 1.04 + rnd() * 0.05;
    const px = x + rx * Math.sin(ph) * Math.cos(th) * sc;
    const py = y + ry * 0.9 + ry * Math.cos(ph) * sc;
    const pz = z + rz * Math.sin(ph) * Math.sin(th) * sc;
    SP(b, px, py, pz, rr(0.06, 0.115), pickc(starCols), M.starDot, { rings: 2, seg: 4 });
  }
  // 头部的星点几颗
  for (let i = 0; i < 5; i++) {
    SP(b, x - rx * 0.98 + rr(-0.42, 0.42), y + ry * 1.35 + rr(-0.28, 0.44), z + rr(-0.4, 0.4), rr(0.05, 0.09), pickc(starCols), M.starDot, { rings: 2, seg: 4 });
  }
  // 尾巴尖一颗亮星
  SP(b, x + rx * 1.25, y + ry * 1.3, z + 0.46, 0.09, K.star, M.starDot, { rings: 2, seg: 4 });
}

function buildLongTable(b) {
  const ty = 3.1, tz = 16.6;
  item(); // 17 14 m 长木桌
  BX(b, 0, ty - 0.17, tz, 14.0, 0.34, 2.9, K.wood, M.wood, { topCol: K.woodLt, bottomCol: K.woodDk });
  BX(b, 0, ty - 0.52, tz, 13.5, 0.38, 2.45, K.woodDk, M.woodDk);
  // 桌腿（8 条）
  for (const lx of [-6.3, -2.1, 2.1, 6.3]) {
    for (const lz of [tz - 1.0, tz + 1.0]) {
      CY(b, lx, 1.42, lz, 8, 0.34, 0.26, 2.84, K.woodDk, M.woodDk, { y0: -1.42 });
      BX(b, lx, 0.16, lz, 0.5, 0.32, 0.5, K.woodDk, M.woodDk);
    }
  }
  // 桌下的横撑
  BX(b, 0, 0.9, tz, 12.6, 0.2, 0.2, K.woodDk, M.woodDk);
  // 桌沿雕线
  BX(b, 0, ty + 0.02, tz - 1.47, 14.0, 0.08, 0.1, K.woodLt, M.woodLt);
  BX(b, 0, ty + 0.02, tz + 1.47, 14.0, 0.08, 0.1, K.woodLt, M.woodLt);

  // ---- 桌面陈设（玻璃花瓶插花 5 个 / 浇水壶 / 鱼缸花器 / 花瓣罐 3 / 蜡烛）
  const tx = (v) => v;
  item(); // 18 玻璃花瓶 · 红色大丽花
  vaseGlass(b, -5.9, ty, tz - 0.1, 0.6, 1.0, K.glass);
  bunch(b, -5.9, ty + 0.95, tz - 0.1, 10, 1.05, 0.2, 1.15, 'dome', [K.red, K.redDk, K.coral, K.rose], 1.15);
  item(); // 19 玻璃球瓶 · 粉色牡丹
  LT(b, -3.4, ty, tz + 0.2, [[0.32, 0], [0.68, 0.18], [0.78, 0.55], [0.55, 0.85], [0.36, 0.94]], 12, K.glass, M.glass, { smooth: true });
  LT(b, -3.4, ty + 0.02, tz + 0.2, [[0.3, 0], [0.62, 0.18], [0.7, 0.5], [0.48, 0.75]], 12, K.water, M.water, { smooth: true });
  bunch(b, -3.4, ty + 0.88, tz + 0.2, 9, 1.0, 0.15, 1.0, 'dome', [K.pink, K.pinkLt, K.white, K.lilac], 1.1);
  item(); // 20 铜绿浇水壶（亮面）
  LT(b, -1.55, ty, tz - 0.35, [[0, 0], [0.44, 0.04], [0.58, 0.35], [0.5, 0.68], [0.32, 0.8]], 12, mixc(K.verdigris, K.chrome, 0.4), M.chrome, { smooth: true });
  TR(b, -1.55, ty + 0.7, tz - 0.35, 0.33, 0.05, 12, 4, K.chrome, M.chrome, 'y');
  TUB(b, [[-1.22, ty + 0.52, tz - 0.35], [-0.7, ty + 0.78, tz - 0.55], [-0.5, ty + 1.12, tz - 0.75]], 0.08, 4, mixc(K.verdigris, K.chrome, 0.35), M.chrome);
  CY(b, -0.47, ty + 1.17, tz - 0.77, 8, 0.15, 0.19, 0.1, K.chrome, M.chrome, { y0: 0 });
  TUB(b, [[-1.88, ty + 0.68, tz - 0.35], [-1.98, ty + 0.4, tz - 0.4]], 0.06, 4, K.chrome, M.chrome);
  TR(b, -1.96, ty + 0.65, tz - 0.38, 0.2, 0.04, 10, 4, K.chrome, M.chrome, 'z');
  item(); // 21 玻璃鱼缸花器 + 迷你宇航员
  SP(b, 0.4, ty + 0.78, tz + 0.35, 0.8, K.glass, M.glass, { rings: 6, seg: 12, jitter: 0.02 });
  SP(b, 0.4, ty + 0.5, tz + 0.35, 0.7, K.water, M.water, { rings: 4, seg: 12, jitter: 0.02, v0: 0.45, v1: 1 });
  // 缸底沙与小石子
  LT(b, 0.4, ty, tz + 0.35, [[0.72, 0], [0.68, 0.08], [0.42, 0.17]], 10, mixc(K.butterDeep, K.cream, 0.5), M.soil, { smooth: true });
  // 迷你宇航员（白盒身体 + 玻璃头盔 + 四肢 + 背包）
  BX(b, 0.4, ty + 0.4, tz + 0.35, 0.24, 0.3, 0.2, K.white, M.porcelain);
  SP(b, 0.4, ty + 0.62, tz + 0.35, 0.14, K.glass, M.glassSoft, { rings: 4, seg: 8, jitter: 0.02 });
  SP(b, 0.4, ty + 0.6, tz + 0.35, 0.09, mixc(K.butter, K.white, 0.4), M.porcelain, { rings: 3, seg: 6, jitter: 0.05 });
  BX(b, 0.42, ty + 0.45, tz + 0.47, 0.17, 0.2, 0.08, K.silver, M.silver);
  for (const s of [-1, 1]) {
    BX(b, 0.4 + s * 0.16, ty + 0.45, tz + 0.35, 0.08, 0.2, 0.08, K.white, M.porcelain);
    BX(b, 0.4 + s * 0.06, ty + 0.2, tz + 0.35, 0.08, 0.18, 0.08, K.white, M.porcelain);
  }
  // 缸里的星点
  for (let i = 0; i < 6; i++) {
    SP(b, 0.4 + rr(-0.55, 0.55), ty + rr(0.2, 1.3), tz + 0.35 + rr(-0.55, 0.55), rr(0.04, 0.07), pickc([K.star, K.starCyan, K.starPink]), M.starDot, { rings: 2, seg: 4 });
  }
  item(); // 22 玻璃花瓶 · 蓝色飞燕草
  vaseGlass(b, 5.6, ty, tz - 0.15, 0.55, 1.35, K.glass);
  bunch(b, 5.6, ty + 1.25, tz - 0.15, 8, 0.72, 0.15, 1.0, 'spike', [K.delphinium, K.blue, K.blueLt], 0.85);
  item(); // 23 桌上花瓣罐 3 个
  const jars = [[-4.7, tz + 1.05], [-0.8, tz + 1.15], [4.4, tz + 1.05]];
  for (const [jx, jz] of jars) {
    CY(b, jx, ty + 0.34, jz, 10, 0.27, 0.27, 0.68, K.glass, M.glass, { y0: 0 });
    for (let i = 0; i < 5; i++) {
      atY(b, jx + rr(-0.2, 0.2), ty + rr(0.08, 0.7), jz + rr(-0.2, 0.2), rr(0, TAU), () => {
        b.push(m4.scale([1.4, 1, 0.7]));
        DS(b, 0, 0, 0, 0.2, 3, pickc([K.pink, K.rose, K.coral, K.magenta]), M.flowerLt);
        b.pop();
      });
    }
    CY(b, jx, ty + 0.71, jz, 10, 0.29, 0.24, 0.08, K.silver, M.silver, { y0: 0 });
  }
  item(); // 24 桌上的烛台与蜡烛（3 支）
  for (const [cx2, cz2] of [[-6.6, tz + 1.05], [2.2, tz - 1.1], [6.7, tz + 0.95]]) {
    CY(b, cx2, ty + 0.12, cz2, 10, 0.42, 0.34, 0.24, K.silver, M.silver, { y0: 0 });
    CY(b, cx2, ty + 0.36, cz2, 8, 0.1, 0.1, 1.15, K.cream, M.wax, { y0: 0 });
    SP(b, cx2, ty + 1.58, cz2, 0.12, K.butter, M.glowHi, { rings: 2, seg: 4, jitter: 0.06 });
    TR(b, cx2, ty + 0.4, cz2, 0.28, 0.04, 8, 3, K.silver, M.silver, 'y');
  }
  // 桌面上散落花瓣
  item(); // 25 桌面散落花瓣
  for (let i = 0; i < 18; i++) {
    const px = rr(-6.5, 6.5), pz = tz + rr(-1.2, 1.2);
    atY(b, px, ty + 0.03, pz, rr(0, TAU), () => {
      b.push(m4.scale([1.5, 1, 0.7]));
      DS(b, 0, 0, 0, rr(0.12, 0.26), 3, pickc(PETAL_COLS), M.flowerLt);
      b.pop();
    });
  }
  // ---- 签名件 ②：星尘黑猫
  buildCat(b, 3.3, ty + 0.02, tz - 0.55);
  // 猫边上一只小碟（牛奶）
  item(); // 26 猫食小碟
  DS(b, 1.15, ty + 0.06, tz + 0.95, 0.5, 12, K.white, M.porcelain);
  DS(b, 1.15, ty + 0.09, tz + 0.95, 0.38, 12, mixc(K.cream, K.white, 0.4), M.porcelain);
}

// ============================================================ 左侧 13 m 白色橱柜（抽屉/柜门/银把手/台面陈设）
function buildCabinet(b) {
  const x0 = -18.18, z0 = 9.2, z1 = 21.6, len = z1 - z0, cz = (z0 + z1) / 2;
  item(); // 27 13 m 白色橱柜
  const CAB = mulc(K.white, 0.62);              // 「回望」专用压暗（柜体正对 view27 的左半画幅）
  BX(b, x0, 2.35, cz, 1.55, 4.5, len, CAB, M.pot);
  BX(b, x0 - 0.42, 2.35, cz, 0.55, 4.5, len, mulc(CAB, 0.94), M.pot);
  // 踢脚
  BX(b, x0 + 0.1, 0.32, cz, 1.45, 0.64, len - 0.1, mulc(CAB, 0.88), M.pot);
  // 台面（浅粉白水磨石）
  BX(b, x0 + 0.08, 4.72, cz, 2.05, 0.26, len + 0.5, mixc(K.white, K.pinkLt, 0.35), M.porcelain);
  BX(b, x0 + 0.08, 4.55, cz, 1.85, 0.1, len + 0.3, K.silver, M.silver);
  // 上层抽屉 6 个
  for (let i = 0; i < 6; i++) {
    const dz = z0 + 0.35 + (i + 0.5) * ((len - 0.7) / 6);
    BX(b, x0 + 0.8, 3.72, dz, 0.12, 1.1, (len - 0.7) / 6 - 0.16, mulc(mixc(K.white, K.pinkLt, 0.18), 0.66), M.porcelain);
    BX(b, x0 + 0.86, 3.72, dz, 0.05, 0.9, (len - 0.7) / 6 - 0.4, mulc(mixc(K.white, K.pinkLt, 0.42), 0.72), M.porcelain);
    SP(b, x0 + 0.92, 3.72, dz, 0.09, K.silver, M.silver, { rings: 2, seg: 4 });
  }
  // 下层双开柜门 8 扇
  for (let i = 0; i < 8; i++) {
    const dz = z0 + 0.35 + (i + 0.5) * ((len - 0.7) / 8);
    BX(b, x0 + 0.8, 1.92, dz, 0.12, 2.5, (len - 0.7) / 8 - 0.16, mulc(mixc(K.white, K.pinkLt, 0.16), 0.66), M.porcelain);
    BX(b, x0 + 0.86, 1.92, dz, 0.05, 2.24, (len - 0.7) / 8 - 0.42, mulc(mixc(K.white, K.pinkLt, 0.4), 0.72), M.porcelain);
    SP(b, x0 + 0.92, 2.42, dz, 0.1, K.silver, M.silver, { rings: 2, seg: 4 });
  }
  // 台面陈设：立盘 4 个 / 玻璃罩 1 / 蜡烛 2 / 玻璃罐 2 / 小盆栽
  item(); // 28 橱柜台面 · 立盘与玻璃罩
  for (let i = 0; i < 4; i++) {
    const dz = z0 + 1.6 + i * 3.3;
    DISCYZ(b, x0 + 0.9, 5.55, dz, 1.05, 16, i % 2 ? K.white : mixc(K.white, K.pinkLt, 0.5), M.porcelain, 1);
    BX(b, x0 + 1.0, 4.95, dz, 0.3, 0.3, 0.9, K.silver, M.silver);
  }
  TR(b, x0 + 1.0, 5.9, z0 + 1.5, 0.36, 0.05, 12, 3, K.silver, M.silver, 'z');
  LT(b, x0 + 1.0, 5.9, z0 + 1.5, [[0.34, 0], [0.3, 0.6], [0.16, 0.95], [0.04, 1.05]], 10, K.glass, M.glassSoft, { smooth: true });
  item(); // 29 橱柜台面 · 蜡烛与玻璃罐
  for (let i = 0; i < 3; i++) {
    const dz = z0 + 2.2 + i * 4.0;
    CY(b, x0 + 1.4, 4.85, dz, 8, 0.14, 0.14, 0.9, K.cream, M.wax, { y0: 0 });
    SP(b, x0 + 1.4, 5.88, dz, 0.11, K.butter, M.glowHi, { rings: 2, seg: 4 });
  }
  for (let i = 0; i < 3; i++) {
    const dz = z0 + 3.4 + i * 4.2;
    CY(b, x0 + 1.35, 4.85, dz, 10, 0.3, 0.3, 1.15, K.glass, M.glass, { y0: 0 });
    CY(b, x0 + 1.35, 4.9, dz, 10, 0.26, 0.26, 0.5, mixc(K.pinkLt, K.cream, 0.5), M.pot, { y0: 0 });
    CY(b, x0 + 1.35, 6.0, dz, 10, 0.32, 0.26, 0.12, K.silver, M.silver, { y0: 0 });
  }
}

// ============================================================ 右侧园艺书架（书脊 + 花盆 + 浇水壶）
function buildBookshelf(b) {
  const x0 = 18.22, z0 = 6.4, z1 = 17.8, len = z1 - z0, cz = (z0 + z1) / 2;
  item(); // 30 白色园艺书架
  BX(b, x0 + 0.55, 4.9, cz, 0.28, 9.4, len, K.white, M.pot);
  for (const s of [-1, 1]) BX(b, x0, 4.9, cz + s * (len / 2 - 0.15), 1.3, 9.4, 0.32, K.white, M.pot);
  for (const yy of [0.5, 3.1, 5.9, 8.7]) BX(b, x0, yy, cz, 1.3, 0.22, len, K.white, M.pot);
  BX(b, x0, 9.5, cz, 1.45, 0.3, len + 0.3, K.white, M.pot);
  for (const zz of [z0 + len / 3, z0 + (len * 2) / 3]) BX(b, x0, 4.9, zz, 1.28, 9.2, 0.16, mulc(K.white, 0.96), M.pot);
  // 书：3 层书架，每层 16 本
  item(); // 31 书架上的园艺书（书脊）
  const bookCols = [K.pink, K.rose, K.mintMetal, K.butter, K.blueLt, K.coral, K.white, K.red, K.lilac, K.leafLt, K.cream];
  const shelves = [3.25, 6.05, 8.85];
  for (const sy of shelves) {
    for (let i = 0; i < 8; i++) {
      const bz = z0 + 1.0 + i * (len - 2.0) / 8;
      const h = rr(1.15, 1.65), w = rr(0.16, 0.26);
      BX(b, x0 + 0.05, sy + h / 2, bz, 0.72, h, w, pickc(bookCols), M.paper);
      BX(b, x0 - 0.32, sy + h / 2, bz, 0.05, h * 0.9, w * 0.7, mulc(pickc(bookCols), 1.1), M.paper);
    }
    // 层上的小盆栽 / 浇水壶
    for (let k = 0; k < 2; k++) {
      const bz = z0 + 2.6 + k * (len - 5.2) / 2;
      LT(b, x0 - 0.1, sy, bz, [[0.26, 0], [0.34, 0.2], [0.3, 0.5], [0.36, 0.55]], 8, k % 2 ? K.pot : K.terra, M.terra, { smooth: true });
      foliage(b, x0 - 0.15, sy + 0.85, bz, 0.4, 3, [K.leaf, K.leafLt]);
      if (k === 1) {
        LT(b, x0 - 0.1, sy + 0.5, bz + 0.9, [[0, 0], [0.28, 0.04], [0.38, 0.3], [0.3, 0.5]], 8, K.verdigris, M.verdigris, { smooth: true });
      }
    }
  }
  // 书架顶：一排花盆与种子盒
  item(); // 32 书架顶的花盆与种子盒
  for (let i = 0; i < 4; i++) {
    const bz = z0 + 1.8 + i * 3.9;
    BX(b, x0 - 0.1, 9.85, bz, 0.8, 0.26, 0.9, i % 2 ? K.cream : K.white, M.paper);
    BX(b, x0 - 0.1, 9.98, bz - 0.22, 0.2, 0.02, 0.3, mulc(K.leafDk, 1.1), M.paper);
    CY(b, x0 - 0.1, 10.2, bz + 0.2, 8, 0.26, 0.32, 0.85, i % 2 ? K.pinkLt : K.white, M.pot, { y0: 0 });
    foliage(b, x0 - 0.1, 11.1, bz + 0.2, 0.34, 3, [K.leaf, K.leafLt, K.leafSoft]);
  }
}

// ============================================================ 圆餐桌 + 两张粉椅
function buildRoundTable(b) {
  const cx = 11, cz = 10, cy = 2.9;
  item(); // 33 圆餐桌（白铁底座 + 粉白桌面）
  CY(b, cx, cy, cz, 10, 2.25, 2.25, 0.3, mixc(K.white, K.pinkLt, 0.25), M.porcelain, { y0: -0.15 });
  TR(b, cx, cy - 0.02, cz, 2.25, 0.09, 26, 4, K.silver, M.silver, 'y');
  LT(b, cx, 0, cz, [[0.9, 0], [0.7, 0.35], [0.28, 0.9], [0.24, cy - 0.4], [0.5, cy - 0.1]], 12, K.white, M.ironGlow, { smooth: true });
  DS(b, cx, 0.1, cz, 1.15, 16, K.white, M.porcelain);
  // 桌上：2 盘 + 2 杯 + 小烛台 + 一小束花
  item(); // 34 圆桌上的餐具与烛台
  for (const [px, pz] of [[cx - 1.0, cz - 0.6], [cx + 1.0, cz + 0.6]]) {
    DS(b, px, cy + 0.05, pz, 0.72, 16, K.white, M.porcelain);
    DS(b, px, cy + 0.07, pz, 0.5, 16, mixc(K.white, K.pinkLt, 0.3), M.porcelain, { inner: 0.4 });
    CY(b, px + 0.6, cy + 0.18, pz + 0.3, 8, 0.2, 0.24, 0.32, K.white, M.porcelain, { y0: 0 });
    TR(b, px + 0.6, cy + 0.26, pz + 0.3, 0.16, 0.04, 8, 3, K.white, M.porcelain, 'y');
  }
  CY(b, cx, cy + 0.05, cz, 8, 0.3, 0.3, 0.1, K.silver, M.silver, { y0: 0 });
  CY(b, cx, cy + 0.16, cz, 6, 0.09, 0.09, 1.0, K.cream, M.wax, { y0: 0 });
  SP(b, cx, cy + 1.3, cz, 0.12, K.butter, M.glowHi, { rings: 2, seg: 4 });
  vaseGlass(b, cx + 0.2, cy, cz - 1.35, 0.42, 0.9, K.glass);
  bunch(b, cx + 0.2, cy + 0.82, cz - 1.35, 6, 0.5, 0.2, 0.9, 'dome', [K.pink, K.white, K.pinkLt], 0.8);
  // 粉色椅子 2 张
  const chairs = [[cx - 2.6, cz - 2.4, 0.62], [cx + 2.6, cz + 2.4, 3.78]];
  for (const [chx, chz, rot] of chairs) {
    item(); // 35 粉色丝绒椅
    atY(b, chx, 0, chz, rot, () => {
      for (const s of [-1, 1]) {
        for (const q of [-1, 1]) CY(b, s * 0.85, 0.72, q * 0.8, 8, 0.2, 0.15, 1.44, mixc(K.rose, K.pink, 0.4), M.velvet, { y0: 0 });
      }
      BX(b, 0, 1.6, 0, 2.2, 0.4, 2.1, mixc(K.pink, K.rose, 0.25), M.velvet);
      BX(b, 0, 1.86, 0, 1.9, 0.24, 1.8, K.pinkLt, M.velvet);
      BX(b, 0, 2.9, -0.92, 2.2, 2.2, 0.3, mixc(K.pink, K.rose, 0.2), M.velvet);
      BX(b, 0, 2.9, -0.76, 1.86, 1.95, 0.14, K.pinkLt, M.velvet);
      TR(b, 0, 4.0, -0.92, 1.1, 0.16, 10, 4, mixc(K.pink, K.rose, 0.2), M.velvet, 'z');
    });
  }
}

// ============================================================ 落地花器 8–10 束 + 两棵开花树 + 花桶/花盆堆
function buildFloorFlowers(b) {
  const bunchDefs = [
    [-16.6, 21.6, 'white', 'tulip', [K.pink, K.pinkLt, K.white], 5.4, 1.0],
    [-12.8, 23.7, 'glass', 'flat', [K.red, K.redDk, K.coral], 5.8, 1.15],
    [-9.0, 24.0, 'white', 'dome', [K.white, K.lilac, K.pinkLt], 5.2, 1.0],
    [-5.0, 24.2, 'glass', 'spike', [K.delphinium, K.blue, K.blueLt], 6.2, 1.05],
    [3.4, 24.2, 'white', 'dome', [K.coral, K.orange, K.peach], 5.6, 1.1],
    [7.4, 24.0, 'glass', 'tulip', [K.pink, K.pinkLt, K.magenta], 5.4, 1.05],
    [11.4, 23.5, 'white', 'dome', [K.butter, K.cream, K.white], 5.0, 1.0],
    [15.4, 22.6, 'glass', 'flat', [K.magenta, K.rose, K.pinkLt], 5.6, 1.1],
    [17.4, 17.0, 'zinc', 'spike', [K.blueLt, K.delphinium, K.lilac], 5.8, 1.0],
  ];
  for (const [vx, vz, vaseKind, kind, cols, hh, sc] of bunchDefs) {
    item(); // 36 落地花器
    if (vaseKind === 'glass') vaseGlass(b, vx, 0, vz, 0.95, 2.3, K.glass);
    else if (vaseKind === 'white') vaseWhite(b, vx, 0, vz, 1.05, 2.4, mixc(K.white, K.pinkLt, 0.2));
    else {
      CY(b, vx, 1.05, vz, 12, 0.95, 1.1, 2.1, mixc(K.mintMetal, K.silver, 0.5), M.metal, { y0: 0 });
      TR(b, vx, 2.1, vz, 1.08, 0.06, 12, 3, K.silver, M.silver, 'y');
      TR(b, vx, 0.12, vz, 1.0, 0.06, 12, 3, K.silver, M.silver, 'y');
    }
    bunch(b, vx, 2.1, vz, 8, 1.3, 0.75, kind === 'spike' ? 2.9 : 2.2, kind, cols, sc);
    // 花器旁的地面落花
    for (let k = 0; k < 3; k++) {
      atY(b, vx + rr(-1.6, 1.6), 0.035, vz + rr(-1.2, 1.2), rr(0, TAU), () => {
        b.push(m4.scale([1.5, 1, 0.7]));
        DS(b, 0, 0, 0, rr(0.12, 0.24), 3, pickc(cols), M.flowerLt);
        b.pop();
      });
    }
  }
  // 左前景的大花树（构图用，参考图左侧那束大花）
  item(); // 37 前景大型开花树（左）
  LT(b, -15.4, 0, 12.6, [[1.05, 0], [1.15, 0.4], [1.02, 0.85], [0.9, 1.15]], 12, mixc(K.iron, K.white, 0.5), M.iron, { smooth: true });
  TUB(b, [[-15.4, 1.15, 12.6], [-15.3, 2.4, 12.5], [-15.6, 3.4, 12.7]], 0.16, 4, K.woodDk, M.stem);
  foliage(b, -15.4, 3.5, 12.6, 1.15, 7, [K.leafDk, K.leaf, K.leafLt], null, 4);
  for (let i = 0; i < 7; i++) {
    const a = rnd() * TAU, rad = Math.sqrt(rnd()) * 1.35;
    miniBloom(b, -15.4 + Math.cos(a) * rad, 3.0 + rr(0, 1.5), 12.6 + Math.sin(a) * rad, rr(0.24, 0.4),
      pickc([K.pink, K.pinkLt, K.white, K.rose, K.lilac]), M.flower);
  }
  // 右前景的大花树（粉白）
  item(); // 38 前景大型开花树（右）
  LT(b, 16.6, 0, 16.4, [[1.2, 0], [1.3, 0.45], [1.15, 0.95], [1.0, 1.3]], 12, mixc(K.white, K.pinkLt, 0.2), M.iron, { smooth: true });
  TUB(b, [[16.6, 1.3, 16.4], [16.5, 2.7, 16.3], [16.9, 3.9, 16.5]], 0.18, 4, K.woodDk, M.stem);
  foliage(b, 16.6, 4.0, 16.4, 1.3, 8, [K.leafDk, K.leaf, K.leafLt], null, 4);
  for (let i = 0; i < 8; i++) {
    const a = rnd() * TAU, rad = Math.sqrt(rnd()) * 1.55;
    const yy = 3.3 + rr(0, 1.8);
    miniBloom(b, 16.6 + Math.cos(a) * rad, yy, 16.4 + Math.sin(a) * rad, rr(0.26, 0.42),
      pickc([K.pink, K.pinkLt, K.white, K.rose, K.coral]), M.flower);
  }
  // 花桶（门口左侧，插着成把剪下的花茎）
  item(); // 39 锌皮花桶与成把花茎
  const bucketX = -15.6, bucketZ = 5.2;
  CY(b, bucketX, 1.15, bucketZ, 12, 0.85, 1.0, 2.3, mixc(K.mintMetal, K.silver, 0.55), M.metal, { y0: 0 });
  TR(b, bucketX, 2.3, bucketZ, 0.98, 0.06, 12, 3, K.silver, M.silver, 'y');
  for (let i = 0; i < 7; i++) {
    const a = rnd() * TAU, rad = rnd() * 0.5;
    const hx = bucketX + Math.cos(a) * rad, hz = bucketZ + Math.sin(a) * rad;
    const ty2 = 3.2 + rnd() * 1.6;
    BAR(b, [hx, 2.1, hz], [hx + rr(-0.6, 0.6), ty2, hz + rr(-0.6, 0.6)], 0.07, 0.07, K.leafDk, M.stem);
    headDome(b, hx + rr(-0.6, 0.6), ty2, hz + rr(-0.6, 0.6), rr(0.4, 0.62), pickc([K.pink, K.red, K.rose, K.white, K.coral]), M.flower);
  }
  // 花盆堆（橱柜端头）
  item(); // 40 倒扣花盆堆
  for (let i = 0; i < 7; i++) {
    const px = -16.8 + rr(-0.6, 0.6), pz = 22.8 + rr(-0.6, 0.6), ph = 0.4 + (i % 3) * 0.25;
    LT(b, px, (i / 7) * 1.8, pz, [[0.55, 0], [0.62, ph * 0.4], [0.5, ph]], 8, i % 2 ? K.terra : K.pot, M.terra, { smooth: true });
  }
  // 园艺工具车（白铁两层）
  item(); // 41 白铁园艺工具车
  const cartX = -14.4, cartZ = 18.4;
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) BX(b, cartX + s * 0.75, 0.62, cartZ + q * 1.0, 0.1, 1.24, 0.1, K.iron, M.iron);
  }
  BX(b, cartX, 0.62, cartZ, 1.7, 0.1, 2.2, K.iron, M.iron);
  BX(b, cartX, 1.86, cartZ, 1.7, 0.1, 2.2, K.iron, M.iron);
  for (const [sx, sz] of [[-0.6, -0.7], [0.2, 0.1], [0.6, -0.5]]) {
    CY(b, cartX + sx, 1.98, cartZ + sz, 8, 0.32, 0.38, 0.6, K.pot, M.terra, { y0: 0 });
    foliage(b, cartX + sx, 2.5, cartZ + sz, 0.3, 2, [K.leaf, K.leafLt]);
  }
  BX(b, cartX + 0.5, 1.98, cartZ + 0.4, 0.4, 0.1, 0.8, K.wood, M.wood);
  CY(b, cartX + 0.5, 2.1, cartZ + 0.8, 6, 0.06, 0.06, 0.7, K.silver, M.silver, { y0: 0 });
}

// ============================================================ 中央圆形花池（填补大空地）
function buildCenterBed(b) {
  const cx = 0, cz = 11.6;
  item(); // 50 中央圆形花池（白铁池沿 + 花海）
  LT(b, cx, 0, cz, [[3.35, 0], [3.5, 0.22], [3.4, 0.6], [3.1, 0.72]], 24, mixc(K.white, K.pinkLt, 0.3), M.porcelain, { smooth: true });
  TR(b, cx, 0.72, cz, 3.38, 0.1, 28, 4, K.iron, M.iron, 'y');
  DS(b, cx, 0.5, cz, 3.18, 24, mixc(K.soil, K.leafDk, 0.35), M.soil);
  DS(b, cx, 0.55, cz, 2.9, 20, mixc(K.leaf, K.soil, 0.4), M.leaf);
  const lowCols = [K.pink, K.pinkLt, K.white, K.rose, K.coral, K.butter, K.lilac, K.red, K.delphinium];
  // 低矮花丛（贴地，花朵直接坐在叶团上，没有光杆）
  for (let i = 0; i < 19; i++) {
    const a = rnd() * TAU, rad = 0.7 + Math.sqrt(rnd()) * 2.2;
    const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
    const h = 0.35 + rnd() * 0.6;
    SP(b, px, 0.55 + h * 0.35, pz, rr(0.3, 0.46), pickc([K.leaf, K.leafLt, K.leafSoft]), M.leaf, { rings: 2, seg: 4, jitter: 0.45 });
    headDome(b, px + rr(-0.12, 0.12), 0.55 + h, pz + rr(-0.12, 0.12), rr(0.24, 0.4), pickc(lowCols), M.flower);
  }
  // 三丛较高的花（郁金香/飞燕草）
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5, rad = 1.1;
    const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
    bunch(b, px, 0.6, pz, 5, 0.45, 0.5, 1.5, k === 1 ? 'spike' : 'tulip',
      k === 1 ? [K.delphinium, K.blue] : [K.pink, K.white, K.coral], 0.85);
  }
  // 池沿上的小蜡烛与落花
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.8;
    CY(b, cx + Math.cos(a) * 3.36, 0.78, cz + Math.sin(a) * 3.36, 8, 0.12, 0.12, 0.5, K.cream, M.wax, { y0: 0 });
    SP(b, cx + Math.cos(a) * 3.36, 1.32, cz + Math.sin(a) * 3.36, 0.09, K.butter, M.glowHi, { rings: 2, seg: 4 });
  }
  for (let i = 0; i < 12; i++) {
    atY(b, cx + rr(-3.9, 3.9), 0.04, cz + rr(-3.9, 3.9), rr(0, TAU), () => {
      b.push(m4.scale([1.5, 1, 0.7]));
      DS(b, 0, 0, 0, rr(0.12, 0.22), 3, pickc(PETAL_COLS), M.flowerLt);
      b.pop();
    });
  }
  // 低矮白铁花槽 2 个（进门后的前景）
  for (const [tx2, tz2, tw] of [[-8.6, 7.4, 2.6], [-7.2, 10.4, 2.2]]) {
    item(); // 51 低矮白铁花槽
    BX(b, tx2, 0.62, tz2, tw, 1.24, 1.0, mixc(K.white, K.iron, 0.5), M.iron);
    BX(b, tx2, 1.28, tz2, tw + 0.14, 0.12, 1.14, K.white, M.iron);
    DS(b, tx2 - 0.05, 1.2, tz2, tw * 0.34, 12, mixc(K.soil, K.leafDk, 0.3), M.soil);
    for (let i = 0; i < 7; i++) {
      const px = tx2 + rr(-tw * 0.36, tw * 0.36), pz = tz2 + rr(-0.32, 0.32);
      BAR(b, [px, 1.2, pz], [px + rr(-0.2, 0.2), 2.0 + rr(0, 0.5), pz + rr(-0.2, 0.2)], 0.05, 0.05, K.leafDk, M.stem);
      miniBloom(b, px + rr(-0.2, 0.2), 2.0 + rr(0, 0.55), pz + rr(-0.2, 0.2), rr(0.22, 0.34), pickc([K.pink, K.white, K.pinkLt, K.coral, K.rose]), M.flower);
    }
  }
}

// ============================================================ 门墙：白铁花架 + 攀援玫瑰 + 门楣花彩 + 壁灯 + 两株球状玫瑰
function buildDoorWall(b) {
  // ---- Round 18 · 门墙背板（「回望」view27 正对的最大白面）
  // view27 的过曝主因不是陈设，而是整片门墙内表面被 6 盏点光照成 ~0.8 的浅薄荷白。
  // 这里在门墙内表面贴三层灰绿烤漆背板（不新增体块、不挡门洞/门套/花架），
  // 只降这面墙的 albedo：view26 背对门墙，实测几乎不受影响。
  const DW = 0.035;                                  // 贴墙深度，避开 0.22 m 突起的拱门套
  const backCol = mixc(mulc(K.wall, 0.05), K.mintMetal, 0.10);   // 灰绿背板：比门墙白低约 6 档
  const dIron = mulc(K.iron, 0.60);                  // 门墙上的白铁花架比侧墙铁件压暗（只此一面）
  const backMat = [0.02, 0.16];
  for (const s of [-1, 1]) {
    const xa = s * 7.15, xb = s * 18.95;
    QXY(b, Math.min(xa, xb), Math.max(xa, xb), 0.3, 17.2, DW, backCol, backMat, 1);
  }
  // 拱门套外沿 = 半轴 (7.0, 7.0) 的椭圆；背板从它再往外 0.05 m 起，避免盖住门套
  const archOuterY = (x) => 8.5 + 7.0 * Math.sqrt(Math.max(0, 1 - (x / 7.0) * (x / 7.0)));
  for (let i = 0; i < 16; i++) {
    const x0 = -7.0 + (14.0 / 16) * i, x1 = x0 + 14.0 / 16;
    const yy = Math.max(archOuterY(x0), archOuterY(x1)) + 0.05;
    if (17.2 - yy > 0.05) QXY(b, x0, x1, yy, 17.2, DW, backCol, backMat, 1);
  }
  // ---- 两侧白铁花架（攀援玫瑰）
  for (const s of [-1, 1]) {
    item(); // 42 门墙白铁花架 + 攀援玫瑰
    const xa = 7.3, xb = 17.9, zf = 0.34;
    for (let i = 0; i <= 5; i++) {
      const px = s * (xa + (i / 5) * (xb - xa));
      BAR(b, [px, 0.8, zf], [px, 10.6, zf], 0.14, 0.16, dIron, M.iron);
    }
    for (let j = 0; j <= 4; j++) {
      const py = 1.6 + j * 2.2;
      BAR(b, [s * xa, py, zf + 0.06], [s * xb, py, zf + 0.06], 0.12, 0.14, dIron, M.iron);
    }
    // 攀援的藤（锯齿上行）
    for (let k = 0; k < 2; k++) {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        pts.push([s * (xa + 1.4 + k * 5.0 + Math.sin(i * 1.6) * 0.45), 1.2 + i * 0.95, zf + 0.2]);
      }
      TUB(b, pts, 0.04, 3, mulc(K.leafDk, 0.8), M.stem);
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1];
        for (let q = 1; q < 2; q++) {
          const t = 0.5;
          SP(b, p0[0] + (p1[0] - p0[0]) * t + rr(-0.3, 0.3), p0[1] + (p1[1] - p0[1]) * t + rr(-0.25, 0.25), zf + 0.26,
            rr(0.22, 0.36), pickc([K.leaf, K.leafLt, K.leafSoft]), M.leaf, { rings: 2, seg: 3, jitter: 0.5 });
        }
        if (i % 2 === 1) {
          miniBloom(b, (p0[0] + p1[0]) / 2 + rr(-0.3, 0.3), (p0[1] + p1[1]) / 2 + rr(-0.2, 0.3), zf + 0.36,
            rr(0.26, 0.4), pickc([K.pink, K.rose, K.pinkLt, K.white, K.red]), M.flower);
        }
      }
    }
  }
  // ---- 门楣花彩（拱上的花环，y 12.3 以上，避开进门通道）
  item(); // 43 门楣花彩
  const swag = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    swag.push([-7.2 + 14.4 * t, 13.0 - 0.75 * Math.sin(Math.PI * t), 0.55]);
  }
  TUB(b, swag, 0.09, 3, K.leafDk, M.stem);
  for (let i = 1; i < swag.length - 1; i++) {
    const p = swag[i];
    SP(b, p[0], p[1] - 0.1, p[2], rr(0.22, 0.34), pickc([K.leaf, K.leafLt]), M.leaf, { rings: 2, seg: 4, jitter: 0.45 });
    miniBloom(b, p[0] + rr(-0.2, 0.2), p[1] - 0.25, p[2] + 0.1, rr(0.2, 0.3), pickc([K.pink, K.white, K.pinkLt, K.rose]), M.flower);
    if (i % 2 === 0) SP(b, p[0], p[1] - 0.42, p[2] + 0.1, 0.09, K.starGold, M.starDot, { rings: 2, seg: 4 });
  }
  // ---- 门两侧壁灯 2 盏
  item(); // 44 门墙壁灯 2 盏
  for (const s of [-1, 1]) {
    BX(b, s * 7.95, 6.0, 0.28, 0.34, 1.2, 0.24, K.iron, M.iron);
    LT(b, s * 7.95, 6.05, 0.56, [[0.16, 0], [0.4, 0.12], [0.46, 0.42], [0.28, 0.6]], 10, K.white, M.lampShade, { smooth: true });
    SP(b, s * 7.95, 6.3, 0.56, 0.16, K.butter, M.glowHi, { rings: 2, seg: 4 });
  }
  // ---- 两株球状玫瑰（门左右）
  for (const s of [-1, 1]) {
    item(); // 45 球状玫瑰盆栽
    const tx = s * 10.2, tz2 = 2.0;
    LT(b, tx, 0, tz2, [[0.85, 0], [0.95, 0.28], [0.82, 0.85], [0.72, 1.05]], 12, mixc(K.white, K.pinkLt, 0.25), M.iron, { smooth: true });
    TR(b, tx, 1.02, tz2, 0.8, 0.07, 12, 3, K.white, M.ironGlow, 'y');
    CY(b, tx, 1.7, tz2, 7, 0.13, 0.1, 1.6, K.woodDk, M.stem, { y0: 0 });
    foliage(b, tx, 3.4, tz2, 0.95, 6, [K.leaf, K.leafLt, K.leafSoft]);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * TAU, rad = Math.sqrt(rnd()) * 0.95;
      miniBloom(b, tx + Math.cos(a) * rad, 3.3 + rr(-0.7, 0.9), tz2 + Math.sin(a) * rad, rr(0.2, 0.32),
        pickc([K.pink, K.pinkLt, K.white, K.rose]), M.flower);
    }
  }
}

// ============================================================ 侧墙白铁竖挺 + 窗边壁灯 + 高处竖肋
function buildWallFrame(b) {
  item(); // 46 侧墙白铁竖挺与横档
  for (const s of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const z = 1.4 + i * 2.55;
      BX(b, s * 18.98, 9.0, z, 0.26, 16.2, 0.16, K.iron, M.iron);
    }
    BX(b, s * 18.95, 8.85, 13, 0.3, 0.2, 24.6, K.iron, M.iron);
    BX(b, s * 18.95, 12.4, 13, 0.24, 0.16, 24.6, mulc(K.iron, 0.96), M.iron);
  }
  // 门墙上部的白铁竖肋（花架以上；Round 18 一并压暗，正对 view27）
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const px = s * (8.0 + i * 2.0);
      BX(b, px, 13.9, 0.16, 0.16, 6.2, 0.2, mulc(K.iron, 0.60), M.iron);
    }
    BX(b, s * 13, 16.9, 0.18, 11.2, 0.2, 0.26, mulc(K.iron, 0.60), M.iron);
    BX(b, s * 13, 11.1, 0.18, 11.2, 0.18, 0.24, mulc(K.iron, 0.60), M.iron);
  }
  // 窗边的两盏白铁壁灯
  item(); // 47 窗边壁灯 2 盏
  for (const s of [-1, 1]) {
    BX(b, s * 17.6, 7.6, 24.2, 0.4, 1.5, 0.4, K.iron, M.iron);
    LT(b, s * 17.6, 7.7, 23.9, [[0.2, 0], [0.5, 0.14], [0.58, 0.46], [0.34, 0.66]], 10, K.white, M.lampShade, { smooth: true });
    SP(b, s * 17.6, 7.98, 23.9, 0.2, K.butter, M.glowHi, { rings: 2, seg: 4 });
    TR(b, s * 17.6, 8.3, 23.9, 0.36, 0.05, 10, 3, K.iron, M.iron, 'y');
  }
}

// ============================================================ 窗墙内表面补光（view26 专属面）
// 门墙 / 侧墙压暗后，窗墙内表面（正对 view26 入门机位、view27 看不到）保持原亮度，
// 让"入门"机位的平均亮度不被连带拉低。
function buildWindowSurround(b) {
  const ZW = 25.99;
  for (const s of [-1, 1]) {
    const xa = s * 15.75, xb = s * 19.1;
    QXY(b, Math.min(xa, xb), Math.max(xa, xb), 0.25, 17.3, ZW, K.wall, [0.095, 0.20], -1);
  }
  QXY(b, -19.1, -15.75, 16.6, 17.3, ZW, K.wall, [0.095, 0.20], -1);
  QXY(b, 15.75, 19.1, 16.6, 17.3, ZW, K.wall, [0.095, 0.20], -1);
}

// ============================================================ 窗外星空（透过大窗看到的银河带，压住死黑）
function buildWindowSky(b) {
  item(); // 52 窗外星空与星云（只在大窗范围外 1~3 m）
  // 银河带：一条斜向的密集小星
  for (let i = 0; i < 64; i++) {
    const t = rnd();
    const x = -17 + t * 34 + (rnd() - 0.5) * 6;
    const y = 2.5 + t * 15.5 + (rnd() - 0.5) * 3.4;
    const z = 27.4 + rnd() * 2.2;
    const r = rr(0.1, 0.28);
    STARXY(b, x, y, z, r, r * 0.34, 3, pickc([K.star, K.starPink, K.starCyan]), M.starDot, -1);
  }
  // 几颗亮星
  for (let i = 0; i < 14; i++) {
    const x = rr(-16, 16), y = rr(2, 19), z = 27.6 + rnd() * 1.6;
    STARXY(b, x, y, z, rr(0.25, 0.5), rr(0.08, 0.16), 4, pickc([K.star, K.starGold, K.starPink]), M.starDot, -1);
  }
  // 两团淡淡的星云（低亮大billboard，靠 lamp 系统补一点蓝紫）
}

// ============================================================ 空中飘浮的花瓣与星尘花粉
function buildMotes(b) {
  item(); // 48 空中飘浮的花瓣
  for (let i = 0; i < 10; i++) {
    const px = rr(-17, 17), py = rr(3.2, 10.5), pz = rr(2, 24);
    if (Math.abs(px) < 7 && pz < 8.5) continue;
    atY(b, px, py, pz, rr(0, TAU), () => {
      b.push(m4.scale([1.4, 1, 0.7]));
      DS(b, 0, 0, 0, rr(0.16, 0.3), 3, pickc([K.pink, K.pinkLt, K.white, K.rose, K.butter]), M.flower);
      b.pop();
    });
  }
  item(); // 49 星尘花粉（发光小点）
  for (let i = 0; i < 18; i++) {
    const px = rr(-18, 18), py = rr(2.2, 13.5), pz = rr(1.5, 25);
    if (Math.abs(px) < 7 && pz < 8.5) continue;
    SP(b, px, py, pz, rr(0.04, 0.1), pickc([K.star, K.starPink, K.starCyan, K.starGold]), M.starDot, { rings: 2, seg: 4 });
  }
}

// ============================================================ 主入口
export function buildBloomAssets(b, ctx) {
  ITEMS = 0;
  rnd = mulberry32(R.seed);
  const S = {
    wallIn: mulc(K.wall, 0.55),
    wallInMat: M.wall,
    wallOut: rgb('#eef0e8'),
    wallOutMat: [0.06, 0.3],
    floor: K.grout,
    floorTop: K.grout,
    floorMat: [0.06, 0.5],
    ceil: rgb('#f4f1ea'),
    ceilMat: [0.10, 0.12],
    trim: K.iron,
    trimMat: [0.09, 0.4],
    skirting: mixc(K.wall, K.iron, 0.5),
    skirtingMat: [0.075, 0.3],
    pilasterZ: [4.5, 21.5],
    pilasterCol: mixc(K.wall, K.white, 0.4),
    pilasterMat: [0.085, 0.35],
    beamCol: rgb('#eef0e8'),
    beamMat: [0.09, 0.28],
    mullions: 4,
    transomY: 9.2,
    mullionCol: K.iron,
    mullionMat: [0.085, 0.42],
    sillCol: K.iron,
    sillMat: [0.09, 0.35],
    revCol: mixc(K.iron, K.wall, 0.3),
    revMat: [0.08, 0.3],
    winBandCol: mulc(C.cyanGlow, 1.15),
  };
  buildRoomShell(b, ctx, R, S);

  buildFloor(b);
  buildCeiling(b);
  buildRingChandelier(b);
  buildWindowWall(b);
  buildLongTable(b);
  buildCabinet(b);
  buildBookshelf(b);
  buildRoundTable(b);
  buildFloorFlowers(b);
  buildCenterBed(b);
  buildDoorWall(b);
  buildWallFrame(b);
  buildWindowSky(b);
  buildWindowSurround(b);
  buildMotes(b);

  // ---------------------------------------------------------------- 灯光（世界坐标！）
  ctx.points.push({ p: P(0, 10.9, 15.0), col: mulc(C.warmGlow, 1.06), range: 44, int: 1.00 });
  ctx.points.push({ p: P(0, 8.6, 22.8), col: mixc(C.warmGlow, C.glass, 0.6), range: 36, int: 0.67 });
  ctx.points.push({ p: P(0, 5.0, 16.6), col: mulc(mixc(C.warmGlow, C.amber, 0.3), 1.0), range: 18, int: 0.70 });
  ctx.points.push({ p: P(-14.5, 5.6, 19.0), col: mixc(C.warmGlow, C.nebC, 0.38), range: 26, int: 0.72 });
  ctx.points.push({ p: P(12.0, 7.2, 12.0), col: mixc(C.warmGlow, C.cyanGlow, 0.4), range: 26, int: 0.69 });
  ctx.points.push({ p: P(0, 8.2, 3.4), col: mulc(C.warmGlow, 1.0), range: 32, int: 0.81 });

  // ---------------------------------------------------------------- 静态光斑（≤24）
  const L = (p, size, alpha, shape, col, rot) => ctx.lanterns.push({ p, size, rot: rot || 0, alpha, shape, col });
  L(P(0, 10.4, 15.0), 5.4, 0.46, 1, mulc(C.warmGlow, 1.05));
  L(P(0, 9.8, 15.0), 2.0, 0.82, 0, mulc(C.warmGlow, 1.25));
  L(P(0, 9.2, 23.0), 6.0, 0.22, 0, mixc(C.glass, C.warmGlow, 0.4));
  L(P(-14.5, 5.4, 19.0), 3.2, 0.38, 1, mixc(C.warmGlow, C.nebC, 0.42));
  L(P(12.0, 7.0, 12.0), 3.0, 0.38, 0, mixc(C.warmGlow, C.cyanGlow, 0.4));
  L(P(0, 8.0, 3.2), 3.0, 0.40, 1, mulc(C.warmGlow, 1.0));
  L(P(-16.4, 10.4, 7.6), 1.5, 0.38, 0, mixc(C.warmGlow, C.lampRed, 0.22));
  L(P(16.2, 10.9, 18.6), 1.6, 0.40, 0, mixc(C.warmGlow, C.nebC, 0.3));
  L(P(-9.2, 10.5, 21.6), 1.4, 0.36, 0, mulc(C.warmGlow, 1.02));
  L(P(0, 2.6, 24.8), 5.0, 0.26, 0, mixc(C.cyanGlow, C.warmGlow, 0.45));
  L(P(-17.4, 7.9, 24.3), 1.6, 0.50, 1, mulc(C.warmGlow, 1.1));
  L(P(17.4, 7.9, 24.3), 1.6, 0.50, 1, mulc(C.warmGlow, 1.1));
  L(P(-17.6, 6.1, 13.4), 1.3, 0.42, 0, mulc(C.warmGlow, 1.05));
  L(P(11.0, 3.4, 10.0), 1.5, 0.45, 0, mulc(C.warmGlow, 1.1));
  L(P(-12.8, 4.2, 23.7), 2.4, 0.30, 1, mixc(C.warmGlow, C.nebC, 0.4));
  L(P(15.4, 4.5, 22.6), 2.2, 0.30, 1, mixc(C.warmGlow, C.nebC, 0.3));
  L(P(3.4, 3.8, 24.2), 2.2, 0.30, 1, mixc(C.warmGlow, C.ember, 0.35));
  L(P(-7.9, 6.1, 0.5), 1.4, 0.45, 0, mulc(C.warmGlow, 1.05));
  L(P(7.9, 6.1, 0.5), 1.4, 0.45, 0, mulc(C.warmGlow, 1.05));
  L(P(0, 13.0, 0.6), 2.6, 0.32, 1, mulc(C.warmGlow, 0.98));
  L(P(16.2, 7.2, 13.0), 1.8, 0.32, 0, mixc(C.warmGlow, C.nebC, 0.35));
  // 窗外：淡淡的银河/星云（压住窗内死黑，也符合"窗外是银河带与玫瑰星云"）
  L(P(-2, 9.5, 28.9), 11.9, 0.50, 0, mixc(C.nebB, C.nebA, 0.45));
  L(P(6.0, 12.0, 29.3), 10.5, 0.44, 1, mixc(C.nebC, C.warmGlow, 0.35));
  L(P(10.5, 6.5, 29.2), 9.0, 0.36, 0, mixc(C.nebB, C.cyanGlow, 0.35));

  ctx.props.roomBloom = { items: ITEMS, tris: b.i.length / 3 };
}

// 世界摆放（world.js 调这个）
export function buildBloomRoom(b, ctx) {
  b.push(R.frame());
  buildBloomAssets(b, ctx);
  b.pop();
}


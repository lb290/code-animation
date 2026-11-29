// room-prism.js — ROUND 17 · 「琉璃海阁 THE PRISM TERRACE」的室内内容模块。
//
// 只负责这一间房的**局部坐标**内容；外壳（墙/门洞/大窗/地台/顶板/线脚）由
// room-shell.js 提供，世界摆放由 world.js 用 R.frame() 完成。
// 局部坐标：x ∈ [-20, 20]，y ∈ [0, 18]，z ∈ [0, 26]
//   z = 0 房门墙（13 m 拱门，门内通道 x∈[-6.5,6.5] z∈[0,8] 保持空）
//   z = 26 大窗墙（30 m 拱窗，截面 x=0,y=8 那条线必须空）
//
// 美术方向（参考 素材/图片/幻想城市/室内/91183501_p0.jpg）：
//   水晶海景茶廊：冰白 + 钴蓝 + 虹彩粉紫 + 铬 + 玻璃，明亮通透。
//   签名件：月球迷光灯（大 2.7 m 白球 + 铬环座，一大一小）、全息方块（玻璃立方 + 青/粉读数面板）、
//           透明亚克力椅 2 张；家具：玻璃圆桌（桌面月亮球/全息方块/蓝蛋糕/马卡龙/蓝茶杯）、
//           12 m 铬吧台 + 玻璃层架 + 发光玻璃瓶、蓝白条纹地面 + 青色嵌线、棱镜玻璃立片 11 片、
//           白弧形躺椅 2 张、书堆、蓝白花束。
//
// 尺度：房间 40×26×18 m 是"巨厅"尺度（大窗 30 m 宽），陈设按约 2.6~3× 人用尺度做。
import { box, cylinder, lathe, sphere, bar3, torus, disc, ellipsoid, tubePath,
         mulc, mixc, rgb, m4, TAU, mulberry32 } from './engine.js';
import { C } from './palette.js';
import { roomEntry } from './interiors-plan.js';
import { buildRoomShell } from './room-shell.js';

const R = roomEntry('prism');
const W = R.W, D = R.D, H = R.H;
const IX = W / 2 - 0.9;   // 19.1：侧墙内表面
let rnd = mulberry32(R.seed);
const rr = (a, b) => a + rnd() * (b - a);
const pickc = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];

// ---------------------------------------------------------------- 调色板（线性 rgb）
const K = {
  ice: rgb('#e6f2fb'),
  white: rgb('#d2e2f0'),
  frost: rgb('#d4e8f8'),
  pale: rgb('#c1dcf3'),
  blueLt: rgb('#8ec2ea'),
  blue: rgb('#3d76cc'),
  cobalt: rgb('#1e4a9e'),
  cobaltDk: rgb('#14336e'),
  cobaltDeep: rgb('#0d2d63'),
  navy: rgb('#1b2f5c'),
  cyan: rgb('#54e2f0'),
  cyanGlow: rgb('#82f6ff'),
  tealGlass: rgb('#a8e2f2'),
  iris: rgb('#b98ce8'),
  pink: rgb('#ef9fd8'),
  pinkLt: rgb('#f8c9e8'),
  chrome: rgb('#c9d8e8'),
  chromeHi: rgb('#eef7ff'),
  chromeDk: rgb('#8394a9'),
  slate: rgb('#5b6b80'),
  wall: rgb('#839bb5'),     // 大面墙（压暗，避免 bloom 糊白）
  ceil: rgb('#a2b9cf'),
  floorW: rgb('#a9c0d3'),
  floorB: rgb('#4578ad'),
  mint: rgb('#a9eedb'),
  amber: rgb('#f2cf9a'),
  paper: rgb('#f9fdff'),
  cake: rgb('#2f66d0'),
  leaf: rgb('#3f8f7a'),
  leafDk: rgb('#2b6656'),
  rose: rgb('#4f7fd8'),
  roseDk: rgb('#2a4e9e'),
};

// 材质 = [emissive, gloss]：结构 0.02~0.16，发光件 0.4~0.95；大面积发光面 0.25~0.5
const M = {
  matte: [0.055, 0.20],         // 白色烤漆
  satin: [0.06, 0.32],
  chrome: [0.05, 0.92],
  chrome2: [0.06, 0.80],
  glass: [0.17, 0.95],
  glassLt: [0.22, 0.90],
  glassGlow: [0.34, 0.90],
  acrylic: [0.19, 0.86],
  plush: [0.07, 0.06],
  wool: [0.06, 0.05],
  floorTile: [0.032, 0.42],
  glowEdge: [0.40, 0.40],       // 细发光描边
  glowBulb: [0.52, 0.30],
  glowPanel: [0.28, 0.45],      // 大面积发光面
  moon: [0.27, 0.26],
  moonSoft: [0.34, 0.26],
  porcelain: [0.10, 0.70],
  food: [0.11, 0.30],
  cakeMat: [0.12, 0.44],
  flower: [0.14, 0.16],
  leaf: [0.09, 0.14],
  mirror: [0.16, 0.96],
  stone: [0.055, 0.20],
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
function QXZ(b, x0, x1, z0, z1, y, col, mat) { b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, mat, [0, 1, 0]); }
function QXY(b, x0, x1, y0, y1, z, col, mat, nz) { b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, mat, [0, 0, nz]); }
function QYZ(b, y0, y1, z0, z1, x, col, mat, nx) { b.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], col, mat, [nx, 0, 0]); }
// 竖直方向三段渐变发光面（+Z 朝向）：用 3 块 quad 叠出虹彩
function gradPanelZ(b, x0, x1, y0, y1, z, c0, c1, mat) {
  const ym = (y0 + y1) / 2;
  const ca = mixc(c0, c1, 0.33), cb = mixc(c0, c1, 0.72);
  b.quad([x0, y0, z], [x1, y0, z], [x1, ym, z], [x0, ym, z], ca, mat, [0, 0, 1]);
  b.quad([x0, ym, z], [x1, ym, z], [x1, y1, z], [x0, y1, z], cb, mat, [0, 0, 1]);
}

// ============================================================ 01-03 地面：蓝白条纹 + 青色嵌线 + 玻璃镶嵌
function buildFloor(b) {
  const y0 = 0.022;
  item(); // 01 蓝白条纹地面（宽 1.6 m 交替条带）
  for (let i = 0; i < 24; i++) {
    const x0 = -19.2 + i * 1.6;
    const c = i % 2 ? mulc(K.floorB, 0.90) : mulc(K.floorW, 0.80);   // Round 18：蓝白条一起略压，地面占画幅 4 成
    QXZ(b, x0, x0 + 1.6, 0.02, 25.96, y0, c, M.floorTile);
    // 条带内细分缝（细线，让条纹更"材料"）
    QXZ(b, x0 + 0.03, x0 + 0.06, 0.05, 25.92, y0 + 0.002, mulc(c, 0.9), M.floorTile);
  }
  // 两道横向青色嵌线（取代满铺白色细线，避免地面读成棋盘）
  for (const z of [9.0, 21.2]) {
    QXZ(b, -18.0, 18.0, z - 0.06, z + 0.06, y0 + 0.004, mixc(K.cyan, K.cobalt, 0.4), M.glowPanel);
  }

  item(); // 02 青色发光嵌线
  for (let k = 0; k <= 6; k++) {
    const x = -19.2 + k * 6.4;
    QXZ(b, x - 0.05, x + 0.05, 1.0, 25.2, y0 + 0.008, mulc(K.cyanGlow, 1.02), M.glowEdge);
    QXZ(b, x - 0.13, x - 0.05, 1.0, 25.2, y0 + 0.006, mulc(K.cyan, 0.9), M.glowPanel);
  }
  // 沿墙钴蓝边带 + 青色发光线（钴蓝是这间房的主色）
  for (const s of [-1, 1]) {
    const xa = s * 18.9, xb = s * 18.2;
    QXZ(b, Math.min(xa, xb), Math.max(xa, xb), 1.1, 24.9, y0 + 0.006, mixc(K.cobalt, K.blue, 0.4), M.satin);
    QXZ(b, s * 18.18 - 0.05, s * 18.18 + 0.05, 1.1, 24.9, y0 + 0.009, mulc(K.cyanGlow, 1.0), M.glowEdge);
  }
  for (const zz of [[0.4, 1.1], [24.9, 25.6]]) {
    QXZ(b, -18.2, 18.2, zz[0], zz[1], y0 + 0.006, mixc(K.cobalt, K.blue, 0.4), M.satin);
    QXZ(b, -18.2, 18.2, zz[0] + 0.04, zz[0] + 0.12, y0 + 0.009, mulc(K.cyanGlow, 1.0), M.glowEdge);
  }

  item(); // 03 地面圆形玻璃镶嵌（茶座下的月相环）
  const cx = 3.2, cz = 17.4;
  DS(b, cx, y0 + 0.004, cz, 5.6, 44, mixc(K.frost, K.pale, 0.4), M.floorTile);
  DS(b, cx, y0 + 0.006, cz, 5.6, 44, K.cyanGlow, M.glowEdge, { inner: 5.36 });
  DS(b, cx, y0 + 0.008, cz, 5.3, 44, mixc(K.white, K.pale, 0.22), M.floorTile);
  DS(b, cx, y0 + 0.010, cz, 4.9, 44, K.cyan, M.glowPanel, { inner: 4.78 });
  DS(b, cx, y0 + 0.012, cz, 3.3, 40, mixc(K.frost, K.ice, 0.5), M.floorTile);
  DS(b, cx, y0 + 0.014, cz, 3.3, 40, K.iris, M.glowPanel, { inner: 3.2 });
  DS(b, cx, y0 + 0.016, cz, 1.5, 32, mixc(K.chrome, K.chromeHi, 0.4), M.mirror);
  // 月相小圆点 8 个
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    DS(b, cx + Math.cos(a) * 4.15, y0 + 0.018, cz + Math.sin(a) * 4.15, 0.22, 12,
      i % 2 ? K.pinkLt : K.cyanGlow, M.glowBulb);
  }
  // 沿墙白色踢脚发光线（贴墙脚，补一层亮边）
  for (const zz of [[0.16, 0.28], [25.7, 25.82]]) {
    QXZ(b, -19.05, 19.05, zz[0], zz[1], 0.06, mixc(K.cyan, K.white, 0.55), M.glowPanel);
  }
}

// ============================================================ 04-12 左侧：12 m 铬吧台 + 玻璃层架 + 发光玻璃瓶
function bottle(b, x, y, z, h, rad, col) {
  const body = mixc(col, K.cobaltDk, 0.38);
  // 瓶身（发光玻璃）
  CY(b, x, y, z, 10, rad, rad, h * 0.62, body, [0.42, 0.9], { y0: 0 });
  // 肩 + 颈
  CY(b, x, y + h * 0.62, z, 10, rad, rad * 0.34, h * 0.2, body, [0.42, 0.9], { y0: 0 });
  CY(b, x, y + h * 0.82, z, 8, rad * 0.34, rad * 0.32, h * 0.16, mixc(col, K.chromeHi, 0.4), M.glassLt, { y0: 0 });
  // 铬瓶帽
  CY(b, x, y + h * 0.97, z, 8, rad * 0.4, rad * 0.36, h * 0.07, K.chrome, M.chrome, { y0: 0 });
  // 瓶内亮芯
  SP(b, x, y + h * 0.32, z, rad * 0.42, mulc(col, 1.15), M.glowBulb, { rings: 3, seg: 6, jitter: 0.02 });
  // 标签环
  TR(b, x, y + h * 0.46, z, rad * 0.99, 0.035, 10, 3, K.chromeHi, M.chrome, 'y');
}

function buildBar(b) {
  const z0 = 6.6, z1 = 18.6, cz = (z0 + z1) / 2, len = z1 - z0; // 12 m
  const bx = -17.0;      // 吧台体中心 x
  const bxF = bx + 1.1;  // 前脸 x
  const bxB = bx - 1.1;  // 后脸 x

  item(); // 04 吧台主体（白色烤漆 + 铬踢脚 + 竖向铬肋 + 磨砂玻璃嵌板）
  BX(b, bx, 1.6, cz, 2.2, 3.1, len, mixc(K.cobaltDeep, K.cobalt, 0.45), M.satin, { topCol: K.cobalt });
  // 台身中段一条银色腰线
  BX(b, bx + 1.09, 2.05, cz, 0.08, 0.14, len - 0.1, K.chromeHi, M.chrome);
  BX(b, bx, 0.13, cz, 2.05, 0.26, len - 0.1, K.chrome, M.chrome);
  for (let i = 0; i <= 8; i++) {
    BX(b, bxF - 0.02, 1.62, z0 + 0.25 + i * (len - 0.5) / 8, 0.14, 2.95, 0.16, K.chrome, M.chrome);
  }
  for (let i = 0; i < 8; i++) {
    BX(b, bxF - 0.02, 1.95, z0 + 0.3 + (i + 0.5) * (len - 0.6) / 8, 0.07, 1.95, (len - 0.9) / 8 - 0.12,
      mixc(K.cobalt, K.blue, 0.35), [0.16, 0.9]);
    BX(b, bxF - 0.01, 2.86, z0 + 0.3 + (i + 0.5) * (len - 0.6) / 8, 0.05, 0.06, (len - 0.9) / 8 - 0.16,
      mulc(K.cyanGlow, 1.0), M.glowEdge);
  }
  // 台面下沿发光条（暖白偏青）
  BX(b, bx + 0.06, 3.12, cz, 2.0, 0.09, len - 0.2, mulc(K.cyanGlow, 0.98), M.glowEdge);

  item(); // 05 铬台面 + 前缘斜切
  BX(b, bx - 0.06, 3.29, cz, 2.78, 0.28, len + 0.35, K.chromeDk, M.chrome, { topCol: K.chrome });
  BX(b, bxF + 0.32, 3.22, cz, 0.16, 0.14, len + 0.35, K.chromeHi, M.chrome);
  // 台面上一条青蓝发光嵌线
  BX(b, bx - 0.2, 3.435, cz, 0.08, 0.02, len + 0.1, mulc(K.cyanGlow, 1.1), M.glowBulb);

  item(); // 06 吧台黄铜-铬脚杆
  BAR(b, [bxF + 0.42, 0.55, z0 + 0.5], [bxF + 0.42, 0.55, z1 - 0.5], 0.13, 0.13, K.chromeHi, M.chrome);
  for (const zz of [z0 + 1.0, cz, z1 - 1.0]) {
    BAR(b, [bxF + 0.05, 0.5, zz], [bxF + 0.42, 0.55, zz], 0.1, 0.1, K.chromeHi, M.chrome);
  }

  item(); // 07 吧台背架（铬立柱 + 双色背光板）
  for (const zz of [z0 + 0.25, z1 - 0.25]) {
    BX(b, -18.34, 6.05, zz, 0.2, 5.3, 0.2, K.chrome, M.chrome);
  }
  // 背光板：下段青、上段虹彩粉（两片 quad，+X 朝向）
  const barPanelM = [0.24, 0.55];
  b.quad([-18.44, 3.5, z1 - 0.4], [-18.44, 3.5, z0 + 0.4], [-18.44, 6.1, z0 + 0.4], [-18.44, 6.1, z1 - 0.4],
    mixc(K.cyan, K.cobalt, 0.5), barPanelM, [1, 0, 0]);
  b.quad([-18.44, 6.1, z1 - 0.4], [-18.44, 6.1, z0 + 0.4], [-18.44, 8.7, z0 + 0.4], [-18.44, 8.7, z1 - 0.4],
    mixc(K.pink, K.iris, 0.3), barPanelM, [1, 0, 0]);
  // 背架横梁
  for (const yy of [3.5, 6.1, 8.7]) {
    BX(b, -18.36, yy, cz, 0.16, 0.14, len - 0.5, K.chrome, M.chrome);
  }

  item(); // 08 玻璃层架 3 层
  for (const yy of [4.85, 6.3, 7.75]) {
    BX(b, -17.82, yy, cz, 1.05, 0.09, len - 0.55, K.tealGlass, M.glassLt, { topCol: K.frost });
    BX(b, -17.28, yy + 0.03, cz, 0.07, 0.15, len - 0.55, K.chrome, M.chrome);
  }

  item(); // 09 玻璃瓶 · 下层 4 只
  item(); // 10 玻璃瓶 · 中层 4 只
  item(); // 11 玻璃瓶 · 上层 4 只
  const bottleCols = [K.cyanGlow, K.tealGlass, K.pinkLt, K.iris, K.cyan, K.mint, K.pink, K.blueLt];
  let bi = 0;
  for (const yy of [4.94, 6.39, 7.84]) {
    for (let i = 0; i < 4; i++) {
      const zz = z0 + 1.35 + i * (len - 2.7) / 3.4;
      const hh = 1.05 + ((i + bi) % 3) * 0.16;
      bottle(b, -17.86, yy, zz, hh, 0.24 - ((i + bi) % 2) * 0.03, bottleCols[(i + bi * 2) % bottleCols.length]);
    }
    bi++;
  }
  // 两只吧台上的玻璃醒酒器
  item(); // 12 醒酒器 + 玻璃杯 3 只
  for (const zz of [14.2, 15.6]) {
    LT(b, -17.2, 3.44, zz, [[0.05, 0], [0.42, 0.05], [0.5, 0.5], [0.32, 0.85], [0.16, 0.95], [0.18, 1.15], [0.12, 1.35]],
      14, K.tealGlass, M.glassLt);
    DS(b, -17.2, 3.6, zz, 0.36, 14, mixc(K.cyan, K.tealGlass, 0.4), M.glassGlow);
  }
  for (let i = 0; i < 3; i++) {
    const gx = -16.4, gz = 13.4 + i * 0.62;
    LT(b, gx, 3.44, gz, [[0.04, 0], [0.26, 0], [0.28, 0.5], [0.24, 0.62], [0.24, 0.72]], 10, K.tealGlass, M.glassLt);
    DS(b, gx, 3.5, gz, 0.19, 10, mixc(K.cyan, K.white, 0.4), M.glassGlow);
  }

  item(); // 13 甜点柜（玻璃罩 + 钴蓝甜点塔）
  BX(b, -16.9, 3.5, 8.1, 1.2, 0.12, 1.5, K.chrome, M.chrome);
  atY(b, -16.9, 3.56, 8.1, 0.12, () => {
    BX(b, 0, 0.62, 0, 1.15, 1.22, 1.4, K.tealGlass, M.glassLt);
    BX(b, 0, 1.26, 0, 1.2, 0.08, 1.45, K.chrome, M.chrome);
    // 里面两层甜点
    DS(b, 0, 0.18, 0, 0.45, 14, K.chromeHi, M.chrome);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      CY(b, Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3, 8, 0.13, 0.11, 0.18,
        pickc([K.cake, K.pinkLt, K.iris]), M.food, { y0: 0 });
    }
    DS(b, 0, 0.66, 0, 0.35, 12, K.chromeHi, M.chrome);
    CY(b, 0, 0.68, 0, 12, 0.3, 0.26, 0.3, K.cake, M.cakeMat);
    CY(b, 0, 0.98, 0, 10, 0.26, 0.22, 0.2, mixc(K.cake, K.white, 0.35), M.cakeMat);
    SP(b, 0, 1.2, 0, 0.12, K.pinkLt, M.glowBulb, { rings: 3, seg: 6, jitter: 0.02 });
  });

  item(); // 14 吧台花束（蓝白）
  bouquet(b, -17.25, 3.44, 16.9, 0.85, R.seed + 31);
}

// ============================================================ 15-17 吧台凳
function barStool(b, x, z) {
  DS(b, x, 0.04, z, 0.8, 22, K.chrome, M.chrome);
  TR(b, x, 0.16, z, 0.74, 0.09, 20, 4, K.chromeHi, M.chrome, 'y');
  CY(b, x, 0.05, z, 10, 0.11, 0.11, 2.0, K.chrome, M.chrome, { y0: 0 });
  // 亚克力座面
  CY(b, x, 2.06, z, 20, 0.78, 0.7, 0.22, mixc(K.tealGlass, K.cyan, 0.25), M.acrylic, { y0: 0 });
  TR(b, x, 2.06, z, 0.72, 0.05, 18, 4, K.cyanGlow, M.glowEdge, 'y');
  // 小靠背（背对吧台）
  atX(b, x + 0.68, 2.55, z, -0.16, () => {
    BX(b, 0, 0, 0, 0.14, 0.95, 1.15, K.tealGlass, M.acrylic);
    BX(b, 0.02, 0.5, 0, 0.16, 0.06, 1.0, K.cyanGlow, M.glowEdge);
  });
}

// ============================================================ 18-27 中央玻璃圆桌 + 亚克力椅 + 桌面陈设
function acrylicChair(b, x, z, ry) {
  atY(b, x, 0, z, ry, () => {
    for (const [lx, lz] of [[-0.74, -0.66], [0.74, -0.66], [-0.74, 0.66], [0.74, 0.66]]) {
      CY(b, lx, 0, lz, 8, 0.075, 0.06, 1.42, K.chrome, M.chrome, { y0: 0 });
    }
    BX(b, 0, 1.42, 0, 1.82, 0.12, 1.7, K.chrome, M.chrome);
    BX(b, 0, 1.52, 0, 1.7, 0.19, 1.58, mixc(K.tealGlass, K.cyan, 0.3), M.acrylic, { topCol: K.frost });
    BX(b, 0, 1.42, 0.8, 1.72, 0.09, 0.1, mulc(K.cyanGlow, 0.9), M.glowEdge);
    BX(b, 0, 1.6, 0, 1.5, 0.04, 1.4, mixc(K.cyan, K.white, 0.55), M.glowPanel);
    // 靠背（向 -z 倾斜）
    atX(b, 0, 1.72, -0.72, -0.15, () => {
      BX(b, 0, 0.82, 0, 1.68, 1.62, 0.17, mixc(K.tealGlass, K.cyan, 0.3), M.acrylic);
      BX(b, 0, 0.06, 0, 1.72, 0.07, 0.19, mulc(K.cyanGlow, 0.95), M.glowEdge);
      BX(b, 0, 1.66, 0, 1.5, 0.07, 0.15, K.cyanGlow, M.glowEdge);
      BX(b, 0, 0.9, 0.02, 1.3, 0.5, 0.05, mixc(K.pink, K.tealGlass, 0.6), M.glowPanel);
    });
    // 扶手
    for (const s of [-1, 1]) {
      BAR(b, [s * 0.82, 1.86, -0.55], [s * 0.82, 1.9, 0.62], 0.1, 0.09, K.chrome, M.chrome);
      CY(b, s * 0.82, 1.42, 0.62, 8, 0.07, 0.07, 0.48, K.chrome, M.chrome, { y0: 0 });
    }
  });
}

function buildTable(b) {
  const cx = 3.2, cz = 17.4, topY = 2.3;

  item(); // 18 玻璃圆桌（铬环底座 + 薄玻璃面）
  DS(b, cx, 0.05, cz, 1.85, 32, K.chrome, M.chrome);
  TR(b, cx, 0.18, cz, 1.6, 0.15, 26, 5, K.chrome, M.chrome, 'y');
  TR(b, cx, 0.34, cz, 1.42, 0.09, 24, 4, K.chromeHi, M.chrome, 'y');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.5;
    BAR(b, [cx + Math.cos(a) * 1.35, 0.38, cz + Math.sin(a) * 1.35],
      [cx + Math.cos(a) * 0.95, 2.16, cz + Math.sin(a) * 0.95], 0.16, 0.16, K.chrome, M.chrome);
  }
  TR(b, cx, 2.2, cz, 2.02, 0.11, 34, 4, K.chrome, M.chrome, 'y');
  CY(b, cx, topY, cz, 40, 2.14, 2.14, 0.16, mixc(K.tealGlass, K.blueLt, 0.62), M.glass, { y0: 0 });
  TR(b, cx, topY + 0.1, cz, 2.1, 0.05, 34, 3, K.chromeHi, M.chrome, 'y');
  TR(b, cx, 2.14, cz, 1.86, 0.045, 26, 3, K.cyanGlow, M.glowEdge, 'y');

  item(); // 19 透明亚克力椅 A
  acrylicChair(b, cx - 3.9, cz - 1.0, Math.PI / 2);
  item(); // 20 透明亚克力椅 B
  acrylicChair(b, cx + 4.0, cz + 1.6, -Math.PI / 2 + 0.08);

  item(); // 21 桌面月球迷光小球（铬座）
  at(b, cx - 1.25, topY + 0.16, cz - 0.95, () => {
    TR(b, 0, 0.02, 0, 0.62, 0.09, 18, 4, K.chrome, M.chrome, 'y');
    CY(b, 0, 0.06, 0, 16, 0.5, 0.46, 0.14, K.chrome, M.chrome, { y0: 0 });
    EL(b, 0, 0.62, 0, 0.56, 0.56, 0.56, 16, 10, K.ice, M.moon);
    TR(b, 0, 1.18, 0, 0.3, 0.05, 14, 3, K.chromeHi, M.chrome, 'y');
  });

  item(); // 22 全息方块（玻璃立方 + 青/粉读数面板）
  atY(b, cx + 1.55, topY + 0.16, cz - 0.55, 0.26, () => {
    const s = 0.62;
    // 玻璃立方六面
    BX(b, 0, s, 0, s * 2, s * 2, s * 2, K.tealGlass, M.glassLt);
    // 铬棱框
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) BX(b, sx * s, s, sz * s, 0.06, s * 2, 0.06, K.chromeHi, M.chrome);
    for (const sy of [0, s * 2]) for (const sz of [-1, 1]) BX(b, 0, sy, sz * s, s * 2, 0.05, 0.06, K.chrome, M.chrome);
    for (const sy of [0, s * 2]) for (const sx of [-1, 1]) BX(b, sx * s, sy, 0, 0.06, 0.05, s * 2, K.chrome, M.chrome);
    // 内部 3 块自发光读数板
    const holoM = [0.34, 0.55];
    atX(b, 0, s, 0, 0.3, () => BX(b, 0, 0, 0, s * 1.35, s * 0.5, 0.04, mixc(K.cyanGlow, K.cyan, 0.35), holoM));
    atX(b, 0, s, 0, -0.35, () => BX(b, 0, 0.28, 0, s * 1.1, s * 0.3, 0.04, mixc(K.pink, K.iris, 0.3), holoM));
    atY(b, 0, s, 0, 0.7, () => BX(b, 0, -0.18, 0, s * 1.2, s * 0.26, 0.04, mixc(K.cyanGlow, K.cyan, 0.5), holoM));
    // 一粒悬浮的读数核
    SP(b, 0, s + 0.1, 0, 0.1, mixc(K.pinkLt, K.pink, 0.4), [0.5, 0.3], { rings: 3, seg: 6, jitter: 0.02 });
  });

  item(); // 23 玻璃蛋糕罩 + 钴蓝蛋糕
  at(b, cx + 1.15, topY + 0.16, cz + 1.25, () => {
    DS(b, 0, 0.02, 0, 0.78, 24, mixc(K.chromeHi, K.cyan, 0.18), M.chrome);
    TR(b, 0, 0.06, 0, 0.76, 0.05, 22, 3, K.chrome, M.chrome, 'y');
    CY(b, 0, 0.08, 0, 18, 0.6, 0.6, 0.16, mixc(K.white, K.tealGlass, 0.25), M.porcelain);
    CY(b, 0, 0.24, 0, 18, 0.52, 0.52, 0.5, K.cake, M.cakeMat);
    CY(b, 0, 0.7, 0, 18, 0.54, 0.44, 0.16, mixc(K.white, K.cake, 0.3), M.cakeMat);
    // 奶油裱花 8 朵 + 蓝莓
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      SP(b, Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42, 0.11, K.white, M.food, { rings: 3, seg: 6, jitter: 0.15 });
    }
    SP(b, 0, 0.95, 0, 0.1, mixc(K.iris, K.cake, 0.5), M.food, { rings: 3, seg: 6, jitter: 0.1 });
    // 玻璃罩（半球 + 顶钮，低发光薄壳）
    EL(b, 0, 0.14, 0, 0.82, 1.05, 0.82, 18, 8, mixc(K.tealGlass, K.pale, 0.4), [0.09, 0.92], { v0: 0.5, v1: 1 });
    SP(b, 0, 1.22, 0, 0.12, K.chromeHi, M.chrome, { rings: 3, seg: 6, jitter: 0.02 });
  });

  item(); // 24 马卡龙 5 个
  const macCols = [K.pinkLt, K.cyanGlow, mixc(K.iris, K.white, 0.3), K.mint, mixc(K.blueLt, K.white, 0.4)];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.6;
    const mx = cx - 0.15 + Math.cos(a) * 0.72, mz = cz + 1.55 + Math.sin(a) * 0.6;
    CY(b, mx, topY + 0.18, mz, 12, 0.24, 0.26, 0.13, macCols[i], M.food, { y0: 0 });
    CY(b, mx, topY + 0.31, mz, 12, 0.26, 0.24, 0.13, macCols[i], M.food, { y0: 0 });
    CY(b, mx, topY + 0.44, mz, 10, 0.2, 0.2, 0.03, mulc(macCols[i], 1.12), M.food, { y0: 0 });
  }

  item(); // 25 蓝茶杯 + 茶碟 ×2
  for (const [tx, tz] of [[cx - 1.55, cz + 1.35], [cx - 0.35, cz + 1.75]]) {
    DS(b, tx, topY + 0.18, tz, 0.34, 18, K.white, M.porcelain);
    TR(b, tx, topY + 0.2, tz, 0.3, 0.03, 16, 3, K.cobalt, M.glowPanel, 'y');
    LT(b, tx, topY + 0.2, tz, [[0.04, 0], [0.16, 0], [0.24, 0.12], [0.26, 0.3], [0.23, 0.34]], 14, K.white, M.porcelain);
    TR(b, tx, topY + 0.24, tz, 0.24, 0.03, 14, 3, K.cobalt, M.glowPanel, 'y');
    // 茶汤
    DS(b, tx, topY + 0.42, tz, 0.21, 14, mixc(K.cyan, K.amber, 0.55), M.glassGlow);
    // 杯耳
    TR(b, tx + 0.27, topY + 0.44, tz, 0.1, 0.03, 12, 3, K.white, M.porcelain, 'z');
  }

  item(); // 26 桌面白瓷小壶 + 一枝蓝花
  LT(b, cx + 0.2, topY + 0.16, cz - 1.5, [[0.05, 0], [0.3, 0], [0.34, 0.24], [0.26, 0.44], [0.14, 0.5]], 12, K.white, M.porcelain);
  BAR(b, [cx - 0.08, topY + 0.5, cz - 1.5], [cx - 0.42, topY + 0.86, cz - 1.5], 0.1, 0.1, K.white, M.porcelain);
  bouquetSmall(b, cx + 1.0, topY + 0.16, cz - 1.6, 0.5, R.seed + 41);

  item(); // 27 桌边铬边几（书 + 小瓶）
  at(b, cx + 3.35, 0, cz - 2.6, () => {
    DS(b, 0, 0.05, 0, 0.85, 22, K.chrome, M.chrome);
    CY(b, 0, 0.08, 0, 10, 0.09, 0.09, 1.5, K.chrome, M.chrome, { y0: 0 });
    CY(b, 0, 1.5, 0, 24, 0.72, 0.72, 0.12, K.tealGlass, M.glass, { y0: 0 });
    TR(b, 0, 1.66, 0, 0.7, 0.05, 20, 3, K.chromeHi, M.chrome, 'y');
    for (let k = 0; k < 3; k++) {
      atY(b, 0, 1.64 + k * 0.19, 0, rr(-0.2, 0.2), () =>
        BX(b, 0, 0, 0, 0.7, 0.18, 1.05, pickc([K.cobalt, K.ice, K.pinkLt]), M.satin));
    }
    LT(b, 0.28, 1.64, 0.42, [[0.05, 0], [0.18, 0.02], [0.16, 0.5], [0.1, 0.6]], 12, K.tealGlass, M.glassLt);
  });
}

// ============================================================ 28-30 月球迷光灯（大 / 小）
function moonLamp(b, x, z, rad, seed) {
  const yc = 0.62 + rad;
  DS(b, x, 0.04, z, rad + 0.62, 30, K.chrome, M.chrome);
  TR(b, x, 0.2, z, rad + 0.45, 0.16, 28, 5, K.chrome, M.chrome, 'y');
  CY(b, x, 0.24, z, 26, rad + 0.16, rad + 0.16, 0.3, K.chrome, M.chrome, { y0: 0 });
  TR(b, x, 0.56, z, rad + 0.2, 0.11, 26, 4, K.chromeHi, M.chrome, 'y');
  // 四根铬弧臂
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const ang = t * 1.15;
      pts.push([x + Math.cos(a) * (rad + 0.2) * Math.cos(ang) * (1 - 0.62 * t),
        yc + rad * 0.86 * Math.sin(ang) + 0.02, z + Math.sin(a) * (rad + 0.2) * Math.cos(ang) * (1 - 0.62 * t)]);
    }
    TUB(b, pts, 0.075, 5, K.chrome, M.chrome);
  }
  // 半透明白球（Round 18：月光球在 view25 近景里很大，自发光 0.27 → 0.15）
  EL(b, x, yc, z, rad, rad, rad, 20, 13, mulc(mixc(K.ice, K.blueLt, 0.24), 0.88), [0.15, 0.26], { colFn: null });
  // 月面斑块（朝向室内的半面，确定性摆位）
  const craters = [[-0.5, 0.25, -0.82, 0.34], [0.42, 0.5, -0.75, 0.26], [0.12, -0.42, -0.9, 0.3],
    [-0.72, -0.16, -0.66, 0.22], [0.62, -0.2, -0.75, 0.2], [-0.2, 0.72, -0.66, 0.18], [0.35, 0.05, -0.94, 0.24]];
  for (let ci = 0; ci < craters.length; ci++) {
    const [dx, dy, dz, cr] = craters[ci];
    const dl = Math.hypot(dx, dy, dz) || 1;
    EL(b, x + (dx / dl) * rad * 0.95, yc + (dy / dl) * rad * 0.95, z + (dz / dl) * rad * 0.95,
      cr * rad, cr * rad * 0.42, cr * rad, 9, 4, mixc(K.blueLt, K.chrome, 0.3), [0.15, 0.25]);
  }
  // 球底一圈冷光弧，让球面读得出体积
  TR(b, x, yc - rad * 0.94, z, rad * 0.5, 0.06, 20, 3, mulc(K.cyanGlow, 0.95), M.glowEdge, 'y');
  // 球上一条虹彩环（赤道细环）
  TR(b, x, yc, z, rad * 0.99, 0.045, 26, 3, mixc(K.cyanGlow, K.pink, 0.35), M.glowEdge, 'y');
  void seed;
}

function buildMoonLamps(b) {
  item(); // 28 大月球迷光灯（窗边地面）
  moonLamp(b, -1.6, 21.3, 1.4, R.seed + 51);
  item(); // 29 小月球迷光灯（桌旁铬柱上）
  at(b, 8.6, 0, 19.2, () => {
    DS(b, 0, 0.05, 0, 0.95, 22, K.chrome, M.chrome);
    CY(b, 0, 0.08, 0, 12, 0.11, 0.1, 1.5, K.chrome, M.chrome, { y0: 0 });
    TR(b, 0, 1.56, 0, 0.7, 0.1, 20, 4, K.chrome, M.chrome, 'y');
    EL(b, 0, 1.56 + 0.66, 0, 0.66, 0.66, 0.66, 16, 10, mulc(mixc(K.ice, K.blueLt, 0.24), 0.88), [0.15, 0.26]);
    TR(b, 0, 1.56 + 0.66, 0, 0.65, 0.04, 20, 3, mixc(K.pink, K.cyanGlow, 0.5), M.glowEdge, 'y');
  });
  item(); // 30 躺椅旁读月光小灯（落地铬灯）
  at(b, -15.2, 0, 21.4, () => {
    DS(b, 0, 0.05, 0, 0.7, 20, K.chrome, M.chrome);
    CY(b, 0, 0.08, 0, 10, 0.08, 0.08, 4.4, K.chrome, M.chrome, { y0: 0 });
    BAR(b, [0, 4.4, 0], [1.0, 4.3, 0.2], 0.14, 0.14, K.chrome, M.chrome);
    atY(b, 1.0, 4.1, 0.2, 0.4, () => {
      LT(b, 0, 0, 0, [[0.02, 0], [0.55, 0.05], [0.6, 0.5], [0.3, 0.9], [0.12, 1.0]], 14, K.white, M.porcelain);
      EL(b, 0, 0.35, 0, 0.34, 0.4, 0.34, 12, 8, mulc(K.ice, 0.94), [0.18, 0.26]);
    });
  });
}

// ============================================================ 31-41 棱镜玻璃立片
function prismFin(b, x, z, w, h, ry, mode) {
  atY(b, x, 0, z, ry, () => {
    if (mode === 'x') {
      // 面朝 ±X（贴侧墙）
      BX(b, 0, h / 2 + 0.3, 0, 0.14, h, w, K.tealGlass, M.glassLt);
      BX(b, 0, 0.18, 0, 0.5, 0.36, w + 0.24, K.chrome, M.chrome);
      BX(b, 0, h / 2 + 0.3, -w / 2 + 0.04, 0.16, h, 0.07, K.cyanGlow, M.glowEdge);
      BX(b, 0, h / 2 + 0.3, w / 2 - 0.04, 0.16, h, 0.07, K.pink, M.glowEdge);
      BX(b, 0, h + 0.3, 0, 0.16, 0.07, w, K.chromeHi, M.chrome);
    } else {
      // 面朝 ±Z（窗边）
      BX(b, 0, h / 2 + 0.3, 0, w, h, 0.14, K.tealGlass, M.glassLt);
      BX(b, 0, 0.18, 0, w + 0.24, 0.36, 0.5, K.chrome, M.chrome);
      BX(b, -w / 2 + 0.04, h / 2 + 0.3, 0, 0.07, h, 0.16, K.cyanGlow, M.glowEdge);
      BX(b, w / 2 - 0.04, h / 2 + 0.3, 0, 0.07, h, 0.16, K.pink, M.glowEdge);
      BX(b, 0, h + 0.3, 0, w, 0.07, 0.16, K.chromeHi, M.chrome);
    }
  });
}

function buildFins(b) {
  item(); // 31 右墙棱镜玻璃立片 3 片
  prismFin(b, 18.15, 5.2, 1.75, 4.4, 0.12, 'x');
  prismFin(b, 18.15, 8.0, 1.75, 5.2, -0.1, 'x');
  prismFin(b, 18.15, 11.3, 1.75, 4.6, 0.16, 'x');
  item(); // 32 右墙棱镜玻璃立片 3 片
  prismFin(b, 18.15, 13.9, 1.75, 5.8, -0.14, 'x');
  prismFin(b, 18.15, 17.0, 1.75, 4.3, 0.1, 'x');
  prismFin(b, 18.15, 19.4, 1.75, 6.2, -0.08, 'x');
  item(); // 33 窗边棱镜玻璃立片 2 片
  prismFin(b, 14.6, 23.4, 1.65, 5.0, 0.1, 'z');
  prismFin(b, 16.9, 21.4, 1.7, 6.6, -0.12, 'z');
  item(); // 34 窗左棱镜玻璃立片 3 片
  prismFin(b, -16.6, 22.6, 1.75, 5.4, 0.14, 'z');
  prismFin(b, -14.0, 23.9, 1.6, 6.4, -0.16, 'z');
  prismFin(b, -11.5, 24.1, 1.5, 5.6, 0.08, 'z');
  item(); // 35 门侧棱镜玻璃立片 2 片
  prismFin(b, -18.1, 3.9, 1.6, 5.2, 0.06, 'x');
  prismFin(b, 18.2, 2.4, 1.6, 4.5, -0.06, 'x');
}

// ============================================================ 42-43 白弧形躺椅
function lounger(b, x, z, ry) {
  // Round 18：两张白躺椅在 view25 的近景里占很大画幅，只压这两把的白色（view24 里它们远且小）
  const LW = mulc(K.white, 0.76), LI = mulc(K.ice, 0.76), LP = mulc(K.pale, 0.80);
  atY(b, x, 0, z, ry, () => {
    for (const s of [-1, 1]) {
      BAR(b, [-2.1, 0.2, s * 0.82], [2.1, 0.2, s * 0.82], 0.13, 0.1, K.chrome, M.chrome);
    }
    for (const lx of [-1.7, 1.7]) BX(b, lx, 0.12, 0, 0.2, 0.26, 1.9, K.chrome, M.chrome);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const lx = -2.15 + 4.3 * t;
      const rise = Math.max(0, (t - 0.52) / 0.48);
      const yy = 1.02 + 1.95 * Math.pow(rise, 1.7);
      const slope = rise > 0 ? Math.atan2(1.95 * 1.7 * Math.pow(rise, 0.7) / 0.48, 4.3) : 0;
      atZ(b, lx, yy, 0, slope, () => {
        BX(b, 0, 0, 0, 0.42, 0.3, 1.9, LI, M.plush, { topCol: LW });
      });
    }
    // 座面下的白色壳体
    BX(b, -0.2, 0.72, 0, 4.0, 0.3, 1.78, LW, M.satin);
    // 头端靠枕 2 只
    atZ(b, 1.5, 2.2, 0, 0.75, () => {
      atY(b, 0, 0, 0, 0.1, () => BX(b, 0, 0, 0, 1.1, 0.42, 1.5, LW, M.plush, { topCol: LI }));
      atY(b, -0.1, 0.42, 0.1, -0.12, () => BX(b, 0, 0, 0, 0.85, 0.3, 1.1, LP, M.plush));
    });
    // 侧面一条青色发光嵌条
    BX(b, -0.2, 0.9, 0.9, 3.8, 0.05, 0.05, K.cyanGlow, M.glowEdge);
    BX(b, -0.2, 0.9, -0.9, 3.8, 0.05, 0.05, K.cyanGlow, M.glowEdge);
  });
}

// ============================================================ 44-49 窗边：白色长坐台 / 坐垫 / 悬挂棱镜串
function buildWindowSide(b) {
  item(); // 44 窗边白色长坐台（右半）
  BX(b, 11.2, 0.42, 24.3, 11.4, 0.84, 1.7, mixc(K.ice, K.floorW, 0.5), M.satin, { topCol: K.floorW });
  BX(b, 11.2, 0.06, 24.3, 11.6, 0.12, 1.85, K.chrome, M.chrome);
  for (let i = 0; i < 5; i++) {
    BX(b, 6.2 + i * 2.5, 0.9, 24.3, 0.1, 0.12, 1.5, K.chrome, M.chrome);
  }
  item(); // 45 坐台上的靠垫 3 只 + 毯子
  for (let i = 0; i < 3; i++) {
    atY(b, 7.4 + i * 2.9, 1.1, 24.2, rr(-0.2, 0.2), () =>
      atX(b, 0, 0, 0, 0.08, () => BX(b, 0, 0, 0, 1.5, 0.7, 0.85, pickc([K.blue, K.pinkLt, K.white]), M.plush, { topCol: K.ice })));
  }
  BX(b, 15.4, 0.98, 23.7, 2.0, 0.14, 1.2, mixc(K.pale, K.white, 0.4), M.wool);

  item(); // 46 窗边地面坐垫 2 只
  for (const [px, pz] of [[-2.9, 23.5], [0.6, 23.9]]) {
    CY(b, px, 0.06, pz, 20, 1.15, 1.05, 0.5, K.white, M.plush, { y0: 0 });
    SP(b, px, 0.58, pz, 0.2, mixc(K.cyan, K.white, 0.5), M.glowPanel, { rings: 3, seg: 8, jitter: 0.03 });
    TR(b, px, 0.34, pz, 1.1, 0.05, 18, 3, mixc(K.pale, K.cyan, 0.3), M.glowPanel, 'y');
  }

  item(); // 47 窗台玻璃花瓶 + 蓝花 ×3
  for (const [vx, s] of [[-13.4, 1.0], [-11.6, 0.8], [12.8, 0.9]]) {
    bouquetSmall(b, vx, 1.5, 25.1, s, R.seed + 61 + Math.round(vx));
  }

  item(); // 48 窗边悬挂棱镜串 ×2
  for (const [hx, col] of [[-10.6, K.cyanGlow], [10.4, K.pink]]) {
    BAR(b, [hx, 13.6, 25.5], [hx, 4.2, 25.5], 0.05, 0.05, K.chromeHi, M.chrome);
    for (let i = 0; i < 7; i++) {
      const yy = 12.8 - i * 1.28;
      SP(b, hx, yy, 25.5, 0.16 + (i % 2) * 0.05, i % 3 === 1 ? K.white : col, M.glowBulb,
        { rings: 3, seg: 5, jitter: 0.05 });
    }
  }
  item(); // 49 窗边立式棱镜落地摆饰（一束玻璃片）
  atY(b, 4.9, 0, 24.6, 0.3, () => {
    DS(b, 0, 0.06, 0, 0.9, 20, K.chrome, M.chrome);
    for (let i = 0; i < 5; i++) {
      atY(b, 0, 0.1, 0, (i / 5) * TAU, () =>
        atZ(b, 0, 1.1, 0, (i - 2) * 0.14, () => BX(b, 0, 1.0, 0, 0.9, 2.0, 0.1, K.tealGlass, M.glassLt)));
    }
    TR(b, 0, 0.16, 0, 0.88, 0.06, 18, 3, K.cyanGlow, M.glowEdge, 'y');
  });
}

// ============================================================ 50-56 门墙：发光玻璃艺术板 / 门厅 / 发光门柱
function buildDoorWall(b, ctx) { void ctx;
  // Round 18：门墙两块发光玻璃艺术板是 view25（回望）正对的大亮面，
  // 只压这两块的 albedo/emissive（背板冰白 → 灰蓝，渐变面 0.28 自发光 → 0.10），
  // view24 背对门墙，实测基本不动。
  const artBack = mulc(K.ice, 0.30);
  const artGlow = [0.03, 0.45];
  item(); // 50 门左发光玻璃艺术板（青→虹彩渐变，铬框）
  QXY(b, -16.8, -9.6, 2.6, 11.2, 0.12, artBack, M.matte, 1);
  gradPanelZ(b, -16.4, -10.0, 3.0, 10.8, 0.15, mulc(K.tealGlass, 0.72), mulc(K.pinkLt, 0.72), artGlow);
  BX(b, -13.2, 11.35, 0.16, 7.4, 0.22, 0.24, K.chrome, M.chrome);
  BX(b, -13.2, 2.45, 0.16, 7.4, 0.22, 0.24, K.chrome, M.chrome);
  for (const xx of [-16.6, -9.8]) BX(b, xx, 6.9, 0.16, 0.22, 8.9, 0.24, K.chrome, M.chrome);
  for (let i = 0; i < 3; i++) {
    BX(b, -13.2, 4.6 + i * 2.4, 0.2, 6.3, 0.08, 0.1, K.chromeHi, M.chrome);
  }
  item(); // 51 门右发光玻璃艺术板（粉→青渐变）
  QXY(b, 9.6, 16.8, 2.6, 11.2, 0.12, artBack, M.matte, 1);
  gradPanelZ(b, 10.0, 16.4, 3.0, 10.8, 0.15, mulc(K.pinkLt, 0.72), mulc(K.tealGlass, 0.72), artGlow);
  BX(b, 13.2, 11.35, 0.16, 7.4, 0.22, 0.24, K.chrome, M.chrome);
  BX(b, 13.2, 2.45, 0.16, 7.4, 0.22, 0.24, K.chrome, M.chrome);
  for (const xx of [9.8, 16.6]) BX(b, xx, 6.9, 0.16, 0.22, 8.9, 0.24, K.chrome, M.chrome);
  for (let i = 0; i < 3; i++) {
    BX(b, 13.2, 4.6 + i * 2.4, 0.2, 6.3, 0.08, 0.1, K.chromeHi, M.chrome);
  }

  item(); // 52 门厅铬边几（玻璃台面）
  atY(b, -13.2, 0, 1.5, 0.06, () => {
    BX(b, 0, 2.0, 0, 4.4, 0.16, 1.7, K.tealGlass, M.glass);
    BX(b, 0, 2.14, 0, 4.5, 0.07, 1.8, K.chromeHi, M.chrome);
    for (const sx of [-2.0, 2.0]) for (const sz of [-0.7, 0.7]) {
      CY(b, sx, 0, sz, 8, 0.09, 0.08, 2.0, K.chrome, M.chrome, { y0: 0 });
    }
    BX(b, 0, 0.16, 0, 4.1, 0.14, 1.5, K.chrome, M.chrome);
    for (let k = 0; k < 3; k++) {
      atY(b, -1.2, 2.18 + k * 0.2, 0.1, rr(-0.2, 0.2), () =>
        BX(b, 0, 0, 0, 1.3, 0.19, 0.95, pickc([K.cobalt, K.ice, K.pinkLt, K.blueLt]), M.satin));
    }
  });
  item(); // 53 门厅花束（蓝白，玻璃圆柱瓶）
  bouquet(b, 13.2, 2.18, 1.5, 0.95, R.seed + 71);
  item(); // 54 门厅右侧书堆 + 小瓶
  bookStack(b, 13.2, 2.2, 1.5, 1.0, R.seed + 72);

  item(); // 55 入口两侧发光门柱 ×2
  for (const s of [-1, 1]) {
    BX(b, s * 7.55, 3.6, 1.55, 0.62, 7.2, 0.62, mulc(K.ice, 0.70), M.matte);
    BX(b, s * 7.55, 3.6, 1.25, 0.24, 6.6, 0.1, mixc(K.cyanGlow, K.white, 0.25), [0.10, 0.40]);
    BX(b, s * 7.55, 7.25, 1.55, 0.8, 0.18, 0.8, K.chrome, M.chrome);
    BX(b, s * 7.55, 0.16, 1.55, 0.8, 0.32, 0.8, K.chrome, M.chrome);
    // 柱顶小光球
    SP(b, s * 7.55, 7.55, 1.55, 0.22, mulc(K.ice, 1.12), M.moonSoft, { rings: 4, seg: 7, jitter: 0.02 });
  }
  item(); // 56 门上拱形灯带 + 两侧竖光条（Round 18：view25 正对的门口亮环，自发光 0.40 → 0.16）
  const arcGlow = [0.09, 0.40];
  const arc = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI - (Math.PI * i) / 20;
    arc.push([Math.cos(a) * 7.05, 8.5 + Math.sin(a) * 7.05, 0.18]);
  }
  TUB(b, arc, 0.14, 5, mulc(K.cyanGlow, 0.92), arcGlow);
  for (const s of [-1, 1]) {
    BX(b, s * 7.05, 4.4, 0.18, 0.16, 8.2, 0.2, mulc(K.cyanGlow, 0.92), arcGlow);
  }
}

// ============================================================ 57-62 侧墙白烤漆嵌板 + 镜面
function buildWallPanels(b) {
  const panelIce = mulc(K.ice, 0.86);   // Round 18：侧墙烤漆嵌板略压（view24/25 共面，只压 14%）
  const side = (x, nx) => (z0, z1, y0, y1, glow) => {
    QYZ(b, y0, y1, z0, z1, x, panelIce, M.matte, nx);
    BX(b, x + nx * 0.07, (y0 + y1) / 2, z0, 0.13, y1 - y0, 0.13, K.chrome, M.chrome);
    BX(b, x + nx * 0.07, (y0 + y1) / 2, z1, 0.13, y1 - y0, 0.13, K.chrome, M.chrome);
    BX(b, x + nx * 0.07, y0, (z0 + z1) / 2, 0.13, 0.13, z1 - z0, K.chrome, M.chrome);
    BX(b, x + nx * 0.07, y1, (z0 + z1) / 2, 0.13, 0.13, z1 - z0, K.chrome, M.chrome);
    if (glow) {
      BX(b, x + nx * 0.05, y0 + (y1 - y0) * 0.7, (z0 + z1) / 2, 0.07, 0.1, (z1 - z0) * 0.62,
        mixc(K.cyanGlow, K.pinkLt, 0.3), M.glowEdge);
    }
  };
  const right = side(18.98, -1);
  const left = side(-18.98, 1);
  item(); // 57 右墙白烤漆嵌板 ×3
  right(4.2, 8.4, 3.2, 13.8, true);
  right(9.7, 13.8, 3.2, 13.8, false);
  right(15.3, 19.4, 3.2, 13.8, true);
  item(); // 58 右墙近窗嵌板 + 镜面
  right(21.0, 23.5, 3.2, 13.8, false);
  // 镜面竖条
  for (const [z0, z1] of [[9.9, 13.6], [15.5, 18.2]]) {
    QYZ(b, 4.4, 12.4, z0, z1, 18.94, mixc(K.chrome, K.ice, 0.35), M.mirror, -1);
  }
  item(); // 59 左墙白烤漆嵌板（吧台两侧）
  left(1.6, 5.6, 3.2, 13.8, true);
  left(19.2, 23.6, 3.2, 13.8, true);
  item(); // 60 左墙吧台上方发光横带
  QYZ(b, 9.0, 9.7, 6.9, 18.3, -18.9, mixc(K.tealGlass, K.cyan, 0.4), [0.16, 0.45], 1);
  BX(b, -18.85, 8.85, 12.6, 0.14, 0.16, 11.6, K.chrome, M.chrome);
  BX(b, -18.85, 9.85, 12.6, 0.14, 0.16, 11.6, K.chrome, M.chrome);
  item(); // 61 左墙壁灯 ×3（铬罩 + 冷光）
  for (const zz of [3.2, 12.6, 21.0]) {
    at(b, -18.7, 11.4, zz, () => {
      BX(b, 0, 0, 0, 0.5, 0.5, 0.5, K.chrome, M.chrome);
      CY(b, 0.3, 0, 0, 10, 0.36, 0.18, 0.9, K.ice, M.moonSoft, { y0: 0 });
      TR(b, 0.3, 0.9, 0, 0.2, 0.04, 10, 3, K.chromeHi, M.chrome, 'y');
    });
  }
  item(); // 62 右墙壁灯 ×2
  for (const zz of [7.0, 20.0]) {
    at(b, 18.7, 11.4, zz, () => {
      BX(b, 0, 0, 0, 0.5, 0.5, 0.5, K.chrome, M.chrome);
      CY(b, -0.3, 0, 0, 10, 0.36, 0.18, 0.9, K.ice, M.moonSoft, { y0: 0 });
      TR(b, -0.3, 0.9, 0, 0.2, 0.04, 10, 3, K.chromeHi, M.chrome, 'y');
    });
  }
}

// ============================================================ 63-68 顶棚：环形吊灯 / 灯带 / 悬挂棱镜
function ringLight(b, x, y, z, rad, seed) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    BAR(b, [x + Math.cos(a) * rad, y + 0.38, z + Math.sin(a) * rad], [x + Math.cos(a) * rad, H - 0.55, z + Math.sin(a) * rad],
      0.05, 0.05, K.chromeHi, M.chrome);
  }
  TR(b, x, y, z, rad, 0.17, 34, 5, K.chrome, M.chrome, 'y');
  TR(b, x, y + 0.02, z, rad - 0.18, 0.09, 30, 4, K.chromeHi, M.chrome, 'y');
  CY(b, x, y - 0.06, z, 34, rad - 0.12, rad - 0.12, 0.1, K.ice, M.glowPanel, { y0: 0 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    SP(b, x + Math.cos(a) * rad, y - 0.16, z + Math.sin(a) * rad, 0.17, mulc(K.ice, 1.15), M.glowBulb,
      { rings: 3, seg: 5, jitter: 0.03 });
  }
  void seed;
}

function buildCeiling(b) {
  item(); // 63 天花板环形吊灯 A（茶座上方）
  ringLight(b, 3.2, 15.6, 17.4, 2.3, R.seed + 81);
  item(); // 64 天花板环形吊灯 B（吧台上方）
  ringLight(b, -13.4, 15.4, 12.0, 1.75, R.seed + 82);
  item(); // 65 顶梁发光灯带 ×3
  for (const zz of [6.5, 13.0, 19.5]) {
    BX(b, 0, 17.28, zz, W - 4.0, 0.1, 0.16, mulc(K.white, 1.05), M.glowPanel);
    BX(b, 0, 17.36, zz, W - 4.2, 0.05, 0.05, mulc(K.cyanGlow, 1.0), M.glowEdge);
  }
  item(); // 66 天花细铬肋 ×6
  for (let i = 0; i < 6; i++) {
    const zz = 2.6 + i * 4.2;
    BX(b, 0, 17.62, zz, 36.4, 0.12, 0.14, K.chrome, M.chrome);
  }
  item(); // 67 窗前悬挂棱镜坠饰（窗上方向）
  for (let i = 0; i < 9; i++) {
    const hx = -6.0 + i * 1.5, hy = 14.6 - (i % 3) * 0.55, hz = 21.8 + (i % 2) * 1.2;
    BAR(b, [hx, hy + 1.2, hz], [hx, hy, hz], 0.03, 0.03, K.chromeHi, M.chrome);
    atY(b, hx, hy - 0.2, hz, (i / 9) * TAU, () => {
      BX(b, 0, 0, 0, 0.34, 0.5, 0.34, mixc(K.tealGlass, i % 2 ? K.pinkLt : K.cyanGlow, 0.4), M.glassLt);
      SP(b, 0, 0, 0, 0.1, i % 2 ? K.pink : K.cyanGlow, M.glowBulb, { rings: 3, seg: 5, jitter: 0.02 });
    });
  }
  item(); // 68 顶棚中心月亮浮雕圆盘（冷白发光，大面积 0.32）
  DS(b, -4.0, 17.72, 9.0, 3.6, 40, K.ice, M.glowPanel);
  DS(b, -4.0, 17.70, 9.0, 3.1, 36, mulc(K.white, 1.02), M.matte);
  TR(b, -4.0, 17.66, 9.0, 3.35, 0.09, 32, 3, K.chrome, M.chrome, 'y');
  DS(b, -4.0, 17.68, 9.0, 2.5, 34, mixc(K.cyan, K.white, 0.6), M.glowPanel);
  DS(b, -4.0, 17.66, 9.0, 2.5, 34, K.chromeHi, M.mirror, { inner: 2.3 });
}

// ============================================================ 69-72 花束 / 书堆 / 小件
function bouquetSmall(b, x, y, z, s, seed) {
  const r2 = mulberry32(seed);
  LT(b, x, y, z, [[0.04, 0], [0.3 * s, 0], [0.34 * s, 0.5 * s], [0.3 * s, 0.8 * s]], 12, K.tealGlass, M.glassLt);
  DS(b, x, y + 0.06, z, 0.26 * s, 12, mixc(K.cyan, K.tealGlass, 0.4), M.glassGlow);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r2() * 0.6;
    const lean = 0.34 + r2() * 0.4;
    const len = (0.9 + r2() * 0.5) * s + 0.5;
    const p0 = [x + Math.cos(a) * 0.14 * s, y + 0.72 * s, z + Math.sin(a) * 0.14 * s];
    const top = [x + Math.cos(a) * lean * len, y + 0.8 * s + len * 0.85, z + Math.sin(a) * lean * len];
    const mid = [(p0[0] + top[0]) / 2 + Math.cos(a) * 0.08, (p0[1] + top[1]) / 2, (p0[2] + top[2]) / 2 + Math.sin(a) * 0.08];
    TUB(b, [p0, mid, top], 0.032 * Math.max(0.7, s), 4, mixc(K.leaf, K.leafDk, 0.3), M.leaf, { caps: false });
    const ty = i % 3;
    if (ty === 0) {
      // 飞燕草：一列小球
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        SP(b, p0[0] + (top[0] - p0[0]) * (0.55 + t * 0.45), p0[1] + (top[1] - p0[1]) * (0.55 + t * 0.45),
          p0[2] + (top[2] - p0[2]) * (0.55 + t * 0.45), (0.13 - k * 0.02) * Math.max(0.8, s),
          mixc(K.rose, K.iris, 0.35 + k * 0.12), M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 3 + k });
      }
    } else if (ty === 1) {
      // 蓝玫瑰：球 + 花瓣环
      SP(b, top[0], top[1], top[2], 0.19 * Math.max(0.8, s), K.roseDk, M.flower, { rings: 3, seg: 6, jitter: 0.12 });
      for (let k = 0; k < 5; k++) {
        const aa = (k / 5) * TAU;
        SP(b, top[0] + Math.cos(aa) * 0.19 * s, top[1] - 0.04, top[2] + Math.sin(aa) * 0.19 * s, 0.1 * Math.max(0.8, s),
          mixc(K.rose, K.blueLt, 0.3), M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 7 + k });
      }
    } else {
      // 白菊：小白球簇
      for (let k = 0; k < 4; k++) {
        const aa = (k / 4) * TAU;
        SP(b, top[0] + Math.cos(aa) * 0.12 * s, top[1] + 0.02, top[2] + Math.sin(aa) * 0.12 * s,
          0.11 * Math.max(0.8, s), K.white, M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 11 + k });
      }
      SP(b, top[0], top[1] + 0.06, top[2], 0.09 * Math.max(0.8, s), K.ice, M.flower, { rings: 2, seg: 5, jitter: 0.15 });
    }
  }
}

function bouquet(b, x, y, z, s, seed) {
  const r2 = mulberry32(seed);
  LT(b, x, y, z, [[0.05, 0], [0.36 * s, 0], [0.4 * s, 1.05 * s], [0.38 * s, 1.45 * s]], 14, K.tealGlass, M.glassLt);
  DS(b, x, y + 0.08, z, 0.33 * s, 14, mixc(K.cyan, K.tealGlass, 0.4), M.glassGlow);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r2() * 0.5;
    const lean = 0.4 + r2() * 0.45;
    const len = (1.5 + r2() * 1.0) * s + 0.6;
    const p0 = [x + Math.cos(a) * 0.18 * s, y + 1.3 * s, z + Math.sin(a) * 0.18 * s];
    const top = [x + Math.cos(a) * lean * len, y + 1.45 * s + len * 0.8, z + Math.sin(a) * lean * len];
    const mid = [(p0[0] + top[0]) / 2 + Math.cos(a) * 0.12, (p0[1] + top[1]) / 2, (p0[2] + top[2]) / 2 + Math.sin(a) * 0.12];
    TUB(b, [p0, mid, top], 0.04 * s, 4, mixc(K.leaf, K.leafDk, 0.25), M.leaf, { caps: false });
    const ty = i % 3;
    if (ty === 0) {
      for (let k = 0; k < 5; k++) {
        const t = k / 5;
        SP(b, p0[0] + (top[0] - p0[0]) * (0.5 + t * 0.5), p0[1] + (top[1] - p0[1]) * (0.5 + t * 0.5),
          p0[2] + (top[2] - p0[2]) * (0.5 + t * 0.5), (0.15 - k * 0.02) * s,
          mixc(K.rose, K.iris, 0.3 + k * 0.13), M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 21 + k });
      }
    } else if (ty === 1) {
      SP(b, top[0], top[1], top[2], 0.22 * s, K.roseDk, M.flower, { rings: 3, seg: 6, jitter: 0.12 });
      for (let k = 0; k < 6; k++) {
        const aa = (k / 6) * TAU;
        SP(b, top[0] + Math.cos(aa) * 0.22 * s, top[1] - 0.05, top[2] + Math.sin(aa) * 0.22 * s, 0.12 * s,
          mixc(K.rose, K.blueLt, 0.35), M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 27 + k });
      }
    } else {
      for (let k = 0; k < 5; k++) {
        const aa = (k / 5) * TAU;
        SP(b, top[0] + Math.cos(aa) * 0.14 * s, top[1] + 0.02, top[2] + Math.sin(aa) * 0.14 * s, 0.13 * s, K.white,
          M.flower, { rings: 2, seg: 5, jitter: 0.2, seed: 31 + k });
      }
      SP(b, top[0], top[1] + 0.07, top[2], 0.1 * s, K.ice, M.flower, { rings: 2, seg: 5, jitter: 0.15 });
    }
  }
}

function bookStack(b, x, y, z, s, seed) {
  const r2 = mulberry32(seed);
  const cols = [K.cobalt, K.ice, K.pinkLt, K.blueLt, K.white, K.iris];
  for (let k = 0; k < 6; k++) {
    atY(b, x + (r2() - 0.5) * 0.1, y + k * 0.19 * s, z + (r2() - 0.5) * 0.1, (r2() - 0.5) * 0.5, () =>
      BX(b, 0, 0, 0, (1.0 + r2() * 0.3) * s, 0.17 * s, (1.4 + r2() * 0.3) * s, cols[(k + Math.round(seed)) % cols.length], M.satin));
  }
}

// ============================================================ 主入口
export function buildPrismAssets(b, ctx) {
  ITEMS = 0;
  rnd = mulberry32(R.seed);   // 每次构建重置随机序列 → 确定性

  const S = {
    wallIn: K.wall,
    wallInMat: [0.055, 0.24],
    wallOut: mixc(K.ice, C.ivory, 0.25),
    wallOutMat: [0.05, 0.34],
    floor: mixc(K.floorB, K.pale, 0.35),
    floorTop: K.floorW,
    floorMat: [0.035, 0.6],
    ceil: K.ceil,
    ceilMat: [0.06, 0.16],
    trim: K.chrome,
    trimMat: [0.06, 0.84],
    skirting: mixc(K.chrome, K.wall, 0.4),
    skirtingMat: [0.05, 0.6],
    pilasterCol: mixc(K.ice, K.wall, 0.45),
    pilasterMat: [0.06, 0.24],
    beamCol: K.ceil,
    beamMat: [0.06, 0.2],
    mullions: 4,
    transomY: 9.2,
    mullionCol: K.chrome,
    mullionMat: [0.06, 0.82],
    sillCol: mixc(K.white, mixc(C.marble, K.wall, 0.3), 0.45),
    sillMat: [0.04, 0.45],
    revCol: mixc(K.ice, K.chrome, 0.3),
    revMat: [0.04, 0.3],
    winBandCol: mulc(C.cyanGlow, 1.15),
    plinthCol: mixc(K.ice, K.chrome, 0.15),
    corniceCol: K.chrome,
  };
  buildRoomShell(b, ctx, R, S);

  buildFloor(b);
  buildBar(b);
  barStool(b, -14.9, 9.4);
  item(); // 15 吧台凳 ×3
  barStool(b, -14.9, 12.7);
  barStool(b, -14.9, 15.9);
  buildTable(b);
  buildMoonLamps(b);
  buildFins(b);
  item(); // 42 白弧形躺椅 A
  lounger(b, -11.6, 20.2, 0.34);
  item(); // 43 白弧形躺椅 B
  lounger(b, -14.2, 15.6, 1.25);
  buildWindowSide(b);
  buildDoorWall(b, ctx);
  buildWallPanels(b);
  buildCeiling(b);

  item(); // 69 书堆 · 窗坐台上
  bookStack(b, 15.6, 1.1, 24.2, 1.0, R.seed + 91);
  item(); // 70 书堆 · 地面（躺椅旁）
  bookStack(b, -15.6, 0.0, 18.9, 1.1, R.seed + 92);
  item(); // 71 书堆 · 地上（茶座侧）
  bookStack(b, 0.4, 0.0, 21.6, 0.95, R.seed + 93);
  item(); // 72 地面散落的玻璃球（大小 5 颗）
  for (let i = 0; i < 5; i++) {
    SP(b, -3.6 + i * 1.1, 0.32 + (i % 2) * 0.06, 20.3 + (i % 3) * 0.7, 0.28 + (i % 2) * 0.07,
      i % 2 ? K.tealGlass : K.pinkLt, i % 2 ? M.glassGlow : M.glassLt, { rings: 4, seg: 8, jitter: 0.02 });
  }
  item(); // 73 窗边大理石台面上的玻璃球灯
  for (const [gx, gz] of [[8.4, 24.4], [12.2, 24.4]]) {
    TR(b, gx, 1.15, gz, 0.42, 0.07, 16, 4, K.chrome, M.chrome, 'y');
    EL(b, gx, 1.62, gz, 0.42, 0.42, 0.42, 12, 8, K.ice, M.moonSoft);
  }
  item(); // 74 中央吊挂的铬环灯饰（茶座上方光束）
  TR(b, 4.6, 12.8, 16.2, 1.5, 0.09, 28, 4, K.chromeHi, M.chrome, 'y');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    BAR(b, [4.6 + Math.cos(a) * 1.5, 12.8, 16.2 + Math.sin(a) * 1.5],
      [4.6 + Math.cos(a) * 2.1, 10.6, 16.2 + Math.sin(a) * 2.1], 0.04, 0.04, K.chrome, M.chrome);
    SP(b, 4.6 + Math.cos(a) * 2.1, 10.5, 16.2 + Math.sin(a) * 2.1, 0.13, mixc(K.ice, K.cyanGlow, 0.4),
      M.glowBulb, { rings: 3, seg: 5, jitter: 0.03 });
  }

  item(); // 78 窗外星海辉光（两侧窗格的远雾 + 窗台处的星海地平线；中央观景带保持纯净星空）
  {
    const hz = 25.94;
    const hazeC = mixc(K.cobalt, K.tealGlass, 0.32);
    for (const sgn of [-1, 1]) {
      // 两层薄雾做出远近层次
      b.quad([sgn * 8.2, 1.75, hz], [sgn * 14.85, 1.75, hz], [sgn * 14.85, 14.6, hz], [sgn * 8.2, 14.6, hz],
        hazeC, [0.052, 0.4], [0, 0, 1]);
      b.quad([sgn * 8.2, 3.6, hz + 0.02], [sgn * 14.85, 3.6, hz + 0.02], [sgn * 14.85, 11.2, hz + 0.02], [sgn * 8.2, 11.2, hz + 0.02],
        mixc(hazeC, K.iris, 0.3), [0.066, 0.4], [0, 0, 1]);
    }
    // 星海地平线：窗台以上一条发光海平线（y ≤ 3.4，不碰 y=8 探针）
    b.quad([-14.85, 1.62, hz], [14.85, 1.62, hz], [14.85, 3.4, hz], [-14.85, 3.4, hz],
      mixc(K.tealGlass, K.cyan, 0.4), [0.235, 0.3], [0, 0, 1]);   // Round 18：入门机位看得到的海平线补回一点（view25 看不到这面）
    b.quad([-14.85, 3.4, hz], [14.85, 3.4, hz], [14.85, 4.6, hz], [-14.85, 4.6, hz],
      mixc(K.tealGlass, K.cyan, 0.2), [0.15, 0.3], [0, 0, 1]);
    // 星海上的几颗亮星点
    for (let i = 0; i < 14; i++) {
      const sx = -14.2 + ((i * 7.3) % 28.4);
      const sy = 1.9 + ((i * 3.7) % 2.6);
      SP(b, sx, sy, hz - 0.03, 0.11 + (i % 3) * 0.05, i % 2 ? K.ice : K.cyanGlow, [0.5, 0.3],
        { rings: 2, seg: 4, jitter: 0.02 });
    }
  }

  item(); // 75 地面光谱色散扇（棱晶把星光散成虹彩）
  const specCols = [K.cyan, K.mint, K.pink, K.iris, K.cyanGlow, K.pinkLt];
  for (let i = 0; i < 6; i++) {
    const a = -0.88 + i * 0.145;
    atY(b, 5.6, 0.03, 21.6, a, () => {
      const L0 = 2.3 + (i % 2) * 0.55;
      b.quad([0, 0, -0.16], [L0, 0, -0.26], [L0, 0, 0.26], [0, 0, 0.16], specCols[i], [0.34, 0.55], [0, 1, 0]);
    });
  }
  item(); // 76 窗边漂浮的虹彩光球 ×4
  const orbs = [[-10.6, 7.4, 24.4, 0.42, K.pink], [10.2, 8.6, 24.6, 0.36, K.iris],
    [-12.4, 10.2, 23.8, 0.3, K.pinkLt], [12.8, 6.2, 24.2, 0.28, K.cyanGlow]];
  for (const [ox, oy, oz, orad, ocol] of orbs) {
    EL(b, ox, oy, oz, orad, orad, orad, 10, 7, mixc(ocol, K.white, 0.25), [0.42, 0.4]);
    SP(b, ox, oy, oz, orad * 0.42, mulc(ocol, 1.1), [0.7, 0.3], { rings: 3, seg: 6, jitter: 0.02 });
  }
  item(); // 77 窗前地面的虹彩反光带
  for (let i = 0; i < 4; i++) {
    QXZ(b, -14.2 + i * 7.4, -12.6 + i * 7.4, 22.9, 24.5, 0.028, mixc(specCols[i + 1], K.white, 0.4), [0.26, 0.6]);
  }

  // ---------------------------------------------------------------- 灯光（世界坐标！）
  const P = (x, y, z) => R.toWorld([x, y, z]);
  ctx.points.push({ p: P(0.0, 12.4, 12.6), col: mulc(rgb('#e8f6ff'), 1.0), range: 42, int: 0.80 });
  ctx.points.push({ p: P(0.0, 9.4, 22.2), col: mulc(rgb('#9fe4ff'), 1.0), range: 30, int: 0.63 });
  ctx.points.push({ p: P(-1.6, 2.6, 21.3), col: mulc(rgb('#eaf6ff'), 1.0), range: 22, int: 0.66 });
  ctx.points.push({ p: P(5.2, 3.6, 16.9), col: mulc(mixc(rgb('#7ff4ff'), rgb('#ff9ae0'), 0.42), 1.0), range: 13, int: 0.10 });  // Round 18: 0.47→0.10（只进 view25 的灯集）
  ctx.points.push({ p: P(-17.0, 6.2, 12.6), col: mulc(rgb('#dcefff'), 1.0), range: 25, int: 0.69 });
  ctx.points.push({ p: P(0.0, 8.6, 2.8), col: mulc(rgb('#e6f3ff'), 1.0), range: 26, int: 0.28 });  // Round 18: 0.55→0.28（门侧灯，view25 正对）

  // ---------------------------------------------------------------- 静态光斑 billboard
  const L = (p, size, alpha, shape, col, rot) => ctx.lanterns.push({ p, size, rot: rot || 0, alpha, shape, col });
  L(P(-1.6, 2.7, 21.3), 2.8, 0.32, 1, mulc(rgb('#eaf6ff'), 1.02));
  L(P(-1.6, 2.7, 21.3), 1.2, 0.45, 0, mulc(rgb('#ffffff'), 1.02));
  L(P(8.6, 2.4, 19.2), 1.3, 0.5, 0, mulc(rgb('#eef8ff'), 1.02));
  L(P(5.2, 3.9, 16.9), 1.0, 0.38, 1, mulc(rgb('#8ff6ff'), 1.0));
  L(P(5.2, 3.5, 16.9), 0.65, 0.35, 0, mulc(rgb('#ff9ae0'), 1.0));
  L(P(-18.2, 6.2, 8.6), 3.4, 0.34, 0, mixc(rgb('#9fe4ff'), rgb('#c8b0ff'), 0.4));
  L(P(-18.2, 6.2, 12.6), 3.6, 0.34, 0, mixc(rgb('#9fe4ff'), rgb('#c8b0ff'), 0.4));
  L(P(-18.2, 6.2, 16.6), 3.4, 0.34, 0, mixc(rgb('#9fe4ff'), rgb('#c8b0ff'), 0.4));
  L(P(3.2, 15.4, 17.4), 2.8, 0.34, 1, mulc(rgb('#eef9ff'), 1.02));
  L(P(3.2, 15.2, 17.4), 1.3, 0.5, 0, mulc(rgb('#ffffff'), 1.05));
  L(P(-13.4, 15.2, 12.0), 2.3, 0.32, 1, mulc(rgb('#eef9ff'), 1.02));
  L(P(-13.4, 15.0, 12.0), 1.1, 0.45, 0, mulc(rgb('#ffffff'), 1.02));
  L(P(-9.0, 9.0, 24.6), 5.0, 0.22, 0, mixc(rgb('#bdf0ff'), rgb('#e8b8f0'), 0.4));
  L(P(9.0, 9.0, 24.6), 5.0, 0.22, 0, mixc(rgb('#bdf0ff'), rgb('#e8b8f0'), 0.4));
  L(P(0.0, 8.4, 2.6), 2.2, 0.42, 1, mulc(rgb('#e6f3ff'), 1.02));
  L(P(18.1, 3.0, 11.3), 1.9, 0.45, 0, mixc(rgb('#bdf0ff'), rgb('#ffc6ea'), 0.45));
  L(P(-14.0, 3.4, 23.9), 2.0, 0.45, 0, mixc(rgb('#bdf0ff'), rgb('#ffc6ea'), 0.5));
  L(P(-4.0, 17.4, 9.0), 7.0, 0.28, 0, mulc(rgb('#dff4ff'), 1.0));
  L(P(0.0, 15.2, 0.5), 2.4, 0.4, 1, mulc(rgb('#c8f6ff'), 1.0));

  ctx.props.roomPrism = { items: ITEMS, tris: b.i.length / 3 };
}

// 世界摆放（promenade.js / world.js 调这个）
export function buildPrismRoom(b, ctx) {
  b.push(R.frame());
  buildPrismAssets(b, ctx);
  b.pop();
}

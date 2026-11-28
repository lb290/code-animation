// room-aqua.js — ROUND 17 · 「水月宫 THE MOONLIT TIDE PALACE」的室内内容模块。
//
// 只建**局部坐标**内容（x∈[-20,20], y∈[0,18], z∈[0,26]）：
//   z = 0 房门墙（13 m 拱门，门内通道 x±6.5 / z0..8 保持空）
//   z = 26 大窗墙（30 m 拱窗，窗洞中心截面 x=0,y=8 必须空）
// 外壳（墙/门洞/大窗/地台/顶板/线脚）由 room-shell.js 给；世界摆放由 world.js 用 R.frame()。
// 点光 / 光斑必须用世界坐标：const P = (x,y,z) => R.toWorld([x,y,z])。
//
// 美术方向（参考 65014027_p0_副本.jpg）：水下龙宫 —— 深蓝 + 鎏金 + 青白瓷 + 水光；
//   签名件 ① 金框圆柱锦鲤水族缸 ×2（直径 4.2 m、高约 11 m，鎏金环 + 淡青玻璃 + 发光水柱 + 锦鲤）
//   签名件 ② 月镜（6 m 青铜圆框 + 深蓝月盘 + 珍珠串，悬在窗前中央上方）
//   签名件 ③ 玻璃水池（8×5 m 地嵌霓光池 + 涟漪 + 锦鲤 + 睡莲）
//   家具：蓝瓦观景亭（4 金柱 + 攒尖翘檐 + 宝顶）、青白瓷屏风 4 片、鎏金博古架 2 面（青花瓷 16 件）、
//         樱花树、垂流水帘、蓝纱灯笼 8 盏、青玉地面 + 织金地毯、白瓷坐墩、珊瑚。
// 尺度：40×26×18 m 是"巨厅"（大窗 30 m），陈设按约 2.6~3× 人用尺度做。
import {
  box, cylinder, lathe, sphere, bar3, torus, disc, ellipsoid, tubePath,
  mulc, mixc, rgb, m4, TAU, mulberry32,
} from './engine.js';
import { C } from './palette.js';
import { roomEntry } from './interiors-plan.js';
import { buildRoomShell } from './room-shell.js';

const R = roomEntry('aqua');
const W = R.W, D = R.D, H = R.H;
const IX = W / 2 - 0.9;   // 侧墙内表面 |x| = 19.1
const ZW = D;             // 大窗墙内表面 z = 26
let rnd = mulberry32(R.seed);
const rr = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.min(arr.length - 1, Math.floor(rnd() * arr.length))];
let ITEMS = 0;
const item = () => { ITEMS++; };

// ---------------------------------------------------------------- 调色板（线性 rgb）
const A = {
  wall: rgb('#123059'), wallDk: rgb('#0b2044'), wallLt: rgb('#1e4a80'), wallDeep: rgb('#071a33'),
  ceil: rgb('#0a1c34'),
  gold: rgb('#c99a4a'), goldHi: rgb('#f2d69a'), goldDk: rgb('#8a6733'), goldDeep: rgb('#5c4420'),
  bronze: rgb('#9a7a45'),
  porc: rgb('#e9f2f4'), porcShade: rgb('#cfe0e4'), celadon: rgb('#b9dcd9'), celadonDk: rgb('#7fb3ad'),
  cobalt: rgb('#2657a6'), cobaltDk: rgb('#153a70'), ink: rgb('#0f2140'),
  jade: rgb('#16384c'), jadeLt: rgb('#2a6072'), jadeGlow: rgb('#3c8a92'),
  water: rgb('#7fe0e8'), waterDp: rgb('#1f8aa0'), waterDeep: rgb('#0d4558'),
  glass: rgb('#a8e6ef'), glassDk: rgb('#54a8bc'),
  fishBlue: rgb('#22345f'), fishBlack: rgb('#141d31'), fishWhite: rgb('#dbe8ec'), fishGold: rgb('#e09a44'),
  coralPink: rgb('#e390a6'), coralRed: rgb('#c95a6c'), coralLt: rgb('#f0b8c4'),
  leaf: rgb('#2f7f6b'), leafLt: rgb('#5cae8e'), leafDk: rgb('#1e5448'),
  cherry: rgb('#f2b4c6'), cherryLt: rgb('#ffdbe4'), cherryDk: rgb('#c97e94'),
  bark: rgb('#3a2b2c'),
  blueTile: rgb('#1a3862'), blueTileLt: rgb('#2a5686'), blueTileDk: rgb('#0d2138'),
  silk: rgb('#8fd2e8'), silkLt: rgb('#cfeeff'),
  pearl: rgb('#f5f0e6'), black: rgb('#1a2331'),
  sand: rgb('#c8b98f'), stone: rgb('#26394a'), moss: rgb('#2e5c4e'), flame: rgb('#ffe3a8'),
};

// 材质 = [emissive, gloss]（结构 0.02–0.15，发光件 0.4–0.95，大面积发光面 0.25–0.5）
const M = {
  wall: [0.100, 0.22], wallDk: [0.082, 0.18], wallLt: [0.105, 0.24], ceil: [0.080, 0.16],
  gold: [0.070, 0.60], goldHi: [0.130, 0.74], goldDk: [0.060, 0.48], bronze: [0.060, 0.50],
  porc: [0.120, 0.70], glaz: [0.160, 0.80], celadon: [0.130, 0.66],
  cobalt: [0.100, 0.48], ink: [0.085, 0.28],
  glass: [0.110, 0.92], water: [0.170, 0.90], glassGlow: [0.195, 0.84],
  glow: [0.440, 0.28], glowHi: [0.620, 0.22], glowSoft: [0.260, 0.24],
  moon: [0.340, 0.42], silk: [0.250, 0.12], pearl: [0.190, 0.62],
  fish: [0.105, 0.40], fishW: [0.150, 0.45],
  leaf: [0.050, 0.14], leafSoft: [0.070, 0.10], cherry: [0.150, 0.08],
  bark: [0.050, 0.18], coral: [0.090, 0.22],
  tile: [0.100, 0.24], tileDk: [0.085, 0.22], stone: [0.060, 0.22],
  sand: [0.080, 0.14], matte: [0.050, 0.10],
};

// ---------------------------------------------------------------- 小工具
const T3 = (x, y, z) => m4.translate([x, y, z]);
const at = (b, x, y, z, fn) => { b.push(T3(x, y, z)); fn(); b.pop(); };
const atY = (b, x, y, z, a, fn) => { b.push(m4.mul(T3(x, y, z), m4.rotY(a))); fn(); b.pop(); };
const atX = (b, x, y, z, a, fn) => { b.push(m4.mul(T3(x, y, z), m4.rotX(a))); fn(); b.pop(); };
const BX = (b, x, y, z, sx, sy, sz, col, mat, opts) => at(b, x, y, z, () => box(b, sx, sy, sz, col, mat, opts));
const SP = (b, x, y, z, r, col, mat, opts) => at(b, x, y, z, () => sphere(b, r, col, mat, opts || {}));
const LT = (b, x, y, z, prof, seg, col, mat, opts) => at(b, x, y, z, () => lathe(b, prof, seg, col, mat, opts || {}));
const CY = (b, x, y, z, seg, rb, rt, h, col, mat, opts) => at(b, x, y, z, () => cylinder(b, seg, rb, rt, h, col, mat, opts || {}));
const TR = (b, x, y, z, Rr, r2, sR, sT, col, mat, axis) => at(b, x, y, z, () => torus(b, Rr, r2, sR, sT, col, mat, axis || 'y'));
const EL = (b, x, y, z, rx, ry, rz, su, sv, col, mat, opts) => at(b, x, y, z, () => ellipsoid(b, rx, ry, rz, su, sv, col, mat, opts || {}));

const ZP = [0, 0, 1], ZN = [0, 0, -1], XP = [1, 0, 0], XN = [-1, 0, 0], YP = [0, 1, 0], YN = [0, -1, 0];
function qXZ(b, x0, x1, z0, z1, y, col, mat) {
  if (x1 - x0 < 1e-4 || z1 - z0 < 1e-4) return;
  b.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, mat, YP);
}
function qXY(b, x0, x1, y0, y1, z, col, mat, nz) {
  if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4) return;
  b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, mat, [0, 0, nz]);
}
function qYZ(b, y0, y1, z0, z1, x, col, mat, nx) {
  if (y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
  b.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], col, mat, [nx, 0, 0]);
}
function circleXY(b, cx, cy, z, r, seg, col, mat, nz) {
  const N = [0, 0, nz];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([cx, cy, z], [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z],
      [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z], col, mat, N, N, N);
  }
}
function ringXY(b, cx, cy, z, rOut, rIn, seg, col, mat, nz) {
  const N = [0, 0, nz];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const o0 = [cx + Math.cos(a0) * rOut, cy + Math.sin(a0) * rOut, z];
    const o1 = [cx + Math.cos(a1) * rOut, cy + Math.sin(a1) * rOut, z];
    const i0 = [cx + Math.cos(a0) * rIn, cy + Math.sin(a0) * rIn, z];
    const i1 = [cx + Math.cos(a1) * rIn, cy + Math.sin(a1) * rIn, z];
    b.quad(i0, o0, o1, i1, col, mat, N);
  }
}
function circleXZ(b, cx, cz, y, r, seg, col, mat, ny) {
  const N = [0, ny, 0];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([cx, y, cz], [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r],
      [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r], col, mat, N, N, N);
  }
}
function ringXZ(b, cx, cz, y, rOut, rIn, seg, col, mat, ny) {
  const N = [0, ny, 0];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const o0 = [cx + Math.cos(a0) * rOut, y, cz + Math.sin(a0) * rOut];
    const o1 = [cx + Math.cos(a1) * rOut, y, cz + Math.sin(a1) * rOut];
    const i0 = [cx + Math.cos(a0) * rIn, y, cz + Math.sin(a0) * rIn];
    const i1 = [cx + Math.cos(a1) * rIn, y, cz + Math.sin(a1) * rIn];
    b.quad(i0, o0, o1, i1, col, mat, N);
  }
}
function circleYZ(b, x, cy, cz, r, seg, col, mat, nx) {
  const N = [nx, 0, 0];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    b.tri([x, cy, cz], [x, cy + Math.sin(a0) * r, cz + Math.cos(a0) * r],
      [x, cy + Math.sin(a1) * r, cz + Math.cos(a1) * r], col, mat, N, N, N);
  }
}
function ringYZ(b, x, cy, cz, rOut, rIn, seg, col, mat, nx) {
  const N = [nx, 0, 0];
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU;
    const o0 = [x, cy + Math.sin(a0) * rOut, cz + Math.cos(a0) * rOut];
    const o1 = [x, cy + Math.sin(a1) * rOut, cz + Math.cos(a1) * rOut];
    const i0 = [x, cy + Math.sin(a0) * rIn, cz + Math.cos(a0) * rIn];
    const i1 = [x, cy + Math.sin(a1) * rIn, cz + Math.cos(a1) * rIn];
    b.quad(i0, o0, o1, i1, col, mat, N);
  }
}
// 双面小三角（鱼鳍 / 薄片）
function finTri(b, p0, p1, p2, col, mat) {
  b.tri(p0, p1, p2, col, mat, [0, 0, 1], [0, 0, 1], [0, 0, 1]);
  b.tri(p2, p1, p0, col, mat, [0, 0, -1], [0, 0, -1], [0, 0, -1]);
}

// ---------------------------------------------------------------- 青花 / 青白瓷器皿
const blueWhite = (h, base = A.porc, acc = A.cobalt) => (y) => {
  const t = h > 0 ? y / h : 0;
  if (t < 0.09 || t > 0.93) return mixc(acc, A.cobaltDk, 0.32);
  if (t > 0.18 && t < 0.26) return acc;
  if (t > 0.42 && t < 0.50) return mixc(acc, base, 0.15);
  if (t > 0.58 && t < 0.63) return mixc(acc, base, 0.35);
  if (t > 0.72 && t < 0.80) return mixc(acc, base, 0.25);
  return base;
};
function porcVase(b, s = 1, seg = 12) {
  const h = 2.05 * s;
  const prof = [[0.42, 0], [0.56, 0.05], [0.76, 0.20], [0.84, 0.42], [0.72, 0.63],
    [0.44, 0.79], [0.31, 0.88], [0.38, 0.96], [0.34, 1.0]].map(([r, y]) => [r * s, y * h]);
  lathe(b, prof, seg, A.porc, M.porc, { colFn: blueWhite(h) });
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.4;
    atY(b, Math.cos(a) * 0.845 * s, h * 0.44, Math.sin(a) * 0.845 * s, -a + Math.PI / 2, () => {
      b.quad([-0.15 * s, -0.28 * s, 0], [0.15 * s, -0.28 * s, 0], [0.12 * s, 0.28 * s, 0], [-0.12 * s, 0.28 * s, 0],
        A.cobalt, M.cobalt, [0, 0, 1]);
    });
  }
}
function porcJar(b, s = 1, seg = 12) {
  const h = 1.15 * s;
  const prof = [[0.40, 0], [0.60, 0.05], [0.86, 0.22], [0.90, 0.46], [0.72, 0.72], [0.48, 0.82], [0.44, 0.87]]
    .map(([r, y]) => [r * s, y * h]);
  lathe(b, prof, seg, A.porc, M.porc, { colFn: blueWhite(h) });
  at(b, 0, h * 0.87, 0, () => lathe(b, [[0.47 * s, 0], [0.52 * s, 0.05 * s], [0.33 * s, 0.12 * s], [0.17 * s, 0.20 * s], [0.10 * s, 0.26 * s]],
    10, A.porc, M.glaz, { colFn: blueWhite(0.26 * s) }));
}
function porcBowl(b, rad, h, seg = 12) {
  lathe(b, [[rad * 0.44, 0], [rad * 0.72, h * 0.22], [rad * 0.94, h * 0.72], [rad, h], [rad * 0.93, h * 0.99]],
    seg, A.porc, M.glaz, { colFn: blueWhite(h) });
}
function porcPlate(b, rad, seg = 14) {
  circleXY(b, 0, 0, 0.06, rad, seg, A.porc, M.glaz, 1);
  circleXY(b, 0, 0, 0.08, rad * 0.62, seg, mixc(A.porc, A.cobalt, 0.32), M.glaz, 1);
  circleXY(b, 0, 0, 0.10, rad * 0.34, seg, A.cobalt, M.cobalt, 1);
  torus(b, rad * 0.97, rad * 0.085, 10, 3, A.cobalt, M.cobalt, 'z');
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    b.quad([Math.cos(a) * rad * 0.40, Math.sin(a) * rad * 0.40, 0.10],
      [Math.cos(a + 0.18) * rad * 0.40, Math.sin(a + 0.18) * rad * 0.40, 0.10],
      [Math.cos(a + 0.09) * rad * 0.62, Math.sin(a + 0.09) * rad * 0.62, 0.10],
      [Math.cos(a - 0.09) * rad * 0.62, Math.sin(a - 0.09) * rad * 0.62, 0.10], A.cobalt, M.cobalt, ZP);
  }
}

// ---------------------------------------------------------------- 鱼 / 水草 / 珊瑚
function koi(b, x, y, z, len, ry, bodyCol, accent, seed) {
  atY(b, x, y, z, ry, () => {
    const rx = len * 0.5, ryy = len * 0.16, rz = len * 0.115;
    ellipsoid(b, rx, ryy, rz, 7, 4, bodyCol, M.fish, {
      colFn: (v, u) => {
        if (v < 0.36) return A.fishWhite;
        if (accent && v > 0.46 && v < 0.78 && u > 0.16 && u < 0.40) return accent;
        if (accent && v > 0.52 && v < 0.72 && u > 0.55 && u < 0.72) return accent;
        return v > 0.84 ? mulc(bodyCol, 1.3) : bodyCol;
      },
    });
    // 尾鳍（两片）
    finTri(b, [-rx * 0.86, 0, 0], [-rx * 1.72, ryy * 1.5, 0], [-rx * 1.50, ryy * 0.25, 0], mixc(A.fishWhite, bodyCol, 0.35), M.fishW);
    finTri(b, [-rx * 0.86, 0, 0], [-rx * 1.52, -ryy * 0.25, 0], [-rx * 1.70, -ryy * 1.45, 0], mixc(A.fishWhite, bodyCol, 0.35), M.fishW);
    // 背鳍
    finTri(b, [rx * 0.15, ryy * 0.95, 0], [-rx * 0.15, ryy * 1.55, 0], [-rx * 0.42, ryy * 0.9, 0], mulc(bodyCol, 0.8), M.fish);
    // 胸鳍
    finTri(b, [rx * 0.42, 0, rz * 0.8], [rx * 0.02, -ryy * 1.1, rz * 1.5], [rx * 0.18, -ryy * 0.4, rz * 0.9], A.fishWhite, M.fishW);
    finTri(b, [rx * 0.42, 0, -rz * 0.8], [rx * 0.02, -ryy * 1.1, -rz * 1.5], [rx * 0.18, -ryy * 0.4, -rz * 0.9], A.fishWhite, M.fishW);
    // 眼
    SP(b, rx * 0.74, ryy * 0.22, rz * 0.62, len * 0.034, A.black, M.ink, { rings: 1, seg: 3, jitter: 0 });
    SP(b, rx * 0.74, ryy * 0.22, -rz * 0.62, len * 0.034, A.black, M.ink, { rings: 1, seg: 3, jitter: 0 });
  });
}
function waterPlant(b, x, y, z, h, seed) {
  const r2 = mulberry32(seed);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU + 0.4;
    const sway = 0.35 + r2() * 0.5;
    const pts = [
      [x + Math.cos(a) * 0.18, y, z + Math.sin(a) * 0.18],
      [x + Math.cos(a) * (0.22 + sway * 0.2), y + h * 0.32, z + Math.sin(a) * (0.22 + sway * 0.2)],
      [x + Math.cos(a) * (0.30 + sway * 0.42), y + h * 0.68, z + Math.sin(a) * (0.30 + sway * 0.42)],
      [x + Math.cos(a) * (0.28 + sway * 0.55), y + h, z + Math.sin(a) * (0.28 + sway * 0.55)],
    ];
    tubePath(b, pts, (t) => 0.055 * (1 - 0.55 * t), 4, A.leaf, M.leaf, { caps: false });
    // 叶片
    for (let j = 1; j <= 3; j++) {
      const t = j / 3.6;
      const px = pts[0][0] + (pts[3][0] - pts[0][0]) * t;
      const py = y + h * t;
      const pz = pts[0][2] + (pts[3][2] - pts[0][2]) * t;
      atY(b, px, py, pz, a + j * 1.9, () => {
        b.quad([0, 0, -0.1], [h * 0.22, 0.02, -0.16], [h * 0.24, 0.06, 0.16], [0, 0, 0.1], A.leafLt, M.leafSoft, [0, 1, 0]);
      });
    }
  }
}
function coralCluster(b, x, y, z, s, col, seed) {
  const r2 = mulberry32(seed);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + r2() * 0.5;
    const h = (1.1 + r2() * 1.5) * s;
    const lean = 0.4 + r2() * 0.7;
    const pts = [
      [x, y, z],
      [x + Math.cos(a) * 0.22 * s, y + h * 0.35, z + Math.sin(a) * 0.22 * s],
      [x + Math.cos(a) * (0.34 + lean * 0.3) * s, y + h * 0.72, z + Math.sin(a) * (0.34 + lean * 0.3) * s],
      [x + Math.cos(a) * (0.42 + lean * 0.55) * s, y + h, z + Math.sin(a) * (0.42 + lean * 0.55) * s],
    ];
    tubePath(b, pts, (t) => (0.15 - 0.09 * t) * s, 5, col, M.coral, { caps: false });
    SP(b, pts[3][0], pts[3][1], pts[3][2], 0.16 * s, mixc(col, A.porc, 0.35), M.coral, { rings: 2, seg: 5, jitter: 0.05 });
    if (k % 2 === 0) {
      SP(b, pts[2][0], pts[2][1], pts[2][2], 0.19 * s, col, M.coral, { rings: 2, seg: 5 });
    }
  }
  SP(b, x, y + 0.06, z, 0.55 * s, A.stone, M.stone, { rings: 2, seg: 7, jitter: 0.2 });
}
// 垂流水帘：细长青光条（从檐口/缸口垂下）
function waterFall(b, x, z, yTop, yBot, w, seed, col, mat) {
  const N = 9;
  const rows = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const yy = yTop + (yBot - yTop) * t;
    const xx = x + Math.sin(t * 5.2 + seed) * 0.20 * t;
    const zz = z + Math.cos(t * 3.6 + seed) * 0.10 * t;
    const hw = (w / 2) * (1 - 0.18 * t);
    rows.push([xx - hw, yy, zz, xx + hw, yy, zz]);
  }
  for (let i = 0; i < N; i++) {
    const a = rows[i], c2 = rows[i + 1];
    const cc = i % 2 ? mixc(col, A.porc, 0.25) : col;
    b.quad([a[0], a[1], a[2]], [a[3], a[1], a[2]], [c2[3], c2[1], c2[2]], [c2[0], c2[1], c2[2]], cc, mat, [0, 0, 1]);
  }
  // 底部水花
  const bx = rows[N][0] + (w * 0.5), bz = rows[N][2];
  if (yBot < 1.2) {
    ringXZ(b, bx, bz, yBot + 0.03, 0.72, 0.45, 12, mixc(col, A.waterDp, 0.45), [0.30, 0.35], 1);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + seed;
      SP(b, bx + Math.cos(a) * 0.45, yBot + 0.08 + (i % 2) * 0.08, bz + Math.sin(a) * 0.45,
        0.06, A.water, M.glowSoft, { rings: 2, seg: 4 });
    }
  }
}

// 圆弧壳（用于"开口气缸"：只建背侧，正面留空让锦鲤读得出来）
function arcShell(b, r, y0, y1, a0, a1, seg, col, mat, colFn) {
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg, t1 = (i + 1) / seg;
    const aa0 = a0 + (a1 - a0) * t0, aa1 = a0 + (a1 - a0) * t1;
    const p00 = [Math.cos(aa0) * r, y0, Math.sin(aa0) * r];
    const p10 = [Math.cos(aa1) * r, y0, Math.sin(aa1) * r];
    const p11 = [Math.cos(aa1) * r, y1, Math.sin(aa1) * r];
    const p01 = [Math.cos(aa0) * r, y1, Math.sin(aa0) * r];
    const nm = Math.atan2(Math.sin((aa0 + aa1) / 2), Math.cos((aa0 + aa1) / 2));
    b.quad(p00, p10, p11, p01, colFn ? colFn(t0) : col, mat, [Math.cos(nm), 0, Math.sin(nm)]);
  }
}

const mixedFish = () => mixc(A.fishWhite, A.fishGold, 0.30);

// ---------------------------------------------------------------- 签名件 ①：金框圆柱锦鲤水族缸
// face = 开口朝向（弧度，一般朝向厅心），背侧玻璃/水幕建在开口之外
function aquariumColumn(b, cx, cz, seed, face, halfOpen) {
  const rBase = 2.95, rGlass = 2.1, yBot = 1.78, yTop = 10.72;
  at(b, cx, 0, cz, () => {
    // 鎏金莲花台（底）
    lathe(b, [[2.95, 0], [3.05, 0.22], [2.66, 0.52], [2.74, 0.86], [2.40, 1.16], [2.24, 1.40], [2.18, 1.76]], 20,
      A.goldDk, M.goldDk, { colFn: (y) => (y > 1.30 ? A.gold : y < 0.26 ? A.goldDeep : mixc(A.gold, A.goldDk, 0.45)) });
    // 底座 6 片莲瓣
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      atY(b, Math.cos(a) * 2.48, 0.34, Math.sin(a) * 2.48, -a + Math.PI / 2, () => {
        b.quad([-0.52, 0, 0], [0.52, 0, 0], [0.34, 0.86, 0.16], [-0.34, 0.86, 0.16], A.gold, M.gold, [0, 0, 1]);
        b.quad([-0.34, 0.86, 0.16], [0.34, 0.86, 0.16], [0.52, 0, 0], [-0.52, 0, 0], A.goldDk, M.goldDk, [0, 0, -1]);
      });
    }
    // 接水盘
    lathe(b, [[3.28, 0.02], [3.38, 0.16], [3.28, 0.40], [2.90, 0.48], [2.70, 0.46]], 20, A.bronze, M.bronze);
    circleXZ(b, 0, 0, 0.44, 2.86, 22, A.waterDp, M.water, 1);
    // 下鎏金大环
    TR(b, 0, 1.86, 0, 2.20, 0.22, 22, 4, A.goldHi, M.goldHi, 'y');
    TR(b, 0, 1.62, 0, 2.16, 0.10, 22, 4, A.gold, M.gold, 'y');
    // 淡青玻璃壁：只建背侧 ~240°（正面留开口，锦鲤才看得见）
    const open = halfOpen || 1.55;
    const a0 = face + open, a1 = face + TAU - open;
    arcShell(b, rGlass, yBot, yTop, a0, a1, 26, A.glass, M.glassGlow);
    // 背侧水幕（深青→亮青两层，做出水体的厚度）
    arcShell(b, 1.96, yBot + 0.05, yTop - 0.08, a0, a1, 22, mixc(A.waterDeep, A.waterDp, 0.45), [0.26, 0.62]);
    arcShell(b, 1.92, yBot + 0.05, yBot + 2.4, a0, a1, 18, A.wallDeep, [0.16, 0.5]);
    // 中层鎏金箍
    TR(b, 0, 6.2, 0, 2.135, 0.075, 24, 3, A.gold, M.gold, 'y');
    // 缸内发光水柱：细亮核心（叠两层薄壁）
    cylinder(b, 20, 0.72, 0.72, yTop - yBot - 0.35, A.waterDp, [0.26, 0.66], { y0: yBot + 0.2, caps: false });
    cylinder(b, 16, 0.42, 0.42, yTop - yBot - 0.7, mixc(A.water, A.porc, 0.30), [0.40, 0.45], { y0: yBot + 0.35, caps: false });
    for (let k = 0; k < 2; k++) {
      const a = face + open + 0.6 + k * 0.9;
      BX(b, Math.cos(a) * 1.60, (yBot + yTop) / 2, Math.sin(a) * 1.60, 0.16, yTop - yBot - 0.8, 0.10,
        mixc(A.water, A.porc, 0.25), [0.42, 0.3]);
    }
    // 缸底沙与卵石
    circleXZ(b, 0, 0, yBot + 0.04, 2.02, 24, A.sand, M.sand, 1);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.4, rad = 0.5 + (k % 4) * 0.34;
      SP(b, Math.cos(a) * rad, yBot + 0.09, Math.sin(a) * rad, 0.13 + (k % 3) * 0.05,
        k % 3 ? mixc(A.sand, A.stone, 0.4) : A.porcShade, M.stone, { rings: 2, seg: 5, jitter: 0.2 });
    }
    // 4–6 根金竖框
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.26;
      atY(b, Math.cos(a) * (rGlass + 0.02), (yBot + yTop) / 2, Math.sin(a) * (rGlass + 0.02), -a, () => {
        box(b, 0.26, yTop - yBot + 0.24, 0.30, A.gold, M.gold);
      });
    }
    // 上鎏金大环 + 顶冠
    TR(b, 0, yTop, 0, 2.22, 0.22, 22, 4, A.goldHi, M.goldHi, 'y');
    TR(b, 0, yTop - 0.26, 0, 2.16, 0.10, 22, 4, A.gold, M.gold, 'y');
    lathe(b, [[2.30, 0], [2.22, 0.24], [1.72, 0.58], [1.06, 0.98], [0.56, 1.28], [0.30, 1.50]], 20, A.gold, M.gold,
      { colFn: (y) => (y < 0.30 ? A.goldHi : A.gold) });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.2;
      const r0 = 2.02, r1 = 0.34, yy0 = 0.20, yy1 = 1.46;
      bar3(b, [Math.cos(a) * r0, yTop + yy0, Math.sin(a) * r0], [Math.cos(a) * r1, yTop + yy1, Math.sin(a) * r1],
        0.13, 0.10, A.goldHi, M.goldHi, [0, 1, 0]);
      SP(b, Math.cos(a) * r1, yTop + yy1, Math.sin(a) * r1, 0.13, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    }
    // 宝珠
    SP(b, 0, yTop + 1.72, 0, 0.36, A.goldHi, M.goldHi, { rings: 3, seg: 8, jitter: 0.02 });
    lathe(b, [[0, 0], [0.15, 0.10], [0.10, 0.62], [0.035, 1.05]], 8, A.gold, M.gold);
    // 缸内：锦鲤 10 条
    const fishCols = [A.fishBlue, A.fishBlack, A.fishBlue, mixedFish(), A.fishBlack];
    const accents = [A.coralRed, null, A.fishGold, null, A.coralPink];
    for (let k = 0; k < 8; k++) {
      const a = rr(0, TAU), rad = rr(0.35, 1.18);
      const fy = rr(3.0, 9.9);
      const fl = rr(1.0, 1.40);
      koi(b, Math.cos(a) * rad, fy, Math.sin(a) * rad, fl, rr(0, TAU) * 1.0,
        fishCols[k % fishCols.length], accents[k % accents.length], seed + k);
    }
    // 水草 3 丛 + 珊瑚 2 丛
    for (let k = 0; k < 2; k++) {
      const a = (k / 2) * TAU + 1.2;
      waterPlant(b, Math.cos(a) * rr(0.55, 1.15), yBot + 0.05, Math.sin(a) * rr(0.55, 1.15), rr(1.9, 3.4), seed * 7 + k);
    }
    coralCluster(b, 0.72, yBot + 0.05, -0.86, 0.72, A.coralPink, seed + 11);
    coralCluster(b, -0.95, yBot + 0.05, 0.62, 0.62, A.coralRed, seed + 13);
    // 气泡
    for (let k = 0; k < 16; k++) {
      const a = rr(0, TAU), rad = rr(0.15, 1.75);
      SP(b, Math.cos(a) * rad, rr(2.1, 10.3), Math.sin(a) * rad, rr(0.05, 0.13), A.glass, M.glowSoft,
        { rings: 2, seg: 4, jitter: 0 });
    }
    // 缸口垂向地面的水柱
    waterFall(b, 0, 2.62, yTop + 0.2, 0.5, 0.46, seed, A.water, [0.44, 0.35]);
    TR(b, 0, 0.42, 2.62, 0.85, 0.34, 14, 6, A.bronze, M.bronze, 'y');
    circleXZ(b, 0, 2.62, 0.46, 0.80, 14, A.waterDp, M.water, 1);
  });
  item(); // 缸体
  item(); // 锦鲤
  item(); // 水草珊瑚
  item(); // 气泡
}

// ---------------------------------------------------------------- 签名件 ②：月镜
function moonMirror(b, cx, cy, cz) {
  at(b, cx, cy, cz, () => {
    // 青铜圆框
    torus(b, 2.80, 0.26, 24, 6, A.gold, M.gold, 'z');
    torus(b, 2.58, 0.10, 24, 4, A.goldHi, M.goldHi, 'z');
    torus(b, 3.02, 0.07, 24, 4, A.goldHi, M.goldHi, 'z');
    // 深蓝月盘（朝房内，法线 -Z）
    circleXY(b, 0, 0, -0.06, 2.56, 30, A.wallDeep, M.moon, -1);
    circleXY(b, 0, 0, -0.09, 2.30, 26, mixc(A.wallLt, A.waterDeep, 0.45), M.moon, -1);
    circleXY(b, 0, 0, -0.12, 1.85, 24, mixc(A.waterDp, A.porc, 0.18), M.glowSoft, -1);
    ringXY(b, 0, 0, -0.11, 2.44, 2.28, 28, mixc(A.water, A.celadon, 0.5), M.glow, -1);
    // 月牙：偏移的淡青盘 + 略偏的深蓝盘（留出一弯边光）
    circleXY(b, 0.46, 0.36, -0.13, 1.60, 24, mixc(A.water, A.porc, 0.34), [0.36, 0.5], -1);
    circleXY(b, 0.62, 0.50, -0.15, 1.47, 22, mixc(A.wallDeep, A.waterDeep, 0.35), M.moon, -1);
    // 月面阴影（深蓝斑块）
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.7;
      const px = 0.4 + Math.cos(a) * 1.0, py = 0.3 + Math.sin(a) * 0.95;
      circleXY(b, px, py, -0.17, 0.26 + (k % 2) * 0.14, 10, mixc(A.wallDeep, A.waterDeep, 0.3), M.moon, -1);
    }
    // 框上 8 朵金云纹
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.2;
      const px = Math.cos(a) * 2.80, py = Math.sin(a) * 2.80;
      at(b, px, py, -0.16, () => {
        circleXY(b, 0, 0, 0, 0.22, 8, A.goldHi, M.goldHi, -1);
        circleXY(b, 0.18, 0.10, 0.02, 0.14, 7, A.gold, M.gold, -1);
        circleXY(b, -0.16, 0.08, 0.02, 0.11, 7, A.gold, M.gold, -1);
      });
    }
    // 顶部挂钩与两条悬挂金链（链到顶棚）
    for (const sx of [-1, 1]) {
      CY(b, sx * 1.05, 3.55, 0, 6, 0.075, 0.075, 0.9, A.goldDk, M.goldDk, { y0: 0 });
      TR(b, sx * 1.05, 3.05, 0, 0.16, 0.05, 10, 3, A.gold, M.gold, 'z');
    }
    // 下方 2 串珍珠
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const py = -2.85 - k * 0.34;
        SP(b, sx * 1.42 + Math.sin(k * 0.9) * 0.10, py, 0.10, 0.145 - k * 0.004, A.pearl, M.pearl, { rings: 2, seg: 5, jitter: 0 });
      }
      TR(b, sx * 1.42, -2.62, 0.10, 0.15, 0.05, 10, 3, A.goldHi, M.goldHi, 'z');
    }
  });
  // 悬挂链（世界局部坐标，从框顶 y = cy+3.1 到顶棚）
  for (const sx of [-1, 1]) {
    const h = 17.35 - (cy + 3.4);
    CY(b, cx + sx * 1.05, cy + 3.4 + h / 2, cz, 5, 0.055, 0.055, h, A.goldDk, M.goldDk);
  }
  item(); // 月镜
  item(); // 珍珠串
}

// ---------------------------------------------------------------- 签名件 ③：玻璃水池
function glassPool(b, cx, cz) {
  const w = 8.4, d = 5.2, rim = 0.42;
  item(); // 池沿
  for (const sz of [-1, 1]) {
    const z = cz + sz * (d / 2 - rim / 2);
    BX(b, cx, 0.16, z, w, 0.32, rim, A.stone, M.stone, { topCol: A.goldDk });
    BX(b, cx, 0.36, z, w + 0.10, 0.10, rim + 0.10, A.gold, M.gold, { topCol: A.goldHi });
    BX(b, cx, 0.44, z - sz * (rim / 2 - 0.05), w - 0.2, 0.06, 0.10, A.goldHi, M.goldHi);
  }
  for (const sx of [-1, 1]) {
    const x = cx + sx * (w / 2 - rim / 2);
    BX(b, x, 0.16, cz, rim, 0.32, d - 2 * rim, A.stone, M.stone, { topCol: A.goldDk });
    BX(b, x, 0.36, cz, rim + 0.10, 0.10, d - 2 * rim + 0.10, A.gold, M.gold, { topCol: A.goldHi });
    BX(b, x - sx * (rim / 2 - 0.05), 0.44, cz, 0.10, 0.06, d - 2 * rim - 0.2, A.goldHi, M.goldHi);
  }
  // 池内暗底 + 发光水面
  const iw = w - 2 * rim, id = d - 2 * rim;
  qXZ(b, cx - iw / 2, cx + iw / 2, cz - id / 2, cz + id / 2, 0.07, A.waterDeep, M.waterDeep || M.water);
  qXZ(b, cx - iw / 2 + 0.08, cx + iw / 2 - 0.08, cz - id / 2 + 0.08, cz + id / 2 - 0.08, 0.22,
    A.waterDp, [0.26, 0.55]);
  qXZ(b, cx - iw / 2 + 0.6, cx + iw / 2 - 0.6, cz - id / 2 + 0.55, cz + id / 2 - 0.55, 0.235,
    mixc(A.waterDp, A.water, 0.45), [0.22, 0.60]);
  // 涟漪：3 圈细环
  for (let k = 0; k < 3; k++) {
    ringXZ(b, cx, cz, 0.26, 1.35 + k * 0.95, 1.30 + k * 0.95, 20, mixc(A.water, A.waterDp, 0.35), [0.34, 0.35], 1);
  }
  // 卵石
  for (let k = 0; k < 9; k++) {
    const a = rr(0, TAU), rad = rr(0.4, 3.4);
    const px = cx + Math.cos(a) * rad * 1.35, pz = cz + Math.sin(a) * rad * 0.72;
    SP(b, px, 0.16 + (k % 3) * 0.02, pz, rr(0.10, 0.19), k % 3 ? mixc(A.sand, A.stone, 0.5) : A.porcShade,
      M.stone, { rings: 2, seg: 5, jitter: 0.15, seed: k * 13 + 1 });
  }
  // 睡莲 3 片
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * TAU + 0.5, rad = 1.1 + k * 1.0;
    const px = cx + Math.cos(a) * rad * 1.3, pz = cz + Math.sin(a) * rad * 0.66;
    circleXZ(b, px, pz, 0.28, 0.62, 11, mixc(A.leaf, A.leafDk, 0.3), M.leaf, 1);
    ringXZ(b, px, pz, 0.30, 0.62, 0.52, 11, A.leafLt, M.leaf, 1);
    for (let j = 0; j < 3; j++) {
      const aa = (j / 3) * TAU;
      SP(b, px + Math.cos(aa) * 0.16, 0.38, pz + Math.sin(aa) * 0.16, 0.14, mixc(A.cherryLt, A.porc, 0.2),
        M.cherry, { rings: 2, seg: 5 });
    }
    SP(b, px, 0.38, pz, 0.09, A.goldHi, M.glowSoft, { rings: 2, seg: 4 });
    ringXZ(b, px, pz, 0.255, 0.95, 0.9, 12, A.water, [0.34, 0.4], 1);
  }
  // 池中锦鲤 4 条
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.9;
    koi(b, cx + Math.cos(a) * 1.5, 0.30, cz + Math.sin(a) * 0.95, rr(0.88, 1.12), a + 1.4,
      k % 2 ? A.fishBlack : A.fishBlue, k % 2 ? A.fishGold : A.coralRed, k);
  }
  // 池内珊瑚 + 4 个鎏金出水兽首
  coralCluster(b, cx - 2.2, 0.22, cz + 1.0, 0.6, A.coralPink, 71);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      atY(b, cx + sx * (w / 2 - 0.7), 0.5, cz + sz * (d / 2 - 0.62), sx * sz > 0 ? -0.7 : 0.7, () => {
        BX(b, 0, 0, 0, 0.42, 0.34, 0.5, A.gold, M.gold, { topCol: A.goldHi });
        SP(b, 0, 0.28, 0.16, 0.15, A.goldHi, M.goldHi, { rings: 2, seg: 6 });
        waterFall(b, 0, 0.36, -0.10, -0.30, 0.16, sx * 3 + sz, A.water, [0.46, 0.3]);
      });
    }
  }
  item(); // 水面涟漪
  item(); // 睡莲
  item(); // 池鱼
}

// ---------------------------------------------------------------- 蓝瓦观景亭
function pavilion(b, cx, cz) {
  const half = 3.30, hs = 2.35;
  item(); // 台基
  BX(b, cx, 0.24, cz, half * 2, 0.48, half * 2, A.stone, M.stone, { topCol: mixc(A.jade, A.stone, 0.35) });
  BX(b, cx, 0.53, cz, half * 2 - 0.28, 0.12, half * 2 - 0.28, A.jadeLt, M.tile, { topCol: mixc(A.jadeLt, A.jadeGlow, 0.4) });
  for (const s of [-1, 1]) {
    BX(b, cx, 0.40, cz + s * (half - 0.12), half * 2 - 0.1, 0.16, 0.14, A.gold, M.gold);
    BX(b, cx + s * (half - 0.12), 0.40, cz, 0.14, 0.16, half * 2 - 0.1, A.gold, M.gold);
  }
  // 台阶（朝水池一侧）
  for (let k = 0; k < 3; k++) {
    BX(b, cx, 0.08 + k * 0.16, cz + half + 0.36 - k * 0.36, 2.6 - k * 0.2, 0.16, 0.9 - k * 0.18,
      mixc(A.stone, A.jade, 0.3), M.stone, { topCol: A.jadeLt });
  }
  item(); // 4 金柱
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      at(b, cx + sx * hs, 0.59, cz + sz * hs, () => {
        cylinder(b, 14, 0.44, 0.38, 0.26, A.goldDk, M.goldDk, { y0: 0 });
        lathe(b, [[0.34, 0], [0.33, 0.22], [0.26, 0.38], [0.24, 4.90], [0.32, 5.12], [0.36, 5.30]], 14, A.gold, M.gold,
          { colFn: (y) => (y > 4.95 ? A.goldHi : A.gold) });
        // 柱头斗拱
        BX(b, 0, 5.34, 0, 0.86, 0.20, 0.86, A.goldHi, M.goldHi);
        BX(b, 0, 5.52, 0, 0.64, 0.18, 0.64, A.gold, M.gold);
        for (let k = 0; k < 2; k++) {
          const a = (k / 2) * TAU + 0.4;
          atY(b, Math.cos(a) * 0.34, 5.36, Math.sin(a) * 0.34, -a, () => {
            BX(b, 0.22, 0.16, 0, 0.30, 0.14, 0.20, A.goldHi, M.goldHi);
          });
        }
      });
    }
  }
  // 楣梁 + 挂落（两向各一道）
  item(); // 檐枋挂落
  for (const sz of [-1, 1]) {
    BX(b, cx, 5.78, cz + sz * hs, hs * 2 + 0.2, 0.22, 0.26, A.gold, M.gold);
    // 挂落：中部镂空云纹格
    at(b, cx, 5.42, cz + sz * hs, () => {
      BX(b, 0, 0, 0, hs * 2 - 0.3, 0.10, 0.14, A.goldHi, M.goldHi);
      for (let k = 0; k < 7; k++) {
        const px = -hs + 0.42 + k * 0.55;
        BX(b, px, 0.22, 0, 0.09, 0.42, 0.12, A.gold, M.gold);
        circleXY(b, px + 0.27, 0.42, 0.02, 0.16, 7, A.goldDk, M.gold, 1);
      }
    });
  }
  for (const sx of [-1, 1]) {
    BX(b, cx + sx * hs, 5.78, cz, 0.26, 0.22, hs * 2 + 0.2, A.gold, M.gold);
  }
  item(); // 蓝瓦攒尖顶
  at(b, cx, 5.94, cz, () => {
    lathe(b, [[5.02, 0.14], [4.72, -0.06], [3.86, 0.54], [2.88, 1.34], [1.88, 2.14], [0.94, 2.84], [0.42, 3.28], [0.20, 3.44]],
      18, A.blueTile, M.tile, { colFn: (y, k) => (k % 2 ? A.blueTileLt : (y < 0.2 ? A.blueTileDk : A.blueTile)) });
    // 檐口金边
    TR(b, 0, 0.16, 0, 4.94, 0.09, 26, 4, A.goldHi, M.goldHi, 'y');
    // 8 条垂脊
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.39;
      bar3(b, [Math.cos(a) * 4.80, 0.06, Math.sin(a) * 4.80], [Math.cos(a) * 0.38, 3.40, Math.sin(a) * 0.38],
        0.13, 0.11, A.goldDk, M.goldDk, [0, 1, 0]);
    }
    // 翘角（8 个金卷）
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU + 0.39;
      const px = Math.cos(a) * 5.02, pz = Math.sin(a) * 5.02;
      const pts = [
        [px, 0.16, pz],
        [px * 1.06, 0.34, pz * 1.06],
        [px * 1.12, 0.52, pz * 1.12],
        [px * 1.10, 0.66, pz * 1.10],
      ];
      tubePath(b, pts, (t) => 0.11 * (1 - 0.4 * t), 4, A.goldHi, M.goldHi, { caps: false });
      SP(b, px * 1.10, 0.66, pz * 1.10, 0.13, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    }
    // 宝顶
    at(b, 0, 3.46, 0, () => {
      lathe(b, [[0.46, 0], [0.40, 0.22], [0.24, 0.44], [0.30, 0.60], [0.16, 0.82]], 12, A.gold, M.gold);
      TR(b, 0, 0.88, 0, 0.20, 0.06, 10, 3, A.goldHi, M.goldHi, 'y');
      SP(b, 0, 1.06, 0, 0.26, A.goldHi, M.goldHi, { rings: 3, seg: 7, jitter: 0.02 });
      lathe(b, [[0.06, 0], [0.045, 0.34], [0.02, 0.62]], 6, A.gold, M.gold);
    });
  });
  // 亭内：矮几 + 2 白瓷坐墩 + 茶具
  item(); // 亭内矮几
  atY(b, cx, 0.59, cz, 0.0, () => {
    BX(b, 0, 0.92, 0, 2.5, 0.14, 1.5, A.goldDk, M.goldDk, { topCol: A.gold });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      BX(b, sx * 1.02, 0.45, sz * 0.56, 0.14, 0.92, 0.14, A.goldDk, M.goldDk);
    }
    // 茶具
    porcBowl(b, 0.34, 0.22, 12);
    BX(b, 0, 1.02, 0.0, 0.0001, 0.0001, 0.0001, A.porc, M.porc); // 占位（可忽略）
    at(b, -0.55, 1.0, 0.18, () => { porcBowl(b, 0.24, 0.16, 10); });
    at(b, 0.62, 1.0, -0.16, () => { porcBowl(b, 0.20, 0.14, 10); });
    BX(b, 0, 1.06, 0.5, 0.9, 0.08, 0.34, A.porc, M.porc); // 卷轴/书
    BX(b, 0, 1.11, 0.5, 0.82, 0.04, 0.28, A.celadon, M.glaz);
  });
  // 亭顶悬挂的水晶铃
  item(); // 水晶铃
  CY(b, cx, (5.40 + 8.10) / 2, cz, 5, 0.045, 0.045, 8.10 - 5.40, A.goldDk, M.goldDk);
  SP(b, cx, 8.20, cz, 0.30, mixc(A.glass, A.porc, 0.3), [0.34, 0.9], { rings: 3, seg: 7, jitter: 0.02 });
  TR(b, cx, 8.46, cz, 0.14, 0.04, 8, 3, A.goldHi, M.goldHi, 'y');
  // 亭外珊瑚
  item(); // 亭侧珊瑚
  coralCluster(b, cx - half - 0.6, 0.02, cz + 1.4, 0.75, A.coralPink, 91);
  coralCluster(b, cx + half + 0.5, 0.02, cz - 1.2, 0.55, A.coralLt, 93);
}

// ---------------------------------------------------------------- 樱花树（落地铜盆）
function blossom(b, s) {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU;
    at(b, Math.cos(a) * 0.16 * s, Math.sin(a) * 0.16 * s, 0.03, () => {
      circleXY(b, 0, 0, 0, 0.16 * s, 5, k % 2 ? A.cherry : mixc(A.cherry, A.porc, 0.32), M.cherry, 1);
    });
  }
  circleXY(b, 0, 0, 0.04, 0.07 * s, 5, A.cherryDk, M.cherry, 1);
}
function cherryTree(b, cx, cz, s, seed) {
  const r2 = mulberry32(seed);
  item(); // 铜盆
  at(b, cx, 0, cz, () => {
    lathe(b, [[1.55, 0], [1.62, 0.16], [1.40, 0.46], [1.46, 0.86], [1.66, 1.12], [1.70, 1.24]], 16, A.bronze, M.bronze,
      { colFn: (y) => (y > 1.0 ? A.gold : A.bronze) });
    TR(b, 0, 1.14, 0, 1.66, 0.075, 16, 3, A.goldHi, M.goldHi, 'y');
    TR(b, 0, 0.48, 0, 1.50, 0.06, 16, 3, A.gold, M.gold, 'y');
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * TAU;
      BX(b, Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95, 0.22, 0.4, 0.22, A.goldDk, M.goldDk);
    }
    circleXZ(b, 0, 0, 1.10, 1.52, 16, A.moss, M.leaf, 1);
  });
  const trunk = [[cx, 1.05, cz], [cx + 0.22 * s, 2.2, cz + 0.10 * s], [cx + 0.10 * s, 3.3, cz + 0.34 * s],
    [cx + 0.42 * s, 4.2, cz + 0.20 * s], [cx + 0.55 * s, 5.05, cz - 0.05 * s]];
  tubePath(b, trunk, (t) => 0.66 * (1 - t) + 0.24 * t, 7, A.bark, M.bark);
  const br = [
    [-2.3, 0.6, 1.0], [2.1, 0.9, -0.8], [-1.2, 1.7, -1.9],
    [-2.8, 2.4, 0.3], [2.6, 2.6, 0.8],
  ];
  for (let k = 0; k < br.length; k++) {
    const ex = br[k][0] * s, ey = br[k][1], ez = br[k][2] * s;
    const base = [trunk[3][0], trunk[3][1] + 0.15, trunk[3][2]];
    const p0 = [base[0], base[1] - 0.3 * (k % 3), base[2]];
    const p1 = [base[0] + ex * 0.34, base[1] + ey * 0.52, base[2] + ez * 0.34];
    const p2 = [base[0] + ex * 0.74, base[1] + ey * 0.86, base[2] + ez * 0.74];
    const p3 = [base[0] + ex * 0.62, base[1] + ey + 2.7 + (k % 3) * 0.45, base[2] + ez * 0.62];
    tubePath(b, [p0, p1, p2, p3], (t) => 0.22 * (1 - t) + 0.05 * t, 5, A.bark, M.bark, { caps: false });
    // 花团：簇状分布
    for (let j = 0; j < 5; j++) {
      const t = 0.30 + j * 0.148;
      const lx = p0[0] + (p3[0] - p0[0]) * t + (r2() - 0.5) * 0.9 * s;
      const ly = p0[1] + (p3[1] - p0[1]) * t + (r2() - 0.5) * 0.7;
      const lz = p0[2] + (p3[2] - p0[2]) * t + (r2() - 0.5) * 0.9 * s;
      const cs = 0.5 + r2() * 0.45;
      for (let m = 0; m < 3; m++) {
        SP(b, lx + (r2() - 0.5) * 0.8 * s, ly + (r2() - 0.5) * 0.6, lz + (r2() - 0.5) * 0.8 * s, cs * (0.30 + r2() * 0.34),
          m === 0 ? A.cherryLt : A.cherry, M.cherry, { rings: 2, seg: 5, jitter: 0.28, seed: k * 31 + j * 7 + m });
      }
      if (j % 3 === 0) {
        atY(b, lx, ly + 0.2, lz, r2() * TAU, () => blossom(b, 1.0 + r2() * 0.7));
      }
    }
  }
  // 树下散落花瓣
  item(); // 落英
  for (let k = 0; k < 10; k++) {
    const a = r2() * TAU, rad = 1.9 + r2() * 2.4;
    atY(b, cx + Math.cos(a) * rad, 0.03, cz + Math.sin(a) * rad, r2() * TAU, () => {
      circleXY(b, 0, 0, 0, 0.12 + r2() * 0.08, 5, k % 3 ? A.cherry : A.cherryLt, M.cherry, 1);
    });
  }
}

// ---------------------------------------------------------------- 鎏金博古架（青花瓷 16 件）
function curioShelf(b, cx, cz, rot, w, h) {
  const dep = 1.55;
  atY(b, cx, 0, cz, rot, () => {
    item(); // 博古架
    // 底座
    BX(b, 0, 0.28, dep / 2, w + 0.36, 0.56, dep + 0.24, A.goldDk, M.goldDk, { topCol: A.gold });
    BX(b, 0, 0.62, dep / 2, w + 0.20, 0.14, dep + 0.10, A.goldHi, M.goldHi);
    // 背板
    qYZ(b, 0.70, h - 0.30, dep - 0.30, dep - 0.14, -w / 2 + 0.14, A.wallDeep, M.wallDk, 1);
    qYZ(b, 0.70, h - 0.30, dep - 0.30, dep - 0.14, w / 2 - 0.14, A.wallDeep, M.wallDk, -1);
    BX(b, 0, (0.70 + h - 0.30) / 2, dep - 0.22, w - 0.28, h - 1.0, 0.16, A.wallDeep, M.wallDk);
    // 四根金立柱
    for (const sx of [-1, 1]) {
      for (const sz of [0, 1]) {
        const zz = sz ? dep - 0.12 : 0.12;
        BX(b, sx * (w / 2 - 0.13), (0.70 + h) / 2, zz, 0.26, h - 0.62, 0.24, A.gold, M.gold);
      }
    }
    // 顶冠
    BX(b, 0, h + 0.10, dep / 2, w + 0.44, 0.26, dep + 0.30, A.gold, M.gold, { topCol: A.goldHi });
    BX(b, 0, h + 0.32, dep / 2, w, 0.18, dep + 0.10, A.goldHi, M.goldHi);
    for (let k = 0; k < 3; k++) {
      const px = -w / 2 + 0.5 + k * ((w - 1) / 2);
      SP(b, px, h + 0.50, dep / 2, 0.14, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
      circleXY(b, px, h + 0.50, dep / 2 + 0.10, 0.20, 7, A.goldDk, M.gold, 1);
    }
    // 层板 + 不规则格心
    const SH = [1.75, 3.35, 4.95, 6.55];
    for (const yy of SH) {
      BX(b, 0, yy, dep / 2, w - 0.24, 0.16, dep - 0.14, A.goldDk, M.goldDk, { topCol: A.gold });
      BX(b, 0, yy + 0.10, dep - 0.16, w - 0.24, 0.08, 0.08, A.goldHi, M.goldHi);
    }
    // 竖向格心（博古架的不规则开间）
    for (const [px, y0, y1] of [[-w * 0.24, 1.75, 3.35], [w * 0.24, 3.35, 4.95], [-w * 0.10, 4.95, 6.55]]) {
      BX(b, px, (y0 + y1) / 2, dep / 2, 0.16, y1 - y0 - 0.16, dep - 0.2, A.gold, M.gold);
    }
    // 青花瓷 16 件
    const rows = [
      { y: 0.70, xs: [-1.36, -0.48, 0.42, 1.32] },
      { y: 1.83, xs: [-1.42, -0.52, 0.44, 1.38] },
      { y: 3.43, xs: [-1.40, -0.54, 0.40, 1.36] },
      { y: 5.03, xs: [-1.44, -0.50, 0.46, 1.34] },
    ];
    let pi = 0;
    for (const row of rows) {
      for (const px of row.xs) {
        at(b, px * (w / 11), row.y, dep / 2, () => {
          const kind = pi % 4;
          if (kind === 0) porcVase(b, 0.62 + (pi % 3) * 0.08, 9);
          else if (kind === 1) porcJar(b, 0.86 + (pi % 3) * 0.10, 9);
          else if (kind === 2) porcBowl(b, 0.36 + (pi % 3) * 0.04, 0.26, 9);
          else { at(b, 0, 0.16, 0, () => porcPlate(b, 0.34, 10)); }
        });
        pi++;
      }
    }
    // 顶部两件大器
    at(b, -w * 0.28, h + 0.34, dep / 2, () => porcVase(b, 1.15, 9));
    at(b, w * 0.24, h + 0.34, dep / 2, () => porcJar(b, 1.55, 9));
  });
  item(); // 瓷器 16 件
}

// ---------------------------------------------------------------- 青白瓷屏风 4 片
function porcelainScreen(b, cx, cz) {
  const n = 4, pw = 2.12, ph = 5.5, gap = 0.06;
  const total = n * pw + (n - 1) * gap;
  item(); // 屏风
  for (let i = 0; i < n; i++) {
    const px = cx - total / 2 + pw / 2 + i * (pw + gap);
    const zoff = (i % 2 ? 0.52 : 0.34);
    const rot = (i % 2 ? -0.15 : 0.15);
    atY(b, px, 0, cz + zoff, rot, () => {
      BX(b, 0, 0.22, 0, pw + 0.14, 0.44, 0.46, A.goldDk, M.goldDk, { topCol: A.gold });
      // 金框
      BX(b, 0, ph / 2 + 0.40, 0, pw, 0.20, 0.22, A.gold, M.gold);
      BX(b, 0, 0.50, 0, pw, 0.18, 0.22, A.gold, M.gold);
      BX(b, -pw / 2 + 0.10, ph / 2 + 0.40, 0, 0.20, ph, 0.22, A.gold, M.gold);
      BX(b, pw / 2 - 0.10, ph / 2 + 0.40, 0, 0.20, ph, 0.22, A.gold, M.gold);
      // 白瓷面（朝厅 +Z 的一面才是正面）
      qXY(b, -pw / 2 + 0.19, pw / 2 - 0.19, 0.60, ph + 0.32, -0.09, A.porcShade, M.glaz, -1);
      qXY(b, -pw / 2 + 0.19, pw / 2 - 0.19, 0.60, ph + 0.32, 0.09, A.porc, M.glaz, 1);
      // 青花云纹（正面）
      const zz = 0.12;
      for (let k = 0; k < 3; k++) {
        const yy = 1.35 + k * 1.45;
        circleXY(b, -0.32 + (k % 2) * 0.5, yy, zz, 0.30, 8, A.cobalt, M.cobalt, 1);
        for (let m = 0; m < 3; m++) {
          const aa = m * 2.1 + k;
          at(b, -0.32 + (k % 2) * 0.5, yy, zz, () => {
            b.quad([Math.cos(aa) * 0.28, Math.sin(aa) * 0.28, 0], [Math.cos(aa + 0.5) * 0.55, Math.sin(aa + 0.5) * 0.55, 0],
              [Math.cos(aa + 0.62) * 0.62, Math.sin(aa + 0.62) * 0.62, 0], [Math.cos(aa + 0.12) * 0.34, Math.sin(aa + 0.12) * 0.34, 0],
              A.cobalt, M.cobalt, [0, 0, 1]);
          });
        }
      }
      at(b, 0, 1.0, zz, () => {
        // 底部青花波带
        for (let k = 0; k < 8; k++) {
          const x0 = -pw / 2 + 0.3 + k * ((pw - 0.6) / 8);
          const x1 = x0 + (pw - 0.6) / 8;
          b.quad([x0, 0, 0], [x1, 0, 0], [x1, 0.30 + (k % 2) * 0.18, 0], [x0, 0.30 + (k % 2) * 0.18, 0], A.cobalt, M.cobalt, [0, 0, 1]);
        }
      });
      // 屏帽（翘角）
      for (const sx of [-1, 1]) {
        at(b, sx * pw / 2, ph + 0.55, 0, () => {
          tubePath(b, [[0, 0, 0], [sx * 0.24, 0.20, 0], [sx * 0.42, 0.30, 0]], (t) => 0.07 * (1 - t * 0.4), 4, A.goldHi, M.goldHi, { caps: false });
        });
      }
      // 珍珠挂坠
      for (let k = 0; k < 3; k++) {
        const px2 = -pw / 2 + 0.5 + k * (pw - 1) / 2;
        for (let m = 0; m < 2; m++) SP(b, px2, 0.38 - m * 0.2, 0.12, 0.09, A.pearl, M.pearl, { rings: 2, seg: 4 });
      }
    });
  }
}

// ---------------------------------------------------------------- 蓝纱灯笼
function silkLantern(b, x, y, z, s, seed) {
  // 吊绳（到顶棚）
  CY(b, x, (y + 0.62 * s + 17.35) / 2, z, 5, 0.045, 0.045, 17.35 - (y + 0.62 * s), A.goldDk, M.goldDk);
  at(b, x, y, z, () => {
    // 灯笼体
    lathe(b, [[0.0, 0], [0.36 * s, 0.10 * s], [0.70 * s, 0.42 * s], [0.90 * s, 0.90 * s], [0.82 * s, 1.30 * s],
      [0.52 * s, 1.58 * s], [0.22 * s, 1.66 * s], [0.10 * s, 1.68 * s]], 10, A.silk, M.silk,
      { colFn: (yy) => (yy < 0.15 * s || yy > 1.5 * s ? A.silkLt : (Math.floor(yy / (0.28 * s)) % 2 ? mixc(A.silk, A.silkLt, 0.45) : A.silk)) });
    // 上金盖 / 下金托
    lathe(b, [[0.30 * s, 0], [0.24 * s, 0.12 * s], [0.10 * s, 0.20 * s]], 10, A.goldHi, M.gold);
    at(b, 0, 1.62 * s, 0, () => lathe(b, [[0.10 * s, 0], [0.26 * s, 0.06 * s], [0.20 * s, 0.16 * s]], 10, A.gold, M.gold));
    TR(b, 0, 1.70 * s, 0, 0.12 * s, 0.035 * s, 8, 3, A.goldHi, M.goldHi, 'y');
    // 流苏
    CY(b, 0, 1.86 * s, 0, 5, 0.035 * s, 0.035 * s, 0.20 * s, A.gold, M.gold, { y0: 0 });
    SP(b, 0, 1.74 * s, 0, 0.075 * s, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU;
      tubePath(b, [[Math.cos(a) * 0.05 * s, 1.80 * s, Math.sin(a) * 0.05 * s],
        [Math.cos(a) * 0.10 * s, 1.55 * s, Math.sin(a) * 0.10 * s],
        [Math.cos(a) * 0.13 * s, 1.36 * s, Math.sin(a) * 0.13 * s]], 0.018 * s, 3, A.silkLt, M.silk, { caps: false });
    }
  });
  item(); // 灯笼
}

// ---------------------------------------------------------------- 家具 / 小件
function porcelainStool(b, x, z, s) {
  at(b, x, 0, z, () => {
    lathe(b, [[0.62 * s, 0], [0.66 * s, 0.10 * s], [0.58 * s, 0.30 * s], [0.60 * s, 0.72 * s], [0.52 * s, 0.86 * s],
      [0.56 * s, 0.94 * s], [0.50 * s, 0.96 * s]], 14, A.porc, M.glaz, { colFn: blueWhite(0.96 * s) });
    TR(b, 0, 0.88 * s, 0, 0.52 * s, 0.05 * s, 14, 3, A.cobalt, M.cobalt, 'y');
    // 两侧金环耳
    for (const sx of [-1, 1]) {
      at(b, sx * 0.58 * s, 0.52 * s, 0, () => torus(b, 0.16 * s, 0.04 * s, 8, 3, A.gold, M.gold, 'z'));
    }
    circleXZ(b, 0, 0, 0.98 * s, 0.48 * s, 12, A.porcShade, M.glaz, 1);
  });
  item();
}
function goldWallSpike(b, x, y, z) {
  // 极简的墙饰金钉（小件，增加成组的细节）
  SP(b, x, y, z, 0.10, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
}

// ---------------------------------------------------------------- 地面
function buildFloor(b) {
  item(); // 青玉地面
  const FY = 0.015;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      const x0 = -19 + i * (38 / 3), x1 = -19 + (i + 1) * (38 / 3);
      const z0 = 0.4 + j * 12.6, z1 = 0.4 + (j + 1) * 12.6;
      qXZ(b, x0, x1, z0, z1, FY, (i + j) % 2 ? mixc(A.jade, A.jadeLt, 0.16) : A.jade, M.tile);
    }
  }
  // 金线嵌边
  const gy = 0.035;
  for (const [x0, x1, z0, z1] of [
    [-18.4, 18.4, 0.72, 1.02], [-18.4, 18.4, 24.98, 25.28],
    [-18.7, -18.4, 0.72, 25.28], [18.4, 18.7, 0.72, 25.28],
    [-8.9, -8.6, 1.2, 25.0], [8.6, 8.9, 1.2, 25.0],
    [-18.7, 18.7, 17.7, 17.9],
  ]) qXZ(b, x0, x1, z0, z1, gy, A.gold, M.gold);
  // 地面上的金色水波纹（8 组）
  item(); // 金水纹
  for (let k = 0; k < 6; k++) {
    const px = -14 + k * 5.2, pz = k % 2 ? 10.4 : 21.0;
    for (let m = 0; m < 2; m++) {
      ringXZ(b, px, pz, gy + 0.004, 0.70 + m * 0.30, 0.62 + m * 0.30, 14, A.gold, M.gold, 1);
    }
  }
  // 水下粼光（贴在玉面上的青色水光纹）
  item();
  for (let k = 0; k < 10; k++) {
    const px = -16.5 + k * 3.5, pz = 10.9 + ((k * 7) % 4) * 3.5;
    for (let m = 0; m < 3; m++) {
      const x0 = px + m * 1.0, z0 = pz + Math.sin(k + m) * 0.6;
      b.quad([x0, 0.048, z0], [x0 + 1.05, 0.048, z0 + 0.16], [x0 + 1.25, 0.048, z0 + 0.10], [x0 + 0.18, 0.048, z0 - 0.12],
        mixc(A.water, A.waterDp, 0.25), [0.16, 0.6], YP);
    }
  }
  // 织金地毯
  item(); // 织金地毯
  const rx0 = -5.7, rx1 = 7.5, rz0 = 4.3, rz1 = 9.3;
  qXZ(b, rx0, rx1, rz0, rz1, 0.030, mixc(A.blueTile, A.cobaltDk, 0.42), M.matte);
  qXZ(b, rx0 + 0.42, rx1 - 0.42, rz0 + 0.42, rz1 - 0.42, 0.036, mixc(A.blueTileLt, A.gold, 0.14), M.matte);
  qXZ(b, rx0 + 0.9, rx1 - 0.9, rz0 + 0.9, rz1 - 0.9, 0.040, mixc(A.blueTile, A.cobalt, 0.30), M.matte);
  for (const [a, c2] of [[0.10, A.gold], [0.16, A.goldHi]]) {
    // 四边金线
    qXZ(b, rx0 + a, rx1 - a, rz0 + a, rz0 + a + 0.10, 0.044, c2, M.gold);
    qXZ(b, rx0 + a, rx1 - a, rz1 - a - 0.10, rz1 - a, 0.044, c2, M.gold);
    qXZ(b, rx0 + a, rx0 + a + 0.10, rz0 + a, rz1 - a, 0.044, c2, M.gold);
    qXZ(b, rx1 - a - 0.10, rx1 - a, rz0 + a, rz1 - a, 0.044, c2, M.gold);
  }
  // 地毯中央金团花
  for (let k = 0; k < 3; k++) {
    ringXZ(b, 0.9, 6.8, 0.046, 0.9 - k * 0.26, 0.78 - k * 0.26, 18, k % 2 ? A.goldHi : A.gold, M.gold, 1);
  }
  // 地毯流苏
  for (let k = 0; k < 14; k++) {
    const px = rx0 + 0.3 + k * ((rx1 - rx0 - 0.6) / 13);
    BX(b, px, 0.045, rz0 - 0.12, 0.10, 0.03, 0.26, A.gold, M.gold);
    BX(b, px, 0.045, rz1 + 0.12, 0.10, 0.03, 0.26, A.gold, M.gold);
  }
  // 地面倒影般的暗色水渍（大块微亮，模拟湿玉）
  item(); // 湿地水光
  for (let k = 0; k < 5; k++) {
    const px = -13 + k * 6.4, pz = 12.5 + (k % 2) * 7.0;
    circleXZ(b, px, pz, 0.028, 1.5 + (k % 3) * 0.8, 14, mixc(A.jade, A.waterDeep, 0.30), [0.10, 0.22], 1);
  }
}

// ---------------------------------------------------------------- 侧墙装饰
function goldFrameYZ(b, x, cy, cz, w, h, t, dep, col, mat) {
  BX(b, x, cy + h / 2 - t / 2, cz, dep, t, w, col, mat);
  BX(b, x, cy - h / 2 + t / 2, cz, dep, t, w, col, mat);
  BX(b, x, cy, cz - w / 2 + t / 2, dep, h - 2 * t, t, col, mat);
  BX(b, x, cy, cz + w / 2 - t / 2, dep, h - 2 * t, t, col, mat);
}
function buildSideWall(b, s) {
  const xw = s * (IX - 0.06);
  const nx = -s;
  // 长金带（两条）
  BX(b, xw + nx * 0.04, 2.86, 13.0, 0.12, 0.22, 25.0, A.gold, M.gold);
  BX(b, xw + nx * 0.04, 14.55, 13.0, 0.14, 0.42, 25.0, A.gold, M.gold);
  BX(b, xw + nx * 0.02, 14.90, 13.0, 0.08, 0.12, 25.0, A.goldHi, M.goldHi);
  // 墙裙
  BX(b, xw + nx * 0.02, 1.80, 13.0, 0.10, 1.72, 25.0, mixc(A.wallDk, A.jade, 0.32), M.wallDk);
  BX(b, xw + nx * 0.05, 0.98, 13.0, 0.08, 0.10, 25.0, A.gold, M.gold);
  // 开间（壁柱 z = 3.4 / 9.0 / 14.6 / 20.2）
  const BAYS = [[0.55, 2.85], [3.95, 8.45], [9.55, 14.05], [15.15, 19.65], [20.75, 25.15]];
  for (let i = 0; i < BAYS.length; i++) {
    const z0 = BAYS[i][0], z1 = BAYS[i][1], zc = (z0 + z1) / 2, w = z1 - z0;
    const yc = 8.6, h = 9.4;
    if (i === 2) {
      // 挂轴对联 + 瓷盘 3 只
      item();
      for (const zz of [zc - 1.15, zc + 1.15]) {
        BX(b, xw + nx * 0.10, yc, zz, 0.10, 6.4, 1.05, A.porc, M.porc, { topCol: A.porcShade });
        BX(b, xw + nx * 0.10, yc + 3.3, zz, 0.16, 0.16, 1.35, A.gold, M.gold);
        BX(b, xw + nx * 0.10, yc - 3.3, zz, 0.16, 0.16, 1.35, A.goldDk, M.goldDk);
        // 墨字（抽象竖行）
        for (let k = 0; k < 5; k++) {
          BX(b, xw + nx * 0.16, yc + 2.4 - k * 1.0, zz + Math.sin(k * 1.7) * 0.16, 0.02, 0.30 + (k % 2) * 0.18, 0.09, A.ink, M.ink);
        }
      }
      for (let k = 0; k < 3; k++) {
        atY(b, xw + nx * 0.12, 12.2, zc - 1.5 + k * 1.5, s * Math.PI / 2, () => porcPlate(b, 0.52, 10));
      }
    } else if (i === 3) {
      // 双鱼鎏金圆牌 + 海波金线
      item();
      goldFrameYZ(b, xw + nx * 0.05, yc, zc, w - 0.9, h - 0.6, 0.20, 0.16, A.gold, M.gold);
      circleYZ(b, xw + nx * 0.16, yc, zc, 2.30, 26, A.wallDeep, M.wallDk, nx);
      ringYZ(b, xw + nx * 0.16, yc, zc, 2.34, 2.14, 26, A.gold, M.gold, nx);
      for (let k = 0; k < 3; k++) {
        circleYZ(b, xw + nx * 0.18, yc - 1.1 + k * 1.1, zc + (k % 2 ? 0.9 : -0.9), 0.16, 8, A.goldHi, M.goldHi, nx);
      }
      // 两条鱼（在 YZ 平面里）
      atY(b, xw + nx * 0.22, yc + 0.55, zc - 1.0, s * Math.PI / 2, () => koi(b, 0, 0, 0, 2.1, 0, A.gold, null, 5));
      atY(b, xw + nx * 0.22, yc - 0.55, zc + 1.0, s * Math.PI / 2 + Math.PI, () => koi(b, 0, 0, 0, 2.1, 0, A.gold, null, 6));
    } else if (i === 1) {
      // 海景大画 + 云纹金框
      item();
      goldFrameYZ(b, xw + nx * 0.05, yc, zc, w - 0.85, h - 0.4, 0.26, 0.18, A.gold, M.gold);
      qYZ(b, yc - h / 2 + 0.45, yc + h / 2 - 0.45, z0 + 0.45, z1 - 0.45, xw + nx * 0.14, mixc(A.wallDk, A.waterDeep, 0.42), M.wallDk, nx);
      qYZ(b, yc - h / 2 + 0.45, yc - 1.4, z0 + 0.45, z1 - 0.45, xw + nx * 0.16, A.waterDeep, M.water, nx);
      // 月亮
      circleYZ(b, xw + nx * 0.18, yc + 2.1, zc + 1.2, 1.25, 22, mixc(A.porc, A.water, 0.25), [0.30, 0.55], nx);
      ringYZ(b, xw + nx * 0.19, yc + 2.1, zc + 1.2, 1.32, 1.24, 22, A.water, M.glowSoft, nx);
      // 金云纹
      for (let k = 0; k < 4; k++) {
        const yy = yc + 0.4 - k * 1.5, zz = zc - 1.6 + (k % 2) * 2.6;
        for (let m = 0; m < 3; m++) {
          circleYZ(b, xw + nx * 0.18, yy + Math.sin(m * 1.6) * 0.26, zz + m * 0.36, 0.26 - m * 0.05, 8, A.gold, M.gold, nx);
        }
      }
      // 深色海浪（几条弧）
      for (let k = 0; k < 5; k++) {
        const yy = yc - 2.4 + k * 0.42;
        qYZ(b, yy, yy + 0.16, z0 + 0.6, z1 - 0.6, xw + nx * 0.19, k % 2 ? A.waterDp : A.cobaltDk, M.water, nx);
      }
    } else if (i === 4) {
      // 窄高屏：珍珠挂坠 + 金框
      item();
      goldFrameYZ(b, xw + nx * 0.05, yc, zc, w - 1.0, h - 1.4, 0.18, 0.14, A.gold, M.gold);
      qYZ(b, yc - 4.0, yc + 4.0, z0 + 0.6, z1 - 0.6, xw + nx * 0.10, mixc(A.wallDk, A.cobaltDk, 0.4), M.wallDk, nx);
      for (let k = 0; k < 7; k++) {
        SP(b, xw + nx * 0.16, yc + 3.0 - k * 1.0, zc, 0.14, A.pearl, M.pearl, { rings: 2, seg: 5 });
      }
    } else {
      // 门侧开间：金框镜面 + 扇
      item();
      goldFrameYZ(b, xw + nx * 0.05, yc, zc, w - 1.1, h - 2.0, 0.18, 0.14, A.gold, M.gold);
      qYZ(b, yc - 3.4, yc + 3.4, z0 + 0.7, z1 - 0.7, xw + nx * 0.10, mixc(A.glassDk, A.wallDeep, 0.55), [0.14, 0.92], nx);
      for (let k = 0; k < 4; k++) {
        qYZ(b, yc - 3.2 + k * 1.6, yc - 3.0 + k * 1.6, z0 + 0.8, z1 - 0.8, xw + nx * 0.13, A.glass, [0.18, 0.9], nx);
      }
    }
  }
  // 壁灯 ×2（每侧墙）
  for (const zz of [6.2, 17.2]) {
    item(); // 壁灯
    at(b, xw + nx * 0.30, 10.6, zz, () => {
      BX(b, 0, 0, 0, 0.18, 0.85, 0.55, A.goldDk, M.goldDk);
      bar3(b, [0, 0.1, 0], [0, 0.30, -nx * 0.55], 0.10, 0.10, A.gold, M.gold, [1, 0, 0]);
      LT(b, 0, 0.34, -nx * 0.55, [[0.30, 0], [0.26, 0.24], [0.16, 0.44], [0.08, 0.54]], 10, A.glass, [0.34, 0.6]);
      SP(b, 0, 0.50, -nx * 0.55, 0.16, A.flame, M.glowHi, { rings: 2, seg: 6 });
      SP(b, 0, 0.68, -nx * 0.55, 0.10, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    });
    goldWallSpike(b, xw + nx * 0.14, 12.4, zz - 1.2);
    goldWallSpike(b, xw + nx * 0.14, 12.4, zz + 1.2);
  }
}

// ---------------------------------------------------------------- 门墙 / 窗墙
function buildDoorWall(b) {
  // 门额金匾
  item();
  BX(b, 0, 16.55, 0.12, 7.4, 1.95, 0.20, A.goldDk, M.goldDk);
  BX(b, 0, 16.55, 0.24, 6.9, 1.55, 0.10, A.gold, M.gold);
  BX(b, 0, 16.55, 0.30, 6.3, 1.10, 0.06, A.wallDeep, M.wallDk);
  for (let k = 0; k < 3; k++) {
    circleXY(b, -1.6 + k * 1.6, 16.55, 0.35, 0.34, 10, mixc(A.gold, A.porc, 0.2), M.goldHi, 1);
    circleXY(b, -1.6 + k * 1.6, 16.55, 0.37, 0.22, 9, A.wallDeep, M.moon, 1);
  }
  for (let k = 0; k < 6; k++) {
    const px = -2.6 + k * 1.04;
    SP(b, px, 15.98, 0.32, 0.10, A.goldHi, M.goldHi, { rings: 2, seg: 4 });
  }
  // 门两侧金柱线脚
  for (const s of [-1, 1]) {
    BX(b, s * 7.05, 7.5, 0.10, 0.30, 14.0, 0.22, A.gold, M.gold);
    BX(b, s * 7.30, 7.5, 0.08, 0.30, 14.0, 0.16, A.goldDk, M.goldDk);
  }
  // 青白瓷屏风（门墙左段）
  porcelainScreen(b, -12.5, 0.30);
  // 门墙右段：两幅挂轴 + 壁龛
  item();
  for (const [px, ww] of [[10.6, 2.4], [14.6, 2.4]]) {
    BX(b, px, 8.2, 0.16, ww + 0.22, 6.6, 0.20, A.gold, M.gold);
    qXY(b, px - ww / 2, px + ww / 2, 5.2, 11.6, 0.30, A.porc, M.porc, 1);
    for (let k = 0; k < 6; k++) {
      BX(b, px + Math.sin(k * 1.9) * ww * 0.22, 10.6 - k * 0.82, 0.34, 0.08, 0.34 + (k % 2) * 0.2, 0.04,
        k % 2 ? A.ink : A.cobalt, M.ink);
    }
    BX(b, px, 11.62, 0.26, ww + 0.6, 0.16, 0.22, A.goldHi, M.goldHi);
    BX(b, px, 4.95, 0.26, ww + 0.6, 0.16, 0.22, A.gold, M.gold);
    for (let k = 0; k < 3; k++) SP(b, px - ww / 2 + 0.3 + k * ww / 2, 4.72, 0.34, 0.10, A.pearl, M.pearl, { rings: 2, seg: 4 });
  }
  // 门口青花大瓮 ×2
  item();
  for (const s of [-1, 1]) {
    at(b, s * 7.9, 0, 0.95, () => {
      lathe(b, [[0.62, 0], [0.78, 0.10], [0.92, 0.42], [0.88, 0.92], [0.66, 1.20], [0.50, 1.30], [0.56, 1.40]],
        14, A.porc, M.glaz, { colFn: blueWhite(1.4) });
      TR(b, 0, 1.36, 0, 0.50, 0.06, 14, 3, A.cobalt, M.cobalt, 'y');
      // 珊瑚枝
      coralCluster(b, 0, 1.36, 0, 0.42, A.coralPink, 300 + s);
    });
  }
  // 门内地面金水纹
  item();
  for (let k = 0; k < 3; k++) {
    circleXZ(b, 0, 2.4 + k * 1.3, 0.045, 2.9 - k * 0.6, 16, A.gold, M.gold, 1);
  }
}
function buildWindowWall(b) {
  // 窗前两侧的珍珠垂帘
  item();
  for (const s of [-1, 1]) {
    const x = s * 9.9;
    CY(b, x, (14.6 + 8.6) / 2, 25.30, 5, 0.05, 0.05, 6.0, A.goldDk, M.goldDk);
    for (let k = 0; k < 9; k++) {
      SP(b, x + Math.sin(k * 0.7) * 0.09, 14.5 - k * 0.66, 25.30, 0.16 - k * 0.004, A.pearl, M.pearl, { rings: 2, seg: 5 });
    }
    for (let k = 0; k < 3; k++) {
      SP(b, x + 0.42, 14.5 - k * 1.8, 25.30, 0.10, A.glass, M.glowSoft, { rings: 2, seg: 4 });
    }
  }
  // 窗侧鎏金云纹托架
  item();
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = s * (11.4 + k * 2.4);
      at(b, x, 14.2, 25.7, () => {
        BX(b, 0, 0, 0, 0.34, 0.30, 0.5, A.gold, M.gold);
        for (let m = 0; m < 2; m++) SP(b, (m - 0.5) * 0.34, 0.30, 0.12, 0.20 - m * 0.03, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
      });
    }
  }
  // 窗前两侧垂流水帘
  item(); // 水帘
  for (const s of [-1, 1]) {
    waterFall(b, s * 7.7, 24.1, 13.6, 0.6, 0.55, s > 0 ? 1.3 : 4.1, A.water, [0.44, 0.32]);
    // 顶部金兽首
    at(b, s * 7.7, 13.7, 24.1, () => {
      BX(b, 0, 0, 0, 0.62, 0.42, 0.5, A.gold, M.gold, { topCol: A.goldHi });
      SP(b, 0, 0.34, 0.18, 0.20, A.goldHi, M.goldHi, { rings: 2, seg: 6 });
    });
    item(); // 兽首
  }
  // 窗台两侧青白瓷大瓶
  item();
  for (const s of [-1, 1]) {
    at(b, s * 12.6, 1.28, 24.6, () => {
      lathe(b, [[0.72, 0], [0.86, 0.12], [1.02, 0.55], [1.05, 1.15], [0.88, 1.55], [0.60, 1.72], [0.66, 1.86]],
        12, A.porc, M.glaz, { colFn: blueWhite(1.9) });
      TR(b, 0, 1.82, 0, 0.62, 0.07, 12, 3, A.cobalt, M.cobalt, 'y');
      // 插花
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU;
        tubePath(b, [[0, 1.8, 0], [Math.cos(a) * 0.3, 2.5, Math.sin(a) * 0.3], [Math.cos(a) * 0.5, 3.1, Math.sin(a) * 0.5]],
          0.035, 3, A.leaf, M.leaf, { caps: false });
        SP(b, Math.cos(a) * 0.5, 3.15, Math.sin(a) * 0.5, 0.28, k % 2 ? A.cherry : A.cherryLt, M.cherry,
          { rings: 2, seg: 5, jitter: 0.2 });
      }
    });
  }
}

// ---------------------------------------------------------------- 顶棚
function buildCeiling(b) {
  // 藻井框架（4 个开间）
  item(); // 藻井
  for (const zc of [3.2, 9.75, 16.25, 22.8]) {
    const z0 = zc - 2.6, z1 = zc + 2.6;
    qXZ(b, -15.2, 15.2, z0, z1, 17.93, mixc(A.wallDeep, A.wallDk, 0.5), M.wallDk);
    // 金框
    BX(b, 0, 17.88, z0, 30.8, 0.14, 0.22, A.gold, M.gold);
    BX(b, 0, 17.88, z1, 30.8, 0.14, 0.22, A.gold, M.gold);
    BX(b, -15.3, 17.88, zc, 0.22, 0.14, 5.4, A.gold, M.gold);
    BX(b, 15.3, 17.88, zc, 0.22, 0.14, 5.4, A.gold, M.gold);
    // 内嵌青光条
    for (const zz of [zc - 2.1, zc + 2.1]) {
      qXZ(b, -14.6, 14.6, zz - 0.10, zz + 0.10, 17.90, mixc(A.water, A.silk, 0.4), [0.36, 0.4]);
    }
    // 金团花
    for (let k = 0; k < 2; k++) {
      const px = -8 + k * 16;
      ringXZ(b, px, zc, 17.86, 0.85, 0.60, 12, A.gold, M.gold, -1);
      circleXZ(b, px, zc, 17.85, 0.56, 12, A.goldHi, M.goldHi, -1);
      SP(b, px, 17.80, zc, 0.14, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    }
  }
  // 中央藻井（八角金环 + 深蓝顶心 + 垂珠）
  item();
  at(b, 0, 17.80, 13.0, () => {
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * TAU, a1 = ((k + 1) / 8) * TAU;
      const p0 = [Math.cos(a0) * 3.0, 0, Math.sin(a0) * 3.0];
      const p1 = [Math.cos(a1) * 3.0, 0, Math.sin(a1) * 3.0];
      bar3(b, p0, p1, 0.20, 0.18, A.gold, M.gold, [0, 1, 0]);
    }
    ringXZ(b, 0, 0, -0.02, 2.85, 2.55, 26, A.goldHi, M.goldHi, -1);
    circleXZ(b, 0, 0, -0.04, 2.52, 26, A.wallDeep, M.moon, -1);
    circleXZ(b, 0, 0, -0.06, 1.45, 22, mixc(A.wallLt, A.waterDeep, 0.4), M.moon, -1);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      SP(b, Math.cos(a) * 1.9, -0.10, Math.sin(a) * 1.9, 0.16, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    }
    // 垂珠
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      for (let m = 0; m < 3; m++) {
        SP(b, Math.cos(a) * 2.6, -0.4 - m * 0.30, Math.sin(a) * 2.6, 0.10 - m * 0.008, A.pearl, M.pearl, { rings: 2, seg: 4 });
      }
    }
  });
  // 顶棚两侧珍珠垂帘 ×2
  item();
  for (const s of [-1, 1]) {
    const x = s * 16.2;
    CY(b, x, (17.6 + 14.4) / 2, 13.2, 5, 0.05, 0.05, 3.2, A.goldDk, M.goldDk);
    for (let k = 0; k < 6; k++) {
      SP(b, x + Math.sin(k) * 0.10, 17.5 - k * 0.56, 13.2, 0.13 - k * 0.004, A.pearl, M.pearl, { rings: 2, seg: 5 });
    }
  }
  // 顶梁金线（沿 z 向 2 道）
  item();
  for (const x of [-10.5, 10.5]) {
    BX(b, x, 17.55, 13.0, 0.40, 0.30, 24.6, A.goldDk, M.goldDk, { topCol: A.gold });
    for (let k = 0; k < 8; k++) {
      SP(b, x, 17.34, 1.8 + k * 3.1, 0.13, A.goldHi, M.goldHi, { rings: 2, seg: 5 });
    }
  }
}

// ================================================================ 主入口
export function buildAquaAssets(b, ctx) {
  ITEMS = 0;
  rnd = mulberry32(R.seed);   // 每次构建重置随机序列 → 确定性
  const S = {
    wallIn: rgb('#123059'),
    wallInMat: M.wall,
    wallOut: rgb('#c9d6dc'),
    wallOutMat: [0.055, 0.32],
    floor: rgb('#0e2438'),
    floorTop: rgb('#123049'),
    floorMat: M.tileDk,
    ceil: rgb('#0a1b32'),
    ceilMat: M.ceil,
    trim: A.gold,
    trimMat: M.gold,
    skirting: mixc(A.wallDk, A.gold, 0.30),
    skirtingMat: M.goldDk,
    pilasterZ: [3.4, 9.0, 14.6, 20.2],
    pilasterCol: mixc(A.wall, A.wallLt, 0.45),
    pilasterMat: M.wallLt,
    beamCol: A.goldDk,
    beamMat: M.goldDk,
    mullions: 4,
    transomY: 9.2,
    mullionCol: A.gold,
    mullionMat: M.gold,
    sillCol: mixc(A.porc, A.gold, 0.28),
    sillMat: M.glaz,
    revCol: mixc(A.wall, A.gold, 0.28),
    revMat: M.goldDk,
    winBandCol: mulc(C.cyanGlow, 1.15),
  };
  buildRoomShell(b, ctx, R, S);

  const mark = (n) => { if (ctx._marks) ctx._marks.push([n, b.i.length / 3]); };
  mark('shell');
  buildFloor(b); mark('floor');
  buildSideWall(b, -1); mark('wallL');
  buildSideWall(b, 1); mark('wallR');
  buildDoorWall(b); mark('doorWall');
  buildWindowWall(b); mark('winWall');
  buildCeiling(b); mark('ceil');
  // 两座签名水族缸：一座左后、一座右中，开口都朝向厅心（背侧建玻璃/水幕）
  aquariumColumn(b, -12.2, 19.0, R.seed + 101, -1.10, 1.60); mark('tankL');
  aquariumColumn(b, 12.5, 12.5, R.seed + 211, 3.05, 1.62); mark('tankR');
  // 月镜（窗前中央上方）
  moonMirror(b, 0, 12.15, 22.85); mark('moon');
  // 玻璃水池
  glassPool(b, 0.6, 14.6); mark('pool');
  // 蓝瓦观景亭（右前角，贴着门墙一侧，不挡入门的窗景）
  pavilion(b, 11.0, 5.0); mark('pavilion');
  // 樱花树（厅中偏左的落地铜盆，view 28 的中景主角）
  cherryTree(b, -6.2, 18.3, 0.92, R.seed + 313); mark('cherry');
  // 鎏金博古架 2 面（左右侧墙）
  curioShelf(b, -(IX - 0.35), 10.0, Math.PI / 2, 10.4, 7.2); mark('shelfL');
  curioShelf(b, (IX - 0.35), 20.0, -Math.PI / 2, 10.4, 7.2); mark('shelfR');
  // 白瓷坐墩 4 个
  porcelainStool(b, -7.4, 14.4, 1.15);
  porcelainStool(b, -7.4, 15.9, 1.15);
  porcelainStool(b, 5.4, 19.4, 1.15);
  porcelainStool(b, 6.9, 20.4, 1.15); mark('stool');
  // 落地珊瑚 2 丛
  coralCluster(b, 7.6, 0.02, 21.4, 0.95, A.coralPink, 401);
  coralCluster(b, -7.2, 0.02, 21.8, 0.82, A.coralLt, 403); mark('coral');
  // 蓝纱灯笼 8 盏（y 9–13）
  const LANTS = [
    [0, 12.45, 11.0, 1.38],
    [-8.4, 11.05, 16.6, 1.12],
    [8.4, 11.05, 16.6, 1.12],
    [-13.9, 11.65, 6.4, 1.00],
    [14.2, 11.20, 7.6, 1.00],
    [-6.3, 12.60, 20.9, 0.95],
    [6.3, 12.60, 20.9, 0.95],
    [-10.6, 12.20, 10.4, 0.90],
  ];
  for (const [lx, ly, lz, ls] of LANTS) silkLantern(b, lx, ly, lz, ls, lx * 13 + lz);
  // 悬空的小水母（静态魔法感）
  item(); // 浮游水母
  for (let k = 0; k < 4; k++) {
    const px = rr(-15, 15), pz = rr(4, 23), py = rr(6.5, 13.5);
    at(b, px, py, pz, () => {
      EL(b, 0, 0, 0, 0.34, 0.24, 0.34, 8, 4, mixc(A.silkLt, A.glass, 0.5), [0.34, 0.4]);
      for (let m = 0; m < 5; m++) {
        const a = (m / 5) * TAU;
        b.quad([Math.cos(a) * 0.05, -0.20, Math.sin(a) * 0.05], [Math.cos(a + 0.5) * 0.05, -0.20, Math.sin(a + 0.5) * 0.05],
          [Math.cos(a + 0.35) * 0.24, -0.85, Math.sin(a + 0.35) * 0.24], [Math.cos(a) * 0.22, -0.85, Math.sin(a) * 0.22],
          A.silk, [0.28, 0.2], [0, 0, 1]);
      }
    });
  }

  // ---------------------------------------------------------------- 灯光（世界坐标！）
  const P = (x, y, z) => R.toWorld([x, y, z]);
  const warm = mulc(C.warmGlow, 1.02);
  const cyan = mixc(C.cyanGlow, C.glass, 0.40);
  const moonC = mixc(C.cyanGlow, C.ambSky, 0.42);
  ctx.points.push({ p: P(0, 12.6, 12.6), col: warm, range: 46, int: 3.0 });
  ctx.points.push({ p: P(-10.6, 8.2, 17.6), col: cyan, range: 26, int: 2.5 });
  ctx.points.push({ p: P(10.6, 8.2, 17.6), col: cyan, range: 26, int: 2.5 });
  ctx.points.push({ p: P(0, 11.9, 22.6), col: moonC, range: 28, int: 2.3 });
  ctx.points.push({ p: P(0.6, 4.4, 14.6), col: mixc(C.cyanGlow, C.glass, 0.5), range: 20, int: 1.55 });
  ctx.points.push({ p: P(0, 8.6, 4.0), col: mulc(C.warmGlow, 0.95), range: 30, int: 2.4 });

  // ---------------------------------------------------------------- 静态光斑 billboard（≤24）
  const L = (x, y, z, size, alpha, shape, col) =>
    ctx.lanterns.push({ p: P(x, y, z), size, rot: 0, alpha, shape, col });
  L(0, 12.45, 11.0, 6.2, 0.46, 1, mixc(C.warmGlow, C.cyanGlow, 0.30));
  L(0, 12.45, 11.0, 2.2, 0.78, 0, mulc(C.warmGlow, 1.15));
  L(-12.2, 10.9, 19.0, 4.4, 0.40, 1, cyan);
  L(12.2, 10.9, 19.0, 4.4, 0.40, 1, cyan);
  L(0, 12.15, 22.85, 5.6, 0.42, 1, moonC);
  L(0, 12.15, 22.85, 2.0, 0.72, 0, mixc(C.cyanGlow, C.glass, 0.5));
  L(0.6, 1.1, 14.6, 6.6, 0.32, 0, mixc(C.cyanGlow, C.glass, 0.55));
  L(-8.4, 11.05, 16.6, 2.2, 0.44, 1, mixc(C.cyanGlow, C.silk !== undefined ? C.cyanGlow : C.glass, 0.5));
  L(8.4, 11.05, 16.6, 2.2, 0.44, 1, cyan);
  L(-13.9, 11.65, 6.4, 2.0, 0.42, 0, mixc(C.warmGlow, C.lampRed, 0.18));
  L(14.2, 11.20, 7.6, 2.0, 0.42, 0, cyan);
  L(-6.3, 12.60, 20.9, 1.7, 0.42, 0, mixc(C.cyanGlow, C.glass, 0.5));
  L(6.3, 12.60, 20.9, 1.7, 0.42, 0, mixc(C.cyanGlow, C.glass, 0.5));
  L(-10.6, 12.20, 10.4, 1.7, 0.40, 0, mixc(C.warmGlow, C.cyanGlow, 0.45));
  L(-7.7, 7.6, 24.1, 2.8, 0.30, 0, mixc(C.cyanGlow, C.glass, 0.5));
  L(7.7, 7.6, 24.1, 2.8, 0.30, 0, mixc(C.cyanGlow, C.glass, 0.5));
  L(-IX + 0.6, 10.8, 6.2, 2.0, 0.30, 0, mulc(C.warmGlow, 1.0));
  L(IX - 0.6, 10.8, 17.2, 2.0, 0.30, 0, mulc(C.warmGlow, 1.0));
  L(0, 16.0, 13.0, 4.2, 0.30, 1, mixc(C.cyanGlow, C.glass, 0.55));
  L(-12.2, 1.4, 22.2, 3.0, 0.28, 0, cyan);
  L(12.2, 1.4, 22.2, 3.0, 0.28, 0, cyan);
  L(-14.9, 9.0, 4.6, 3.2, 0.26, 0, mixc(C.warmGlow, C.lampRed, 0.28));
  L(0, 7.2, 1.6, 2.6, 0.34, 1, mulc(C.warmGlow, 1.0));

  ctx.props.roomAqua = { items: ITEMS, tris: b.i.length / 3 };
}

// 世界摆放（world.js 调这个）
export function buildAquaRoom(b, ctx) {
  b.push(R.frame());
  buildAquaAssets(b, ctx);
  b.pop();
}

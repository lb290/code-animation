// promenade.js — ROUND 17 · 「星海长廊 THE STARSEA PROMENADE」的房子本身：
// 廊桥、吊索、四间房之间的立面、水晶拱顶、中央月针塔、名牌、廊灯。
// 四间房的室内由 room-{astral,prism,bloom,aqua}.js 各自建。
//
// 与 Round 16 的悬灯画廊（room-gallery.js）同一套局部坐标系，但美术方向相反：
//   · 画廊是「黄铜 + 纸灯笼 + 坡屋顶」的暖色灯阁；
//   · 长廊是「白铜 + 水晶 + 玻璃拱」的冷色星廊（窗里透出冷白/青色光）。
// 全部建在长廊**外壳系**（S 系，见 interiors-plan.js）：world.js 用 promShellFrame() 摆放，
// 变换里不含 bridgeZ1 偏移 —— 桥面 = [bridgeZ0, bridgeZ1]，房门墙 = bridgeZ1（房间自己用 promFrame()，z=0 才是门墙）。
//   x = 沿桥（切向），y = 上，z = 径向外（朝窗外），y = 49 ⇔ 世界 -37 = 环带底面。
import { box, cylinder, sphere, lathe, bar3, railing, tubePath, m4, mulc, mixc, rgb } from './engine.js';
import { C } from './palette.js';
import { PROM, ROOMS_PROM, ppt } from './interiors-plan.js';

const DECK_Y = 0;
const RING_BOTTOM = 49;             // 局部 y：环带底面（吊索锚固高度）
const ROOF_Y = PROM.roomH + 1.0;    // 房间外壳顶板上表面（局部 y=19）
const RZ = PROM.bridgeZ1 + PROM.roomD / 2;  // 房间中心 z = 21

// 长廊自己的色板：白铜 / 冰蓝水晶 / 淡金
const L = {
  white: rgb('#eef4fb'),
  whiteDk: rgb('#c9d6e6'),
  whiteDp: rgb('#9aa9bd'),
  gold: rgb('#e8cf94'),
  goldDk: rgb('#b08c4e'),
  ice: rgb('#bfeaf8'),
  cyan: rgb('#7ff0dc'),
  deep: rgb('#2c4a6e'),
  crystal: rgb('#d8f4ff'),
};
const M = {
  white: [0.06, 0.34], gold: [0.09, 0.82], goldD: [0.05, 0.6],
  ice: [0.14, 0.5], glass: [0.07, 0.72], glow: [0.72, 0.24], glassGlow: [0.30, 0.3],
  crystal: [0.55, 0.7], dark: [0.03, 0.28],
};

// 拱顶剖面：z ∈ [z0, z1]，spring 在 y0，矢高 rise（bowstring 弧）
const VAULT = { z0: PROM.bridgeZ1 - 0.4, z1: PROM.bridgeZ1 + PROM.roomD + 0.4, y0: ROOF_Y + 0.25, rise: 4.9 };
function vaultY(t) { return VAULT.y0 + VAULT.rise * Math.sin(Math.PI * t); }
function vaultZ(t) { return VAULT.z0 + (VAULT.z1 - VAULT.z0) * t; }
// 外法线（y-z 平面内）
function vaultN(t) {
  const dy = VAULT.rise * Math.PI * Math.cos(Math.PI * t);
  const dz = VAULT.z1 - VAULT.z0;
  const n = Math.hypot(dz, dy) || 1;
  return [0, dz / n, -dy / n];
}

export function promenadeLights(ctx) {
  const add = (p, col, range, int) => ctx.points.push({ p, col, range, int });
  const W = (x, y, z) => ppt(x, y, z);
  // 每间门口一盏迎宾灯（冷白偏青），桥上两盏，中央一盏
  for (const R of ROOMS_PROM) add(W(R.cx, 7.5, 8.6), mixc(L.cyan, C.warmGlow, 0.35), 30, 1.4);
  add(W(-52, 5.6, -3), mixc(L.ice, L.cyan, 0.4), 30, 1.05);
  add(W(52, 5.6, -3), mixc(L.ice, L.cyan, 0.4), 30, 1.05);
  add(W(0, 16, 20), mulc(L.gold, 1.0), 44, 1.15);
}

export function promenadeLanterns(ctx) {
  const W = (x, y, z) => ppt(x, y, z);
  const Lb = (p, size, col, alpha, shape = 1) => ctx.lanterns.push({ p, size, rot: 0, alpha, shape, col });
  // 桥内沿 13 盏星灯
  for (let i = -6; i <= 6; i++) Lb(W(i * 16, 5.0, -8.6), 3.0, mulc(L.crystal, 1.1), 0.44);
  // 每间房：门口上方 + 屋脊
  for (const R of ROOMS_PROM) {
    Lb(W(R.cx, PROM.roomH - 1.1, 8.8), 2.4, mulc(L.crystal, 1.05), 0.5);
    Lb(W(R.cx, ROOF_Y + 6.2, 21), 4.4, mixc(L.cyan, L.gold, 0.3), 0.32);
  }
  // 拱顶两端（从外侧看是两条发光的玻璃山墙）
  for (const R of ROOMS_PROM) {
    Lb(W(R.cx - 15.4, ROOF_Y + 2.6, 21), 3.0, mulc(L.ice, 1.0), 0.24);
    Lb(W(R.cx + 15.4, ROOF_Y + 2.6, 21), 3.0, mulc(L.ice, 1.0), 0.24);
  }
  Lb(W(0, RING_BOTTOM - 5.0, 20), 8.0, mulc(L.crystal, 1.05), 0.4);
  Lb(W(0, 9.0, 34.5), 3.6, mulc(L.cyan, 1.0), 0.28);
}

// 一间房的玻璃拱顶（6 榀拱肋 + 拱间玻璃瓦 + 两端玻璃山墙 + 屋脊灯）
function buildVault(b, cx) {
  const BAYS = 6, ARC = 11;
  const xs = [];
  for (let k = 0; k <= BAYS; k++) xs.push(cx - 15.2 + (30.4 * k) / BAYS);
  // 玻璃瓦：拱间 6 段 × 弧上 11 条
  for (let k = 0; k < BAYS; k++) {
    for (let j = 0; j < ARC; j++) {
      const t0 = j / ARC, t1 = (j + 1) / ARC;
      const y0 = vaultY(t0), y1 = vaultY(t1), z0 = vaultZ(t0), z1z = vaultZ(t1);
      const n0 = vaultN((t0 + t1) / 2);
      // 明暗交替：读得出"一格格玻璃"
      const bright = (j % 2 === 0 || k % 2 === 0) ? 1.0 : 0.86;
      const col = mulc(mixc(L.whiteDp, L.ice, 0.55 + (j % 2) * 0.2), bright);
      b.quad([xs[k], y0, z0], [xs[k + 1], y0, z0], [xs[k + 1], y1, z1z], [xs[k], y1, z1z], col, M.glass, n0);
    }
  }
  // 拱肋（白铜弧）
  for (let k = 0; k <= BAYS; k++) {
    const pts = [];
    for (let j = 0; j <= ARC; j++) pts.push([xs[k], vaultY(j / ARC), vaultZ(j / ARC)]);
    tubePath(b, pts, 0.19, 4, L.white, M.white, { caps: false });
  }
  // 纵向檩条（3 道）
  for (const t of [0.14, 0.5, 0.86]) {
    const y = vaultY(t), z = vaultZ(t);
    b.quad([cx - 15.2, y - 0.1, z], [cx + 15.2, y - 0.1, z], [cx + 15.2, y + 0.13, z], [cx - 15.2, y + 0.13, z], L.white, M.white, vaultN(t));
  }
  // 两端玻璃山墙（把拱顶腔体封住，从侧面看是两片发光玻璃扇）
  for (const s of [-1, 1]) {
    const x = cx + s * 15.25;
    for (let j = 1; j < ARC - 1; j++) {
      const t0 = j / ARC, t1 = (j + 1) / ARC;
      const h0 = vaultY(t0) - VAULT.y0, h1 = vaultY(t1) - VAULT.y0;
      if (h0 < 1e-3 && h1 < 1e-3) continue;
      const n = [s, 0, 0];
      b.quad([x, VAULT.y0, vaultZ(t0)], [x, vaultY(t0), vaultZ(t0)], [x, vaultY(t1), vaultZ(t1)], [x, VAULT.y0, vaultZ(t1)], mulc(L.ice, 0.92), M.glass, n);
    }
    // 山墙金边框
    const pts = [[x, VAULT.y0 - 0.2, VAULT.z0 - 0.2]];
    for (let j = 0; j <= ARC; j++) pts.push([x, vaultY(j / ARC), vaultZ(j / ARC)]);
    pts.push([x, VAULT.y0 - 0.2, VAULT.z1 + 0.2]);
    tubePath(b, pts, 0.14, 4, L.gold, M.gold, { caps: false });
  }
  // 屋脊灯庭：金色灯亭 + 水晶球 + 尖
  b.push(m4.translate([cx, ROOF_Y + 5.4, RZ]));
  box(b, 2.0, 1.3, 2.0, L.white, M.white, { topCol: L.gold });
  b.pop();
  b.push(m4.translate([cx, ROOF_Y + 6.5, RZ]));
  sphere(b, 0.85, mulc(L.crystal, 1.2), [0.6, 0.5], { rings: 3, seg: 8, jitter: 0 });
  b.pop();
  b.push(m4.translate([cx, ROOF_Y + 7.6, RZ]));
  lathe(b, [[0.5, 0], [0.24, 0.9], [0.06, 1.7]], 8, L.gold, M.gold, { smooth: false });
  b.pop();
}
export function buildPromenadeShell(b, ctx) {
  const { bridgeHalfX, bridgeZ0, bridgeZ1, railH } = PROM;
  const deckLen = bridgeHalfX * 2;
  const deckZ = (bridgeZ0 + bridgeZ1) / 2;
  const deckD = bridgeZ1 - bridgeZ0;
  const at = (x, y, z) => b.push(m4.translate([x, y, z]));

  // ---- 桥面：白石板 + 中央青色光带 + 两侧金线 ---------------------------------
  at(0, DECK_Y - 0.65, deckZ);
  box(b, deckLen, 1.3, deckD, L.white, M.white, { topCol: mulc(L.whiteDk, 1.0), bottomCol: mulc(L.deep, 0.9) });
  b.pop();
  at(0, DECK_Y + 0.02, deckZ);
  box(b, deckLen - 2.4, 0.10, 1.9, mulc(L.cyan, 1.0), [0.44, 0.3]);   // 中央光带
  b.pop();
  for (const z of [bridgeZ0 + 0.5, bridgeZ1 - 0.5]) {
    at(0, DECK_Y + 0.02, z);
    box(b, deckLen, 0.09, 0.55, L.gold, M.gold);
    b.pop();
  }
  // 石板缝
  for (let i = -12; i <= 12; i++) {
    at(i * 8, DECK_Y + 0.01, deckZ);
    box(b, 0.16, 0.05, deckD - 0.8, mulc(L.whiteDk, 0.95), M.dark);
    b.pop();
  }
  // 桥底：两根纵梁 + 横肋 + 青色龙骨灯
  for (const z of [-6.0, 6.0]) {
    at(0, -1.95, z);
    box(b, deckLen - 3.0, 0.85, 0.75, L.goldDk, M.goldD, { topCol: L.gold });
    b.pop();
  }
  for (let i = -12; i <= 12; i++) {
    at(i * 8, -1.95, deckZ);
    box(b, 0.5, 0.8, deckD - 1.2, L.whiteDp, M.dark);
    b.pop();
  }
  at(0, -2.9, deckZ);
  box(b, deckLen - 12, 0.3, 0.6, mulc(L.cyan, 1.05), [0.6, 0.2]);
  b.pop();
  // 桥底吊灯（水晶水滴）
  for (let i = -4; i <= 4; i++) {
    const x = i * 21;
    tubePath(b, [[x, -3.2, deckZ], [x, -5.6, deckZ]], 0.07, 3, L.goldDk, M.goldD, { caps: false });
    at(x, -6.9, deckZ);
    sphere(b, 0.62, mulc(L.crystal, 1.15), [0.62, 0.5], { rings: 3, seg: 7, jitter: 0 });
    b.pop();
  }

  // ---- 桥栏（内沿）与 13 盏星灯 ----------------------------------------------
  at(0, DECK_Y, bridgeZ0 + 0.4);
  railing(b, deckLen, railH, L.gold, M.gold, { n: 40 });
  b.pop();
  // 两端封口
  for (const s of [-1, 1]) {
    b.push(m4.mul(m4.translate([s * (bridgeHalfX - 0.4), DECK_Y, deckZ]), m4.rotY(Math.PI / 2)));
    railing(b, deckD - 0.8, railH, L.gold, M.gold, { n: 6 });
    b.pop();
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 16;
    // 灯柱：细金柱 + 水晶球 + 顶部小尖
    at(x, DECK_Y, bridgeZ0 + 0.55);
    cylinder(b, 8, 0.26, 0.2, railH + 2.5, L.gold, M.gold, { y0: 0, caps: false });
    b.pop();
    at(x, DECK_Y + railH + 2.7, bridgeZ0 + 0.55);
    sphere(b, 0.72, mulc(L.crystal, 1.2), [0.6, 0.5], { rings: 3, seg: 8, jitter: 0 });
    b.pop();
    at(x, DECK_Y + railH + 3.4, bridgeZ0 + 0.55);
    lathe(b, [[0.5, 0], [0.26, 0.7], [0.07, 1.3]], 8, L.gold, M.gold, { smooth: false });
    b.pop();
  }

  // ---- 吊索：7 组双索落在桥内沿（z ≈ -8.4 / -6.6），吊到环带底面 -------------
  // R21：原来一对索站在走道中线（z = -3.3 / +5.1）—— 一根在走道中间、一根贴门口；
  // 现在整对收到桥内沿，走道 z ∈ [-4, +6] 完全净空。索脚板 / 环带锚固 / 横撑跟着走，
  // 索脚板外沿收在桥栏（z = bridgeZ0 + 0.4 = -8.6）内侧，不越出桥面轮廓。
  const HANG_Z = [-8.4, -6.6];
  for (let i = -3; i <= 3; i++) {
    const x = i * 30;
    for (const hz of HANG_Z) {
      bar3(b, [x, DECK_Y - 1.0, hz], [x, RING_BOTTOM, hz], 0.16, 0.16, L.gold, M.gold);
    }
    // 索脚铸件（一块落在桥面上的板，托住两条索）
    at(x, DECK_Y - 0.4, -7.275);
    box(b, 2.6, 1.1, 2.55, L.white, M.white, { topCol: L.gold });
    b.pop();
    // 环带侧锚固（一根横梁把这对索吊在环带底面）
    at(x, RING_BOTTOM - 0.9, -7.5);
    box(b, 2.2, 1.5, 2.6, L.goldDk, M.goldD, { topCol: L.gold });
    b.pop();
    // 横撑：把两条索在 y=26 处连成一片
    bar3(b, [x, 26, HANG_Z[0]], [x, 26, HANG_Z[1]], 0.2, 0.2, L.goldDk, M.goldD);
  }
  // 外侧拉索（从屋脊外沿拉回环带下沿）
  for (const cx of [-96, -64, -32, 0, 32, 64, 96]) {
    tubePath(b, [[cx, ROOF_Y + 5.0, 34.2], [cx, ROOF_Y + 11.0, 28.0], [cx, RING_BOTTOM - 1.5, 10.5]], 0.16, 5, L.goldDk, M.goldD, { caps: false });
  }

  // ---- 每间房：玻璃拱顶 + 名牌 + 门口台阶 + 窗外檐光 --------------------------
  for (const R of ROOMS_PROM) {
    const cx = R.cx;
    buildVault(b, cx);
    // 檐口金线（桥侧 + 外侧）
    for (const z of [PROM.bridgeZ1 + 0.5, PROM.bridgeZ1 + PROM.roomD + 0.6]) {
      at(cx, ROOF_Y + 0.12, z);
      box(b, 31.0, 0.26, 0.42, L.gold, M.gold);
      b.pop();
    }
    // 外侧檐下青色灯带（从太空看是长廊的一排冷光）
    at(cx, ROOF_Y - 0.5, PROM.bridgeZ1 + PROM.roomD + 1.5);
    box(b, 30.0, 0.3, 0.4, mulc(L.cyan, 1.15), [0.6, 0.2]);
    b.pop();
    // 名牌（桥侧）：白珐琅 + 金色边框
    at(cx, 16.2, PROM.bridgeZ1 - PROM.wallT - 0.16);
    box(b, 10.4, 2.1, 0.28, L.white, M.white, { topCol: L.gold });
    b.pop();
    at(cx, 15.1, PROM.bridgeZ1 - PROM.wallT - 0.24);
    box(b, 8.8, 0.24, 0.14, mulc(L.cyan, 1.15), [0.6, 0.2]);
    b.pop();
    // R21：名牌原先悬空 → 从牌匾上沿加 2 根 0.18 见方黄铜吊杆吊到檐底，
    // 再加 2 根斜撑从牌匾上沿撑回门墙（z = 7.9）。全部 z ≤ 7.9，不进房间空腔。
    {
      const nameTop = 16.2 + 2.1 / 2;          // 17.25 牌匾上沿
      const eaveBot = 18.55;                    // 檐底（房间顶板底 / 檐口箱底）
      const rodZ = PROM.bridgeZ1 - PROM.wallT - 0.16;   // 6.94，与牌匾同面
      for (const s of [-1, 1]) {
        const sx = cx + s * 4.0;
        at(sx, (nameTop - 0.08 + eaveBot + 0.05) / 2, rodZ);
        box(b, 0.18, eaveBot + 0.05 - (nameTop - 0.08), 0.18, L.gold, M.gold, { topCol: L.gold });
        b.pop();
        bar3(b, [sx, nameTop - 0.06, rodZ], [sx, 17.95, PROM.bridgeZ1 - 0.1], 0.18, 0.18, L.goldDk, M.goldD);
      }
    }
    // 门两侧壁柱灯
    for (const s of [-1, 1]) {
      at(cx + s * 9.4, 12.2, PROM.bridgeZ1 - PROM.wallT - 0.1);
      box(b, 0.5, 1.6, 0.4, L.gold, M.gold);
      b.pop();
      at(cx + s * 9.4, 12.2, PROM.bridgeZ1 - PROM.wallT - 0.3);
      box(b, 0.22, 1.1, 0.16, mulc(L.crystal, 1.2), [0.65, 0.2]);
      b.pop();
    }
    // 门口台阶
    at(cx, -0.12, PROM.bridgeZ1 + 0.9);
    box(b, 14.2, 0.22, 1.6, L.whiteDk, M.dark, { topCol: L.white });
    b.pop();
  }

  // ---- 房间之间的立面：三座"水晶拱门"（桥上看是发光的竖窗）--------------------
  for (const gx of [-56, 0, 56]) {
    // 主体墙
    at(gx, 9.5, 30.2);
    box(b, 16, 19.0, 1.6, L.whiteDk, M.white, { topCol: mulc(L.white, 1.02), bottomCol: L.whiteDp });
    b.pop();
    // 拱门洞（假门：只是一个凹进去的发光壁龛，不连通）
    at(gx, 7.2, 29.25);
    box(b, 8.6, 14.4, 0.5, mulc(L.deep, 0.95), M.dark);
    b.pop();
    // 三格竖窗（中间青、两侧冰白）
    for (let k = -1; k <= 1; k++) {
      at(gx + k * 2.9, 7.6, 29.0);
      box(b, 1.9, 11.6, 0.22, mulc(k === 0 ? L.cyan : L.crystal, 1.12), [0.52, 0.24]);
      b.pop();
      at(gx + k * 2.9, 7.6, 28.9);
      box(b, 2.5, 12.2, 0.14, L.goldDk, M.goldD);
      b.pop();
    }
    // 拱顶（半圆）
    for (let j = 0; j < 10; j++) {
      const a0 = (Math.PI * j) / 10, a1 = (Math.PI * (j + 1)) / 10;
      const R0 = 4.3;
      const p0 = [gx + R0 * Math.cos(a0), 14.4 + R0 * Math.sin(a0), 29.0];
      const p1 = [gx + R0 * Math.cos(a1), 14.4 + R0 * Math.sin(a1), 29.0];
      b.quad([gx + R0 * 0.72 * Math.cos(a0), 14.4 + R0 * 0.72 * Math.sin(a0), 29.0],
        [gx + R0 * 0.72 * Math.cos(a1), 14.4 + R0 * 0.72 * Math.sin(a1), 29.0], p1, p0, mulc(L.ice, 0.9), M.glass, [0, 0, -1]);
    }
    // 金拱边 + 檐口 + 勒脚
    const arch = [];
    arch.push([gx - 4.9, 6.6, 28.9]);
    for (let j = 0; j <= 12; j++) {
      const a = Math.PI - (Math.PI * j) / 12;
      arch.push([gx + 4.9 * Math.cos(a), 14.4 + 4.9 * Math.sin(a), 28.9]);
    }
    arch.push([gx + 4.9, 6.6, 28.9]);
    tubePath(b, arch, 0.22, 4, L.gold, M.gold, { caps: false });
    at(gx, 19.35, 30.2);
    box(b, 18, 0.7, 2.1, L.gold, M.gold, { topCol: L.gold });
    b.pop();
    // Round 20：勒脚 18 → 17 m（原来两端各插进邻室内 0.2 m）
    at(gx, -0.4, 30.2);
    box(b, 17, 1.1, 2.0, L.whiteDp, M.dark);
    b.pop();
    // 拱顶小灯
    at(gx, 20.6, 30.2);
    sphere(b, 0.5, mulc(L.crystal, 1.2), [0.6, 0.5], { rings: 3, seg: 7, jitter: 0 });
    b.pop();
  }

  // ---- 中央月针塔：四根细金柱从桥面直抵环带底面 -------------------------------
  const tw = 4.6, tz0 = 13.0, tz1 = 26.5, tzc = (tz0 + tz1) / 2;
  for (const sx of [-1, 1]) {
    for (const z of [tz0, tz1]) {
      at(sx * tw, 0, z);
      cylinder(b, 10, 0.72, 0.56, RING_BOTTOM, L.gold, M.gold, { y0: 0, caps: false });
      b.pop();
    }
  }
  // 中央发光水晶柱（塔心，从基座到塔顶灯室）
  at(0, 3.0, tzc);
  cylinder(b, 10, 0.9, 0.9, RING_BOTTOM - 10.5, mulc(L.crystal, 1.05), [0.42, 0.3], { y0: 0, caps: false });
  b.pop();
  // 横撑与斜撑（每 9 m 一圈）
  for (let k = 1; k <= 5; k++) {
    const y = k * 9.2;
    for (const z of [tz0, tz1]) {
      at(0, y, z);
      box(b, tw * 2, 0.24, 0.24, L.goldDk, M.goldD);
      b.pop();
    }
    for (const sx of [-1, 1]) {
      at(sx * tw, y, tzc);
      box(b, 0.24, 0.24, tz1 - tz0, L.goldDk, M.goldD);
      b.pop();
    }
    // 斜撑（交替方向）
    for (const zz of [tz0, tz1]) {
      for (const sx of [-1, 1]) {
        bar3(b, [sx * tw, y, zz], [sx * tw, y - 4.6, zz + (k % 2 ? 4.5 : -4.5)], 0.12, 0.12, L.goldDk, M.goldD);
      }
    }
  }
  // 塔顶灯室 + 月盘
  at(0, RING_BOTTOM - 5.2, tzc);
  box(b, tw * 2 + 1.8, 4.6, tz1 - tz0 + 1.8, L.white, M.white, { topCol: L.gold, bottomCol: L.whiteDp });
  b.pop();
  for (const [zz, col] of [[tz1 + 1.0, L.crystal], [tz0 - 1.0, L.cyan]]) {
    at(0, RING_BOTTOM - 5.0, zz);
    box(b, 6.2, 3.3, 0.3, mulc(col, 1.18), [0.6, 0.24]);
    b.pop();
  }
  // 月盘（垂直圆盘：环向的法线，远看是长廊中央一轮冷月）
  at(0, RING_BOTTOM - 5.2, tz1 + 1.5);
  b.push(m4.rotX(Math.PI / 2));
  lathe(b, [[2.7, 0], [2.8, 0.3], [2.4, 0.6]], 20, L.gold, M.gold, { smooth: false });
  b.pop();
  b.pop();
  // 基座
  at(0, 1.3, tzc);
  box(b, tw * 2 + 2.4, 2.6, tz1 - tz0 + 2.4, L.white, M.white, { topCol: L.whiteDk });
  b.pop();
  at(0, 2.7, tzc);
  box(b, 4.2, 0.5, 4.2, L.gold, M.gold);
  b.pop();

  // ---- 尽头封口：两端各一座"星门"拱（桥到此为止）------------------------------
  // Round 20：整座门往桥心收了 1 m、进深收进桥面轮廓 —— 原来 z 到 bridgeZ1+1.4、
  // x 到 bridgeHalfX-1.2，最后那间房（cx=84）的室内空腔里会露出半截门柱（体检抓出来的）。
  for (const s of [-1, 1]) {
    const x = s * (bridgeHalfX - 2.2);
    at(x, 0, deckZ - 0.5);
    box(b, 1.6, 1.2, deckD - 1.0, L.white, M.white, { topCol: L.gold });
    b.pop();
    for (const z of [bridgeZ0 + 0.6, bridgeZ1 - 1.2]) {
      at(x, 4.4, z);
      cylinder(b, 10, 0.5, 0.42, 8.8, L.gold, M.gold, { y0: 0, caps: false });
      b.pop();
    }
    at(x, 9.6, deckZ - 0.5);
    box(b, 1.1, 0.9, deckD - 0.4, L.gold, M.gold);
    b.pop();
    at(x, 11.0, deckZ - 0.5);
    sphere(b, 0.62, mulc(L.crystal, 1.2), [0.6, 0.5], { rings: 3, seg: 7, jitter: 0 });
    b.pop();
  }
}

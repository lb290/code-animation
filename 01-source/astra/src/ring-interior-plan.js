// ============================================================================
// ring-interior-plan.js — 「环带内部」的冻结契约（Round 21）
//
// 这是环带内部两座大厅（主厅 / 内街）、隧道侧墙门洞、观景点 31..38、环境音分区
// 锚点、以及 tools/ring-interior-check.mjs / station-ring-check.mjs 共用的唯一尺寸真值。
// 改这里的数字 = 同时改几何、体检、声音、机位；不要在各模块里各写一份。
//
// ---------------------------------------------------------------- 空间是什么
// 环带（layout.js ST）是一条**空心管**：外表面 r=646、内表面 r≈554..560.5、
// 上下顶底 y=±37，管壁里是空的（r≈562..643、|y|<37 没有任何地板/天花）。
// 唯一真开口是 270° 对接港：一条 92 m 长的隧道从 r=646 直穿到 r=554。
//
// Round 21 把管壁里做成**可飞入的室内**：贴着隧道**两侧侧墙**（即隧道切面的
// A0 / A1 两块径向钢面）各开一个 12 m × 10 m 的真门洞，进去是一座
// 约 118 m 长（环向）× 80 m 深（径向）× 45 m 高（轴向）的站厅：
//   · ringHall   环带主厅（对接港 +X 一侧，A1 → A1+11.25°）：大厅 + 两层夹层看台 +
//                黄铜柱列 + 店铺立面 + 吊灯 + 花池长椅，朝 hub 的内墙是发光内窗。
//   · ringStreet 环带内街（对接港 −X 一侧，A0−11.25° → A0）：同尺寸骨架，做成
//                货运内街（货箱 / 龙门吊 / 卷帘货门 / 市集摊位）。
// 两座厅的**地板高度 = 隧道两侧装卸月台顶面 y=-19.2**，所以从隧道月台可以直接
// 走进/飞进门洞；门洞下沿就是地板，没有悬空门槛。
//
// ---------------------------------------------------------------- 坐标与边界
// 世界坐标与 station-ring.js 完全一致：P(a, r, y) = (cos a · r, y, sin a · r)。
// 厅内用 "t / r / y" 三坐标：t = 0 是门洞那一端、t = 1 是远端；r 是径向半径；
// y 是世界高度。hallPoint(hall, t, r, y) 直接给世界坐标。
//
// 硬边界（ring-interior-check 会钉住）：
//   rIn  562.5  > I_CAV 560.5   —— 内墙不碰内拱廊背墙
//   rOut 642.4  < O_REC 643.4   —— 外墙不碰外舷窗凹龛背板
//   yFloor -19.2 / yCeil 25.8   —— 都在 |y| < 29.4 内（内拱廊地板/天花之间）
//   spanRad 11.25° = 30 个 0.375° 窗格 → 外墙两排窗与外舷窗 0.75° 网格对齐
//
// ---------------------------------------------------------------- 循环依赖警告
// layout.js 会 import 本文件的 ringViewList()（观景点 31..38 只追加在末尾）。
// 为了不让 ESM 循环 import 在初始化时踩 TDZ，本文件：
//   ① **顶层不读 ST**（只在 RP() 函数里读）；
//   ② 只导出**函数声明**（提升后可在 layout.js 求值期间安全调用）；
//   ③ 不做模块级 memo 缓存（代价是几次乘法，可忽略）。
// 新增常量请照这个规矩写。
// ============================================================================
import { ST } from './layout.js';

const PI = Math.PI;
const TAU = PI * 2;
const DEG = PI / 180;

// 对接港几何（station-ring.js 也有一份，两边必须一致；check 会交叉核对）
// ⚠ 同样必须是 RP() 的局部量（循环 import 时模块级 const 会踩 TDZ）。

// ---------------------------------------------------------------- 唯一尺寸真值
export function RP() {
  // ⚠ 循环 import 安全：DEG/TAU 必须是 RP() 的**局部量**，不能是模块级 const。
  //   否则 layout.js 在 plan 模块体执行完之前调 ringViewList() 会踩 TDZ（Round 21 踩过）。
  const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
  const PORT_HW = 35.2;                 // 对接港口半宽（70.4 m）
  const PORT_HH = 26;                   // 对接港口半高（52 m）
  const RING_R = ST.ringR;              // 600
  const HALF_W = ST.ringW / 2;          // 46
  const HALF_H = ST.ringH / 2;          // 37
  const R_OUT = RING_R + HALF_W;        // 646 外表面
  const R_IN = RING_R - HALF_W;         // 554 内表面（拱廊口）
  const DOCK_A = (((ST.dockAngle * DEG) % TAU) + TAU) % TAU;
  const DOCK_HA = Math.asin(PORT_HW / R_OUT);   // 3.1268° 半角
  const A0 = DOCK_A - DOCK_HA;
  const A1 = DOCK_A + DOCK_HA;

  const HALL = {
    rIn: 562.5,          // 内墙半径（朝 hub 一侧）
    rOut: 642.4,         // 外墙半径（朝太空一侧）
    yFloor: -19.2,       // 地面标高 = 隧道装卸月台顶面
    yCeil: 25.8,         // 天花板底面 → 净高 45 m
    slabT: 1.2,          // 地板/顶板厚度
    spanRad: 11.25 * DEG,// 环向跨度（r=600 处约 117.8 m）
    wallT: 1.5,          // 端墙厚度（门洞那端）
    doorR0: 586.0,       // 门洞径向起（宽 12 m）
    doorR1: 598.0,
    doorY0: -19.2,       // 门洞高 10 m：下沿 = 地板
    doorY1: -9.2,
    // 外墙两排真窗：与外舷窗 WIN_ROWS 的 y=±13.2、半高 4.5、半宽 2.3 对齐
    winRows: [13.2, -13.2],
    winHh: 4.5,
    winHw: 2.3,
    winGrid: 0.75 * DEG,    // 外舷窗角间距（每个 3.75° 扇区 5 扇）
    winPhase: 0.375 * DEG,  // 第一扇的中心角
    // 两层夹层看台（贴内墙，朝厅心伸出 mezzD 米）
    mezzY: [-9.0, 4.0],
    mezzD: 5.0,
    mezzT: 0.55,        // 夹层板厚（看台板）
  };

  // 两座厅：aDoor 是门洞所在的径向平面（= 隧道切面），aFar 是远端。
  // side 只用于命名与镜像（+1 = A1 一侧朝 +X，−1 = A0 一侧朝 −X）。
  const HALLS = [
    {
      key: 'ringHall', name: '环带主厅', en: 'THE RING CONCOURSE',
      side: 1, variant: 'grand',
      aDoor: A1, aFar: A1 + HALL.spanRad,
    },
    {
      key: 'ringStreet', name: '环带内街', en: 'THE RING ARCADE',
      side: -1, variant: 'freight',
      aDoor: A0, aFar: A0 - HALL.spanRad,
    },
  ];
  for (const h of HALLS) {
    h.aMid = (h.aDoor + h.aFar) / 2;
    h.variant = h.variant || 'grand';
    h.halfArc = (HALL.spanRad * 600) / 2;   // 环向半长（弧长，m）
  }

  // 观景点 31..38（只追加在 layout.js L.views 末尾）。
  // 坐标用 t/r/y 写，ringViewList() 翻成世界坐标；改机位只改这张表。
  const VIEWS = [
    // ---- 环带主厅（+X 侧，31..34、38）
    { hall: 0, name: '环厅入口', en: 'THE CONCOURSE GATE', fov: 70,
      pos: [0.055, 592, -13.4], look: [0.62, 606, -5.0] },
    { hall: 0, name: '主厅中庭', en: 'THE GRAND NAVE', fov: 72,
      pos: [0.34, 601, 3.0], look: [0.92, 598, -12.0] },
    { hall: 0, name: '夹层回廊', en: 'THE MEZZANINE', fov: 72,
      pos: [0.14, 566.2, -6.2], look: [0.66, 596.0, -4.0] },
    { hall: 0, name: '内窗阳台', en: 'THE INNER LOGGIA', fov: 72,
      pos: [0.30, 580.0, 6.0], look: [0.52, 561.6, 13.5] },
    { hall: 0, name: '环厅全景', en: 'THE CONCOURSE PANORAMA', fov: 74,
      pos: [0.075, 638.0, 15.0], look: [0.93, 574.0, -14.0] },
    // ---- 环带内街（−X 侧，35..37）
    { hall: 1, name: '内街入口', en: 'THE ARCADE GATE', fov: 70,
      pos: [0.055, 592, -13.4], look: [0.62, 606, -6.0] },
    // 站在内街门洞前看出去：门洞 + 隧道装卸月台 + 港口方向（证明真能飞进飞出）
    { hall: 1, name: '货运月台', en: 'THE FREIGHT PLATFORM', fov: 72,
      pos: [0.15, 600.0, -9.4], look: [-0.01, 593.0, -14.6] },
    { hall: 1, name: '内街市集', en: 'THE ARCADE MARKET', fov: 74,
      pos: [0.44, 604, 2.0], look: [0.90, 584, -14.0] },
  ];

  return { DEG, PI, TAU, RING_R, HALF_W, HALF_H, R_OUT, R_IN,
    DOCK: { A: DOCK_A, A0, A1, HA: DOCK_HA, HW: PORT_HW, HH: PORT_HH },
    HALL, HALLS, VIEWS };
}

// ---------------------------------------------------------------- 厅内坐标
// t∈[0,1]：0 = 门洞端，1 = 远端；r = 径向半径；y = 世界高度。
export function hallAngle(h, t) {
  return h.aDoor + (h.aFar - h.aDoor) * t;
}
export function hallPoint(h, t, r, y) {
  const a = hallAngle(h, t);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}
// 世界点 → 厅内局部坐标（dArc 带符号：正 = 朝远端；单位 m）
export function hallLocal(h, p) {
  const PI2 = Math.PI, TAU2 = PI2 * 2;
  const a = Math.atan2(p[2], p[0]);
  let d = a - h.aMid;
  d = ((d + PI2) % TAU2 + TAU2) % TAU2 - PI2;
  return [d * 600, Math.hypot(p[0], p[2]), p[1]];
}
// 世界点是否在大厅盒内（给体检/声音分区用；margin 外扩）
export function hallContains(h, p, margin = 0) {
  const [dArc, r, y] = hallLocal(h, p);
  return Math.abs(dArc) <= h.halfArc + margin && r >= RP().HALL.rIn - margin && r <= RP().HALL.rOut + margin
    && y >= RP().HALL.yFloor - margin && y <= RP().HALL.yCeil + margin;
}

// ---------------------------------------------------------------- 观景点（世界坐标）
export function ringViewList() {
  const rp = RP();
  const out = [];
  for (const v of rp.VIEWS) {
    const h = rp.HALLS[v.hall];
    out.push({
      name: v.name, en: v.en, fov: v.fov,
      pos: hallPoint(h, v.pos[0], v.pos[1], v.pos[2]),
      look: hallPoint(h, v.look[0], v.look[1], v.look[2]),
    });
  }
  return out;
}

// 门洞在世界里的四条边（给体检射线/隧道侧门框用）：[r0,r1] × [y0,y1] 在 aDoor 平面
export function doorRect() {
  const { HALL } = RP();
  return { r0: HALL.doorR0, r1: HALL.doorR1, y0: HALL.doorY0, y1: HALL.doorY1 };
}

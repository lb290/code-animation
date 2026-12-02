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

  // Round 23 · 环心观景台：每座厅的上夹层（y=+4）在内墙上开一个大观景口，跨过内拱廊
  // （r 554..560.5 的空腔）朝 hub 看——穹顶 / 六条辐条 / 脊柱全在画面里。这是第二处
  // 在 station-ring 上开的白名单口（第一处是 270° 对接港）：只切**内拱廊背墙**，
  // 外表面 r=646 的水密性不动（station-ring-check 的穿港/水密射线不受影响）。
  const LOOK = {
    halfArc: 11.0,        // 观景口角半宽（r=600 处弧长 22 m ≈ 3 个开间）
    y0: 4.0,              // 下沿 = 上夹层地面（−19.2 + 23.2）
    y1: 17.2,             // 上沿（低于内窗第二排 17.7，别切到那排窗）
    rMouth: 554.0,        // 内拱廊口（hub 一侧）
    rBack: 560.5,         // 内拱廊背墙（station-ring 的 I_CAV，要开洞的那面）
    rWall: 562.5,         // 厅内墙（也要开洞）
    tC: 0.5,              // 每座厅的观景口中心（t 坐标）
  };

  // Round 22 · 后街：每座厅的远端墙（星门）后面再接一段**更矮更窄**的环向内街。
  // 截面比主厅小（r 574..636、净高 25.6 m），所以读起来是"从大厅走进后巷"，不是第二座大厅。
  const BACK = {
    rIn: 574.0, rOut: 636.0,
    yFloor: -19.2, yCeil: 6.4,     // 净高 25.6 m
    spanRad: 7.5 * DEG,            // 环向 ≈78.5 m（r=600）
    wallT: 1.5,
    gateR0: 592.0, gateR1: 610.0,  // 星门洞：18 m 宽
    gateY0: -19.2, gateY1: -0.6,   // 18.6 m 高（下沿 = 厅地面）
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
    // Round 22：后街 = 从 aFar 再往同一方向延伸 spanRad
    h.dir = Math.sign(h.aFar - h.aDoor) || 1;
    h.backA0 = h.aFar;                      // 后街近端 = 主厅远端（星门墙）
    h.backA1 = h.aFar + h.dir * BACK.spanRad;
    h.backMid = (h.backA0 + h.backA1) / 2;
    h.backHalfArc = (BACK.spanRad * 600) / 2;
    // Round 23：环心观景口（角度中心 + 角半宽，弧度）
    h.lookA = h.aDoor + (h.aFar - h.aDoor) * LOOK.tC;
    h.lookHalf = LOOK.halfArc / 600;
  }

  // ---------------------------------------------------------------- Round 25 · 环带店铺（ARCADE）
  // 后街朝 hub 的那面墙（r = BACK.rIn = 574）上开 4 道门洞，门后各是一间**可进入的小房间**：
  // 两座厅的后街各 4 间，共 8 间。房间夹在后街内墙（574）与一条新内墙（562.5）之间，
  // 尺寸：环向 ≈11.3 m × 径向 11.5 m × 净高 9.6 m —— 是"街边小店"的尺度，不是又一座大厅。
  // 门洞下沿 = 后街地面（−19.2），没有门槛，从街上直接飞/走进去。
  const ARCADE = {
    rIn: HALL.rIn,              // 562.5：房间内墙（= 厅内墙半径；离内拱廊背墙 560.5 还有 2 m）
    rOut: BACK.rIn,             // 574.0：房间外墙 = 后街内墙（门开在它上面）
    yFloor: BACK.yFloor,        // -19.2：与后街地面同高
    yCeil: BACK.yFloor + 8.4,   // -10.8：净高 8.4 m（街边小店的尺度，不是大厅）
    halfU: 0.075,               // 环向半宽（u 单位）：0.15 × 7.5° = 1.125° → r=574 处约 11.3 m 宽
    doorHw: 2.0,                // 门半宽（4.0 m 宽）
    doorH: 6.4,                 // 门高（从地面起 6.4 m，上沿 −12.8）
    wallT: 0.45,                // 房间侧墙厚（相邻两间之间是约 3.8 m 的墙墩）
    // 机位（room-local）：站在门内侧偏左、斜看整间店——能看到侧墙陈设 + 内墙 + 天花板。
    // du0/du1 是相对房间宽度的角度偏移（-0.5..0.5），pos/look 的 [r, y] 是半径与高度。
    view: { du0: -0.30, du1: 0.20, pos: [571.4, -15.0], look: [563.0, -14.6], fov: 72 },
    // 8 间房：两座厅的后街各 4 间，u = 沿后街的位置（0.2 / 0.4 / 0.6 / 0.8，门开在店铺立面之间）。
    rooms: [
      { hall: 0, u: 0.20, key: 'shopBook', name: '星图书店', en: 'THE STARBOOK SHOP', theme: 'book' },
      { hall: 0, u: 0.40, key: 'shopCafe', name: '环心咖啡', en: 'THE RING CAFÉ', theme: 'cafe' },
      { hall: 0, u: 0.60, key: 'shopClock', name: '钟表铺', en: 'THE CLOCKWRIGHT', theme: 'clock' },
      { hall: 0, u: 0.80, key: 'shopBloom', name: '花房', en: 'THE FLORIST', theme: 'bloom' },
      { hall: 1, u: 0.20, key: 'shopOffice', name: '调度室', en: 'THE DISPATCH OFFICE', theme: 'office' },
      { hall: 1, u: 0.40, key: 'shopNoodle', name: '热食摊', en: 'THE NOODLE COUNTER', theme: 'noodle' },
      { hall: 1, u: 0.60, key: 'shopParts', name: '零件铺', en: 'THE PARTS SHOP', theme: 'parts' },
      { hall: 1, u: 0.80, key: 'shopTailor', name: '织补铺', en: 'THE TAILOR', theme: 'tailor' },
    ],
  };
  // 每间房补上世界角度 / 弧长（ringViewList / audioBoxes / 门洞三处共读，不各算一份）
  for (const room of ARCADE.rooms) {
    const h = HALLS[room.hall];
    room.hallKey = h.key;                                     // 给 ring-interior / 体检按厅筛门洞用
    room.angle = h.backA0 + (h.backA1 - h.backA0) * room.u;   // 房间中心角
    room.halfAngle = ARCADE.halfU * BACK.spanRad;             // 房间环向半角（rad）
    room.doorHalf = ARCADE.doorHw / ARCADE.rOut;              // 门环向半角（rad）
    room.a0 = room.angle - room.halfAngle;
    room.a1 = room.angle + room.halfAngle;
    room.d0 = room.angle - room.doorHalf;
    room.d1 = room.angle + room.doorHalf;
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
    // ---- Round 22 · 后街（星门后面那条更低更窄的环向内街，39..41）
    { hall: 0, back: true, name: '后街入口', en: 'THE BACK STREET GATE', fov: 72,
      pos: [0.05, 601, -13.6], look: [0.72, 601, -9.0] },
    { hall: 0, back: true, name: '后街长街', en: 'THE BACK STREET', fov: 74,
      pos: [0.46, 605, -6.0], look: [0.94, 598, -12.0] },
    { hall: 1, back: true, name: '后街灯廊', en: 'THE LANTERN ALLEY', fov: 72,
      pos: [0.30, 600, -8.0], look: [0.88, 606, -11.0] },
    // ---- Round 23 · 环心观景台（上夹层内墙上的大观景口，朝 hub）
    // lookout:true 时 pos 是 [r, y]（角度取该厅 lookA），look 是世界坐标（直接看环心）
    { hall: 0, lookout: true, name: '环心观景台', en: 'THE HUB LOOKOUT', fov: 76,
      pos: [557.5, 7.2], lookWorld: [0, 45, 0] },
    { hall: 1, lookout: true, name: '环心穹顶', en: 'THE HUB DOME', fov: 82,
      pos: [556.0, 5.4], lookWorld: [0, 120, 0] },
    // ---- Round 25 · 环带店铺 8 间（44..51）：后街内墙上的店门进去后的第一个画面。
    // arcade: i 表示第 i 间房；pos/look 是 room-local 的 [r, y]（角度取房间中心角）。
    { arcade: 0, name: '星图书店', en: 'THE STARBOOK SHOP', fov: 76 },
    { arcade: 1, name: '环心咖啡', en: 'THE RING CAFÉ', fov: 76 },
    { arcade: 2, name: '钟表铺', en: 'THE CLOCKWRIGHT', fov: 76 },
    { arcade: 3, name: '花房', en: 'THE FLORIST', fov: 76 },
    { arcade: 4, name: '调度室', en: 'THE DISPATCH OFFICE', fov: 76 },
    { arcade: 5, name: '热食摊', en: 'THE NOODLE COUNTER', fov: 76 },
    { arcade: 6, name: '零件铺', en: 'THE PARTS SHOP', fov: 76 },
    { arcade: 7, name: '织补铺', en: 'THE TAILOR', fov: 76 },
  ];

  return { DEG, PI, TAU, RING_R, HALF_W, HALF_H, R_OUT, R_IN,
    DOCK: { A: DOCK_A, A0, A1, HA: DOCK_HA, HW: PORT_HW, HH: PORT_HH },
    HALL, BACK, LOOK, ARCADE, HALLS, VIEWS };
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

// ---------------------------------------------------------------- 后街坐标（u∈[0,1]：0=星门，1=尽头）
export function backAngle(h, u) {
  return h.backA0 + (h.backA1 - h.backA0) * u;
}
export function backPoint(h, u, r, y) {
  const a = backAngle(h, u);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}

// ---------------------------------------------------------------- 观景点（世界坐标）
export function ringViewList() {
  const rp = RP();
  const out = [];
  for (const v of rp.VIEWS) {
    if (v.arcade != null) {
      const room = rp.ARCADE.rooms[v.arcade];
      const a = room.angle, w = room.a1 - room.a0;
      const V = rp.ARCADE.view;
      const ap = a + w * V.du0, al = a + w * V.du1;
      out.push({
        name: v.name, en: v.en, fov: v.fov,
        pos: [Math.cos(ap) * V.pos[0], V.pos[1], Math.sin(ap) * V.pos[0]],
        look: [Math.cos(al) * V.look[0], V.look[1], Math.sin(al) * V.look[0]],
      });
      continue;
    }
    const h = rp.HALLS[v.hall];
    if (v.lookout) {
      const a = h.lookA;
      out.push({
        name: v.name, en: v.en, fov: v.fov,
        pos: [Math.cos(a) * v.pos[0], v.pos[1], Math.sin(a) * v.pos[0]],
        look: v.lookWorld.slice(),
      });
      continue;
    }
    const P2 = v.back ? (u, r, y) => backPoint(h, u, r, y) : (u, r, y) => hallPoint(h, u, r, y);
    out.push({
      name: v.name, en: v.en, fov: v.fov,
      pos: P2(v.pos[0], v.pos[1], v.pos[2]),
      look: P2(v.look[0], v.look[1], v.look[2]),
    });
  }
  return out;
}

// ---------------------------------------------------------------- 声音分区盒子（audio.js 共读）
// 每座厅 + 它后面的后街各一个盒子；后街沿用所属厅的 key（同一套房间声）。
export function audioBoxes() {
  const rp = RP();
  const out = [];
  for (const h of rp.HALLS) {
    out.push({ key: h.key, kind: 'hall', aMid: h.aMid, halfArc: h.halfArc,
      rIn: rp.HALL.rIn, rOut: rp.HALL.rOut, yFloor: rp.HALL.yFloor, yCeil: rp.HALL.yCeil });
    out.push({ key: h.key, kind: 'back', aMid: h.backMid, halfArc: h.backHalfArc,
      rIn: rp.BACK.rIn, rOut: rp.BACK.rOut, yFloor: rp.BACK.yFloor, yCeil: rp.BACK.yCeil });
    // Round 23：环心观景台（阳台伸进内拱廊 8.5 m，比分厅盒子更靠内）
    out.push({ key: h.key, kind: 'look', aMid: h.lookA, halfArc: rp.LOOK.halfArc + 3,
      rIn: rp.LOOK.rMouth - 1, rOut: rp.LOOK.rWall + 1, yFloor: rp.LOOK.y0 - 1, yCeil: rp.LOOK.y1 + 1 });
  }
  // Round 25：每间店铺一个盒子（各自一套房间声）；halfArc 用 r=600 处的弧长，和厅盒同一量纲
  for (const room of rp.ARCADE.rooms) {
    const A = rp.ARCADE;
    out.push({ key: room.key, kind: 'room', aMid: room.angle, halfArc: room.halfAngle * rp.RING_R,
      rIn: A.rIn - 0.5, rOut: A.rOut + 0.6, yFloor: A.yFloor - 0.2, yCeil: A.yCeil + 0.2 });
  }
  return out;
}

// 门洞在世界里的四条边（给体检射线/隧道侧门框用）：[r0,r1] × [y0,y1] 在 aDoor 平面
export function doorRect() {
  const { HALL } = RP();
  return { r0: HALL.doorR0, r1: HALL.doorR1, y0: HALL.doorY0, y1: HALL.doorY1 };
}

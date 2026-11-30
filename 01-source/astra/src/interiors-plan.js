// interiors-plan.js — 「室内/画廊」的冻结契约（Round 16 悬灯画廊 + Round 17 星海长廊）。
//
// 这是两个 venue（画廊区）、八间房、观景点、体检共用的唯一尺寸真值。房间模块只从这里读 R
// （自己的那一间）与局部坐标系约定，不各写一份。改尺寸必须同步改 tools/astra-check.mjs、
// tools/room-gallery-check.mjs、tools/promenade-check.mjs 与各房间体检的期望值。
//
// ---------------------------------------------------------------- 坐标系
// 世界坐标与 station-ring.js 一致：P(a, r) = (cos a * r, y, sin a * r)，y 向上。
// 环带下沿挂着两条「长廊」，各带四间可飞入的室内：
//   · gallery  悬灯画廊（Round 16）：方位 250°，黄铜+纸灯笼，窗外正对巨行星。
//   · prom     星海长廊（Round 17）：方位 205°，白铜+水晶，窗外是银河带与玫瑰星云。
//   两者都避开 270° 对接港与底部散热鳍（85/154/222/300/344°），彼此相距 45°（约 500 m）。
//
// 每个 venue 有两套局部坐标系（Round 20 明确分开，混用就是那个"斜撑插进房间"的 bug）：
//
//   ① 外壳系（S 系，= 下面说的 V 系）：原点 = P(az, r, y)；+X 沿环带切向（桥的方向），
//      +Y = 世界 +Y，+Z = 径向朝外。V 系是右手系（-U × Y = V）。
//      桥面 z ∈ [bridgeZ0, bridgeZ1]，**房门墙正好在 z = bridgeZ1**。
//      外壳模块（room-gallery.js / promenade.js）在 S 系里建模，world.js 用
//      galleryFrame() / promShellFrame() 摆放 —— 变换里**不含** bridgeZ1 偏移。
//
//   ② 房间系（R 系）：S 系沿 +Z 平移 bridgeZ1 → z = 0 就是房门墙。
//      每间房在 R 系里是一块 (cx ± W/2, 0..H, 0..D) 的盒子：
//        z = 0  房门墙（贴着桥的外沿，桥面在 z<0）
//        z = D  大窗墙（朝外，望巨行星 / 星云）
//      房间模块（room-shell.js / room-*.js）在 R 系里建模，world.js 用
//      roomFrame(cx) / promFrame(cx) 摆放 —— 变换里**含** bridgeZ1 偏移。
//
// 体检：tools/interior-clearance-check.mjs（外壳三角不得进入室内空腔 + 桥面外沿必须与房门墙重合）。
//
// ---------------------------------------------------------------- 房间预算
// 每间：三角 14000..42000（软上限 52k，与 astra-check 一致）；点光 ≤6（range ≤ 60、int ≤ 6）；
// 静态 billboard ≤ 24；室内材质 emissive ≤ 0.18（灯罩/窗棂等"发光件"可到 0.95），albedo 不要死黑。
import { m4 } from './engine.js';

export const DEG = Math.PI / 180;

// 房间尺寸（两个 venue 共用：门/窗洞的体检探针、room-shell 都用这套）
const DIMS = {
  roomW: 40, roomD: 26, roomH: 18,
  doorW: 13, doorSpring: 8.5, doorRise: 6.5,        // 房门：拱顶 = spring + rise = 15 m
  winW: 30, winY0: 1.5, winSpring: 12.5, winRise: 3.5, // 大窗：拱顶 16 m
  wallT: 0.9,
};

function makeVenue(cfg) {
  const az = cfg.azDeg * DEG;
  const U = [-Math.sin(az), 0, Math.cos(az)];   // 切向（u = 沿桥）
  const V = [Math.cos(az), 0, Math.sin(az)];    // 径向朝外（v = 朝窗外）
  const O = [Math.cos(az) * cfg.r, cfg.y, Math.sin(az) * cfg.r];
  return {
    ...DIMS, ...cfg,
    origin: O, U, V,
    xAxis: [-U[0], 0, -U[2]],   // 右手系：GX = -U
    zAxis: [V[0], 0, V[2]],     // GZ = +V
  };
}

export const GAL = makeVenue({
  key: 'gallery', name: '悬灯画廊', en: 'THE LANTERN GALLERY',
  azDeg: 250, r: 636, y: -86,
  bridgeHalfX: 104,   // 桥沿切向半长
  bridgeZ0: -9,       // 桥内沿（朝站心）
  bridgeZ1: 8,        // 桥外沿（房间门墙所在 z）
  railH: 1.15,
});

// Round 17 · 星海长廊：环带下沿另一侧（205°）。房间尺寸与探针与画廊完全一致，
// 只有方位不同；因此 room-shell.js / PROBES / 各房间体检原样可用。
export const PROM = makeVenue({
  key: 'prom', name: '星海长廊', en: 'THE STARSEA PROMENADE',
  azDeg: 205, r: 636, y: -86,
  bridgeHalfX: 104, bridgeZ0: -9, bridgeZ1: 8, railH: 1.15,
});

export const VENUES = { gallery: GAL, prom: PROM };

// ---------------------------------------------------------------- V 系 → 世界
// ⚠ Round 20 修：这里曾有 **两套坐标系混用** 的 bug（外壳被整体沿 +Z 推了 bridgeZ1=8 m）。
//   外壳（room-gallery.js / promenade.js）的坐标**本来就是 V 系**：桥面 z ∈ [bridgeZ0, bridgeZ1]、
//   房门墙 z = bridgeZ1 —— 所以外壳的变换**不带** bridgeZ1 偏移；
//   房间模块（room-*.js / room-shell.js）的坐标是**房间系**：z = 0 是房门墙、z = D 是大窗墙 ——
//   所以房间的变换**带** bridgeZ1 偏移。两者混用会让外壳的斜撑/台阶/屋顶/名牌整体插进室内 8 m。
//   见 STATUS.md「Round 20」与 tools/room-gallery-check.mjs / promenade-check.mjs 的
//   「外壳不侵入室内空腔」断言（world 空间三角-包围盒相交，必须 0）。
// 外壳系（S 系）：原点 = P(az, r, y)，+X 沿桥、+Y 上、+Z 径向朝外。
function shellFrame(v, cx) {
  const m = m4.identity();
  m[0] = v.xAxis[0]; m[1] = 0; m[2] = v.xAxis[2];
  m[4] = 0; m[5] = 1; m[6] = 0;
  m[8] = v.zAxis[0]; m[9] = 0; m[10] = v.zAxis[2];
  m[12] = v.origin[0] + v.xAxis[0] * cx;
  m[13] = v.origin[1];
  m[14] = v.origin[2] + v.xAxis[2] * cx;
  return m;
}
// 房间系（R 系）：外壳系再沿 +Z（径向朝外）平移 bridgeZ1。
function roomVenueFrame(v, cx) {
  const m = shellFrame(v, cx);
  m[12] += v.zAxis[0] * v.bridgeZ1;
  m[14] += v.zAxis[2] * v.bridgeZ1;
  return m;
}
function venueToWorld(v, cx, p) {
  const m = roomVenueFrame(v, cx);
  return [
    m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
    m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
    m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
  ];
}
// V 系插值：p = (u 沿桥, y, v 径向)。V 系 = 外壳系 = 世界（只是换了基底）。
function venuePoint(v, u, y, vv) {
  return [v.origin[0] + v.xAxis[0] * u + v.zAxis[0] * vv, y, v.origin[2] + v.xAxis[2] * u + v.zAxis[2] * vv];
}

// 旧名（Round 16 的模块/体检/机位都在用）：gpt/galleryFrame/roomFrame/roomToWorld = gallery venue。
export const gpt = (u, y, vv) => venuePoint(GAL, u, y, vv);
export function galleryFrame() { return shellFrame(GAL, 0); }        // 外壳 → 世界（V 系，无偏移）
export function roomFrame(cx) { return roomVenueFrame(GAL, cx); }    // 房间 → 世界（房间系，+bridgeZ1）
export function roomToWorld(cx, p) { return venueToWorld(GAL, cx, p); }

// Round 17：星海长廊的同一套
export const ppt = (u, y, vv) => venuePoint(PROM, u, y, vv);
export function promShellFrame() { return shellFrame(PROM, 0); }     // 外壳 → 世界
export function promFrame(cx) { return roomVenueFrame(PROM, cx); }   // 房间 → 世界
export function promToWorld(cx, p) { return venueToWorld(PROM, cx, p); }

// ---------------------------------------------------------------- 八间房
// gallery（Round 16）：cx 是房间中心在 V 系里的沿桥坐标。四间房在桥外侧排成一列，门都开向桥。
// cams：房间局部坐标里的两个默认机位（宽景 / 细节），layout.js 直接引用。
export const ROOMS = [
  {
    key: 'painter', venue: 'gallery', name: '彩窗画室', en: "THE PAINTER'S LOFT", cx: -84, seed: 0x57a11021,
    ref: '素材/图片/幻想城市/室内/111530188_p0.jpg',
    hint: '少女的阁楼画室：青绿木作 + 珊瑚粉墙 + 奶白，彩绘玻璃鱼窗、红罩吊灯、吊篮绿植、鱼缸、画架与散落画稿、字母书架、黑猫',
    cams: {
      in: { pos: [-13, 7.2, 5.0], look: [6, 4.5, 22], fov: 74 },
      wide: { pos: [11, 8.0, 21.0], look: [-9, 4.0, 2.0], fov: 68 },
    },
  },
  {
    key: 'tearoom', venue: 'gallery', name: '丝绒茶厅', en: 'THE VELVET TEAROOM', cx: -28, seed: 0x57a11022,
    ref: '素材/图片/幻想城市/室内/68499618_p0.jpg',
    hint: '午后茶会：猩红地毯 + 金线墙板 + 绿丝绒沙发，三层点心架、茶具、书堆卷轴、盆栽、黄铜烛台',
    cams: {
      in: { pos: [-13, 6.8, 4.6], look: [7, 4.0, 22], fov: 72 },
      wide: { pos: [12, 7.6, 21.5], look: [-10, 3.6, 2.0], fov: 68 },
    },
  },
  {
    key: 'atelier', venue: 'gallery', name: '玻璃工坊', en: 'THE GLASS ATELIER', cx: 28, seed: 0x57a11023,
    ref: '素材/图片/幻想城市/室内/68390607_p0.jpg',
    hint: '玻璃观景工坊：蓝白玻璃、草皮地面与小花、长工作台（绘图屏/笔记本/工具）、悬挂圆灯、书架、盆栽、气球',
    cams: {
      in: { pos: [-14, 7.0, 4.6], look: [8, 4.2, 22], fov: 74 },
      wide: { pos: [12, 7.4, 21.0], look: [-9, 3.8, 2.0], fov: 68 },
    },
  },
  {
    key: 'study', venue: 'gallery', name: '青花书房', en: 'THE PORCELAIN STUDY', cx: 84, seed: 0x57a11024,
    ref: '素材/图片/幻想城市/室内/46454797_p0.jpg',
    hint: '蓝白瓷书房：黑白棋盘地、青花瓷柜与瓷瓶、室内苹果树、挂画与蝴蝶、水晶吊灯、蓝丝绒长椅上飘浮的书',
    cams: {
      in: { pos: [-14, 7.0, 4.8], look: [9, 4.4, 22], fov: 74 },
      wide: { pos: [13, 7.8, 21.0], look: [-10, 3.8, 2.0], fov: 68 },
    },
  },
];

// prom（Round 17）：星海长廊的四间。名称与参考图见 03-notes/astra-round17-promenade-brief.md。
export const ROOMS_PROM = [
  {
    key: 'astral', venue: 'prom', name: '星语阁', en: 'THE ASTRAL STUDY', cx: -84, seed: 0x57a11031,
    ref: '素材/图片/幻想城市/室内/80481527_p0.jpg',
    hint: '占星术士的阁楼书房：深靛蓝织纹墙 + 绯红丝绒 + 黄铜/深木，拱形彩窗、水晶球与标本罩、沙漏、星图、壁炉余烬、翼背椅',
    cams: {
      in: { pos: [-13, 7.0, 4.8], look: [7, 4.4, 22], fov: 74 },
      wide: { pos: [12.5, 7.8, 21.0], look: [-10, 3.8, 2.0], fov: 68 },
    },
  },
  {
    key: 'prism', venue: 'prom', name: '琉璃海阁', en: 'THE PRISM TERRACE', cx: -28, seed: 0x57a11032,
    ref: '素材/图片/幻想城市/室内/91183501_p0.jpg',
    hint: '水晶海景茶廊：冰白+钴蓝+虹彩，玻璃圆桌、月球迷光灯、全息方块、透明亚克力椅、蓝玫瑰花束、蛋糕与马卡龙、蓝白条纹地面',
    cams: {
      in: { pos: [-13.5, 6.8, 4.6], look: [7, 4.2, 22], fov: 73 },
      wide: { pos: [12, 7.6, 21.0], look: [-10, 3.6, 2.0], fov: 68 },
    },
  },
  {
    key: 'bloom', venue: 'prom', name: '星花暖房', en: 'THE STARBLOOM CONSERVATORY', cx: 28, seed: 0x57a11033,
    ref: '素材/图片/幻想城市/室内/99749488_p0.jpg',
    hint: '星空花园暖房：白铁骨架+花海（郁金香/大丽花/玫瑰/飞燕草）、吊环花灯、玻璃瓶插花、浇水壶、星尘黑猫、鸟笼花、菱形格星空窗',
    cams: {
      in: { pos: [-13, 7.0, 4.8], look: [8, 4.2, 22], fov: 74 },
      wide: { pos: [12, 7.8, 21.0], look: [-9, 3.6, 2.0], fov: 68 },
    },
  },
  {
    key: 'aqua', venue: 'prom', name: '水月宫', en: 'THE MOONLIT TIDE PALACE', cx: 84, seed: 0x57a11034,
    ref: '素材/图片/幻想城市/室内/65014027_p0_副本.jpg',
    hint: '水下龙宫：深蓝+鎏金+青白瓷，金框圆柱锦鲤水族缸、月镜、玻璃水池、蓝瓦观景亭、樱花、珊瑚水草、垂流水帘',
    cams: {
      in: { pos: [-14, 7.2, 4.8], look: [9, 4.4, 22], fov: 74 },
      wide: { pos: [13, 8.0, 21.0], look: [-10, 3.8, 2.0], fov: 68 },
    },
  },
];

export const ALL_ROOMS = [...ROOMS, ...ROOMS_PROM];

export function roomEntry(key) {
  const r = ALL_ROOMS.find((x) => x.key === key);
  if (!r) throw new Error('unknown room: ' + key);
  const v = VENUES[r.venue] || GAL;
  return {
    W: v.roomW, D: v.roomD, H: v.roomH, seed: r.seed, venue: r.venue,
    frame: () => (r.venue === 'prom' ? promFrame(r.cx) : roomFrame(r.cx)),
    toWorld: (p) => (r.venue === 'prom' ? promToWorld(r.cx, p) : roomToWorld(r.cx, p)),
    ...r,
  };
}

// ---------------------------------------------------------------- 观景点
// 只追加：0..9 保持原样（URL ?view=、截图计划、mobile-check 都引用旧索引）。
// 10：画廊外观 / 11：廊桥 / 12..19：画廊四间房（Round 16）
// 20：长廊外观 / 21：长桥 / 22..29：长廊四间房（Round 17）
export const GAL_VIEWS = [
  // 画廊外观：从环站外侧下方仰看环带下吊着的一排灯阁
  // 注意：pos/look 的第二个分量是**世界高度**（桥面 = GAL.y = -86），不是画廊局部高度。
  { name: '悬灯画廊', en: 'THE LANTERN GALLERY', pos: [18, -152, 180], look: [0, -62, 10], fov: 55 },
  // 廊桥：站在桥的西端，向东看四扇门与中央塔（局部 y=5.6 → 世界 -80.4）
  { name: '画廊长桥', en: 'THE GALLERY BRIDGE', pos: [-96, -80.4, -2.0], look: [80, -82.4, 7.0], fov: 66 },
];
export const PROM_VIEWS = [
  // 长廊外观：从外侧上方略俯看（205° 一侧，四座玻璃拱顶 + 环带底面 + 银河带背景）
  { name: '星海长廊', en: 'THE STARSEA PROMENADE', pos: [52, -42, 148], look: [-2, -78, 20], fov: 60 },
  // 长桥：站在桥的西端上方，向东看四扇门、星灯与中央月针塔
  { name: '长廊漫步', en: 'THE PROMENADE WALK', pos: [-99, -74, -4], look: [60, -82, 6], fov: 62 },
];

export function galleryViewWorld(v) {
  const p = gpt(v.pos[0], v.pos[1], v.pos[2]);
  const l = gpt(v.look[0], v.look[1], v.look[2]);
  return { pos: p, look: l, fov: v.fov, name: v.name, en: v.en };
}
export function promViewWorld(v) {
  const p = ppt(v.pos[0], v.pos[1], v.pos[2]);
  const l = ppt(v.look[0], v.look[1], v.look[2]);
  return { pos: p, look: l, fov: v.fov, name: v.name, en: v.en };
}

export function roomViewWorld(R, which) {
  const cam = R.cams[which];
  const toW = R.venue === 'prom' ? (p) => promToWorld(R.cx, p) : (p) => roomToWorld(R.cx, p);
  const p = toW(cam.pos);
  const l = toW(cam.look);
  const label = which === 'in' ? '入门' : '望窗';
  return { pos: p, look: l, fov: cam.fov, name: R.name + ' · ' + label, en: R.en };
}

// 房间局部坐标里的"体检探针"（各房间 check 共用）
export const PROBES = {
  entry: { from: [0, 6.5, -14], to: [0, 6.5, 4] },      // 从桥上穿门进来：必须 0 命中
  window: { from: [0, 8.0, 6], to: [0, 8.0, 60] },      // 从室内穿窗出去：必须 0 命中
  wallAboveDoor: { from: [0, 16.6, -14], to: [0, 16.6, 4] }, // 门上方实墙：必须命中
  wallBesideDoor: { from: [17, 6.5, -14], to: [17, 6.5, 4] }, // 门侧实墙：必须命中
  floor: { from: [0, 8, 13], to: [0, -4, 13] },         // 地板：必须命中
  ceiling: { from: [0, 8, 13], to: [0, 30, 13] },       // 顶板：必须命中
};

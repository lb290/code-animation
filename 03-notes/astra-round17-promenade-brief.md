# Round 17 · ASTRA「星海长廊」四间室内的施工合同（每人一间）

> 你是本轮的一名施工员（4 人并行，每人负责**一间**房）。读完这份合同再动手。
> 本轮总任务：环站 ASTRA（`01-source/astra/`，单文件 WebGL2 世界）在环带下沿**另一侧**（方位 205°）挂出
> 第二条长廊「**星海长廊 THE STARSEA PROMENADE**」：一条长度与画廊相同的廊桥 + 四间可飞入的室内
> （`src/promenade.js` 是我（lead）的壳，四间房的内景由你们分别做）。
> 每间房都有一扇 13 m 拱门通向廊桥、一扇 30 m 拱窗朝外（窗外是银河带与玫瑰星云）。
>
> 上一轮（Round 16）用同一套壳做了「悬灯画廊」四间房，**`src/room-painter.js` / `room-tearoom.js` /
> `room-atelier.js` / `room-study.js` 就是本轮的样板**：结构、行规、密度、灯光布置照抄它们，
> 只把美术换成你那间房。

## 0. 一句话

在你的文件里，用引擎的几何/材质函数，把**参考图**那间房做成一个 40×26×18 m、
可飞进去自由游览、有 50+ 件可读陈设、灯光氛围到位的**精美室内**。

## 1. 你只能改这两个文件（别人的一律别碰）

| 文件 | 说明 |
| --- | --- |
| `01-source/astra/src/room-<key>.js` | **只改这个**（现在是 stub，把内容换成真正的室内） |
| `01-source/astra/tools/room-<key>-check.mjs` | 新写：纯 node 体检（模板见 §7） |

> **禁止修改**：`interiors-plan.js`、`room-shell.js`、`promenade.js`、`room-gallery.js`、`world.js`、
> `main.js`、`layout.js`、`palette.js`、`build.mjs`、`template.html`、`tools/checkall.mjs`、
> `tools/astra-check.mjs`、`HANDOFF.md`、以及别人的 room-*.js。截图只写到 `04-output/_r17/<key>/`。
> 也不要 `git add/commit`（lead 统一提交）。

四间房与 key / 观景点（**别用错观景点编号**）：

| key | 房间 | 参考图 | 入门机位 | 望窗机位 | 入口导出名 |
| --- | --- | --- | --- | --- | --- |
| `astral` | 星语阁 THE ASTRAL STUDY | `素材/图片/幻想城市/室内/80481527_p0.jpg` | **22** | 23 | `buildAstralAssets` / `buildAstralRoom` |
| `prism` | 琉璃海阁 THE PRISM TERRACE | `.../91183501_p0.jpg` | **24** | 25 | `buildPrismAssets` / `buildPrismRoom` |
| `bloom` | 星花暖房 THE STARBLOOM CONSERVATORY | `.../99749488_p0.jpg` | **26** | 27 | `buildBloomAssets` / `buildBloomRoom` |
| `aqua` | 水月宫 THE MOONLIT TIDE PALACE | `.../65014027_p0_副本.jpg` | **28** | 29 | `buildAquaAssets` / `buildAquaRoom` |

## 2. 坐标系（最重要）

你的模块在**房间局部坐标系**里建模，`world.js` 用长廊的 frame 统一摆到环带下面：

- `x ∈ [-20, +20]`（W=40），`y ∈ [0, 18]`（H=18，地板 y=0），`z ∈ [0, 26]`（D=26）。
- `z = 0` 是**房门墙**（13 m 拱门，门洞 x ∈ [-6.5, 6.5]，拱顶 y=15）；门外 z<0 是廊桥。
- `z = D = 26` 是**大窗墙**（30 m 拱窗，洞 x ∈ [-15, 15]，y ∈ [1.5, 16]）；窗外是太空/星云。
- 两侧墙在 x = ±20（内表面 x = ±19.1，墙厚 0.9）。地板/顶板由 shell 给。
- **门内要让出一条进门通道**：x ∈ [-6.5, 6.5]、z ∈ [0, 8]、y ∈ [0.2, 12] 不要摆东西（飞行进门用）。
- **窗洞截面 x=0、y=8 那条线必须空**（体检射线 `(0,8,6)→(0,8,60)` 必须 0 命中）：不要在正中间
  横一根杆/挂一块玻璃；要装饰就放在 |x| > 8 的侧窗格或 y > 9 的拱顶格。

**灯光 / 光斑必须换成世界坐标**（引擎里点光与 billboard 都是世界坐标）：

~~~js
import { roomEntry } from './interiors-plan.js';
const R = roomEntry('<key>');
const P = (x, y, z) => R.toWorld([x, y, z]);   // 局部 → 世界，ctx.points/ctx.lanterns 一定要用
ctx.points.push({ p: P(0, 11, 9), col: mulc(C.warmGlow, 1.1), range: 30, int: 3.0 });
ctx.lanterns.push({ p: P(0, 14, 12), size: 2.4, rot: 0, alpha: 0.55, shape: 1, col: mulc(C.warmGlow, 1.1) });
~~~

房间摆放（`world.js` 调这个，**你已经写好了，不要改结构**）：

~~~js
export function build<Key>Room(b, ctx) {
  b.push(R.frame());          // 长廊局部系 → 世界（不要自己算世界变换）
  build<Key>Assets(b, ctx);
  b.pop();
}
~~~

> 说明：Round 16 的房间用 `roomFrame(R.cx)` / `roomToWorld(R.cx, p)`；本轮房间在另一条长廊上，
> 必须用 `R.frame()` / `R.toWorld(p)`（`roomEntry('<key>')` 返回的实例方法）。混用会让房间
> 和灯光错位 500 m —— 这是本轮最容易犯的错，体检会抓（灯不在房间附近就 FAIL）。

## 3. 已经给你的壳（不要重写）

`src/room-shell.js` 的 `buildRoomShell(b, ctx, R, S)` 会建：地台、顶板、两侧厚墙、
带真门洞的门墙 + 门套 + 门槛、带拱窗洞的窗墙 + 窗棂/横梃/窗台 + 窗套、踢脚、檐口、
4×2 壁柱、3 根顶梁、室外勒脚/檐口/角柱。**它已经保证门洞/窗洞是真的开口**。

~~~js
import { box, cylinder, lathe, sphere, bar3, torus, disc, ellipsoid, tubePath, extrudeXY, extrudeXZ,
         eaveRoof, roof, railing, catenary,
         mulc, mixc, rgb, m4, TAU, mulberry32 } from './engine.js';
import { C } from './palette.js';
import { roomEntry } from './interiors-plan.js';
import { buildRoomShell } from './room-shell.js';

const R = roomEntry('<key>');
const W = R.W, D = R.D, H = R.H;
const rnd = mulberry32(R.seed);          // 确定性随机：不要 Math.random / Date

export function build<Key>Assets(b, ctx) {
  const S = { wallIn: rgb('#……'), floor: rgb('#……'), ceil: rgb('#……'), trim: rgb('#……'),
              mullions: 4, transomY: 9.2 /* …见 room-shell.js 顶部注释 */ };
  buildRoomShell(b, ctx, R, S);
  // …你的陈设：局部坐标，at()/push-pop 自己配对…
  ctx.props.room<Key> = { items: <可读陈设组数>, tris: b.i.length / 3 };   // 体检会读 items
}
~~~

`buildRoomShell` 的 S 支持（都有默认值，可只覆盖想改的）：
`wallIn, wallOut, wallInMat, floor, floorTop, floorMat, ceil, ceilMat, trim, trimMat,
skirting, skirtingMat, revCol, revMat, mullions, transomY, sillCol, sillMat,
pilasterZ, pilasterCol, pilasterMat, beams(布尔), beamCol, plinthCol, pierCol, corniceCol,
doorW/doorSpring/doorRise, winW/winY0/winSpring/winRise, wallT`。

**外壳只负责"房子"，房间的气质靠你加的墙面/地面/顶棚/线脚/陈设**（Round 16 的四间房都换了
S 里的颜色并额外铺了地毯/马赛克/草皮/棋盘地，看一眼就知道该怎么加）。

## 4. 美术与技术家规（ASTRA / CIELO 同一套）

- 颜色用 `rgb('#rrggbb')`；材质是 `[emissive, gloss]` 两个数：
  - 结构/家具：emissive 0.02–0.15、gloss 0.1–0.8；
  - 灯罩、窗格光、霓虹、瓷器的釉光、水面：emissive 0.4–0.95、gloss 0.2–0.95；
  - **单顶点 emissive 不要超过 0.95、gloss 不超过 1.0**（体检会卡）。
  - 大面积发光面（>8 m 的一面墙/一块窗）emissive 控制在 **0.25–0.5**，只有小件灯罩/灯芯可以 0.6–0.95
    —— 太大太亮的自发光面会在后处理 bloom 里把整间房"糊白"（上一轮修过的光污染就是这类）。
- 光：**点光 ≤6 盏**，`{p: 世界坐标, col, range ≤ 60, int ≤ 6}`。房间很大（40×26×18），
  建议 6 盏分层：主灯（range 34–46，int 2.5–4，挂 y≈11–13）、窗侧补光（冷一点，range 26–34）、
  桌面/工作灯（小 range 12–20，int 2–3.2）、门口迎宾灯、两盏重点色灯（你的主题色）。
  点光按"离相机最近 12 盏"生效，房间内只会有你这间的灯，放心用。**别只靠 emissive 照明**。
- 静态光斑 `ctx.lanterns` **≤24 个**：`{p: 世界坐标, size(0,12], rot, alpha(0.2,0.95], shape: 0|1, col}`
  （0 = 柔光点，1 = 光晕）。吊灯罩外再叠 1–2 个光斑，画面立刻"亮起来"。
- 三角预算：**14,000–42,000**（shell 约 1,300，其余全是你）。世界总上限 90 万，现在约 47 万，还很有余量。
  但**单间不要超过 42,000**：`tools/astra-check.mjs` 与集成体检都卡这个数。
- 所有几何必须有限、在 ±4000 m 内、材质合法；**不要出现 NaN**（不要除以 0、不要 lathe 收到轴上 r=0 的闭合点）。
- 引擎不开背面剔除：面片两面都画，但光照用法线，写反了会一面黑 —— 用 `box/cylinder/lathe/sphere/...`
  这些 helper 就不用管法线；自己 `b.quad` 时给显式法线。
- 不要写动态动画（房间是静态几何）；需要"飘浮"（书、茶杯、花瓣）就把它们静态摆在半空，做成魔法感。
- 陈设要"可读"：每组家具/摆件成组摆放，近看有细节（抽屉、书脊、盘沿、灯罩、花枝、猫）。
- **尺度**：房间是 40×26×18 m 的"巨厅"（大窗 30 m 宽），陈设按约 2.6–3× 人用尺度做，
  这样从 y≈7 的机位看进去才读得出"家具"而不是"玩具"（Round 16 的结论，直接照用）。
- 房间是给 1600×900 的相机看的：主构图面向大窗，第二机位回望门口。

## 5. 四间房的美术方向（参考图先用 read_image 看大图再动手）

### astral · 星语阁 THE ASTRAL STUDY ｜ 参考 `80481527_p0.jpg`
占星术士的阁楼书房：**深靛蓝织纹墙 + 绯红丝绒 + 黄铜/深木 + 水晶与蓝紫辉光**。
- 签名件 ①：**玻璃标本罩**（黄铜座 + 玻璃圆顶，里面一块发光的蓝色晶体/化石标本，叠 1 个柔光光斑）。
- 签名件 ②：**星辉水晶座**（黄铜三脚架托一块自发光蓝色晶柱，中心光源之一）。
- 签名件 ③：**彩绘玻璃屏风**（8–9 m 高、10–12 m 宽的拱形木框屏，里面 3×4 格彩色玻璃：
  蓝/紫/玫红/琥珀，格间黄铜铅条；放在 z≈20，靠一侧，**别挡 x=0,y=8 的窗截面**）。
- 家具：深木大书桌（黄铜拉手、抽屉、桌面有沙漏 3 只、水晶球 3 颗带黄铜座、卷轴、羽毛笔、墨水瓶、
  摊开的星图册）；两张绯红绒面翼背椅（黄铜铆钉、抱枕）；落地书架 2 面（彩色书脊 40–60 本 +
  玻璃标本罐 6–8 个，里面有发光的虫/花/矿石）；壁炉（铸铁 + 余烬橙红辉光，炉膛里放 2–3 块发光木炭）；
  天花板垂下的**粉紫水晶球吊灯**（黄铜钩 + 麻绳 + 半透明球 + 小光斑）；墙上（门墙/侧墙）贴
  星图与手稿（8–10 张米黄纸、4 张蓝图）；黄铜浑天仪 1 座；星象地球仪 1 个；
  深色木地板 + 深红织花地毯（中间一块 16×10，两块小毯）；地上堆书 4–5 摞；三角烛台 2 座。
- 灯光：暖金主灯（水晶球吊灯位置）+ 书桌暖灯 + 壁炉橙红 + 水晶座青紫 + 窗侧冷蓝补光 + 门口暖灯。
- 氛围：暗、暖、有魔法感；墙不要发黑（用 emissive 0.05–0.09 的墙色 + 点光打亮）。

### prism · 琉璃海阁 THE PRISM TERRACE ｜ 参考 `91183501_p0.jpg`
水晶海景茶廊：**冰白 + 钴蓝 + 虹彩粉紫 + 银/铬 + 玻璃**，明亮通透，像在水下/海上。
- 签名件 ①：**月球迷光灯**（直径 1.8 m 的半透明白球，坐在铬合金环座上，emissive 0.5–0.7，
  外叠 2 个柔光光斑；参考图里有两个 → 一大一小，大的在窗边地面，小的在桌边）。
- 签名件 ②：**全息方块**（0.9 m 玻璃立方体，内部 3–4 块青/粉自发光小面板，像"15:27"的读数，抽象即可）。
- 签名件 ③：**透明亚克力椅**（细铬管做骨架 + 半透明蓝白板做座面/靠背，2 张，围玻璃圆桌）。
- 家具：玻璃圆桌（铬环底座 + 薄玻璃面，桌上：月亮球、全息方块、玻璃蛋糕罩里一块钴蓝蛋糕、
  马卡龙 5 个、蓝色茶杯 + 茶碟）；铬合金吧台（沿侧墙 12 m，玻璃层架 3 层，玻璃瓶 10–14 个带青色灯，
  甜点柜 1 座）；蓝色花束 2–3 处（玻璃圆柱花瓶，飞燕草/蓝玫瑰/白菊，用细球+球串+花瓣片做）；
  蓝白条纹地面（宽 1.6 m 交替条带 + 青色发光嵌线，参考图就是这个）；墙上/窗边的**棱镜玻璃立片**
  （10–14 片 4–7 m 高的薄玻璃板，边缘描青/粉发光，像光栅）；白色弧形躺椅 2 张；书堆 3 摞（封面色块）。
- 灯光：窗侧冰蓝补光（大 range）+ 月亮球冷白 + 全息方块青粉 + 吧台暖白 + 桌面小灯 + 门口迎宾。
- 氛围：白、亮、干净，阴影别太重；地面反光靠 gloss 0.5–0.8。

### bloom · 星花暖房 THE STARBLOOM CONSERVATORY ｜ 参考 `99749488_p0.jpg`
星空花园暖房：**白铁骨架 + 花海 + 吊环花灯 + 星尘黑猫**，极繁但有秩序。
- 签名件 ①：**吊环花灯**（直径 3.2 m 的白色环，环上挂 8–10 丛垂吊植物，环心一盏暖白灯 +
  两圈光斑，吊在 y≈12，位置略偏 z≈15）。
- 签名件 ②：**星尘黑猫**（趴在 z≈16 的长木桌上：椭球身体 + 头 + 两只三角耳 + 卷尾 + 4 条腿，
  emissive 0.10 的深蓝黑毛，身上撒 30–50 颗小米粒大的自发光星点，做出"毛里带星空"）。
- 签名件 ③：**菱形格星空窗**（大窗两侧 |x|>8 的窗格加细白斜撑，组成菱形格，参考图那块窗的骨架；
  **中间 x=0,y=8 必须空**）。
- 家具：中央长木桌（14 m，桌上：玻璃花瓶 5–7 个插花 + 亮面浇水壶（铜绿+铬）+ 玻璃鱼缸花器
  （里面有迷你宇航员/小摆件）+ 花瓣罐 3 个）；白色橱柜（一侧墙 10 m，抽屉/柜门/铜把手/台面摆盘与蜡烛）；
  圆餐桌 + 2 张粉椅（盘、杯、烛台）；鸟笼花（3 个白铁细笼，里面植物，吊在 y≈9–11）；
  落地花器 8–10 个（大束郁金香/大丽花/玫瑰/飞燕草，花头 = 球+花瓣环，颜色按参考图的粉/白/橙/红/蓝）；
  白铁骨架：沿墙 6–8 道白色拱肋 + 吊篮绿植 4–6；地上花瓣散点 40–60 片；书架 1 面（园艺书）。
- 灯光：吊环暖白主灯 + 窗侧冷白 + 粉/玫红重点（花丛）+ 薄荷绿补光 + 桌面烛光 + 门口。
- 氛围：明亮、通透、白里透粉；花要"读得出品种"不用真的写实，靠颜色与花头形状分组。

### aqua · 水月宫 THE MOONLIT TIDE PALACE ｜ 参考 `65014027_p0_副本.jpg`
水下龙宫：**深蓝 + 鎏金 + 青白瓷 + 水光**，东方殿宇 + 水族馆。
- 签名件 ①：**金框圆柱锦鲤水族缸 2 座**（直径 4.2 m、高 10–11 m 的柱状缸：上下两道鎏金环 +
  4–6 根金竖框 + 淡青玻璃壁（emissive 0.3–0.45）+ 缸内发光水柱（青，emissive 0.35, 半透感靠薄层叠）
  + 锦鲤 8–12 条（深蓝/墨黑鱼身，白肚，尾巴两片三角）+ 水草/珊瑚/气泡（小球 12–20 颗）。
  放在 z≈20 的两侧（|x|≈11–14），**不要挡窗洞中心**。
- 签名件 ②：**月镜**（直径 6 m 的青铜圆框挂在窗上方/或屏风上，框内一块深蓝+青边的"月亮"圆盘，
  emissive 0.35，边缘鎏金，下方垂 2 串珍珠）。位置：z≈24、y≈12，居中偏上（y>9 不挡探针）。
- 签名件 ③：**玻璃水池**（地板里嵌一个 8×5 m 的青光水池：鎏金池沿 + 发光水面（emissive 0.4，
  涟漪用 2–3 圈细环）+ 水底卵石 + 锦鲤 4 条 + 睡莲 3 片）。
- 家具：**蓝瓦观景亭**（在一个角上：4 根金柱 + 蓝瓦攒尖顶（eaveRoof/lathe 做翘檐）+ 宝顶，
  亭下 1 张矮几）；青白瓷屏风 4 片（白底蓝纹，用 block 色块 + 云纹条）；鎏金博古架 2 面
  （青花瓷瓶/罐/盘 14–18 件）；樱花树 1 棵（深色枝 + 粉花团，落地铜盆）；垂流水帘 2–3 道
  （细长青光条从缸口/檐口垂下，emissive 0.4）；蓝纱灯笼 6–8 盏（吊在 y 9–13，青白发光）；
  青玉地面（深蓝底 + 金线嵌边 + 水光反光）+ 一块织金地毯；白瓷坐墩 4 个；珊瑚 3 丛。
- 灯光：水中青光（2 盏，range 20–26）+ 鎏金暖灯（主灯，range 40）+ 樱花粉 + 窗侧冷蓝 + 门口。
- 氛围：深蓝底 + 暖金与青光；暗处不要死黑；水面/瓷器高 gloss。

## 6. 怎么边做边看（重要：必须看真实渲染，不要盲写）

**本轮的截图方式变了（沙箱限制，Chrome 不能由 node 起）**：用工具 **`page_screenshot`**（宿主侧无头浏览器），
不要用 `tools/shot.mjs` / `tools/views.mjs`（它们要起 Chrome，会失败）。

静态服务器已经在 `http://127.0.0.1:8099/` 跑着（仓库根）。构建（led 已改好，无管道，能在沙箱里跑）：

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs --dev --as=<key>     # → 04-output/ASTRA.<key>.dev.html（只影响你自己的产物名）
~~~

然后截图（把你自己的 dev 产物 + 观景点编号换成上表的数字）：

`page_screenshot` 参数示例（URL 用你那个 key）：
- `url`: `http://127.0.0.1:8099/04-output/ASTRA.astral.dev.html?noui=1&freeze=2&view=22&only=roomAstral&q=high`
- `out`: `F:/AI/dsh/code-animation/04-output/_r17/astral/in.png`
- `width`: 1280，`height`: 720，`wait_ms`: 9000

`?only=room<Key>` 只建你这一间（秒开）。`view=22` 是入门机位、`view=23` 是望窗机位。
要别的角度用世界坐标机位参数（`?cam=x,y,z&look=x,y,z&fov=`），局部坐标换世界坐标用一条命令算：

~~~powershell
node -e "import('./src/interiors-plan.js').then(m=>{const R=m.roomEntry('astral');console.log(JSON.stringify(R.toWorld([0,7,10])),JSON.stringify(R.toWorld([0,4,24])))})"
~~~

**构图自检清单**（每间至少 3 张：入门、回望、窗边/细节，看过图再改）：
1. 从 view 看进去，第一眼有没有"主题"？家具是不是贴着墙、有没有浮空/穿模？
2. 大窗看出去是星空/星云（不是黑块、不是别的几何穿帮）。
3. 灯是不是真的把房间照亮了？有没有大面积死黑墙？有没有过曝白斑？
4. 门内通道（z 0–8）干净；从廊桥透过 13 m 拱门看进来，里面是"有灯、有陈设"的。
5. 地面/顶板接缝、墙脚、窗台没有漏光/黑缝；陈设没有戳穿墙/顶/地板。
6. 把 `read_image` 打开你拍到的 PNG 亲眼比对参考图的气质（配色/密度/主次）。

## 7. 体检脚本（必须自己写并跑过）

`tools/room-<key>-check.mjs`（纯 node，`cd 01-source/astra && node tools/room-<key>-check.mjs`）。
**直接抄 `tools/room-painter-check.mjs`**（Round 16 的成品，42 条），改这几处：
1. import 你的 `build<Key>Assets` + `roomEntry`，`const R = roomEntry('<key>')`；
2. 灯位/包围盒换算用 **`R.toWorld(...)`**（不是 `roomToWorld(R.cx, ...)`）；
3. 最后一行输出 `<N> PASS / 0 FAIL`，退出码 0。

红线：**退出码 0 才算过**。至少断言（前 12 条照抄模板即可）：
1. 三角 ∈ [14000, 42000]；
2. 所有顶点有限、局部盒 `x∈[-24,24], y∈[-2,20], z∈[-3,30]`；
3. 材质合法（emissive ∈ [0,0.95]、gloss ∈ [0,1]）；
4. 两次构建逐 float 相同（确定性）；
5. 门洞真开口（`PROBES.entry` 0 命中）；
6. 窗洞真开口（`PROBES.window` 0 命中）；
7. 门上方是实墙（`PROBES.wallAboveDoor` 命中）；
8. 门侧是实墙（`PROBES.wallBesideDoor` 命中）；
9. 地板/顶板射线命中；
10. 点光 3–6 盏、range ∈ (0,60]、int ∈ (0,6]、灯位在房间世界包围盒 ±25 m 内；
11. billboard 4–24 个、size ∈ (0,12]、alpha ∈ (0.2,0.95]、shape ∈ {0,1}；
12. 可读陈设 `ctx.props.room<Key>.items ≥ 50`。
13. 加一条你自己的（可选）：主色/灯光数量/某件签名件位置合理性。

## 8. 交付前的最后一步

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs --dev --as=<key>          # 必须成功
node tools/room-<key>-check.mjs          # 必须 0 FAIL（退出码 0）
# 三张图：04-output/_r17/<key>/{in,back,detail}.png（page_screenshot）
~~~

**注意**：四个人共用同一棵源码树，你的构建可能因为别人正在写别的 room 文件而短暂失败
（esbuild 会把所有 room 打进一个包）。看报错文件名：不是你的文件就等 30–60 秒重试，
**绝不要去修别人的文件**。你的体检脚本只 import 你自己的模块，不受别人影响。

回报（最终答复）给我：三角数、体检 PASS 数、三张截图路径、你做了什么（5 行以内）。

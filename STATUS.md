# STATUS · 天空鲸城（CIELO）/ 星鲸环（ASTRA）/ code-animation

> **新会话从这里开始**：90 秒读完这一页，再按「6 · 文档地图」去读本轮合同与交接历史。
> 本页只写**现在**；每轮的历史在 [HANDOFF.md](HANDOFF.md)，每天的过程在 [05-daily/](05-daily/)。
>
> **2027-01-01 · 第二十七轮（已交付）**：Canvas 2D 贴图管线并入正式版并扩展到更多场景——**ASTRA** 3,138.8 KB（3 图集 / 136 quads / 272 tris：两厅店面 + 后街橱窗 + **8 间店铺室内 24 张**）· **CIELO** 3,574.0 KB（露台 1 图集 / 5 块立牌）；共享核心 `01-source/shared/signage-core.js` + shared tex shader。体检：ASTRA signage 16/16 · checkall 17/17 · audio 41/41 · pwa 65/65 · mobile 20/20；CIELO checkall 31/31 · signage 38/38 · pwa 51/51 · mobile PASS。详见 §2 与 `HANDOFF.md` 顶部。

<!-- AUTO:START -->
> 自动生成 · 2027-01-01 00:24 · 运行 `node tools/status.mjs --write` 刷新。下面每一行都是从仓库里读出来的，不靠人记。

| 项 | 值 |
|---|---|
| 分支 / HEAD（生成时） | `main` @ `48725b5` · feat(astra): Canvas 2D 贴图管线并入正式版（112 quads / 2 draw calls） |
| 工作树 | 干净 |
| 成品 · 天空鲸城 | `04-output/CIELO.html` · 3536.4 KB |
| 成品 · 天空之城 · 灯祭 | `04-output/CELESTIA.html` · 145.0 KB |
| 成品 · 星鲸环（画中世界） | `04-output/ASTRA.html` · 3107.5 KB |
| 几何体检 | CIELO 31 项 · ASTRA 17 项 |
| 内容规模 | 观景点 天空鲸城 84 · 星鲸环 52 ；抄本 32 页 |
| 最近日记 | `05-daily/2027-01-01.md` |
<!-- AUTO:END -->

## 0. 一句话

手写 WebGL2、零依赖的**两个可游览世界**：云上的白城「天空鲸城 CIELO」（巨鲸驮着城堡游过塔尖、
84 处观景点、32 页导览抄本、七处可飞入的地标），以及**画中的太空世界「星鲸环 ASTRA」**
（露台画架那幅画就是门：走近点击、镜头坠入画布，落进一片有星云与环带巨行星的星海，中央是直径 1.2 km 的
巨型环站「鲸环站」：环带 / 六条辐条 / 可飞入的玻璃穹顶中庭 / 56 m 黄铜鲸骨；环带下沿挂着**两条长廊**——
朝巨行星的**悬灯画廊**（彩窗画室 / 丝绒茶厅 / 玻璃工坊 / 青花书房）与朝银河带的**星海长廊**
（星语阁 / 琉璃海阁 / 星花暖房 / 水月宫）；**环带内部**（2026-12-01 第二十一/二十二轮）从对接港隧道两侧开了两道真门洞，
进去是两座 117.8×80×45 m 的可飞入站厅（环带主厅 / 环带内街），星门后面还各接一条 78.5 m 的**后街**；
上夹层的内墙打穿成**环心观景台**——阳台伸到内拱廊口，正对穹顶与 41 根辐条；后街内墙又开了 8 间可进入小店，共 **52 个观景点**）。
**两个世界现在都有场景配乐**（2026-12-02 第二十六轮）：6 段由 dsh-any-audio 用真实音源（GeneralUser GS SoundFont）
按音符渲染的 39.5 s 无缝循环——ASTRA 按分区选曲（星海 / 穹顶中庭 / 丝绒茶厅），CIELO 按位置选曲（露台初见 /
云上鲸背 / 玻璃宫穹），两个 `<audio>` 做 3 s 等功率交叉淡化；音频 base64 内联进单文件，仍然零外部请求。
第十八~二十五轮的程序化 WebAudio 环境音**已全部停用**（`src/audio.js` 保留源码供对照，不打包）。
**两个世界现在都有 Canvas 2D 贴图招牌**（2026-12-31→2027-01-01 第二十七轮，不画墨线）：ASTRA 3 张 2048² 图集 / 136 quads（两厅店招·橱窗海报·高墙店幡 + 后街门楣/橱窗 + 8 间店铺室内的新书榜、价目板、检定证书、花语牌、班次表、菜单、零件索引、尺寸表等 24 张），CIELO 露台 1 张 2048² 图集 / 5 块立牌（导览牌、王宫告示、茶单、写生角海报、展签）；全部系统字体 + Canvas 2D 现场绘制，`?no=signage` 可回退、触屏/`?q=low` 用 1024²。
两个世界都能装到主屏幕离线玩（各有自己的 PWA 壳，v27）。
两个世界各自是**单个 HTML 文件**（内联全部 JS 与着色器），桌面与安卓平板/手机都能玩；
另有夜景灯市「天空之城 · 灯祭 CELESTIA」。

## 1. 线上入口（可直接点开）

| 入口 | 地址 | 说明 |
|---|---|---|
| 天空鲸城 CIELO | <https://lb290.github.io/code-animation/04-output/CIELO.html> | 主成品（**3,574.0 KB** / 2,163,136 tri / 84 观景 / 32 页抄本 / **Canvas 2D 贴图**：露台 5 块立牌（1 图集，+1 draw call） / **有配乐** / PWA v27） |
| **星鲸环 ASTRA** | <https://lb290.github.io/code-animation/04-output/ASTRA.html> | 画中太空世界（**3,138.8 KB** / 671,362 tri / **52 观景：两条长廊八间房 + 环带内部两座站厅 + 两条后街 + 环心观景台 + 8 间店铺** / **Canvas 2D 贴图**：3 图集 136 quads（店招·橱窗海报·高墙店幡·后街门楣 + **8 间店铺室内 24 张**） / **有配乐**（3 段按分区切换） / PWA v27 可装主屏离线玩） |
| 天空之城 · 灯祭 CELESTIA | <https://lb290.github.io/code-animation/04-output/CELESTIA.html> | 夜景浮岛灯市 |
| 首页（全部入口） | <https://lb290.github.io/code-animation/> | 三件作品索引 |
| 成片与图集 | <https://github.com/lb290/code-animation/releases> | 《天空巡礼》、AETHER 1080p |

> **怎么进新世界**：在 CIELO 里飞到露台，走到画架前（露台西侧、少女旁边）→ 出现「走近画中世界 · 点击画布 / 回车」
> → 点击 → 2.4 s 坠入画中 → ASTRA；在 ASTRA 里按 `R` 或点左下「回到画中」→ 回到画架前（`?at=easel`）。
> 也可以直接打开上面的 ASTRA 链接。

## 2. 本轮（Round 27 · 2026-12-31 → 2027-01-01）：Canvas 2D 贴图管线并入正式版 ASTRA + 扩展到更多场景

**用户委托**：「**咱们不用墨线。 Canvas 2D 贴图管线 你可以试一试**」→ 试验后确认：「**可以并入正式版和继续应用到更多场景**」。

| # | 项目 | 状态 |
|---|---|---|
| 1 | **正式并入 ASTRA**：`04-output/ASTRA.html` 重建为 **3,107.5 KB**（3,182,111 B，含 3 段配乐）；2 张 2048² Canvas 2D 图集、**112 个世界空间四边形**（两厅 28 间店面的店招 / 橱窗海报 / 高墙店幡 + 后街 8 间门楣招牌 + 20 个橱窗海报）、224 tris、2 个 draw call；`?no=signage` 回退、`?q=low`/触屏 1024²；不画墨线、零新依赖；世界几何 671,362 tri / 52 观景未动 | ✅ |
| 2 | **`signage-check` 14/14**（全量 2048² / `?no=signage` 回退 / `?q=low` 半分辨率 1024²；页面日志 `[signage] 112 quads · 224 tris`，无 warning/异常） | ✅ |
| 3 | **回归（串行）**：`checkall` **17/17** · `audio-check` **41/41** · `pwa-check` **65/65**（`astra-sw.js` → `astra-v27.0-2027-01-01`）· `mobile-check` **20/20** · `ring-arcade-check` PASS | ✅ |
| 4 | **A/B 截图**：主厅西廊（`cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62`）、后街 `?view=39`、环厅全景 `?view=35`、主厅中庭 `?view=32` 的 before/after + `?q=low` 两张；无黑块/穿帮/过曝/镜像，文字可读 | ✅ |
| 5 | **体检脚本修复**：`audio-check.mjs` 的 `STEP()` 在同步推进模拟时间后等待 `<audio>` 元数据（`duration` 有限）。贴图启动耗时暴露原有时序竞态，R26 起配乐层与断言未改 | ✅ |
| 6 | **B0 共享核心**：`01-source/shared/signage-core.js`（`Atlas`：shelf packer + `newRow()` + 一次性绘制 + 上传；`Batch`；`rectQuad` / `wallRect` / `wallQuad` / `uvOf` / `uploadCanvas` / `LAYOUT`）+ `01-source/shared/glsl/tex.vs/fs.glsl`（新增 `uniform float uDim`）；ASTRA 与 CIELO 都从 shared 引用、互不反向 import；ASTRA 旧 `src/glsl/tex.*` 删除 | ✅ |
| 7 | **B1 ASTRA 8 间店铺室内**：`signage-rooms-art.js`（24 个版式 + `ROOM_SIGNS` / `ROOM_PLACEMENTS`）+ `signage.js` `paintAtlasC` / `sideRect`；图集 C 2048²（低画质 1024²）；每间 3 张贴 a1 侧墙（新书榜/旧书回收/读者公约 · 价目板/今日烘焙/今日单品 · 检定证书/老海报/营业时间 · 花语牌/品种价签/养护须知 · 班次表/安全须知/调度告示 · 面食菜单/加料/例汤 · 零件索引/安装说明/规格对照 · 改衣价目/尺寸表/布料标签）；`ASTRA.html` → **3,138.8 KB**，**3 atlases · 136 quads · 272 tris · 3 passes / +1 draw call**；`signage-check` 16/16、`room-lum-check` 4/4；截图 `_r27/astra-rooms/`。可选项（环心站铭牌/后街壁画/店幡提亮/杆顶）未做 → 见 HANDOFF 遗留 | ✅ 主线 |
| 8 | **B2 CIELO 露台首站**：`cielo/src/signage*.js` + `shaders.js` 取 shared tex + `main.js` `P.tex` 与 3d 不透明 pass（inst 之后、whale/sky 之前；`uDim = 1 − 0.34×night` → 昼 1 / 昏 0.9184 / 夜 0.66）；露台 **5 块透明抠图立牌**（露台导览牌 / 白城王宫迎宾告示 / 露台茶席茶单 / 写生角海报 / 展签《等一头鲸》），1 图集 2048² / 1 pass / **5 quads · 10 tris** / +1 draw call；`CIELO.html` → **3,574.0 KB**；`cielo-sw.js` → `cielo-v27.0-2027-01-01`；`cielo/tools/signage-check.mjs` **38/38**；三时段 A/B 截图 `_r27/cielo/final/`。**大道长街未做**（rng 立面无稳定锚点，下轮） | ✅ 露台 |
| 9 | **CIELO 补 `pwa-check`**：`cielo/tools/pwa-check.mjs` **51 条**（manifest / 图标 / SW 源码 / 真实注册 + `cielo-v27` 缓存命中 `./CIELO.html` / 页面干净；独立 dev 构建 `CIELO.pwa.dev.html`，不碰成品） | ✅ |
| 10 | **文档 / 提交 / 推送**：STATUS / HANDOFF / README / `05-daily/2027-01-01.md` / 05-daily README / canvas-texture-handoff 注记；`node tools/status.mjs --write`；commit + push | ✅ |

> **合同（第二十七轮）**：贴图只走 Canvas 2D → 图集 → 世界空间四边形（不画墨线）；保留 `?no=signage` / `?q=low` / `window.__astra.signage` / `window.__cielo.signage`；改贴图数量同步各自的 `tools/signage-check.mjs`（ASTRA 16 条 / CIELO 38 条）；`signage-check` 是浏览器体检，不塞进纯 node 的 `checkall`；新图集预算：每 2048² RGBA8+mip ≈ +22 MB、+1 draw call（桌面单世界 ≤3–4 张 2048²，触屏/低画质 1024²）；共享核心只在 `01-source/shared/`，ASTRA / CIELO 互不反向 import；`tex.fs` 的 `uDim` 两个 pass 都必须传（ASTRA 1.0；CIELO 按 `curLook.night`）；`audio-check` 的 `STEP()` 已改为等音频元数据。

## 3. 下一步（下次开新会话从这里接，≤5 条）
1. **ASTRA 贴图补完**：主厅门洞「环心站 / THE RING CONCOURSE」铭牌（图集 A 右列 x≈1576..2040 / y 0..1350 空区可放）、后街尽头大墙壁画、14 幅高墙店幡远看偏暗/128×576 分辨率有限、海报上缘黄铜竖杆顶（约 0.29 m，可选修）；改后跑 `signage-check`（16 条）与 `ring-arcade` / `ring-interior`。
2. **CIELO 大道长街首贴**：先量 `city.js` 的 `buildBoulevard` / `buildingIn` / `blockFill` 固定锚点与临街立面（rng 生成、行道树/玻璃宫/大教堂遮挡多），选 1–2 处真实门面做店招/海报；复用 shared 核心与现有 3d pass，`signage-check` 同步条数。
3. **CIELO 更多区**：玻璃宫 / 歌剧院 / 车站 / 云井 / 茶席 / 宫殿——先读 `lore.js` / `guide.js` / `lore-scene/` 与 `palette.js`，在固定墙/柱/门楣上做 1–2 块；总图集预算保持（现 ASTRA 3 + CIELO 1 张 2048²；桌面合计 ≤3–4 张思路按单世界控制）。
4. **CIELO 声音体检**：目前仍无 `audio-check`（只有 3 段按位置选曲 + 手工 CDP 实测）；照 ASTRA 的 41 条写（位置→选曲合同 + 真实播放/交叉淡化/静音），另可补谱（ASTRA 21 个分区仍共用「穹顶」）。
5. **首屏 / PWA / 真机**：ASTRA 3,138.8 KB + CIELO 3,574.0 KB（真实 GPU headless 首帧 ~7.9 s、swiftshader ~20 s）；两个 SW 缓存 3 MB+ HTML，真机装主屏首次下载要验证；CIELO 立牌单面 quad 背面镜像（现背朝栏杆/花坛/宫墙）若做双面/碰撞需另设计。


## 4. 硬约束（违反会返工）

- **桌面零回归**：所有触屏逻辑必须在 `html.touch` / `TOUCH` 为真时生效；`checkall` + `mobile-check` 全 PASS 才算完成。
- **零依赖**：两个世界的源码都不引第三方运行时库；成品是**单个 HTML**，构建后不请求任何外部资源
  （CIELO 与 ASTRA 之间用相对链接跳转不算请求）。
- **内容是数据**：CIELO 建筑介绍在 `03-notes/lore-scene/group-*.json`（单一事实源），用 `node tools/build-lore-scene.mjs`
  生成 `src/lore-scene.js`；**不要手改生成物**。
- **数字要有出处**：文案里的尺寸/数量必须能在源码常量或 HANDOFF 里核对。
- **不要为了手机删内容**：性能靠关阴影、降渲染倍率、减点光；`?q=low|mid|high` 与自动降档是唯一手段。
- **声音（第二十六轮）**：曲子/谱子只在 `01-source/scene-audio/`；改音量改剪辑台片段增益、**不重渲**；改 `scene-zone.js`
  必须跑 `node tools/audio-check.mjs`（652 点等价 + 52 观景点选曲 + 真实播放 41 条）；改 `shared/scene-music.js` 必须跑它的 C 段。
  成品体积预算 ASTRA 2.9–3.3 MB（`audio-check` 断言）；CIELO 3.3–3.7 MB。旧程序化引擎（`src/audio.js`）不再打包，别再往里加东西。
- **内存预算**：世界几何必须走 `B({chunked:true})` + `world.meshes` 分批流式上传；动 `geo.js/gl.js` 必须跑
  `node tools/geo-acc-check.mjs`（两个世界共用这两个文件，改完两边都要复跑）。
- **验收四件套**：CIELO `checkall`(31/31) + `mobile-check` + `mem-check` + 旧/新截图零回归；
  ASTRA `checkall`(**17/17**：ring/core/**ringInterior（两座站厅 + 两条后街 + 环心观景台：门洞/星门/观景口射线 + 空腔 + 穿港 + 浮尘）**/
  gallery/painter/tearoom/atelier/study/promenade/astral/prism/bloom/aqua/
  **interior-clearance（外壳不侵入室内 + 桥面=门墙契约）**/**ringArcade（8 间店铺：门洞真开口 + 空腔 + 街没被堵）**/props/世界)
+ **`audio-check`(41/41；A 分区→选曲合同 + B 成品静态 + C headless 真实播放/交叉淡化/循环接缝/静音记忆)** +
  **`pwa-check`(65/65，VERSION `astra-v27.0-2027-01-01`)** + **`signage-check`(16/16；Canvas 2D 贴图 3 图集 / 136 quads / 低画质 1024² · 浏览器体检，不塞进 checkall)** + **`room-lum-check`(4/4)** + `mobile-check`(**20/20**)。
  CIELO 另外有 **`signage-check`(38/38；露台 1 图集 / 5 quads / 三时段 uDim / CDP 9341)** 与 **`pwa-check`(51/51；VERSION `cielo-v27.0-2027-01-01`)**（R27 新增），均为浏览器体检。
  **验收脚本必须串行跑**（并行抢 CDP 端口会出假失败/假读数，第十四轮踩过）。
- **沙箱工具链会变，先探再干**：danger-full-access 下 **Chrome 能起、子进程管道能通**（第十八轮实测：`mobile-check` 20/20、
  `shot.mjs` 可用）；workspace-write 下 node **起不了 Chrome**（mojo 命名管道被拦）、子进程**管道**也会 EPERM
  （第十七轮实测）。所以：先跑一次 `node tools/shot.mjs --url=…` 探一下；起不了就用宿主侧 `page_screenshot`，
  脚本里的子进程用 `stdio:'ignore'/'inherit'` 或把输出重定向到文件（照 `astra/build.mjs` / `tools/status.mjs` 的写法）。
  带 Chrome 的验收脚本自己找**空闲端口**并在退出时杀子进程（写死端口会留下僵尸，第十八轮踩过）。
- **bloom 的 `uTexel` 语义**：ASTRA 的 `blur.fs` 现在只接受**真实纹素步长**（`1/纹理宽`）；改 bloom 前先跑
  `node tools/screencast.mjs` 录 60 s 巡游并用 Python 算每帧平均亮度残差，**>0.03 的帧必须是 0**
  （第十六轮的光污染就是这个数错了）。CIELO 的 bloom 仍是旧写法，别顺手去"修"。
- **外壳系 / 房间系不许混用（第二十轮踩过，整条廊桥错位 8 m）**：外壳模块（room-gallery / promenade）
  在**外壳系**建模并用 `galleryFrame()` / `promShellFrame()` 摆放（不含 bridgeZ1 偏移，门墙 = z bridgeZ1）；
  房间模块在**房间系**建模并用 `roomFrame(cx)` / `promFrame(cx)` 摆放（含 bridgeZ1，z=0 是门墙）。
  改任一侧都要跑 `node tools/interior-clearance-check.mjs`（外壳三角 vs 室内空腔 SAT + 桥面外沿=门墙）。
- **环带店铺契约（第二十五轮）**：8 间店铺的尺寸/门洞只从 `ring-interior-plan.js` 的 `ARCADE` 读
  （r 562.5..574、y −19.2..−10.8、门洞 4.0×6.4 m、下沿 = 街面）；改后街墙/店铺要同时跑 `ring-arcade-check`（合并汤射线）
  与 `ring-interior-check`；点光模块上限 8（每间 1 盏，正好用满），加第 9 间店要先重新分灯。
- **环带内部契约（第二十一轮）**：两座站厅的尺寸只从 `astra/src/ring-interior-plan.js` 读
  （内墙 562.5 > 内拱廊背墙 560.5、外墙 642.4 < 外舷窗凹龛背板 643.4、地面 −19.2 = 隧道月台顶面、天花 25.8）；
  在隧道切面开门洞 = 改 `station-ring.js`，必须跑 `ring-interior-check`（合并汤射线）与 `station-ring-check`；
  `ring-interior-plan` 的模块级常量**不许**在 `RP()` 里用（ESM 循环 import 会 TDZ，见 05-daily/2026-12-01.md）。
- **两个世界共享引擎**：`astra/src/engine.js` 只读引用 CIELO 的 `geo/lib3d/math/gl/actor/fx/touch`；
  改这些文件 = 同时改两个世界，必须先跑 CIELO 的全套基线。
- **画质零回归（第十三轮基线）**：动 `cielo/src/main.js` 的分辨率模型 / 后处理 / 三档之前，先
  `node tools/quality-check.mjs --tag=before` 留指标；手机端「2×2 同色块 ≤4%、LapVar ≥200」是真机验收过的基线。
- **新模块只能追加**：CIELO 的 `world.js` `tag()` 加在**末尾**、`layout.js` 的 `views` 只追加末尾
  （索引被固定机位/航线/抄本引用），新模块用自己的 `mulberry32` 种子。
- **工作记录**：按 [03-notes/worklog-format.md](03-notes/worklog-format.md) 写；每轮结束必须更新本页 + HANDOFF + 日记 + 提交推送。

## 5. 新会话 3 分钟上手

```powershell
# 1. 读现状（本页）与最近一轮合同
cat STATUS.md; ls 03-notes/*round*.md
# 2. 看仓库真实状态
git status --short; git log --oneline -5
# 3. 刷新自动事实块，与文档对照
node tools/status.mjs
# 4. CIELO 基线（构建 + 31 项体检）
cd 01-source/cielo; node build.mjs; node tools/checkall.mjs
# 5. ASTRA 基线（构建 + 17 项体检：两条长廊、八间房、环带内部两座站厅 + 8 间店铺、外壳不侵入室内、世界体检）
cd ../astra; node build.mjs; node tools/checkall.mjs
node tools/interior-clearance-check.mjs       # 单跑"外壳 vs 室内空腔"（24 条，最容易被改坏的那条契约）
node tools/ring-interior-check.mjs            # 单跑"环带内部"（门洞/星门/观景口射线 + 空腔 + 穿港 + 浮尘，40k tri）
node tools/ring-arcade-check.mjs              # 单跑"8 间店铺"（门洞真开口 + 空腔 + 街没被堵，19k tri）
# 6. 浏览器验收（串行；先确认本会话能不能起 Chrome）
cd ../cielo; node tools/mobile-check.mjs      # 触屏/画质/抄本/明信片 + 桌面回归
node tools/pwa-check.mjs                      # 51 条 CIELO PWA 体检（manifest / 图标 / SW / 离线缓存；R27 新增）
node tools/signage-check.mjs                  # 38 条 CIELO 露台贴图体检（1 图集 / 5 quads / 三时段 uDim；CDP 9341）
cd ../astra; node tools/mobile-check.mjs      # 星鲸环触屏 + 桌面回归（20 条，含声音按钮）
node tools/audio-check.mjs                    # 41 条配乐体检（分区→选曲合同 + 成品静态 + headless 真实播放/循环接缝/静音记忆）
node tools/pwa-check.mjs                      # 65 条 PWA 体检（manifest / 图标 / SW / 离线缓存；VERSION v27）
node tools/signage-check.mjs                  # 16 条 Canvas 2D 贴图体检（3 图集 / 136 quads / 272 tris / no=signage / q=low）
node tools/room-lum-check.mjs --file=ASTRA.html   # 四机位亮度回归（v24/25/26/27）
# 7. 52 个观景点静帧（需要 Chrome/或逐张 page_screenshot；产物在 04-output/_r21/、店铺在 _r25/，不入库）
cd ../astra; node tools/views.mjs ../../04-output/_r21/astra
# 7a. 只看环带内部：?only=stationRing,ringInterior&view=31 / 39 / 42（主厅 / 后街 / 环心观景台）；店铺 ?only=ringInterior,ringArcade&view=44
# 7b. 亮度与"闪"的量化：?light=1（静态）/ ?flicker=1（绕站 180 步；headless 要用 --gpu=default）
# 8. 浏览器里看（桌面 8099；平板联调加 --host=0.0.0.0）
cd ../cielo; node tools/serve.mjs --host=0.0.0.0
```

CIELO 桌面快捷键：`空格` 巡游 · `1–9/0` 观景 · `Z/X` 切换 · `G` 抄本 · `N` 昼夜 · `F` 烟花 · `P` 摄影 · `C` 明信片 ·
`H` 帮助 · `R` 回露台 · 画架前 `回车` 进画中世界。
ASTRA 桌面快捷键：`WASD` 飞行 · `鼠标` 环视 · `Q/E` 升降 · `Shift` 加速 · `滚轮` 调速 · `空格` 巡游 ·
`1–9/0` 观景（**52 站**：10 悬灯画廊 / 11 画廊长桥 / 12–19 画廊四间房 / 20 星海长廊 / 21 长廊漫步 /
22–29 长廊四间房 / 30 双廊映月 / **31–35 环带主厅（入口/中庭/夹层/内窗/全景）** / **36–38 环带内街（入口/货运月台/市集）** /
**39–41 后街（主厅侧入口/长街 + 内街侧灯廊）** / **42–43 环心观景台 / 环心穹顶** /
**44–51 八间店铺（书店/咖啡/钟表/花房/调度/热食/零件/织补）**）·
`Z/X` 切换 · `V` 画质 · **`M` 声音** · `P` 摄影 · `G` 全屏 · `H` 帮助 · `R` 回到画中。
触屏：左半屏摇杆 · 右半屏环视 · 右侧升降 · 右下 ☰ 动作条（两个世界一致）。
URL：`?view=` `?cam=` `?tod=day|dusk|night`（CIELO）`?freeze=` `?noui` `?q=low|mid|high` `?touch=0|1` `?perf`
`?nomod=` `?only=模块名,模块名`（ASTRA 只建指定模块，房间调试用）`?audio=0`（两个世界强制静音，不写记忆）`?musicdebug=1`（左上角显示当前配乐）`?diag`
`?route=architecture|wonder|secret`（CIELO）· `?from=easel` `?at=easel`（传送门）。

## 6. 文档地图

| 文件 | 管什么 |
|---|---|
| **STATUS.md**（本页） | 现在：入口、本轮、下一步、硬约束 |
| [HANDOFF.md](HANDOFF.md) | 每轮历史：现状 / 30 秒上手 / 已知遗留（只追加） |
| [03-notes/worklog-format.md](03-notes/worklog-format.md) | **工作记录规范**（四层记录、模板、检查单、提交规范） |
| [05-daily/](05-daily/) | 每日/每会话日记（六段，坑必写） |
| [03-notes/astra-round21-ring-interior-brief.md](03-notes/astra-round21-ring-interior-brief.md) | **第二十一~二十五轮合同**：环带内部尺寸真值（HALL/BACK/LOOK）/ 门洞·星门·观景口三类白名单口 / 文件所有权 / 预算 / 体检 / 13 个新机位 / 声音分区 / R24 声音比例断言 + 观景台 rim / R25 店铺 ARCADE / 循环 import 陷阱 |
| [03-notes/astra-round18-sound-brief.md](03-notes/astra-round18-sound-brief.md) | 第十八轮合同（历史）：声音分区表/过曝目标/PWA 契约/工具链/文件所有权（第十九轮没有新合同，只动 audio.js） |
| [03-notes/astra-pwa.md](03-notes/astra-pwa.md) | ASTRA PWA 说明：manifest 注入原理 / 图标生成 / 换版本 / 手机安装 / 限制 |
| [03-notes/astra-round17-promenade-brief.md](03-notes/astra-round17-promenade-brief.md) | 第十七轮合同：星海长廊四间房的坐标系/壳 API/预算/体检/截图 |
| [03-notes/astra-round16-interiors-brief.md](03-notes/astra-round16-interiors-brief.md) | 第十六轮合同：悬灯画廊四间房（同一套壳 API，仍是最好的样板） |
| [03-notes/cielo-round15-astra-brief.md](03-notes/cielo-round15-astra-brief.md) | 第十五轮合同：第二世界 + 传送门（含"文件是不是太大"实测与 ASTRA 引擎契约） |
| [03-notes/cielo-production.md](03-notes/cielo-production.md) | CIELO 制作笔记（管线、几何、着色器、参数、每轮技术结论） |
| [03-notes/cielo-spec.md](03-notes/cielo-spec.md) | CIELO 设计规格 |
| [03-notes/lore-scene/](03-notes/lore-scene/) | 抄本「景」文案源文件（JSON，按区域分组） |
| [01-source/cielo/src/lore.js](01-source/cielo/src/lore.js) | 抄本「故事」与抵达区域数据 |
| [01-source/astra/src/engine.js](01-source/astra/src/engine.js) | **两个世界共享的引擎边界**（只读再导出） |
| [01-source/astra/src/ring-arcade.js](01-source/astra/src/ring-arcade.js) | **第二十五轮**：环带内街 8 间可进入店铺（房间本体 + 8 套陈设 + 每间 1 盏点光；19k tri） |
| [01-source/astra/tools/ring-arcade-check.mjs](01-source/astra/tools/ring-arcade-check.mjs) | **第二十五轮新增体检（第 17 项）**：契约尺寸 / 包络 / 每间 1 盏点光 / 合并汤 8×3 穿门射线 + 8×2 空腔射线 + 后街没被堵 |
| [03-notes/canvas-texture-handoff.md](03-notes/canvas-texture-handoff.md) | **第二十七轮底稿**：Canvas 2D 贴图试验的管线 / 14 条坑 / 任务 A·B 交接（A/B 已落地，遗留见 HANDOFF 顶部） |
| [01-source/shared/signage-core.js](01-source/shared/signage-core.js) | **第二十七轮共享核心**：`Atlas`（shelf packer + `newRow()` + 上传）/ `Batch` / `rectQuad` / `wallRect` / `wallQuad` / `uvOf` / `uploadCanvas`（ASTRA 与 CIELO 共用） |
| [01-source/shared/glsl/tex.fs.glsl](01-source/shared/glsl/tex.fs.glsl) | **第二十七轮共享贴图 shader**（`tex.vs` 同目录；sRGB→linear、alpha discard、雾、`uDim`） |
| [01-source/astra/src/signage.js](01-source/astra/src/signage.js) · [signage-art.js](01-source/astra/src/signage-art.js) · [signage-rooms-art.js](01-source/astra/src/signage-rooms-art.js) | **第二十七轮 ASTRA 贴图**：摆放（A/B/C 图集）/ 店招·海报·店幡美术+14 店数据 / 8 间店铺室内 24 个版式 + `ROOM_SIGNS` + `ROOM_PLACEMENTS` |
| [01-source/astra/tools/signage-check.mjs](01-source/astra/tools/signage-check.mjs) | **第二十七轮 ASTRA 贴图体检（16 条）**：3 图集 / 136 quads / 272 tris / C 非空 / `?no=signage` / `?q=low` |
| [01-source/cielo/src/signage.js](01-source/cielo/src/signage.js) · [signage-art.js](01-source/cielo/src/signage-art.js) | **第二十七轮 CIELO 露台贴图**：5 块立牌的摆放 + 纯 Canvas 美术（导览图/王宫告示/茶单/写生角海报/展签） |
| [01-source/cielo/tools/signage-check.mjs](01-source/cielo/tools/signage-check.mjs) · [pwa-check.mjs](01-source/cielo/tools/pwa-check.mjs) | **第二十七轮新增 CIELO 浏览器体检**：贴图 38 条（三时段/低画质/回退/净距/世界三角）+ PWA 51 条（manifest/图标/SW 缓存） |
| [01-source/scene-audio/README.md](01-source/scene-audio/README.md) | **第二十六轮**：场景配乐（谱子/循环/构建/体检/接入方式；旧 audio-render 已删） |
| [01-source/astra/tools/audio-render.mjs](01-source/astra/tools/audio-render.mjs) | ~~第二十四轮：环境音离线渲染~~（R26 已删） |
| ~~旧~~ AudioContext → WAV）+ 22 段试听包 + 比例断言（`--check`）；改声音后的验收工具 |
| [01-source/astra/src/layout.js](01-source/astra/src/layout.js) | 星鲸环唯一锚点表（环站尺寸 / 穹顶 / **31 个观景点**） |
| [01-source/astra/src/interiors-plan.js](01-source/astra/src/interiors-plan.js) | **两条长廊与八间房的唯一尺寸真值**（两个 venue 的方位 / **外壳系 vs 房间系**两套坐标系 / 门洞窗洞 / 观景点 / 探针） |
| [01-source/astra/tools/interior-clearance-check.mjs](01-source/astra/tools/interior-clearance-check.mjs) | **第二十轮新增体检**：外壳三角不得进入室内空腔（SAT）+ 桥面外沿必须与房门墙重合 + 门口 3 m 有桥面 |
| [01-source/astra/src/ring-interior-plan.js](01-source/astra/src/ring-interior-plan.js) | **第二十一~二十三轮冻结契约**：两座站厅 + 后街 + 环心观景口的尺寸 / 12×10 m 门洞 / 18×18.6 m 星门洞 / 22×13.2 m 观景口 / 13 个新观景机位（31..43）/ 厅盒与声音盒（station-ring / ring-interior / layout / audio / 体检共读） |
| [01-source/astra/src/ring-interior.js](01-source/astra/src/ring-interior.js) | **第二十一~二十三轮**：环带内部两座可飞入站厅 + 两条后街 + 环心观景台（40k tri：两层看台/黄铜柱列/店铺/星门真通道；后街店铺/星图龛；观景阳台/望远镜/460 浮尘） |
| [01-source/astra/tools/ring-interior-check.mjs](01-source/astra/tools/ring-interior-check.mjs) | **第二十一轮新增体检（第 16 项）**：门洞射线 / 厅内空腔射线 / 穿港射线 / 包络 / 确定性（合并汤 = stationRing + ringInterior） |
| [01-source/astra/src/room-shell.js](01-source/astra/src/room-shell.js) | 八间房共用外壳（厚墙 / 真门洞 / 30 m 拱窗 / 地台顶板线脚） |
| [01-source/astra/src/room-gallery.js](01-source/astra/src/room-gallery.js) | 悬灯画廊本体（廊桥 / 吊索 / 灯笼顶 / 中央塔 / 灯与光斑） |
| [01-source/astra/src/promenade.js](01-source/astra/src/promenade.js) | 星海长廊本体（白铜水晶拱顶 / 双索 / 水晶拱门 / 月针塔 / 灯与光斑） |
| [README.md](README.md) | 仓库总览（含平板用法、两个世界怎么互相进入） |

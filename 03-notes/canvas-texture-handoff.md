# Canvas 2D 贴图管线 · 第二十七轮交接（并入正式版 + 扩展到更多场景）

> 交接时间：2026-12-31 · 交接人：上一会话 lead
> 试验代码 commit：`d4ccea7`（wip(astra): Canvas 2D 贴图管线试验）
> 用户原话：**「咱们不用墨线。 Canvas 2D 贴图管线 你可以试一试」** → 试验完成后：**「可以并入正式版和继续应用到更多场景。你写个交接话术或者文档，我开新会话做」**
> 新会话直接复制：`03-notes/round27-kickoff-prompt.md`；本文是详细底稿。
>
> **✅ 2027-01-01 更新（第二十七轮收尾）**：任务 A 与 B 均已完成——A：`04-output/ASTRA.html` 3,107.5 KB 并入贴图（112 quads / 2 图集，14/14）；B0：共享核心 `01-source/shared/signage-core.js` + shared glsl（`uDim`），ASTRA/CIELO 共用、互不反向 import；B1：ASTRA 8 间店铺室内 24 张（图集 C 2048²，合计 **136 quads / 272 tris / 3 图集**，`ASTRA.html` **3,138.8 KB**，`signage-check` 16 条）；B2：CIELO 露台 5 块透明抠图立牌（1 图集 / 5 quads / +1 draw call，`CIELO.html` **3,574.0 KB**，`cielo/tools/signage-check.mjs` 38 条、`cielo/tools/pwa-check.mjs` 51 条）。最终验收日志在 `04-output/_r27/final/`，截图 `04-output/_r27/{shots,astra-rooms,cielo/final}/`；最新状态以 `HANDOFF.md` 顶部 R27 段与 `05-daily/2027-01-01.md` 为准；本文以下内容保留为试验期底稿。

---

## 0. 一分钟结论

- **已完成（试验）**：ASTRA 里新增一条独立的 **Canvas 2D → 纹理图集 → 世界空间四边形** 管线，无任何外部图片/字体文件、零新依赖。启动时画 2 张 2048² 图集（约 40–400 ms），上传后用一个额外的不透明 pass 画完 **112 个四边形 = 2 个 draw call / 224 三角形**。
- **贴了什么**：两座大厅外墙各 14 间店铺（店招 + 橱窗海报 + 高墙店幡 = 42×2）；后街 8 间可进入店铺的门楣招牌；后街 20 个原本空白的发光橱窗贴上海报。共 112 quads。
- **已验证**：`tools/signage-check.mjs` **14/14 PASS**；`astra-check`、`ring-interior-check`、`ring-arcade-check` PASS；世界几何 671,362 tri、52 个观景点未动。实测 1424×765 / 3.57 MP 场景：**56 FPS、18 draw calls（原 16）、3 ms GPU、堆 99 MB**；每帧多 2 个 draw call。
- **还没做**：**官方 `04-output/ASTRA.html` 仍是 R26 的旧构建（3,074.0 KB，不含贴图）**；`CIELO.html` 完全没动；PWA 版本未 bump；正式文档/体检清单还没接入。这些就是新会话的任务。
- **试验版与截图（都在本地、被 gitignore）**：`04-output/ASTRA.texlab.html`（3,107.5 KB，含音乐）；`04-output/_texlab/ab-sheet.png`、`final-closeup-shop.png`、`final-before-*.png`、`final-after-*.png`、`plate-close.png`。清掉 `_texlab/` 也能按 §6 的命令重新生成。

---

## 1. 用户已确认的方向与硬约束

1. **不要墨线**：用户明确说「咱们不用墨线」。不要再加屏幕空间描边、法线/深度墨线 pass；贴图就是贴图。
2. **Canvas 2D 贴图管线** 是这条线的主题，已经跑通；下一会话是 **并入正式版 + 继续应用到更多场景**，不是重做。
3. 项目既有硬约束不变：零第三方运行时依赖、单个 HTML 成品、手写 WebGL2、零外部请求、离线可开；不破坏音乐、PWA、观景点、既有体检；几何/世界面的合同（见各 `tools/*-check.mjs`）不动。
4. 参考仓库 `02-refs/threejs-anime-dioramas/`（笔记 `03-notes/threejs-anime-dioramas-study.md`）**没有 LICENSE**：只学思路与数值，不拷贝源码、截图、字体子集、文案或品牌名。我们的招牌/店名/文案均为原创虚构。
5. CIELO 有昼夜（`?tod=day|dusk|night`）与多种美术区；新增贴图要按 `cielo/src/palette.js` 与现有场景调性来，不要直接照搬 ASTRA 的太空冷色/金色。

---

## 2. 试验版现状（代码与数据）

### 2.1 新增/修改文件

| 文件 | 行数 | 作用 |
|---|---|---|
| `01-source/astra/src/signage-art.js` | 548 | **纯 Canvas 2D 美术**，不 import 任何东西：色板 TONES、19 个图标（GLYPHS）、店招 drawSign、橱窗海报 drawPoster、高墙店幡 drawPlate、14 间原创店的数据 HALL_SHOPS、8 间后街店映射 ARCADE_SIGNAGE |
| `01-source/astra/src/signage.js` | 200 | 图集排布（paintAtlasA/B）、上传（uploadCanvas）、世界空间四边形（Batch / wallQuad / uvOf）、摆放（buildSignage） |
| `01-source/astra/src/glsl/tex.vs.glsl` | 9 | `aPos(3) + aUV(2) + aTint(4)` → 世界坐标直出 |
| `01-source/astra/src/glsl/tex.fs.glsl` | 17 | 单张图集采样、RGBA8→pow 2.2 线性化、alpha<0.02 discard、按 `uFogDensity/Max` 混雾、输出 HDR 线性 |
| `01-source/astra/src/shaders.js` | +4 | 导入并导出 `TEX_VS / TEX_FS` |
| `01-source/astra/src/main.js` | +40 | `P.tex`；`buildSignage(gl, {scale})`；drawFrame 新增 `3c` 贴图 pass；`window.__astra.signage` |
| `01-source/astra/tools/signage-check.mjs` | 58 | 浏览器体检（CDP + `shot.mjs`），14 条断言 |

### 2.2 当前摆放（全部在 `signage.js:132` `buildSignage`）

坐标约定与 `ring-interior-plan.js` 一致：`P(a,r,y) = (cos a·r, y, sin a·r)`；`a` 沿环向，`hallAngle(h,t)=aDoor+(aFar-aDoor)·t`，`backAngle(h,u)=backA0+(backA1-backA0)·u`。两座厅：`rp.HALLS[0]` ringHall（+X 一侧，主厅）、`rp.HALLS[1]` ringStreet（−X 一侧，内街）。

| 内容 | 位置 | 尺寸 / 参数 | 图集 |
|---|---|---|---|
| 主厅 + 内街各 14 间店面 **店招** | 两厅 `rOut=642.4` 外墙，`tc=0.03+0.94*(k+0.5)/14`；`r=rOut−0.68`；`y∈[−9.68,−8.92]`；`halfArc=3.05/rOut` | 6.2 m×0.8 m | A（`hallSign0..13`） |
| 各 14 间 **橱窗海报** | 同店面角度；`r=rOut−0.42`；`y∈[−16.86,−10.64]`；`halfArc=2.82/rOut` | 5.64 m×6.22 m | B（`poster0..13`） |
| 各 14 幅 **高墙店幡** | `ta=0.045+0.91*k/13`；`r=rOut−0.12`；`y∈[−6.5,5.9]`；`halfArc=1.38/rOut` | 2.76 m×12.4 m | A（`plate0..13`） |
| 后街 8 间店铺 **门楣招牌** | 每厅后街 `rIn=574` 内墙、四间门洞上方；`r=rIn+0.12`；`y∈[yy1+0.8, yy1+2.2]`，`yy1=BACK.yFloor+ARCADE.doorH`（−12.8）；`halfArc=(d1−d0)*1.12` | 8.96 m×1.4 m | A（`arcadeSign<key>`） |
| 后街 20 个 **空白橱窗海报** | 两厅后街，内/外两面墙各 5 个：`u=0.10+0.80*k/4`；外墙上 `r=rOut−0.18,facing−1`，内墙 `r=rIn+0.18,facing+1`；`y∈[yFloor+0.92, yFloor+6.68]`；`halfArc=2.61/r` | 5.22 m×5.76 m | B（复用 `poster0..13`，按 `(hi+k*3)%14` 轮换） |

合计：`2×14×3 + 8 + 20 = 112` quads（A 图集 92 quads，B 图集 20 quads），224 tris，2 个 draw call。

**朝向与 u 方向（`wallQuad` 的 facing 规则，务必照用）**：
- `facing = −1`：墙面法线朝环心（观察者在更小半径一侧看这面墙），例如 `rOut` 外墙、后街 `rOut` 外墙 → **u 随 a 增大而增大**（左 = a−half，右 = a+half）。
- `facing = +1`：墙面法线朝外（观察者在更大半径一侧看），例如后街 `rIn` 内墙、店铺门楣 → **u 随 a 减小而增大**（左 = a+half，右 = a−half）。
- 若做房间内墙/侧墙（不是绕原点的圆柱面），不要硬套 `wallQuad`；加一个通用的 `rectQuad(batch, corners, region, tint)` 更省事（见 §5 B0）。

### 2.3 图集布局（`paintAtlasA/B`，基准坐标 2048²；`scale=0.5` 时画布 1024²，坐标经 `ctx.scale` 缩放，区域仍按 2048 记）

**Atlas A（招牌 + 店幡）**：
- 14 张 hall sign：内容 768×100；`x=(k%2)*784+8`，`y=floor(k/2)*116+8`（k=0..13）。
- 8 张 arcade sign：内容 768×120；`x=(k%2)*784+8`，`y=812+floor(k/2)*136+8`；顺序 = `Object.keys(ARCADE_SIGNAGE)`（shopBook, shopCafe, shopClock, shopBloom, shopOffice, shopNoodle, shopParts, shopTailor）。
- 14 张 plate：内容 128×576；`x=k*144+8`，`y=1368`。
- 空闲：右列 `x 1568..2048, y 0..1360`（约 480×1360）与底部 `y 1944..2048`；可放窄幅海报/告示。

**Atlas B（橱窗海报）**：4×4 网格，内容 448×496，cell 464×512：`x=(k%4)*464+8`，`y=floor(k/4)*512+8`；k=0..13 已用，**k=14、15 两个空格**（x=936/1400, y=1544）可用。

上传与采样：
- `gl.pixelStorei(UNPACK_FLIP_Y_WEBGL, true)` → `texImage2D(..., gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas)` → `generateMipmap` → `LINEAR_MIPMAP_LINEAR` / `LINEAR` / `CLAMP_TO_EDGE` → 恢复 `UNPACK_FLIP_Y_WEBGL=false`。
- UV 由 `uvOf([x,y,w,h])` 计算：`u0=(x+1)/2048, u1=(x+w−1)/2048, v0=1−(y+h−1)/2048, v1=1−(y+1)/2048`（内缩 1px 防 mip 渗色）。顶点顺序：左下、右下、右上、左上；v=0 底、v=1 顶。
- shader 里 `pow(c.rgb, 2.2)` 把 sRGB 字节转线性；`if (c.a < 0.02) discard`；颜色 = 线性色 × `vTint.rgb` × `vTint.a`。当前 tint：海报 `[1,1,1,0.98]`、招牌 `[1,1,1,1.02]`、店幡 `[1,1,1,1.0]`（`signage.js` 的 `T_OPAQUE / T_SIGN / T_PLATE`）。

### 2.4 渲染接入（`main.js`）

- `P.tex = program(gl, S.TEX_VS, S.TEX_FS, "tex")`（`main.js:88`）。
- 启动：`quadMesh` 之后 `buildSignage(gl, { scale: (TOUCH || QNAME === "low") ? 0.5 : 1 })`（`main.js:167-181`）；`?no=signage` 时 `SIGNAGE=null`（`OFF` 来自 `?no=`）；失败只 warn 不拖垮世界。日志 `[signage] 112 quads · 224 tris · xx ms · 2 atlases 2048²`。
- 绘制：`drawFrame` 在动态 actor / instanced 之后、**天空之前**（`main.js:729-752`）。独立不透明 pass：`DEPTH_TEST LEQUAL`、`depthMask(true)`、`disable(BLEND)`、`enable(POLYGON_OFFSET_FILL)` + `polygonOffset(-2,-2)`；`pass(P.tex, rtScene, {...uFog...})`；对每个 pass `activeTexture(TEXTURE0)` + `bindTexture` + `drawMesh`。
- **不在阴影 depth pass 里**（贴图不投影，符合「招牌/海报不挡光」的直觉）；`cull` 本来就没开。
- `window.__astra.signage = SIGNAGE`（`main.js:498`）供体检/截图；`?no=signage` 时是 `null`。
- 半分辨率开关只在**启动时**决定：运行时切画质不会重建图集。

### 2.5 内容与美术

- 14 间主厅店铺（`HALL_SHOPS`）：纸月书房 / 月桂茶室 / 白昼面包房 / 潮汐唱片 / 浮光写真馆 / 银线裁缝铺 / 轨道杂货 / 琉璃菓子 / 星屑冰淇淋 / 长夜食堂 / 黄铜文具 / 云上旅具 / 静海花店 / 小行星玩具。每间：`cn, en, icon, tone, tagline, pills[2], hours, seal, plate{cn,en,kind}, seed, kicker`。
- 后街 8 间（名字来自 `ring-interior-plan.js` 的 `ARCADE.rooms`，自动读取）：星图书店 / 环心咖啡 / 钟表铺 / 花房 / 调度室 / 热食摊 / 零件铺 / 织补铺。
- 图标（`GLYPHS`）：book, tea, coffee, bread, record, camera, needle, thread, crate, candy, icecream, bowl, pencil, suitcase, flower, rocket, clock, gear, radio —— 全部 Canvas 路径，`glyph(c, kind, cx, cy, s, [c1,c2,c3])`。
- 店幡（`drawPlate`）：上 1/3 是星图（`CONSTELLATIONS` 14 种连线：pages/smoke/wheat/whale/ray/thread/luggage/glass/dust/crescent/ink/cloud/petals/star），中下是两字竖排大字（纸月/月桂/白昼/潮汐/浮光/银线/轨道/琉璃/星屑/长夜/黄铜/云程/静海/远星）+ 英文 + 坐标小字；底色深蓝、金色/青绿星座。
- 字体：`F_SANS = Noto Sans SC / Microsoft YaHei / PingFang SC / Hiragino Sans GB / sans-serif`；`F_SERIF = Noto Serif SC / Songti SC / SimSun / STSong / Georgia / serif`；`F_LATIN`。全部系统字体，无 woff；当前机器上有 Noto Sans SC + 雅黑 + 宋体。
- 海报模板（`drawPoster`）：顶部 kicker + “EST. 2187”；大标题 + 英文；圆形底 + 图标 + 印章；tagline；两个价格/信息胶囊；营业时间 + 条形码；纸张颗粒。三套底纹按 idx%3 轮换（星点/斜线/网点）。
- 招牌模板（`drawSign`）：tone 渐变底 + 双线框 + 圆形徽章（图标）+ 中文大字 + 英文 + 右侧 No./地点；120 高的后街招牌自动放大字号。

---

## 3. 已踩过的坑（照着绕开）

1. **图集格子没平移 → 全黑四边形**。第一版在 `paintAtlasA/B` 里算了 x/y，却忘了 `g.translate(x,y)`，所有招牌都画在 (0,0) 叠在一起，采样区域全是空白黑。症状：四边形位置/UV 都对，但采样是黑；用 FBO 读回图集纹理是正常的（因为读的是 (0,0) 那块）。修法：每个 cell 前 `g.save(); g.translate(x,y); ...; g.restore()`。
2. **图标/招牌在 canvas 上必须是独立格子**；`drawSign` 等会从 (0,0) 填充背景，忘了平移就会互相覆盖。
3. **贴图上传**：最终用 `RGBA8` + shader 里 `pow(c.rgb, 2.2)` 解码，已验证。调试时曾试过 `SRGB8_ALPHA8`（当时黑块是坑 1 造成的，不是格式问题；后来没再复测 SRGB8）。要换自行复测；不要同时 pow 两次。
4. **竖杆穿帮 / 被挡**：店面窗框的三根竖杆是 `box(0.22, 6.8, 0.20)`，中心在 `rOut−0.26` → 径向范围 `rOut−0.37..rOut−0.15`；海报在 `rOut−0.17` 或 `−0.31` 都在杆后面。最终海报放 **`rOut−0.42`**（在杆前 5 cm），干净。任何覆盖层：往观察者方向让 0.05–0.15 m，并保留 `polygonOffset(-2,-2)`。
5. **UV 方向**：见 §2.2。后街内墙 `facing=+1` 是反的（u 随 a 减），搞错会左右镜像；不要凭「P(a−hw) → P(a+hw)」直接套。
6. **`?cam=` 是已有参数**：`cam=x,y,z&look=x,y,z&fov=NN`（`main.js:46,547`）。不要像我一开始那样再加一个六值 `cam=...` 解析，会被现有 `DBG_CAM` 覆盖（表现为 pos 对、look 变成 pos+(0,0,−1)、fov=55）。
7. **`__astra.photo` 不存在**：摄影模式是 `P` 键（`setPhoto`），无对外方法。自动截图要隐藏 HUD 可 `--do=eval:document.getElementById("hud").style.display="none"`（`?noui=1` 只摘加载屏，不摘 HUD）。
8. **观景点数量是合同**：`astra-check.mjs:129` 与 `audio-check.mjs:79` 都断言 `views.length === 52`，并逐点对分区/选曲。**别随手加观景点**；宣传截图用 `?cam=` 或现有 `?view=31/35/39/40`。要加就同步改 layout、音频分区合同与所有体检。
9. **`checkall` 是纯 node 体检**（17 项，无浏览器）。`signage-check` 需要 Chrome（走 `cielo/tools/shot.mjs`），不要直接塞进 `checkall`；它是和 `audio-check` / `mobile-check` / `pwa-check` 同级的浏览器体检。
10. **构建/启动成本**：`buildSignage` 的 `buildMs` 波动较大（本机 40–425 ms，冷字体缓存时更慢），日志里会体现；启动总时长影响不大，但加内容时注意别把 14×3 张全画成 1024² 大图。
11. **显存**：桌面 2×2048² RGBA8 + mip ≈ 44 MB；`TOUCH || QNAME === "low"` 时 2×1024² ≈ 11 MB。再加图集要算这笔账（手机体检/低端机）；优先复用空区、缩小尺寸或独立小图集，而不是盲目上 4096。
12. **未光照**：贴图全部 unlit。ASTRA 里很合适；CIELO 有昼夜，白天可能偏亮/夜里偏平，需要按 `?tod=` 实测（可加 per-pass 亮度 uniform 或按时间调 tint）。
13. **遮挡顺序**：贴图 pass 放在实体/inst 之后、天空与所有透明/加法特效之前；这样天空只填深度=1 的像素、billboard/光效仍正常深度测试。别放到 `#4 billboards` 之后。
14. **字体**：系统字体同步可用，无需 `document.fonts.load`；但不同平台字形/宽度不同。已有 `tracked()` 手动字距（不依赖 `ctx.letterSpacing`）、`fit` 没做——长文案要自己量宽，防止溢出（目前文案都短，已验证）。

---

## 4. 任务 A（P0，先做）：把试验并入正式版 ASTRA

目标：官方 `04-output/ASTRA.html` 包含贴图管线并通过全部回归；用户已授权「可以并入正式版」。

1. **构建正式成品**（带音乐；`01-source/scene-audio/music/` 的 3 段 mp3 在）：
   `cd 01-source/astra && node build.mjs` → `04-output/ASTRA.html`，预期约 **3,107–3,112 KB**（R26 是 3,074.0 KB）。
2. **验证贴图**：`node tools/signage-check.mjs`（默认就是验 `ASTRA.html`）→ 期望 14/14；页面日志出现 `[signage] 112 quads · 224 tris`，无 warning/异常。
3. **回归体检**（串行跑，避免同时开多个 Chrome/构建）：
   - `node tools/checkall.mjs`（17 项纯 node；世界几何未动，应全 PASS）
   - `node tools/audio-check.mjs`（41 条；浏览器）
   - `node tools/pwa-check.mjs`（65 条；浏览器；**先按惯例 bump `04-output/astra-sw.js` 的 `VERSION`**：现为 `astra-v26.0-2026-12-02` → R27 新版本/日期，再跑）
   - `node tools/mobile-check.mjs`（20 条；触屏/桌面；确认新贴图不拖慢、不报错）
   - 可选：`node tools/signage-check.mjs --file=ASTRA.texlab.html` 对比（试验版）。
4. **人工看图**：用 `?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62` 看主厅西廊、`?view=39` 后街、`?view=35` 环厅全景、`?view=32` 主厅中庭；确认没有黑块、穿帮、过曝、镜像；`?no=signage` 画面与 R26 一致（A/B）。
5. **文档**（按项目惯例）：
   - `STATUS.md`：当前轮改为 R27（贴图管线 + 扩展内容），更新成品大小、PWA 版本、体检计数；`node tools/status.mjs --write` 刷新 AUTO 事实块（在有最终 commit 后跑，或先跑再提交）。
   - `HANDOFF.md`：把顶部 WIP 指针替换为 R27 正式记录（做了什么、验收数字、遗留、下一轮）；保留 R26 及以前。
   - `README.md`：ASTRA 段加一句「Canvas 2D 贴图招牌/海报/店幡（2 张图集，112 quads，2 draw calls）」，更新单文件大小；如加 CIELO，也更新 CIELO 段。
   - `05-daily/2026-12-31.md` 已由上一会话写；新会话按实际日期追加/新建当天日志（六段）。
   - 更新 `03-notes/canvas-texture-handoff.md`（顶部标记完成/补充）或写 `round27` 生产笔记。
6. **提交/推送**：`git add -A && git commit && git push origin main`（SSH）；commit message 例如 `feat(astra): Canvas 2D 贴图管线并入正式版（112 quads / 2 draw calls）`。若 push 失败：保留本地 commit、在汇报里说明。
7. **收尾汇报**：改了什么、正式版大小、体检数字、A/B 截图、PWA 版本、commit 号、遗留风险。

> 提醒：`04-output/ASTRA.texlab.html` 与 `_texlab/` 都是 gitignore；正式版是 `04-output/ASTRA.html`。`signage-check.mjs` 默认验 `ASTRA.html`，所以任务 A 完成后它直接可跑。

---

## 5. 任务 B（P1/P2）：继续应用到更多场景

### B0 先做的重构（建议，避免复制粘贴爆炸）

当前 `signage.js` 把「内容（art + 数据）」「图集布局」「摆放」写死在一个文件；继续扩场景前建议拆成三层：
1. **图集/精灵**：`Atlas` 类（固定尺寸 + 简易 shelf packer + 上传），支持多张图集；`paintAtlas` 可追加内容；暴露 region 表。
2. **绘制**：`signage-art.js` 已有 sign/poster/plate/glyph；为不同场景加 `drawMenu` / `drawBookCover` / `drawNotice` / `drawBanner` 等，把「14 间店」这种业务数据放到各自模块。
3. **摆放**：保留 `wallQuad`（绕原点的弧墙），新增通用 `rectQuad(batch, corners, uv, tint)`（世界空间任意四边形，适合房间内墙/平面/斜墙/CIELO 建筑立面）；最好提供「给矩形墙 + 中心/宽高/朝向」的 helper。
4. **接入**：新场景只需 `buildX(gl)` 返回 `{ passes: [{tex, mesh}], quads, atlases }`，main 里按同样方式建 `SIGNAGE` 并在同一个 pass 里画（多图集就多 bind 几次）。
5. 如果 CIELO 也要用：**不要从 `cielo/src` import `astra/src`**（目前 ASTRA 依赖 CIELO 引擎，反向依赖会乱）；把 `tex.vs/fs` 与通用 `Atlas`/`uploadCanvas`/`Batch` 移到 `01-source/shared/`（esbuild 可直接 import 相对路径），或复制一份最小实现并在文档里说明。

### B1 ASTRA 可以继续加的（优先级从高到低）

1. **8 间可进入店铺的室内**（`ring-arcade.js`，观景点 44..51）：
   - 房间几何：`rIn=562.5, rOut=574, yFloor=−19.2, yCeil=−10.8`，宽约 11.3 m、深 11.5 m；`room.angle/a0/a1`；内墙 `rIn` 朝 +r，后墙中央有凹龛（`sHw=w*0.26`, `y∈[yF+2.35, yC−1.45]`）+ 两侧书架/陈列；侧墙是径向平面 `a0/a1`；门内侧墙 `rF=rOut−0.10` 朝 −r。
   - 可贴：书封/书脊（星图书店）、咖啡菜单/价目板（环心咖啡）、钟表检定书/老海报（钟表铺）、花语牌/品种卡（花房）、调度大屏旁的告示/班次表（调度室）、面食菜单（热食摊）、零件标签/说明书（零件铺）、尺寸表/布料标签（织补铺）。
   - **建议加第三张图集**（1024² 或 2048²；先算显存与启动时间）或扩展 data 表；每间 2–4 张即可，不要盖住现有主题陈设（见 `ring-arcade.js` 的 `propsBook/Cafe/Clock/Bloom/Office/Noodle/Parts/Tailor`）。
   - 验收：`ring-arcade-check` 仍 PASS（贴图不是几何，但别加 collider/穿过门洞）；观景点 44–51 截图；`?no=signage` 回退正常。
2. **主厅/后街的空白大墙与入口**：
   - 主厅门洞上方「环心站 / THE RING CONCOURSE」铭牌；后街尽头大墙的壁画/站名；主厅 `−7.6..7.0` 的空墙板（目前每 k 一个 3 m×13.2 m 的框，只有店幡占了一部分）；`buildFarWall`/`buildPortal` 的空面。
   - 目前 14 幅店幡在 30–60 m 外偏暗（深蓝底），从远处看仍像黑条；可整体提亮/放大星座与标题；或在远处机位补 1–2 块亮色大型招牌。别改观景点数量。
   - 细节：海报上缘还能看到三根黄铜杆的顶端（约 0.29 m，因杆比海报高）；可把海报 y 拉到 `[−17.0, −10.42]`（注意宽高比）或把杆顶缩进；小问题，可选。
3. **可选玩法**：`?no=signage` 已能回退；可以加 `?signage=low` 等，但不必。

### B2 CIELO 首站（建议别贪多：先 1–2 个区）

**接入步骤（与 ASTRA 同构）**：
- `01-source/cielo/src/glsl/` 加 `tex.vs/fs`（或 shared）；`cielo/src/shaders.js` 导入导出 `TEX_VS/TEX_FS`；`cielo/src/main.js` 的 `P` 里加 `tex`；新建 `cielo/src/signage.js` + `signage-art.js`（或共享）。
- 绘制位置：`cielo/src/main.js` 的 `drawFrame` 在 **动态 actor / instanced 之后、`3b` whale 与 `3c` sky 之前**（约 994–1042 行之间）。用同一套 `polygonOffset(-2,-2)` + 深度测试 + 不透明 pass；注意 CIELO 的 `sceneUniforms()` 里有 `uFog*` 可传给 `P.tex`。
- CIELO 的贴图是 unlit：**务必用 `?tod=day|dusk|night` 各看一次**（例如 `CIELO.html?tod=dusk&noui=1&view=2`）；如白天太亮、夜里太暗，给 `P.tex` 增加 `uDim`（按 `daynight` 当前时段或 `uNight` 调 0.85–1.05），或按区域调 tint。
- CIELO 的取景比 ASTRA 更开阔：招牌/海报尺寸要按真实建筑门窗比例来，别做 5 m 高的海报贴在 8 m 的店面上；先在对应视角截图量像素。
- CIELO 的 `tools/checkall.mjs` 是 31 项纯 node；贴图不改变几何，应全 PASS；另外已有 `mobile-check`、`pwa-check`；完成后更新 `04-output/cielo-sw.js` 的 VERSION（现为 `cielo-v26.0-2026-12-02`）。

**建议选址（按性价比）**：
1. **露台**（`L.terrace {x:0,y:30,z:112,w:96,d:34}`；观景「露台初见」「少女与花」「写生角」等）：欢迎/导览牌、茶单、写生角的小海报、栏杆上的告示、画架旁的展签。注意少女/白鸽/气球/长颈鹿/画架都是主角，别挡脸和画布。相关文件：`terrace.js`、`terrace-set.js`、`hero.js`、`lore.js`。
2. **大道长街**（`L.boulevard {x:0,z0:96,z1:-210,w:26}`；观景「大道长街」）：沿街建筑一层做店招 + 橱窗/海报，最能出「街景」感。`city.js` 的 `buildBoulevard`（约 323 行）、`buildingIn`（396）、`blockFill`（417）决定楼房位置；先读它怎么摆楼，再找朝街立面/门洞留空；如楼是随机生成，至少挑固定锚点的几栋/几个门面做，别和现有几何穿插。
3. **玻璃宫**（`L.glassPalace {x:104,z:44}`；观景「玻璃宫穹」）：入口大展签、穹顶下悬挂展幡、温室外墙的植物图鉴牌；文件 `glass-hall.js`、`glass-greenhouse.js`、`glass-orbital.js`。
4. **歌剧院**（`L.opera {x:104,z:-58}`）：演出季海报/剧目单/门厅展板；`opera.js`。
5. **高架车站**（`L.station {x:58,z:-146}`）：站名牌、时刻表、线路图、站台告示；`station.js`。
6. **云井**（`L.cloudwell {x:0,z:-232}`）：导览牌/「云井」铭牌；`cloudwell.js`、`cloudwell-hall.js`。
7. **云上茶席**（`L.tea {x:-240,y:128,z:-268}`）：茶单/诗笺/卷轴；`tea-pavilion.js`。
8. **宫殿**：门楣铭牌、走廊挂画、展厅说明牌；`palace-*`。

**文案与美术**：先读 `cielo/src/lore.js`、`guide.js`（抄本 32 页）与 `lore-scene/` 的既有专名，使用**同一个天空鲸城世界观**（不要与已有地名冲突、不要真实品牌）；配色取 `palette.js`（白天暖奶油/金/玻璃蓝/粉彩，夜晚深蓝/暖灯）；字体可沿用同一套系统字体栈；英文小字点缀即可。不要照抄参考仓库的品牌/海报名。

### B3 质量与验收（适用于 ASTRA 与 CIELO 扩展）

- **每加一批贴图**：`?no=signage` 对照；A/B 同机位；在白天/黄昏/夜晚（CIELO）各看一次；移动端（`mobile-check` 或 `shot.mjs --mobile --touch --dpr=2`）确认近景不糊、不爆内存。
- **Draw call / 显存预算**：每张图集 +1 draw call；每张 2048² RGBA8 约 +16 MB 基础 + mip。建议桌面总图集 ≤ 3–4 张 2048²，触屏/低画质 1024² 或跳过较重的贴图。
- **不要动的系统**：`checkall` 17 项、`audio-check`（52 视角/分区）、`pwa-check`、`mobile-check`、`signage-check`；`?view=`/`?cam=`/`?noui`/`?no=`/`?q=`/`?tod=` 行为；HUD/摄影模式；音乐。
- **新增浏览器体检**：若 CIELO 加贴图，复制 `01-source/astra/tools/signage-check.mjs` 思路写 `cielo/tools/signage-check.mjs`（改 URL、断言数量、`?no=signage` 回退、低画质/触屏分辨率、`?tod` 不报错）；ASTRA 侧若改变 quad 数量，同步改断言与本文档。
- **`window.__astra.signage` / `window.__cielo.signage`（如加）**：保留暴露，供体检和后续调试。

---

## 6. 命令 / 地址 / 截图速查

**构建**：
~~~bash
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                          # 正式：04-output/ASTRA.html（含音乐）
node build.mjs --no-music --as=texlab   # 快速试验版：04-output/ASTRA.texlab.html（~631 KB 无音乐）
node build.mjs --as=texlab              # 带音乐试验版（~3.1 MB）
~~~

**本地预览（在仓库根目录跑；脚本的 root 是相对它自己目录解析的）**：
~~~bash
cd F:/AI/dsh/code-animation
node 01-source/cielo/tools/serve.mjs --root=../../../04-output --port=8099
# 主厅西廊（试验机位）：
# http://127.0.0.1:8099/ASTRA.texlab.html?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62
# 后街入口 / 环厅全景 / 主厅中庭：
# ...?noui=1&view=39   ...?view=35   ...?view=32
# 关闭贴图（A/B 的 before）：再加 &no=signage；半分辨率：&q=low
~~~

**无头截图（`shot.mjs`；HUD 用 eval 隐藏，或给页面发 KeyP）**：
~~~bash
node 01-source/cielo/tools/shot.mjs \
  "--url=file:///F:/AI/dsh/code-animation/04-output/ASTRA.html?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62" \
  --w=1600 --h=900 --gpu=default --do=wait:7000 \
  "--do=eval:document.getElementById(\"hud\").style.display=\"none\"" --do=wait:500 \
  "--do=shot:F:/AI/dsh/code-animation/04-output/_texlab/after-row.png"
~~~

**体检**：
~~~bash
cd F:/AI/dsh/code-animation/01-source/astra
node tools/signage-check.mjs --file=ASTRA.texlab.html   # 14 条
node tools/astra-check.mjs                              # 52 观景/确定性/预算
node tools/ring-interior-check.mjs && node tools/ring-arcade-check.mjs
node tools/audio-check.mjs                              # 41 条（浏览器）
node tools/pwa-check.mjs                                # 65 条（浏览器；先 bump astra-sw.js）
node tools/mobile-check.mjs                             # 20 条（浏览器）
~~~

**已有截图（`04-output/_texlab/`，gitignore；可删可重生）**：`ab-sheet.png`（Before/After 拼图）、`final-closeup-shop.png`、`final-before-row.png` / `final-after-row.png`、`final-before-back.png` / `final-after-back.png`、`final-before-wide.png` / `final-after-wide.png`、`plate-close.png`。

---

## 7. 已知局限 / 待决定

- 海报是覆盖在发光橱窗上的**平面插画**，不是真实店内陈设；近看是平面设计而非立体货架。
- 高墙店幡（`drawPlate`）在 30 m+ 外偏暗；图像 128×576 分辨率有限，主厅西廊近看可接受。
- 图集排布是手写格子，不是自动 packer；加内容前建议先做 B0 的 `Atlas`/`rectQuad` 重构。
- 没有「贴图专用画质开关」，只跟 `?q=low`/`TOUCH` 半分辨率；运行时切画质不重建图集。
- 依赖系统 CJK 字体；当前机器（Windows，Noto Sans SC/微软雅黑/宋体）已验证；其他平台字形/宽度可能不同，必要时内联子集字体（体积会增加）。
- `signage-check` 是浏览器体检，不在 `checkall`；后续若做 CI 可单列。
- CIELO 昼夜、各区色调与现有抄本专名需要单独校；不要直接复制 ASTRA 文案。
- 试验版 `ASTRA.texlab.html`、`_texlab/` 都是临时的；正式交付只认 `04-output/ASTRA.html` 与 `CIELO.html`。

---

## 8. 关键代码索引

- `signage-art.js`：`TONES` 21；`GLYPHS` 102（19 个图标）；`drawSign` 281；`drawPoster` 324；`CONSTELLATIONS` 393；`drawPlate` 486；`HALL_SHOPS` 520；`ARCADE_SIGNAGE` 538。
- `signage.js`：`paintAtlasA` 20；`paintAtlasB` 64；`uploadCanvas` 83；`Batch` 101；`uvOf` 116；`wallQuad` 125；`buildSignage` 132（摆放：两厅店面约 136–154 行、后街店招 156–171、后街橱窗 174–199）。
- `main.js`：`P.tex` 88；`SIGNAGE` 建立 167–181；`__astra.signage` 498；贴图 pass 729–752。
- `shaders.js`：`TEX_VS/TEX_FS` 42–43。
- `tools/signage-check.mjs`：全文件 58 行；改数量时改 `112` / `224` 与对应断言。
- 观景点合同：`ring-interior-plan.js`（HALLS/ARCADE/ringViewList）；`astra-check.mjs:129`、`audio-check.mjs:79` 的 52 断言。
- CIELO 接入参考：`cielo/src/main.js:988-1042`（opaque world → dynamic → whale/inst → sky）；`cielo/src/shaders.js`；`cielo/src/layout.js`（L 锚点）；`cielo/tools/`。
- 试验过程记录：`05-daily/2026-12-31.md`；参考仓库精读：`03-notes/threejs-anime-dioramas-study.md`。

---

## 9. 新会话第一件事

1. 读 `03-notes/round27-kickoff-prompt.md`（复制给自己）→ 读本文 §0–§3。
2. `git log --oneline -3` 确认 `d4ccea7` 与交接 commit 在；`git status` 应为干净。
3. 先做任务 A（并入正式版 + 全部体检 + 文档 + commit/push）；再做 B0 重构 + ASTRA 室内 / CIELO 首站（按时间选 1–2 个区，别贪多）。
4. 收尾按 `03-notes/worklog-format.md`：STATUS / HANDOFF / README / 当天日志 / commit / 中文汇报（含 A/B 截图、数字、commit 号、遗留）。


你是「天空鲸城 CIELO / 星鲸环 ASTRA」的项目负责人兼技术美术（新会话接手，第二十七轮）。

先按顺序读，不要跳过：
1. `03-notes/canvas-texture-handoff.md` — 本轮交接：试验成果 / 管线 / 坑 / 任务清单
2. `STATUS.md` 与 `HANDOFF.md` 顶部 — 现状与上一轮
3. `03-notes/worklog-format.md` — 工作记录与提交规范
4. 源码：`01-source/astra/src/signage.js`、`signage-art.js`、`glsl/tex.vs.glsl`、`tex.fs.glsl`、`tools/signage-check.mjs`

背景一句话：上一会话按用户要求「咱们不用墨线。 Canvas 2D 贴图管线 你可以试一试」在 ASTRA 做了试验版（`d4ccea7`）：2 张 2048² Canvas 2D 图集、112 个世界空间四边形、2 个 draw call，贴了两厅 28 间店面（店招/橱窗海报/高墙店幡）、后街 8 间店铺门楣招牌、后街 20 个空白橱窗。用户已确认：「**可以并入正式版和继续应用到更多场景**」。所以本轮 = **并入正式版 + 扩展**，不是重做。

## 本轮硬约束
- **不要墨线**（用户明确不用）：不加屏幕空间描边 / 法线+深度墨线 pass。
- 零第三方运行时依赖、单 HTML 成品、零外部请求；音乐 / PWA / 52 观景 / 既有体检不动；参考仓库 `02-refs/threejs-anime-dioramas/` **无 LICENSE**，不拷贝其代码、图片、字体子集或文案。
- `04-output/ASTRA.texlab.html` 与 `_texlab/` 是试验产物（gitignore）；正式只认 `04-output/ASTRA.html` / `CIELO.html`。
- 保留现有贴图契约：`?no=signage` 回退、`?q=low`/触屏 1024²、`window.__astra.signage`、`?cam=x,y,z&look=x,y,z&fov=NN`。**别加新观景点**（`astra-check.mjs:129` / `audio-check.mjs:79` 钉死 52 个）。

## 任务 A（P0，先做）：并入正式版 ASTRA
1. `cd 01-source/astra && node build.mjs` → `04-output/ASTRA.html`（含音乐，预期 ~3,107–3,112 KB；R26 是 3,074.0 KB）。
2. `node tools/signage-check.mjs`（默认验 `ASTRA.html`）→ 必须 14/14；页面日志 `[signage] 112 quads · 224 tris`，无 warning/异常。
3. 回归：`node tools/checkall.mjs`（17 项）· `audio-check.mjs`（41）· `pwa-check.mjs`（65，先 bump `04-output/astra-sw.js` 的 `VERSION`：`astra-v26.0-2026-12-02` → R27）· `mobile-check.mjs`（20）全 PASS。
4. 人工看图：主厅西廊 `?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62`、后街 `?view=39`、环厅全景 `?view=35`、主厅中庭 `?view=32`；`?no=signage` 对照、`?q=low` 半分辨率；确认无黑块/穿帮/过曝/镜像。
5. 文档：`STATUS.md`（R27、大小、PWA 版本、体检数；`node tools/status.mjs --write` 刷新事实块）、`HANDOFF.md` 顶部 R27、`README.md`、当天 `05-daily/` 日志；`03-notes/canvas-texture-handoff.md` 标记完成/补充。
6. 提交并推送：`git add -A && git commit -m "feat(astra): Canvas 2D 贴图管线并入正式版……" && git push origin main`（SSH；push 失败则保留本地 commit 并说明）。

## 任务 B（P1/P2）：继续应用到更多场景
时间有限就按顺序做，**别贪多**；A 必须先完成。

**B0 重构（开始加内容前做）**：把 `signage.js` 拆成通用 `Atlas`（shelf packer + 上传）/ 绘制 / 摆放；新增 `rectQuad(batch, corners, uv, tint)` 支持任意墙面（ASTRA 房内墙、CIELO 建筑立面）；CIELO 通过 `01-source/shared/` 共享 tex shader 与 Atlas，**不要反向 import `astra/src`**。

**B1 ASTRA 室内与空墙**：
- 8 间可进入店铺（`ring-arcade.js`，观景点 44..51）：菜单/价目板、书封、告示、尺寸表、标签；坐标见交接 §5 B1；每间 2–4 张，别盖住主题陈设；`ring-arcade-check` 仍 PASS。
- 主厅门洞「环心站 / THE RING CONCOURSE」铭牌、后街尽头大墙壁画；店幡远看偏暗可提亮；海报上缘黄铜杆顶穿帮可选修。新增内容需第三张图集（1024² 或 2048²；先算显存：2048² RGBA8+mip ≈ 16+ MB）。

**B2 CIELO 首站（选 1–2 个区，不要全铺）**：
- 接入：tex shader 进 `cielo/src/glsl` + `shaders.js`、`P.tex`、在 `cielo/src/main.js` 的 dynamic/inst 之后、whale/sky 之前加不透明贴图 pass（`polygonOffset(-2,-2)`）；`?tod=day|dusk|night` 都看，必要时给 `P.tex` 加 `uDim`。
- 首选：**露台**（`L.terrace {x:0,y:30,z:112,w:96,d:34}`：导览牌/茶单/展签；别挡少女、白鸽、画架）、**大道长街**（`L.boulevard {x:0,z0:96,z1:-210,w:26}`：沿街店招/海报；先读 `city.js` 的 `buildBoulevard/buildingIn/blockFill` 找准立面）。备选：玻璃宫、歌剧院、高架车站、云井、茶席。
- 文案先读 `lore.js` / `guide.js` / `lore-scene/`，用同一世界观，不撞既有地名、不抄参考仓库；配色按 `palette.js`。
- 完成后 bump `04-output/cielo-sw.js` 的 VERSION（现 `cielo-v26.0-2026-12-02`），跑 `cielo/tools/checkall.mjs`（31 项）+ `mobile-check` + `pwa-check`；写 `cielo/tools/signage-check.mjs`（参照 ASTRA 版，`?tod` 也验）。

## 每批新内容的统一验收
- `?no=signage` 对照 + A/B 同机位；桌面 1600×900、移动端（`mobile-check` 或 `shot.mjs --mobile --touch --dpr=2`）。
- 预算：每图集 +1 draw call；2048²≈+16 MB；桌面建议总共 ≤3–4 张 2048²，触屏/低画质 1024²。
- 不回归：`checkall`、`audio-check`、`pwa-check`、`mobile-check`、`signage-check`；HUD/摄影模式(P)/音乐/`?view=`/`?cam=` 行为；`signage-check` 是浏览器体检，别塞进纯 node 的 `checkall`。

## 交付标准
- 正式 `ASTRA.html`（以及若做的 `CIELO.html`）已重建并包含贴图；全部体检通过；A/B 截图留存；docs 同步（STATUS / HANDOFF / README / 当天日志）；commit + push；中文汇报：改了什么、正式版大小、体检数字、截图、commit 号、遗留风险。
- 若时间不够：A 必须完成；B 至少完成「8 间店铺室内」或「CIELO 露台/长街一个区」之一；没做的写进 HANDOFF 待办，**不要留下半截的坏构建**。


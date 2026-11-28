# STATUS · 天空鲸城（CIELO）/ 星鲸环（ASTRA）/ code-animation

> **新会话从这里开始**：90 秒读完这一页，再按「6 · 文档地图」去读本轮合同与交接历史。
> 本页只写**现在**；每轮的历史在 [HANDOFF.md](HANDOFF.md)，每天的过程在 [05-daily/](05-daily/)。

<!-- AUTO:START -->
> 自动生成 · 2026-11-28 22:54 · 运行 `node tools/status.mjs --write` 刷新。下面每一行都是从仓库里读出来的，不靠人记。

| 项 | 值 |
|---|---|
| 分支 / HEAD（生成时） | `main` @ `5962369` · docs(astra): HANDOFF 补第十六轮发布核对（Pages built / 线上 386,504 B） |
| 工作树 | 29 个改动（1-source/astra/build.mjs、01-source/astra/src/interiors-plan.js、01-source/astra/src/layout.js、01-source/astra/src/main.js、01-source/astra/src/room-shell.js、01-source/astra/src/world.js …） |
| 成品 · 天空鲸城 | `04-output/CIELO.html` · 1061.4 KB |
| 成品 · 天空之城 · 灯祭 | `04-output/CELESTIA.html` · 145.0 KB |
| 成品 · 星鲸环（画中世界） | `04-output/ASTRA.html` · 377.4 KB |
| 几何体检 | CIELO 31 项 · ASTRA 14 项 |
| 内容规模 | 观景点 天空鲸城 84 · 星鲸环 20 ；抄本 32 页 |
| 最近日记 | `05-daily/2026-11-27.md` |
<!-- AUTO:END -->

## 0. 一句话

手写 WebGL2、零依赖的**两个可游览世界**：云上的白城「天空鲸城 CIELO」（巨鲸驮着城堡游过塔尖、
84 处观景点、32 页导览抄本、七处可飞入的地标），以及**画中的太空世界「星鲸环 ASTRA」**
（露台画架那幅画就是门：走近点击、镜头坠入画布，落进一片有星云与环带巨行星的星海，中央是直径 1.2 km 的
巨型环站「鲸环站」：环带 / 六条辐条 / 可飞入的玻璃穹顶中庭 / 56 m 黄铜鲸骨；环带下沿挂着**两条长廊**——
朝巨行星的**悬灯画廊**（彩窗画室 / 丝绒茶厅 / 玻璃工坊 / 青花书房）与朝银河带的**星海长廊**
（星语阁 / 琉璃海阁 / 星花暖房 / 水月宫），共 **31 个观景点**）。
两个世界各自是**单个 HTML 文件**（内联全部 JS 与着色器），桌面与安卓平板/手机都能玩；
另有夜景灯市「天空之城 · 灯祭 CELESTIA」。

## 1. 线上入口（可直接点开）

| 入口 | 地址 | 说明 |
|---|---|---|
| 天空鲸城 CIELO | <https://lb290.github.io/code-animation/04-output/CIELO.html> | 主成品（1,061.4 KB / 2,163,136 tri / 84 观景 / 32 页抄本） |
| **星鲸环 ASTRA** | <https://lb290.github.io/code-animation/04-output/ASTRA.html> | 画中太空世界（527.5 KB / 611,096 tri / **31 观景，含两条长廊八间房**） |
| 天空之城 · 灯祭 CELESTIA | <https://lb290.github.io/code-animation/04-output/CELESTIA.html> | 夜景浮岛灯市 |
| 首页（全部入口） | <https://lb290.github.io/code-animation/> | 三件作品索引 |
| 成片与图集 | <https://github.com/lb290/code-animation/releases> | 《天空巡礼》、AETHER 1080p |

> **怎么进新世界**：在 CIELO 里飞到露台，走到画架前（露台西侧、少女旁边）→ 出现「走近画中世界 · 点击画布 / 回车」
> → 点击 → 2.4 s 坠入画中 → ASTRA；在 ASTRA 里按 `R` 或点左下「回到画中」→ 回到画架前（`?at=easel`）。
> 也可以直接打开上面的 ASTRA 链接。

## 2. 本轮（Round 17 · 2026-11-28）：星海长廊 —— 环带另一侧四间新的可进入室内

**用户委托**：「读 HANDOFF.md 继续做 ASTRA。**根据这几个图分别做可进入游览的精美室内**（素材/图片/幻想城市/室内 下的
80481527_p0 / 91183501_p0 / 99749488_p0 / 65014027_p0_副本 四张）。」

**施工合同**：[03-notes/astra-round17-promenade-brief.md](03-notes/astra-round17-promenade-brief.md)

| # | 项目 | 状态 |
|---|---|---|
| 1 | **星海长廊**（新地点）：环带下沿另一侧 **205°**（r=636、y=-86），与悬灯画廊相距 487 m；208 m 廊桥 + 7 组双索 + 月针塔 + 四座水晶拱顶 + 三座水晶拱门；壳 **10,292 tri** | ✅ |
| 2 | **星语阁 40,207 tri**（深靛蓝 + 绯红绒毯 + 彩窗屏风 + 标本罩 + 余烬壁炉；6 灯 / 92 组陈设） | ✅ |
| 3 | **琉璃海阁 31,714 tri**（冰白钴蓝 + 蓝白条纹地 + 月球迷光灯 + 全息方块 + 深蓝玻璃吧台；6 灯 / 70 组） | ✅ |
| 4 | **星花暖房 41,676 tri**（白铁骨架 + 吊环花灯 + 星尘黑猫 + 菱形格星空窗 + 花海；6 灯 / 95 组） | ✅ |
| 5 | **水月宫 41,682 tri**（金框锦鲤缸 ×2 + 月镜 + 发光水池 + 蓝瓦攒尖亭 + 樱花；6 灯 / 74 组） | ✅ |
| 6 | 世界静态 **445,525 → 611,096（+165,571）**；单文件 **377.4 → 527.5 KB（540,133 B）/ gzip 175,930 B** | ✅ |
| 7 | 观景点 **20 → 31**（20 星海长廊 / 21 长廊漫步 / 22–29 四间新房入门·望窗 / 30 双廊映月；0–19 不变） | ✅ |
| 8 | 体检 `checkall` **14/14 PASS**（新增 promenade 71 / astral 298 / prism 249 / bloom 294 / aqua 49 项） | ✅ |
| 9 | 亮度回灌两轮：星语阁 0.229→**0.384**、琉璃海阁 0.621→**0.490**、星花暖房 0.611→**0.506**、水月宫 **0.432**（画廊四间 0.420–0.535 未变） | ✅ |
| 10 | 光污染 A/B：`?flicker=1` 带新内容 max Δ 亮度 **0.0961** vs 去掉新内容 **0.1007** —— 新增内容没有抬高残差 | ✅ |
| 11 | 31 张终版静帧 + 拼版（`04-output/_r17/`）；合同 / HANDOFF / 日记 / README / 首页 / 本页 | ✅ |
| 12 | 提交推送 + Pages 核对 | 🚧 本会话沙箱起不了 git 网络（SSH 信号管道被拦 / HTTPS 挂起），需有网络权限的会话补推 |

> **注意 · 本轮的沙箱工具链**：workspace-write 下 node **起不了 Chrome**（mojo 命名管道被拦）→ 截图改用宿主侧
> `page_screenshot`；"闪"的量化改用页面内探针 `?light=1` / `?flicker=1`（在 `main.js` 里，结果打到 DOM 覆盖层）。
> 子进程管道同样被拦 → `astra/build.mjs`、`astra/tools/checkall.mjs`、`tools/status.mjs` 已改成
> `stdio:'ignore'/'inherit'` + 文件重定向的写法（见 HANDOFF 第十七轮遗留 1–3）。**`mobile-check` 本轮未跑**。

## 3. 下一步（≤5 条，按优先级）

1. **推送 + Pages 核对（本轮收尾）**：本会话沙箱拦了 git 网络（HANDOFF 第十七轮遗留 3）。在有网络/审批的会话里
   `git push` → `gh api repos/lb290/code-animation/pages` 的 `status` 必须 `built`（第十四轮踩过"push 成功但 Pages errored"），
   再核对线上 `04-output/ASTRA.html` 字节数 = **540,133**。
2. **补跑 `mobile-check`**（本轮无 Chrome）：`cd 01-source/astra && node tools/mobile-check.mjs`，17 条触屏+桌面断言；
   ASTRA 从 445k → 611k tri，若真机掉帧先看 `scenePx` 是否被自适应压低（`astra/src/main.js` 的 `TIERS`）。
3. **两处"回望"过亮**（HANDOFF 第十七轮遗留 4）：星花暖房 view27 0.663 / 琉璃海阁 view25 0.583；只调
   `room-bloom.js` 的柜面墙 albedo 与 `room-prism.js` 两三盏点光 int，**不要动 bloom 参数**。
4. **给 ASTRA 配音频**（下一轮最划算的观感升级）：一条低频太空 drone + 进入穹顶/长廊时的混响切换；
   新增 `astra/src/audio.js`，不要复用 CIELO 的城市环境音。
5. **产品改进 C「游客护照」**：CIELO 32 页 + ASTRA **31 景**，集齐出「通关证书」，复用明信片出片管线
   （见 [03-notes/cielo-product-ideas.md](03-notes/cielo-product-ideas.md)）。

## 4. 硬约束（违反会返工）

- **桌面零回归**：所有触屏逻辑必须在 `html.touch` / `TOUCH` 为真时生效；`checkall` + `mobile-check` 全 PASS 才算完成。
- **零依赖**：两个世界的源码都不引第三方运行时库；成品是**单个 HTML**，构建后不请求任何外部资源
  （CIELO 与 ASTRA 之间用相对链接跳转不算请求）。
- **内容是数据**：CIELO 建筑介绍在 `03-notes/lore-scene/group-*.json`（单一事实源），用 `node tools/build-lore-scene.mjs`
  生成 `src/lore-scene.js`；**不要手改生成物**。
- **数字要有出处**：文案里的尺寸/数量必须能在源码常量或 HANDOFF 里核对。
- **不要为了手机删内容**：性能靠关阴影、降渲染倍率、减点光；`?q=low|mid|high` 与自动降档是唯一手段。
- **内存预算**：世界几何必须走 `B({chunked:true})` + `world.meshes` 分批流式上传；动 `geo.js/gl.js` 必须跑
  `node tools/geo-acc-check.mjs`（两个世界共用这两个文件，改完两边都要复跑）。
- **验收四件套**：CIELO `checkall`(31/31) + `mobile-check` + `mem-check` + 旧/新截图零回归；
  ASTRA `checkall`(**14/14**：ring/core/gallery/painter/tearoom/atelier/study/**promenade/astral/prism/bloom/aqua**/props/世界)
  + `mobile-check`(17/17)。**验收脚本必须串行跑**（并行抢 CDP 端口会出假失败/假读数，第十四轮踩过）。
- **沙箱工具链（第十七轮实测）**：workspace-write 下 node **起不了 Chrome**（mojo 命名管道被拦），子进程**管道**也会 EPERM。
  截图用宿主侧 `page_screenshot`；脚本里的子进程用 `stdio:'ignore'/'inherit'` 或把输出重定向到文件（照
  `astra/build.mjs` / `astra/tools/checkall.mjs` / `tools/status.mjs` 的写法）。
- **bloom 的 `uTexel` 语义**：ASTRA 的 `blur.fs` 现在只接受**真实纹素步长**（`1/纹理宽`）；改 bloom 前先跑
  `node tools/screencast.mjs` 录 60 s 巡游并用 Python 算每帧平均亮度残差，**>0.03 的帧必须是 0**
  （第十六轮的光污染就是这个数错了）。CIELO 的 bloom 仍是旧写法，别顺手去"修"。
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
# 5. ASTRA 基线（构建 + 14 项体检：两条长廊、八间房、世界体检）
cd ../astra; node build.mjs; node tools/checkall.mjs
# 6. 浏览器验收（串行；需要 Chrome —— 本机 sandbox 下起不了，改用宿主 page_screenshot）
cd ../cielo; node tools/mobile-check.mjs      # 触屏/画质/抄本/明信片 + 桌面回归
cd ../astra; node tools/mobile-check.mjs      # 星鲸环触屏 + 桌面回归
# 7. 31 个观景点静帧（需要 Chrome/或逐张 page_screenshot；产物在 04-output/_r17/，不入库）
cd ../astra; node tools/views.mjs ../../04-output/_r17/astra
# 7b. 亮度与"闪"的量化（不依赖 Chrome）：打开 ?light=1 / ?flicker=1，用 page_screenshot 拍覆盖层读数
# 8. 浏览器里看（桌面 8099；平板联调加 --host=0.0.0.0）
cd ../cielo; node tools/serve.mjs --host=0.0.0.0
```

CIELO 桌面快捷键：`空格` 巡游 · `1–9/0` 观景 · `Z/X` 切换 · `G` 抄本 · `N` 昼夜 · `F` 烟花 · `P` 摄影 · `C` 明信片 ·
`H` 帮助 · `R` 回露台 · 画架前 `回车` 进画中世界。
ASTRA 桌面快捷键：`WASD` 飞行 · `鼠标` 环视 · `Q/E` 升降 · `Shift` 加速 · `滚轮` 调速 · `空格` 巡游 ·
`1–9/0` 观景（**31 站**：10 悬灯画廊 / 11 画廊长桥 / 12–19 画廊四间房 / 20 星海长廊 / 21 长廊漫步 /
22–29 长廊四间房 / 30 双廊映月）· `Z/X` 切换 · `V` 画质 · `P` 摄影 · `G` 全屏 · `H` 帮助 · `R` 回到画中。
触屏：左半屏摇杆 · 右半屏环视 · 右侧升降 · 右下 ☰ 动作条（两个世界一致）。
URL：`?view=` `?cam=` `?tod=day|dusk|night`（CIELO）`?freeze=` `?noui` `?q=low|mid|high` `?touch=0|1` `?perf`
`?nomod=` `?only=模块名,模块名`（ASTRA 只建指定模块，房间调试用）`?diag`
`?route=architecture|wonder|secret`（CIELO）· `?from=easel` `?at=easel`（传送门）。

## 6. 文档地图

| 文件 | 管什么 |
|---|---|
| **STATUS.md**（本页） | 现在：入口、本轮、下一步、硬约束 |
| [HANDOFF.md](HANDOFF.md) | 每轮历史：现状 / 30 秒上手 / 已知遗留（只追加） |
| [03-notes/worklog-format.md](03-notes/worklog-format.md) | **工作记录规范**（四层记录、模板、检查单、提交规范） |
| [05-daily/](05-daily/) | 每日/每会话日记（六段，坑必写） |
| [03-notes/astra-round17-promenade-brief.md](03-notes/astra-round17-promenade-brief.md) | **本轮合同**：星海长廊四间房的坐标系/壳 API/预算/体检/截图（四名施工员并行用） |
| [03-notes/astra-round16-interiors-brief.md](03-notes/astra-round16-interiors-brief.md) | 第十六轮合同：悬灯画廊四间房（同一套壳 API，仍是最好的样板） |
| [03-notes/cielo-round15-astra-brief.md](03-notes/cielo-round15-astra-brief.md) | 第十五轮合同：第二世界 + 传送门（含"文件是不是太大"实测与 ASTRA 引擎契约） |
| [03-notes/cielo-production.md](03-notes/cielo-production.md) | CIELO 制作笔记（管线、几何、着色器、参数、每轮技术结论） |
| [03-notes/cielo-spec.md](03-notes/cielo-spec.md) | CIELO 设计规格 |
| [03-notes/lore-scene/](03-notes/lore-scene/) | 抄本「景」文案源文件（JSON，按区域分组） |
| [01-source/cielo/src/lore.js](01-source/cielo/src/lore.js) | 抄本「故事」与抵达区域数据 |
| [01-source/astra/src/engine.js](01-source/astra/src/engine.js) | **两个世界共享的引擎边界**（只读再导出） |
| [01-source/astra/src/layout.js](01-source/astra/src/layout.js) | 星鲸环唯一锚点表（环站尺寸 / 穹顶 / **31 个观景点**） |
| [01-source/astra/src/interiors-plan.js](01-source/astra/src/interiors-plan.js) | **两条长廊与八间房的唯一尺寸真值**（两个 venue 的方位/坐标/门洞/窗洞/观景点/探针） |
| [01-source/astra/src/room-shell.js](01-source/astra/src/room-shell.js) | 八间房共用外壳（厚墙 / 真门洞 / 30 m 拱窗 / 地台顶板线脚） |
| [01-source/astra/src/room-gallery.js](01-source/astra/src/room-gallery.js) | 悬灯画廊本体（廊桥 / 吊索 / 灯笼顶 / 中央塔 / 灯与光斑） |
| [01-source/astra/src/promenade.js](01-source/astra/src/promenade.js) | 星海长廊本体（白铜水晶拱顶 / 双索 / 水晶拱门 / 月针塔 / 灯与光斑） |
| [README.md](README.md) | 仓库总览（含平板用法、两个世界怎么互相进入） |
# STATUS · 天空鲸城（CIELO）/ 星鲸环（ASTRA）/ code-animation

> **新会话从这里开始**：90 秒读完这一页，再按「6 · 文档地图」去读本轮合同与交接历史。
> 本页只写**现在**；每轮的历史在 [HANDOFF.md](HANDOFF.md)，每天的过程在 [05-daily/](05-daily/)。

<!-- AUTO:START -->
> 自动生成 · 2026-11-29 10:12 · 运行 `node tools/status.mjs --write` 刷新。下面每一行都是从仓库里读出来的，不靠人记。

| 项 | 值 |
|---|---|
| 分支 / HEAD（生成时） | `main` @ `2e59995` · chore(tools): 刷新 STATUS 事实块（第十七轮：ASTRA 611,096 tri / 31 观景 / 八间房） |
| 工作树 | 24 个改动（1-source/astra/src/main.js、01-source/astra/src/room-bloom.js、01-source/astra/src/room-prism.js、01-source/astra/template.html、01-source/astra/tools/mobile-check.mjs、04-output/ASTRA.html …） |
| 成品 · 天空鲸城 | `04-output/CIELO.html` · 1061.4 KB |
| 成品 · 天空之城 · 灯祭 | `04-output/CELESTIA.html` · 145.0 KB |
| 成品 · 星鲸环（画中世界） | `04-output/ASTRA.html` · 549.1 KB |
| 几何体检 | CIELO 31 项 · ASTRA 14 项 |
| 内容规模 | 观景点 天空鲸城 84 · 星鲸环 31 ；抄本 32 页 |
| 最近日记 | `05-daily/2026-11-29.md` |
<!-- AUTO:END -->

## 0. 一句话

手写 WebGL2、零依赖的**两个可游览世界**：云上的白城「天空鲸城 CIELO」（巨鲸驮着城堡游过塔尖、
84 处观景点、32 页导览抄本、七处可飞入的地标），以及**画中的太空世界「星鲸环 ASTRA」**
（露台画架那幅画就是门：走近点击、镜头坠入画布，落进一片有星云与环带巨行星的星海，中央是直径 1.2 km 的
巨型环站「鲸环站」：环带 / 六条辐条 / 可飞入的玻璃穹顶中庭 / 56 m 黄铜鲸骨；环带下沿挂着**两条长廊**——
朝巨行星的**悬灯画廊**（彩窗画室 / 丝绒茶厅 / 玻璃工坊 / 青花书房）与朝银河带的**星海长廊**
（星语阁 / 琉璃海阁 / 星花暖房 / 水月宫），共 **31 个观景点**）。
**ASTRA 现在是有声的**（2026-11-29 第十八轮）：一套全程序化的 WebAudio 环境音按机位分 10 个区（太空 / 环带 / 港口 / 穹顶 /
两条廊桥 / 八间房各自的房间声），**没有一个音频文件**；两个世界都能装到主屏幕离线玩（各有自己的 PWA 壳）。
两个世界各自是**单个 HTML 文件**（内联全部 JS 与着色器），桌面与安卓平板/手机都能玩；
另有夜景灯市「天空之城 · 灯祭 CELESTIA」。

## 1. 线上入口（可直接点开）

| 入口 | 地址 | 说明 |
|---|---|---|
| 天空鲸城 CIELO | <https://lb290.github.io/code-animation/04-output/CIELO.html> | 主成品（1,061.4 KB / 2,163,136 tri / 84 观景 / 32 页抄本） |
| **星鲸环 ASTRA** | <https://lb290.github.io/code-animation/04-output/ASTRA.html> | 画中太空世界（549.1 KB / 611,132 tri / **31 观景，含两条长廊八间房** / **有声** / 可装主屏离线玩） |
| 天空之城 · 灯祭 CELESTIA | <https://lb290.github.io/code-animation/04-output/CELESTIA.html> | 夜景浮岛灯市 |
| 首页（全部入口） | <https://lb290.github.io/code-animation/> | 三件作品索引 |
| 成片与图集 | <https://github.com/lb290/code-animation/releases> | 《天空巡礼》、AETHER 1080p |

> **怎么进新世界**：在 CIELO 里飞到露台，走到画架前（露台西侧、少女旁边）→ 出现「走近画中世界 · 点击画布 / 回车」
> → 点击 → 2.4 s 坠入画中 → ASTRA；在 ASTRA 里按 `R` 或点左下「回到画中」→ 回到画架前（`?at=easel`）。
> 也可以直接打开上面的 ASTRA 链接。

## 2. 本轮（Round 18 · 2026-11-29）：让 ASTRA 有声音 —— 程序化环境音 + 两处过曝回灌 + ASTRA PWA

**用户委托**：「**读 HANDOFF.md，你看项目还有什么带改进的，继续改进。**」（没指定方向，按上一版本页 §3 的「下一步」挑）

**施工合同**：[03-notes/astra-round18-sound-brief.md](03-notes/astra-round18-sound-brief.md)

| # | 项目 | 状态 |
|---|---|---|
| 1 | **ASTRA 环境音**（新 `src/audio.js`，628 行，全程序化 WebAudio、**零音频文件**）：10 个分区（space / ring / dock / hub / dome / 两条廊桥 / 八间房），相机位置 → 分区权重 → 5 层合成器 + 2 条卷积混响 + 每条区自己的偶发点声；0.35 s 时间防抖 | ✅ |
| 2 | **电平与 UI**：`LEVEL=4` → 实测 -30 dBFS RMS / -19 dBFS 峰值（第一版 -43 太轻）；`M` 键 + HUD「声音」+ 触屏动作条 + 帮助文案；状态存 localStorage；`?audio=0` 静默且不写设置 | ✅ |
| 3 | **两处「回望」过曝回灌**：view27 星花暖房 **0.671 → 0.547**、view25 琉璃海阁 **0.576 → 0.529**；入门机位漂移 -0.029 / -0.028（只动这两间的面与本地灯，没动 bloom） | ✅ |
| 4 | **ASTRA PWA**：`src/pwa.js`（http(s) 下注入 manifest + 注册 SW）+ `astra.webmanifest` + `astra-sw.js`（v18.0，离线壳）+ 三枚**自生成 PNG 图标**（node+zlib，可复现） | ✅ |
| 5 | 世界静态 **611,096 → 611,132**（+36：bloom 背板 18 个 quad）；单文件 **527.5 → 549.1 KB（540,133 → 562,287 B）/ gzip 182,595 B**；观景点仍 31 | ✅ |
| 6 | 体检：`checkall` **14/14**、**`audio-check` 30/30**（新）、**`pwa-check` 65/65**（新）、**`room-lum-check` 4/4**（新）、**`mobile-check` 20/20**（原 17 + 3 条声音断言）；CIELO `checkall` **31/31**（零改动） | ✅ |
| 7 | "闪"没回归：终版 `?flicker=1`（`--gpu=default`）max|Δ 亮度| **0.0964** / 大跳帧 57 = 第十七轮同口径基线（0.0961 / 56） | ✅ |
| 8 | 合同 / HANDOFF / 日记 / README / 首页 / 本页 | ✅ |
| 9 | 提交推送 + Pages 核对 | 见 §3 第 1 条 |

> **注意 · 本轮沙箱又变回来了**：这个会话是 danger-full-access，**Chrome 能起了、子进程管道也通了** →
> `mobile-check` / `shot.mjs` / 页面内亮度探针全都能跑（第十七轮只能用 `page_screenshot`）。
> 新加的 `audio-check / pwa-check / room-lum-check` 都是**自带 serve + Chrome 的独立验收脚本**（自动找空闲端口、退出时杀子进程）。
> 多个 agent 并行时不要同时起 Chrome（swiftshader 会互相拖慢）；量 `?flicker=1` 要用 `--gpu=default`。

## 3. 下一步（≤5 条，按优先级）

1. **发布核对（本轮收尾）**：`git push` 后 `gh api repos/lb290/code-animation/pages` 的 `status` 必须是 `built`，
   再核对线上 `04-output/ASTRA.html` 字节数 = **562,287**（第十四轮踩过"push 成功但 Pages errored"）。
2. **真机听感验收**（声音只做了仪器验收）：戴耳机走三处 —— 太空 view1 / 穹顶中庭 view5 / 水月宫 view28，
   确认"太空够空、室内不吵、切区不突兀"。要调只动 `astra/src/audio.js` 的 `LEVEL` 与各层系数，**不要动 bloom/曝光**。
3. **31 张终版静帧**：本轮只重拍了过曝两间的前后对比图，图集没重出；要出图集时用 `node tools/views.mjs`。
4. **产品改进 C「游客护照」**：CIELO 32 页 + ASTRA **31 景**，集齐出「通关证书」，复用明信片出片管线
   （见 [03-notes/cielo-product-ideas.md](03-notes/cielo-product-ideas.md)）。
5. **ASTRA 加机位/内容**：观景点 31 是"只追加"的；再要新室内就照第十七轮做法（两条长廊都还有空位），
   记得同步 `audio.js` 的分区锚点与 `audio-check.mjs` 的 EXPECT 表。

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
  + **`audio-check`(30/30)** + **`pwa-check`(65/65)** + **`room-lum-check`(4/4)** + `mobile-check`(**20/20**)。
  **验收脚本必须串行跑**（并行抢 CDP 端口会出假失败/假读数，第十四轮踩过）。
- **沙箱工具链会变，先探再干**：danger-full-access 下 **Chrome 能起、子进程管道能通**（第十八轮实测：`mobile-check` 20/20、
  `shot.mjs` 可用）；workspace-write 下 node **起不了 Chrome**（mojo 命名管道被拦）、子进程**管道**也会 EPERM
  （第十七轮实测）。所以：先跑一次 `node tools/shot.mjs --url=…` 探一下；起不了就用宿主侧 `page_screenshot`，
  脚本里的子进程用 `stdio:'ignore'/'inherit'` 或把输出重定向到文件（照 `astra/build.mjs` / `tools/status.mjs` 的写法）。
  带 Chrome 的验收脚本自己找**空闲端口**并在退出时杀子进程（写死端口会留下僵尸，第十八轮踩过）。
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
# 6. 浏览器验收（串行；先确认本会话能不能起 Chrome）
cd ../cielo; node tools/mobile-check.mjs      # 触屏/画质/抄本/明信片 + 桌面回归
cd ../astra; node tools/mobile-check.mjs      # 星鲸环触屏 + 桌面回归（20 条，含声音按钮）
node tools/audio-check.mjs                    # 30 条声音体检（分区表 + 真实 AudioContext + RMS + 频谱 + 静音记忆）
node tools/pwa-check.mjs                      # 65 条 PWA 体检（manifest / 图标 / SW / 离线缓存）
node tools/room-lum-check.mjs --file=ASTRA.html   # 四机位亮度回归（v24/25/26/27）
# 7. 31 个观景点静帧（需要 Chrome/或逐张 page_screenshot；产物在 04-output/_r18/，不入库）
cd ../astra; node tools/views.mjs ../../04-output/_r18/astra
# 7b. 亮度与"闪"的量化：?light=1（静态）/ ?flicker=1（绕站 180 步；headless 要用 --gpu=default）
# 8. 浏览器里看（桌面 8099；平板联调加 --host=0.0.0.0）
cd ../cielo; node tools/serve.mjs --host=0.0.0.0
```

CIELO 桌面快捷键：`空格` 巡游 · `1–9/0` 观景 · `Z/X` 切换 · `G` 抄本 · `N` 昼夜 · `F` 烟花 · `P` 摄影 · `C` 明信片 ·
`H` 帮助 · `R` 回露台 · 画架前 `回车` 进画中世界。
ASTRA 桌面快捷键：`WASD` 飞行 · `鼠标` 环视 · `Q/E` 升降 · `Shift` 加速 · `滚轮` 调速 · `空格` 巡游 ·
`1–9/0` 观景（**31 站**：10 悬灯画廊 / 11 画廊长桥 / 12–19 画廊四间房 / 20 星海长廊 / 21 长廊漫步 /
22–29 长廊四间房 / 30 双廊映月）· `Z/X` 切换 · `V` 画质 · **`M` 声音** · `P` 摄影 · `G` 全屏 · `H` 帮助 · `R` 回到画中。
触屏：左半屏摇杆 · 右半屏环视 · 右侧升降 · 右下 ☰ 动作条（两个世界一致）。
URL：`?view=` `?cam=` `?tod=day|dusk|night`（CIELO）`?freeze=` `?noui` `?q=low|mid|high` `?touch=0|1` `?perf`
`?nomod=` `?only=模块名,模块名`（ASTRA 只建指定模块，房间调试用）`?audio=0`（ASTRA 强制静音，不写记忆）`?diag`
`?route=architecture|wonder|secret`（CIELO）· `?from=easel` `?at=easel`（传送门）。

## 6. 文档地图

| 文件 | 管什么 |
|---|---|
| **STATUS.md**（本页） | 现在：入口、本轮、下一步、硬约束 |
| [HANDOFF.md](HANDOFF.md) | 每轮历史：现状 / 30 秒上手 / 已知遗留（只追加） |
| [03-notes/worklog-format.md](03-notes/worklog-format.md) | **工作记录规范**（四层记录、模板、检查单、提交规范） |
| [05-daily/](05-daily/) | 每日/每会话日记（六段，坑必写） |
| [03-notes/astra-round18-sound-brief.md](03-notes/astra-round18-sound-brief.md) | **本轮合同**：声音分区表/过曝目标/PWA 契约/工具链/文件所有权（三名施工线并行用） |
| [03-notes/astra-pwa.md](03-notes/astra-pwa.md) | ASTRA PWA 说明：manifest 注入原理 / 图标生成 / 换版本 / 手机安装 / 限制 |
| [03-notes/astra-round17-promenade-brief.md](03-notes/astra-round17-promenade-brief.md) | 第十七轮合同：星海长廊四间房的坐标系/壳 API/预算/体检/截图 |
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
# STATUS · 天空鲸城（CIELO）/ 星鲸环（ASTRA）/ code-animation

> **新会话从这里开始**：90 秒读完这一页，再按「6 · 文档地图」去读本轮合同与交接历史。
> 本页只写**现在**；每轮的历史在 [HANDOFF.md](HANDOFF.md)，每天的过程在 [05-daily/](05-daily/)。

<!-- AUTO:START -->
> 自动生成 · 2026-12-02 21:59 · 运行 `node tools/status.mjs --write` 刷新。下面每一行都是从仓库里读出来的，不靠人记。

| 项 | 值 |
|---|---|
| 分支 / HEAD（生成时） | `main` @ `116172f` · chore(tools): 刷新 STATUS 事实块（R24 收尾 · 工作树干净 · 586.6 KB / 44 观景 / 16 体检 · 41 条声音体检 / 100 条比例断言） |
| 工作树 | 18 个改动（1-source/astra/src/audio.js、01-source/astra/src/ring-interior-plan.js、01-source/astra/src/ring-interior.js、01-source/astra/src/world.js、01-source/astra/tools/astra-check.mjs、01-source/astra/tools/audio-check.mjs …） |
| 成品 · 天空鲸城 | `04-output/CIELO.html` · 1061.4 KB |
| 成品 · 天空之城 · 灯祭 | `04-output/CELESTIA.html` · 145.0 KB |
| 成品 · 星鲸环（画中世界） | `04-output/ASTRA.html` · 611.9 KB |
| 几何体检 | CIELO 31 项 · ASTRA 17 项 |
| 内容规模 | 观景点 天空鲸城 84 · 星鲸环 52 ；抄本 32 页 |
| 最近日记 | `05-daily/2026-12-02.md` |
<!-- AUTO:END -->

## 0. 一句话

手写 WebGL2、零依赖的**两个可游览世界**：云上的白城「天空鲸城 CIELO」（巨鲸驮着城堡游过塔尖、
84 处观景点、32 页导览抄本、七处可飞入的地标），以及**画中的太空世界「星鲸环 ASTRA」**
（露台画架那幅画就是门：走近点击、镜头坠入画布，落进一片有星云与环带巨行星的星海，中央是直径 1.2 km 的
巨型环站「鲸环站」：环带 / 六条辐条 / 可飞入的玻璃穹顶中庭 / 56 m 黄铜鲸骨；环带下沿挂着**两条长廊**——
朝巨行星的**悬灯画廊**（彩窗画室 / 丝绒茶厅 / 玻璃工坊 / 青花书房）与朝银河带的**星海长廊**
（星语阁 / 琉璃海阁 / 星花暖房 / 水月宫）；**环带内部**（2026-12-01 第二十一/二十二轮）从对接港隧道两侧开了两道真门洞，
进去是两座 117.8×80×45 m 的可飞入站厅（环带主厅 / 环带内街），星门后面还各接一条 78.5 m 的**后街**；
上夹层的内墙打穿成**环心观景台**——阳台伸到内拱廊口，正对穹顶与 41 根辐条，共 **44 个观景点**）。
**ASTRA 现在是有声的**（2026-11-29 第十八轮）：一套全程序化的 WebAudio 环境音按机位分 **21 个区**（太空 / 环带 / 港口 / 穹顶 /
两条廊桥 / 八间房各自的房间声 / 环带内部两座站厅），**没有一个音频文件**；第十九轮又按用户听感把低频的「发动机味」拆掉
（低频全 sine + 20–50 s 慢呼吸 + 慢速声像漂移，体检加了 4 条防复发断言）；第二十五轮又给两条后街各开了 4 道店门，
8 间可进入的店铺（书店 / 咖啡 / 钟表 / 花房 / 调度 / 热食 / 零件 / 织补）让环带里能进的房间变成 10 个。**声音现在还能离线复听**（2026-12-02 第二十四轮）：`tools/audio-render.mjs` 把 22 段环境音渲染成 WAV（试听页 `04-output/_r24/audio/index.html`），
给「低频占比」补了 100 条比例断言（`audio-check` 41 条），环心观景台还多了一档「从厅里走到环心边」的长混响。
两个世界都能装到主屏幕离线玩（各有自己的 PWA 壳）。
两个世界各自是**单个 HTML 文件**（内联全部 JS 与着色器），桌面与安卓平板/手机都能玩；
另有夜景灯市「天空之城 · 灯祭 CELESTIA」。

## 1. 线上入口（可直接点开）

| 入口 | 地址 | 说明 |
|---|---|---|
| 天空鲸城 CIELO | <https://lb290.github.io/code-animation/04-output/CIELO.html> | 主成品（1,061.4 KB / 2,163,136 tri / 84 观景 / 32 页抄本） |
| **星鲸环 ASTRA** | <https://lb290.github.io/code-animation/04-output/ASTRA.html> | 画中太空世界（611.9 KB / 671,362 tri / **52 观景：两条长廊八间房 + 环带内部两座站厅 + 两条后街 + 环心观景台 + 8 间店铺** / **有声**（24 个分区） / PWA v24 可装主屏离线玩） |
| 天空之城 · 灯祭 CELESTIA | <https://lb290.github.io/code-animation/04-output/CELESTIA.html> | 夜景浮岛灯市 |
| 首页（全部入口） | <https://lb290.github.io/code-animation/> | 三件作品索引 |
| 成片与图集 | <https://github.com/lb290/code-animation/releases> | 《天空巡礼》、AETHER 1080p |

> **怎么进新世界**：在 CIELO 里飞到露台，走到画架前（露台西侧、少女旁边）→ 出现「走近画中世界 · 点击画布 / 回车」
> → 点击 → 2.4 s 坠入画中 → ASTRA；在 ASTRA 里按 `R` 或点左下「回到画中」→ 回到画架前（`?at=easel`）。
> 也可以直接打开上面的 ASTRA 链接。

## 2. 本轮（Round 25 · 2026-12-02 晚）：环带内街的 8 间可进入店铺——「环形里能进的房间」从 2 间变 10 间

**用户委托**：「**把环形可以进入的房间增加更多**」。
环带内部原来只有两座大厅（R21）+ 两条后街（R22）+ 环心观景台（R23）；这轮在两条后街**朝 hub 的内墙**上
各开 4 道真门洞，门后各建 4 间可进入的街边小店——**两座厅共 8 间新房间**，环带里能进的房间变成
"2 座大厅 + 2 条后街 + 8 间店铺"。

| # | 项目 | 状态 |
|---|---|---|
| 1 | **契约扩 `ARCADE`**：门洞 4.0 × 6.4 m（下沿 = 街面 −19.2）、房间 11.8×11.5×8.4 m（r 562.5..574 / y −19.2..−10.8）、每街 4 间（u 0.2/0.4/0.6/0.8）；房间角度/机位从契约算，不各写一份 | ✅ |
| 2 | **ring-interior 开真门洞**：后街内墙 + 墙裙按洞分段建、洞上补门楣 + 檐口；街面加黄铜门套 / 铜门槛 / 发光招牌 / 雨棚；外墙不动（三角 39,966 → 40,054） | ✅ |
| 3 | **新模块 `src/ring-arcade.js`（18,956 tri）**：8 间店铺的房间本体 + 8 套陈设（书架星图 / 咖啡吧台 / 挂钟工作台 / 花架花瓮 / 星图大屏调度台 / 菜单大锅 / 工具板零件架 / 试衣镜布卷架）+ 每间 1 盏点光 / 2 枚光斑 | ✅ |
| 4 | **观景点 44 → 52**（只追加，八间店铺各一个机位）；同步 `layout` / `astra-check` / `views.mjs` / `audio-check` | ✅ |
| 5 | **声音 24 个分区**：8 间店铺各一套 `ROOM_SOUND`；`audioBoxes()` 盒子加 `kind`（hall/back/look/room），R24 的观景台 rim 改认 `kind === 'look'`（否则店铺盒也会被当观景台） | ✅ |
| 6 | **新体检第 17 项 `ring-arcade-check.mjs`**：契约尺寸 / 预算 10k..60k / 包络 / 材质 / 每间 1 盏点光 / 确定性 / 合并汤 8×3 穿门射线 0 命中 + 门楣门旁对照 / 8×2 内部射线 0 命中 + 后街没被堵 | ✅ |
| 7 | **PWA v24**：VERSION → `astra-v24.0-2026-12-02`，`pwa-check` 三处前缀同步 | ✅ |
| 8 | 数字：`ASTRA.html` 600,650 → **626,630 B（611.9 KB）/ gzip 202,847**；世界静态 **671,362 tri**（ringArcade 18,956）；观景 **52**；模块 17 项体检 | ✅ |
| 9 | 验收（真跑、串行）：`checkall` **17/17**、`ring-arcade-check` PASS、`ring-interior-check` PASS、`interior-clearance` **24/24**、`audio-check` **41/41**（24 分区）、`pwa-check` **65/65**（v24）、`room-lum-check` **4/4**、`mobile-check` **20/20**、`audio-render --check` **100/100** | ✅ |
| 10 | 静帧（不入库）：`04-output/_r25/rooms/` 后街店门 39/40 + 八间店铺 44..51 | ✅ |

> **契约（第二十五轮追加）**：店铺尺寸/门洞只从 `ring-interior-plan.js` 的 `ARCADE` 读；房间 r ∈ [562.5, 574]、
> y ∈ [−19.2, −10.8]、门洞下沿 = 街面；`ring-interior` 改后街墙 = 必须同时跑 `ring-arcade-check`（合并汤射线）
> 与 `ring-interior-check`（后街空腔/门洞）。点光模块上限仍是 8（每间 1 盏，正好用满）；加第 9 间店要先重新分灯。


## 3. 下一步（下次开新会话从这里接，≤5 条）

> 「环带内部」现在是：两座大厅 + 两条后街 + 8 间店铺 + 2 个环心观景台，**能进的房间 10 个**。
> 店铺这条线还能加（契约数组扩条目即可），也可以换方向。

1. **店铺继续加/加深**：① `ARCADE.rooms` 里把 u 间距从 0.2 改成 0.16 就是每街 6 间（注意点光上限 8：超过 8 间要重新分灯、
   或把多余的灯换成纯发光体）；② 8 间店铺的"人的痕迹"补一层（招牌字/菜单/商品摆件，只动 `ring-arcade.js`，每间 ≤3k tri）。
   改完 `node tools/ring-arcade-check.mjs` + `node tools/checkall.mjs`。
2. **声音复听（R24 的包没覆盖新店铺）**：开 `04-output/_r24/audio/index.html` 听旧 22 段；新 8 个店声可以
   `node tools/audio-render.mjs --views=44,45,46,47,48,49,50,51` 单独渲染试听（不重渲整包）。
3. **下层看台（y=−9）第二个观景口**：照 `LOOK` 加第二段 y 到 `ring-interior-plan.js`，同步改 `ring-interior-check` 的顶点范围断言；
   声音 rim 会自动跟上（`audioBoxes()` 多一个 kind:'look' 盒子）。
4. **P3「舷窗变真窗」**：外墙两排窗还是贴面发光玻璃。要真看太空必须把 `station-ring-check` 的「外壳水密」改成
   **新开口白名单**（照 `LOOK` 写进合同），**不能顺手破**。
5. **产品改进 C「游客护照」**（跨两个世界）：CIELO 32 页 + ASTRA **52 景**，集齐出「通关证书」，复用明信片出片管线
   （见 [03-notes/cielo-product-ideas.md](03-notes/cielo-product-ideas.md)）。

> **每轮收尾例行**（别忘）：`checkall` + `audio-check` + `pwa-check` + `room-lum-check` + `mobile-check` 串行跑 →
> 动过声音还要 `audio-render` + `--check` → `node tools/status.mjs --write` → 更新本页/HANDOFF/日记/README → `git push` →
> Pages `status=built` + 线上字节数 = 本地成品。


## 4. 硬约束（违反会返工）

- **桌面零回归**：所有触屏逻辑必须在 `html.touch` / `TOUCH` 为真时生效；`checkall` + `mobile-check` 全 PASS 才算完成。
- **零依赖**：两个世界的源码都不引第三方运行时库；成品是**单个 HTML**，构建后不请求任何外部资源
  （CIELO 与 ASTRA 之间用相对链接跳转不算请求）。
- **内容是数据**：CIELO 建筑介绍在 `03-notes/lore-scene/group-*.json`（单一事实源），用 `node tools/build-lore-scene.mjs`
  生成 `src/lore-scene.js`；**不要手改生成物**。
- **数字要有出处**：文案里的尺寸/数量必须能在源码常量或 HANDOFF 里核对。
- **不要为了手机删内容**：性能靠关阴影、降渲染倍率、减点光；`?q=low|mid|high` 与自动降档是唯一手段。
- **声音比例（第二十四轮）**：改 `audio.js` 的 `L` 表 / `ROOM_SOUND` / 混响干湿后，必须串行跑
  `node tools/audio-check.mjs`（41 条）与 `node tools/audio-render.mjs && node tools/audio-render.mjs --check`
  （22 段离线渲染 + 100 条比例断言）；观景台换空间只认 `rim` 权重（从 `audioBoxes()` 的观景台盒算），
  不要在 `audio.js` 里写死角度/半径。
- **内存预算**：世界几何必须走 `B({chunked:true})` + `world.meshes` 分批流式上传；动 `geo.js/gl.js` 必须跑
  `node tools/geo-acc-check.mjs`（两个世界共用这两个文件，改完两边都要复跑）。
- **验收四件套**：CIELO `checkall`(31/31) + `mobile-check` + `mem-check` + 旧/新截图零回归；
  ASTRA `checkall`(**17/17**：ring/core/**ringInterior（两座站厅 + 两条后街 + 环心观景台：门洞/星门/观景口射线 + 空腔 + 穿港 + 浮尘）**/
  gallery/painter/tearoom/atelier/study/promenade/astral/prism/bloom/aqua/
  **interior-clearance（外壳不侵入室内 + 桥面=门墙契约）**/**ringArcade（8 间店铺：门洞真开口 + 空腔 + 街没被堵）**/props/世界)
  + **`audio-check`(41/41；A 分区 + A2 低频配方 + B 真实 AudioContext + 两个内部分区含后街 + 环心观景台 rim/长短混响 4 条 + 8 间店铺分区)** +
  **`audio-render --check`(100/100：22 段离线渲染的低频占比 / 质心 / 快起伏三族断言)** +
  **`pwa-check`(65/65，VERSION `astra-v24.0-2026-12-02`)** + **`room-lum-check`(4/4)** + `mobile-check`(**20/20**)。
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
cd ../astra; node tools/mobile-check.mjs      # 星鲸环触屏 + 桌面回归（20 条，含声音按钮）
node tools/audio-check.mjs                    # 41 条声音体检（24 个分区含环带内部 2 厅 + 8 间店铺 + 低频配方 + 真实 AudioContext）
node tools/audio-render.mjs                   # 22 段离线渲染成 WAV（约 6 分钟；试听页 04-output/_r24/audio/index.html）
node tools/audio-render.mjs --check           # 100 条声音比例断言（读磁盘 WAV，秒级）
node tools/pwa-check.mjs                      # 65 条 PWA 体检（manifest / 图标 / SW / 离线缓存；VERSION v24）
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
`?nomod=` `?only=模块名,模块名`（ASTRA 只建指定模块，房间调试用）`?audio=0`（ASTRA 强制静音，不写记忆）`?diag`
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
| [01-source/astra/tools/audio-render.mjs](01-source/astra/tools/audio-render.mjs) | **第二十四轮**：环境音离线渲染（OfflineAudioContext → WAV）+ 22 段试听包 + 比例断言（`--check`）；改声音后的验收工具 |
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

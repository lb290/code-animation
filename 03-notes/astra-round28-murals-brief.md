# R28 施工合同 · ASTRA 贴图深化（图集 D：门洞站名牌 + 后街尽头壁画 + 店幡提亮 / 杆顶收口）

> 轮次：Round 28（2026-12-31 → 2027-01-01）· 负责人：lead · 用户原话：「继续做。然后再计划哪里增加贴图可以符合风格并提升视觉效果」
> 开工前冻结；实现与验收事实见 HANDOFF.md 顶部 R28 段、05-daily/2027-01-01.md。

## 1. 现状体检（开工前）
| 项 | 事实 | 影响 |
|---|---|---|
| ASTRA 贴图 | R27：3 图集 / 136 quads / 272 tris / 3 passes；A 右列与底部约 0.85M px 富余，C 已满 | 新增大幅面必须开第 4 张图集（预算允许：桌面 ≤3–4 张 2048²） |
| 主厅/内街门洞 | `buildPortal` 门上方有 23×4.1 m 的暗色凹龛（r 580.5..603.5, y −6.6..−2.5），里只有一条暖光带，空着 | 站名牌最佳位置，远看是入口视觉锚点 |
| 后街尽头 | 星图龛两侧是空白奶油墙（左 r 610..631 20 m 宽；右 r 580..591.5 11 m 宽；龛上方 y −4.55..4.8 一条 50 m 横带） | 后街 39/40/43 观景点的画面焦点，空白浪费 |
| 高墙店幡 | 14 幅深蓝底 128×576，30–60 m 外偏暗 | 远景读作黑条 |
| 橱窗海报上缘 | 三根竖杆 box 顶 −10.35，海报顶 −10.64 → 杆顶露 0.29 m | 近看穿帮 |
| CIELO 大道 | city.js buildBoulevard 建楼分支被 freeSpace ±21 m 走廊判定挡死；实际是 x=±19.6 栏杆+花园、灯柱 ±12.2、街区楼 | x=±58 → 沿街店面不可行，见 CIELO 合同 |

## 2. 验收标准（可执行）
1. `cd 01-source/astra && node build.mjs` → `04-output/ASTRA.html` 含 4 图集；启动日志 `[signage] 144 quads · 288 tris · ~N ms · 4 atlases 2048²`；无 `[signage] failed`。
2. `node tools/signage-check.mjs` 全 PASS（扩到 19 条：4 passes/144/288/4×2048²/A·B·C·D 已绘制/D 格位 `plaque[8,8,1000,172] frieze[8,196,1700,300] dir[8,828,440,480] ring[920,828,900,536]`/?no=signage/?q=low 4×1024²）。
3. `node tools/checkall.mjs` 17/17（世界 671,362 tri 不变；52 观景不变）；`ring-interior-check` / `ring-arcade-check` / `interior-clearance` PASS（杆子改短不改三角）。
4. `audio-check` 41/41（体积预算 2.9–3.3 MB；3.157 MB 在窗口内）、`pwa-check` 65/65（VERSION `astra-v28.0-2027-01-01`）、`mobile-check` 20/20、`room-lum-check` 4/4。
5. 截图核对（`04-output/_r28/astra/`）：`portalHall.png`/`portalHallNear.png`/`portalHall1Near.png`（两块站名牌，A=环带主厅 gold、B=环带内街 cyan）、`backFrieze.png`/`view39.png`/`view40.png`/`view43.png`（两厅 triptych，dir0/ring0 与 dir1/ring1 各自在正确一侧、不镜像）、`backNear0.png`/`backNear1.png` 近景文字可读、`west-after.png` 对比 `_r27/shots/after-west.png`（杆顶收口 + 店幡提亮）、`view40-nosignage.png`（回退）、`view40-low.png`（1024²）。
6. 文档：STATUS/HANDOFF/README/05-daily + `node tools/status.mjs --write`；A/B 截图留存 `_r28/`（gitignore）。

## 3. 实现顺序
1. `src/signage-murals-art.js`（新）：`drawStationPlaque` 1000×172 / `drawEndFrieze` 1700×300 / `drawBackDirectory` 440×480 / `drawRingMural` 900×536 + 内容常量 `STATION_PLAQUES` / `END_FRIEZES` / `RING_CHARTS`；纯 Canvas 2D，复用 signage-art.js 的字体/色板/glyph。
2. `src/signage.js`：`paintAtlasD` + `batchD` + 摆放（门洞 8 cm 前、后街尽头 7 cm 前）：
   - 站名牌：门洞墙面 `aFace = aDoor + dir·wallT/600`，`aP = aFace + dir·0.08/600`，r 580.75..603.25（w 22.5），yc −4.55，h = w·172/1000 ≈ 3.87；观察者从厅内看门，dir=+1 时左→右 = r 增，dir=−1 时 = r 减。
   - 后街尽头：墙面 `aEnd = backA1 − dir·0.0002`，`aP = aEnd − dir·0.07/600`；观察者从街内看尽头，左→右 = r 减（dir=+1）/ r 增（dir=−1）。
     - frieze：r 580.2..630.8（w 50.6，h = w·300/1700 = 8.93），yc 0.015（y −4.45..4.48，避让 y 4.8 黄铜带与龛顶 −4.55）；
     - dir：r 580.4..591.5（w 11.1，h = w·480/440 = 12.11），yc −11.2；
     - ring：r 610.5..630.8（w 20.3，h = w·536/900 = 12.09），yc −11.2；均避让 r 577.5..578.5 / 631.5..632.5 壁柱与 592.1..609.9 龛框。
   - `T_PLATE = [1.2, 1.22, 1.26, 1.08]`；`T_MURAL = [1,1,1,1.02]`；`T_PLAQUE = [1,1,1,1.04]`；返回 `texD` / `atlases.D` / `atlasSizes.D` / `muralRegions`。
3. `src/ring-interior.js`：橱窗竖杆 `box(0.22, 6.8, 0.20)` @y −13.75 → `box(0.22, 6.45, 0.20)` @y −13.925（顶 −10.70，藏到海报 −10.64 后；不增删三角）。
4. `tools/signage-check.mjs`：EXPR 加 D 画布 + 5 点探针 + `muralRegions`；断言 4 passes/144/288/4×2048²/低画质 4×1024²/D 布局与已绘制；19 条。
5. 构建、体检、截图、文档、commit + push。

## 4. 测试方法（精确命令）
```powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs
node tools/signage-check.mjs      # 19/19；端口默认 9333
node tools/checkall.mjs           # 17/17
node tools/ring-interior-check.mjs; node tools/ring-arcade-check.mjs; node tools/interior-clearance-check.mjs
node tools/audio-check.mjs; node tools/pwa-check.mjs; node tools/mobile-check.mjs; node tools/room-lum-check.mjs
```
视线：门洞 `?noui=1&cam=46.80,-11.60,-598.17&look=32.26,-5.40,-591.12&fov=66`（主厅）/ x 取反（内街）；后街 `?view=39`、`?view=40`、`?view=43`；近景 `?cam=209.23,-11.40,-563.40&look=223.91,-10.40,-557.73&fov=62`。

## 5. 风险与注意
- 墙后 0.07–0.08 m 偏移 + `polygonOffset(-2,-2)`：别贴到墙上（z-fight）；别太靠前（透视错位）。
- 左右 / 镜像：两块墙的 `dir` 不同，必须按观察者左→右公式装 quad；用 backNear1/portalHall1Near 截图核对内街侧。
- 图集 D 用 `Atlas.region(name)`（不是 `.reg()`）；布局探针坐标在 1024² 低画质要乘 `canvas.width/2048`。
- 高墙店幡只调 tint，不改海报/招牌贴图分辨率；别引入墨线/描边 pass。
- 世界三角 671,362 与 52 观景点不动；不新增灯/观景；不改 CIELO 共享核心。

## 6. 开工 30 秒
`cd 01-source/astra && node tools/signage-check.mjs` → 基线 16/16（R27）。改 art → 本地预览截图 → build → 19/19 → checkall → 截图 → 文档。

## 7. 不在本轮范围
- 主厅高墙 12 个浅龛、夹层回廊、门洞两侧大墙的额外贴图（留给 R29，见 `03-notes/texture-expansion-plan.md`）。
- CIELO 大道以外的地标（玻璃宫/歌剧院/车站/茶席/云井/王宫）贴图 —— 见 CIELO 合同与规划文档。

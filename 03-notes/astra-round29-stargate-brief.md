# R29-B 施工合同 · ASTRA 星门墙门楣长卷 ×2 厅 + 环心观景口门楣 ×2 厅（图集 D 余量，0 新图集）

> 轮次：Round 29（2027-01-01）· 负责人：lead（认领 task-2）· 依据：`03-notes/texture-expansion-plan.md` §3.1 A1 / A5、§4 R29-B、§7/§8
> 工作目录 `F:/AI/dsh/code-animation`。开工先 `team_task_get({task_id:"task-2"})` → `team_task_update` claim（expected_revision）。

## 1. 目标（只做两件，别扩范围）
1. **A1 · 星门墙（远墙）门楣上方横幅带**：每厅 1 条 47×3.9 m 长卷（r 570.5..617.5 × y 2.55..6.45），共 2 厅；**每厅拆 2 个 quad → 4 quads**。画面：`环心站 · 星门 / THE STAR GATE` 长卷（金/青两套，与 R28 站名牌/尽头长卷呼应但**不同图**）。共 2 个 cell（1700×140/厅，或按拆段拆成 2 cell/厅，总像素 ≈0.48 M）。
2. **A5 · 环心观景口门楣**：每厅 1 个 quad（共 2 quads），盖在原 `M.panelGlow` 暖光带（r=562.5，弧 12 m，y 18.9..20.0）。画面：`环心观景台 / THE HUB LOOKOUT` + 星盘/环心小徽（1080×99/厅，金/青两套）。

## 2. 源码事实（已核实，照抄别猜）
- `01-source/astra/src/ring-interior.js`：
  - `buildFarWall`（约 742-790 行）：远墙径向平面 `aF = h.aFar − dir·0.0002`（`dir = h.dir`），`faceDir = -dir`（法线朝厅内）。壁柱在 r=570 / 618 / 636（`box(1.0, …, 1.9)` 居中 → r 569.5..570.5、617.5..618.5）；黄铜腰带 y 6.5..6.95 与 18.5..18.95 在 `aF + dir·0.0006`；拱心石 `box(3.2, 2.4, 0.5)` 中心 (r=601, y=1.3) → 顶 y=2.5；钟盘中心 (r=601, y=9.0) 半径 2.5 → 底 y=6.5；星门洞 r 592..610、y −19.2..−0.6，门套顶 y=1.5。**所以 47 m 长带只能放 r 570.5..617.5 × y 2.55..6.45**（上离腰带 5 cm、下离拱心石 5 cm，左右顶着壁柱）。
  - **注意不对称**：带子 r 570.5..617.5 关于星门/钟轴 r=601 不对称（r<601 一侧 30.5 m，r>601 一侧 16.5 m）。主徽/标题要么对准 r=601（钟轴下方），要么做成整条对称长卷（中心 r=594）。建议对准 r=601，并在文案数据里写清。
  - `buildLookout`（约 494-504 行）：`band(look.a − 6/rW, look.a + 6/rW, y1 + 1.7, y1 + 2.8, CL.warm, M.panelGlow)`，`rW = LOOK.rWall = 562.5`，`y1 = LOOK.y1 = 17.2` → **弧 12 m、y 18.9..20.0，法线 +r**（朝厅内）。贴面放在 **r = 562.5 + 0.08 = 562.58**（朝观察者/厅内一侧前移 8 cm；墙在 562.5，观察者在 r>562.58）。它只从厅内（主厅地面/夹层/中庭）往内墙看时可见；`?view=34/43` 在阳台上朝 hub 看，看不到它——**用 view 31/32/35/36 或自定机位核对**（规划里写的「34 正对」有误）。
  - 不要改 `ring-interior.js` 任何几何（世界三角 671,362 是合同）。
- `01-source/astra/src/signage.js`：`paintAtlasD` 现状按顺序 `plaque0, plaque1, frieze0, frieze1, dir0, dir1, ring0, ring1`（R28 布局：plaque [8,8]/[1024,8] 1000×172；frieze [8,196]/[8,512] 1700×300；dir [8,828]/[464,828] 440×480；ring [920,828]/[8,1380] 900×536）。`batchD` 第 5 节是 R28 的摆放，`P3(a,r,y)` 助手在同段。返回 `muralRegions`（体检读）。**不要改 R28 已有 cell 名称/内容**（'plaque','frieze','dir','ring' 仍指后街尽头三联与站名牌）。新增 cell 用新名：`gateLeft/ gateRight`（或 `gate0a/gate0b`…）与 `lookout0/lookout1`，`muralRegions` 保留旧 key 并追加新 key。
- **图集 D shelf 打包（Atlas：x 从 8 起，行高 = max(h+16)，超宽自动换行）**：按此顺序可全部塞下（已验证算术）：
  `plaque0 [8,8]`, `plaque1 [1024,8]`, `gateF0 [8,196] 1700×140`, `gateF1 [8,352] 1700×140`, `dir0 [8,508] 440×480`, `dir1 [464,508] 440×480`, `ring0 [920,508] 900×536`, `ring1 [8,1060] 900×536`, `lookout0 [916,1060] 1080×99`, `lookout1 [8,1612] 1080×99`。实际以运行 `muralRegions` 为准并写进体检断言。若 A1 拆成 9 上面两个 cell 是整条 1700×140/厅：**允许一条长卷拆成 2 个 quad 共用同一 cell 的不同 UV 段**，或拆成 2 个 cell/厅（总宽仍 ≈1700，匀得出即可）；哪种都行，但最后 D 布局必须被 `signage-check` 钉死。
- 左右/镜像：远墙观察者在厅内朝 aF 看，**左→右 = −dir·r**（dir=+1 时左 r 大、右 r 小；dir=−1 反之）——与 R28 后街尽头墙同一公式（见 signage.js 第 187-211 行 `wall()`）。quad 顶点顺序 `[P(aP,rL,y0), P(aP,rR,y0), P(aP,rR,y1), P(aP,rL,y1)]`，u0→u1 对应左→右。因为两厅 dir 相反，**同一 cell 在 hall0/hall1 的左右会相反**——如果画面有明确标题/徽章位置，建议 hall0/hall1 各自一张 cell（金/青）并各自定位主徽；不要用同一 cell 让徽章跑到钟轴另一边。
- 图集 D 是 2048²；`?q=low`/触屏 1024²（scale 0.5）。`signage-check.mjs`（ASTRA，端口 9333，`--gpu=default`）现状 19 条：断言 4 passes/144 quads/288 tris/4×2048²/D 5 点探针/D 布局/`?no=signage`/`?q=low` 4×1024² 等。
- 成品预算：`ASTRA.html` 现 3,233,338 B（3,157.6 KB）；`audio-check` 上限 3.3 MB（≈3,461,000 B？实际断言见 tools/audio-check.mjs，别超 3.3 MB）→ **新增美术+摆放代码 ≤15–20 KB**。注意 `signage-murals-art.js` 已 402 行，复用其中 `TONES/F_SERIF/…/tracked/fitTracked/starField/ringEmblem/CONST` 等工具，别复制大段代码。

## 3. 美术方向（与 R27/R28 同一世界观）
- ASTRA 色板：深蓝 `#0b1420/#12253f/#1b2d46`、黄铜金 `#f3c873/#ffe6b0/#e9c98a`、青绿 `#8fe6df/#39a4ab`、奶油 `#f8f0dc`、珊瑚 `#ea7a5c`。深蓝镀金天文台 × 旧世界纸品；中文为主、tracked 英文副标、宋/楷体；双线金框/星点/星座/环心圆徽/刻度环。
- **星门长卷**（1700×140，47×3.9 m，≈36 px/m）：观景距离 35–100 m（view 31/32/35/36/38 与走近），主标题字高 ≥0.95 m（≥34 px，建议 44–56 px），英文副标 ≥0.34 倍，正文/题跋 ≥0.30 m（≥11 px，可读性弱就放大）。结构建议：两端收边（星点/刻度/双线），中部主徽（环心圆徽或星门门形徽）对准 r=601（hall0 图像 35.1% 处、hall1 64.9% 处——取决于 cell 怎么切），一侧大字「环心站 · 星门」+「THE STAR GATE」，另一侧长句题跋 + 星座/小星图。hall0 金（主厅，启程/远行口吻）· hall1 青（内街货运，归航/货流口吻），文案自拟但要与 R28 不重复（R28 尽头：主厅「愿所有远行者，都能在环心找到归途。」内街「每一条远路，最后都绕回环心。」；星门是出发处，可写「所有星路，都从这里启程。」/「货走千条路，星门同一心。」之类——你定，但写进数据常量）。
- **观景口门楣**（1080×99，12×1.1 m，≈90 px/m）：从厅内 25–45 m 看，主标题字高 ≥0.65 m（≥58 px，建议 60–66 px）+ 英文小字 0.28–0.32 m；左边或右边可带直径 ~0.8 m 的环心/星盘圆徽。hall0 金「环心观景台 / THE HUB LOOKOUT」，hall1 青同题或「环心观景台 · 内街口」。不要盖过下方黄铜贴脸（y 17.2..18.3），贴面只覆盖 18.9..20.0 发光带。
- 永远不要：墨线/描边 pass、照片、现代品牌/网络梗、纯装饰无信息色块。

## 4. 交付物
1. `01-source/astra/src/signage-murals-art.js`：`drawStarGateFrieze(g,W,H,spec)`、`drawHubLookoutLintel(g,W,H,spec)` + 文案常量 `STAR_GATE_FRIEZES` / `LOOKOUT_LINTELS`（单一事实源）。建议在文件末尾新增，不动 R28 函数行为。
2. `01-source/astra/src/signage.js`：`paintAtlasD` 加 cell；新增摆放段落（A1/A5）；返回 `muralRegions` 追加 `gate*` / `lookout*`；导出的 quads/tris 自动跟着变。
3. `01-source/astra/tools/signage-check.mjs`：同步并扩充到 ~26 条：149→**150 quads / 300 tris**、仍 4 passes / 4 atlases、D 新布局、新 cell 已绘制探针、A1 4 quads 的 r/y/aP/左右顺序、A5 2 quads 的 r=562.58 / 弧 / y、`?no=signage`、`?q=low` 1024² + 新 cell 探针、boot log `[signage] 150 quads · 300 tris · N ms · 4 atlases 2048²`、无 warning/异常。**断言只增不删**（旧 D 探针点若因布局移动要改坐标/名字，注释写清原因）。
4. `cd 01-source/astra && node build.mjs` → `04-output/ASTRA.html`（≤3.3 MB）；`node tools/signage-check.mjs` 全 PASS；`node tools/checkall.mjs` 17/17。**不要跑** audio/pwa/mobile/room-lum（lead 串行做）；**不要改** `04-output/astra-sw.js`、`tools/pwa-check.mjs`、docs、shared、CIELO、ring-interior.js。
5. 截图到 `04-output/_r29/astra/`（after 用 `--port=9361 --gpu=default`，before 从 `04-output/_r29/base-ASTRA.html` 拍或直接拍同机位 `&no=signage` 作对照；隐藏 HUD）：星门长卷 — view 31/32/35（hall0）、36/38（hall1）+ 走近星门自定机位（如 `?cam=…&look=…` 让 47 m 长卷占满画面宽，两厅各一张）；观景口门楣 — 自定机位在厅内仰看内墙（r 562.5, y 19.45）或 view 35/32 有望入镜；`?q=low` 长卷一张；至少 1 张对照（before / `?no=signage`）。**逐张 read_image 核对**：不镜像、字可读、不压壁柱/拱心石/钟盘/腰带、无 z-fight（与墙面/发光带）、两厅金青正确。

## 5. 风险清单
- 贴面偏移：远墙 `aP = aF − dir·(0.08/600)`（朝厅内 8 cm；`aF` 本身比几何面 `h.aFar` 靠里 0.0002 rad）。观景口 `r = 562.58`（+8 cm）。注意 `wallQuad` 的 `halfArc` 用弧长/半径：`halfArc = 6 / 562.58`。不要直接写 `look.rW`。
- 远墙长卷贴面别盖到钟盘（y≥6.5）与拱心石（y≤2.5）；r 570.5..617.5 顶到壁柱内侧是设计内的。
- 纹理 mip 渗色：Atlas `uvOf` 内缩 1 px；相邻 quad 共用 UV 段时从同一 cell 切，接缝处 u 边界用整数像素。
- 启动 buildMs：D 新增 0.69 M px 绘制，预计 +150–250 ms；连续 3 次 >1.2 s 要报告（不是自动失败）。
- 镜像/方向：务必用 view 31/32/35 + 36/38 实拍核对两厅文字方向（两厅 dir 相反是最容易翻车处）。

## 6. 30 秒上手
```powershell
cd F:/AI/dsh/code-animation/01-source/astra
node tools/signage-check.mjs          # 基线 19/19（改前；端口 9333）
# 改 signage-murals-art.js → signage.js → build → signage-check → checkall → 截图
node build.mjs; node tools/checkall.mjs
```
看现状：`?noui=1&view=32`（主厅中庭，远墙在画面尽头）、`?view=35`（环厅全景）、`?view=38`（内街入口回看远墙）。自定机位：`?noui=1&cam=x,y,z&look=x,y,z&fov=NN`。

---

## 7. 实现回填（R29-B 交付记录 · lead）
- **图集重排（关键决定）**：D 原布局（plaque→frieze→dir→ring，用高 1932 px）塞不下两条 1700×140 新长卷（shelf packer 下总高 2295–2732 px）。方案：把 R28 的 `dir0/dir1`（440×480，两张后街导览板）迁到 **图集 B 末行空位** `[936,1544]` / `[1392,1544]`（B 原 14 张海报 + 2 张 440×480 空位 → 现 B 50 quads；内容/摆放/世界坐标不变，低画质同为 1024² 下的 220×240），释放 D 的整行；D 重排为：`ring0 [8,8] · ring1 [924,8] · plaque0 [8,560] · plaque1 [1024,560] · gate0 [8,748] · gate1 [8,904] · frieze0 [8,1060] · frieze1 [8,1376] · lookout0 [8,1692] · lookout1 [8,1807]`（用高 1914 px）。**0 新图集、0 新 draw call**。
- **新增 cell**：`gate0/gate1` 1700×140（47×3.9 m @36.2 px/m，金/青两套）；`lookout0/lookout1` 1080×99（12×1.1 m @90 px/m）。D 余量用掉约 0.69 M px，剩 ~0.2 M px 碎片。
- **A1 星门长卷（4 quads）**：贴面 `aP = aF − dir·(0.08/600)`（aF = h.aFar − dir·0.0002，远墙面前 8 cm）；r 570.5..617.5 × y 2.55..6.45；每厅一条 1700×140 cell 由 UV 切两段（hall0 切在 x=654 → r≈599.419 = 徽章右侧留白；hall1 切在 x=1046 → 同一 r），两段共面无缝。主徽对星门/钟轴 r=601（hall0 画面 35.1% 处、hall1 64.9% 处）；hall0 短翼在左（r 601..617.5，16.5 m）+ 长翼在右（30.5 m），hall1 镜像。
  - hall0 金：`环心站 · 星门 / THE STAR GATE` · 题跋「所有星路，都从这里启程。/ EVERY STAR-ROAD BEGINS HERE」· 短翼「门后 · 后街四铺：星图书店 · 环心咖啡 · 钟表铺 · 花房 / FOUR SHOPS BEYOND THE GATE」· 鲸座 + 带环行星；hall1 青：`环心站 · 星门 / THE STAR GATE` · 「门后是归途，门前是星海。/ BEYOND THE GATE, THE WAY HOME」· 短翼「调度室 · 热食摊 · 零件铺 · 织补铺」· 云座 + 月牙。文案单一事实源：`STAR_GATE_FRIEZES`。
- **A5 观景口门楣（2 quads）**：`wallQuad(facing +1)`，r=562.58（原发光带 562.5 前 8 cm）、弧 12 m（halfArc=6/562.58）、y 18.9..20.0；金/青：「环心观景台 / THE HUB LOOKOUT」+「上夹层 · 观景台入口 / UPPER MEZZANINE · ENTRANCE」（hall1：内街侧 · 观景台入口 / ARCADE SIDE · ENTRANCE）+ 环心圆徽 + 星座 + 「环心站 / THE RING STATION · ZONE 02 · LEVEL 2」。文案：`LOOKOUT_LINTELS`。
- **接口**：`signage.js` 返回新增 `gatePanes`（4 条：hall/r0/r1/rL/rR/y0/y1/aP/dir/u0/u1/corners）、`lookoutLintels`（2 条）、`atlasRegions.{B,D}`；`muralRegions` 保留 `plaque/frieze/ring` 并加 `gate0/gate1/lookout0/lookout1` 与 `dir0/dir1`（B）。
- **体检 `signage-check.mjs`：19 → 34 条**：4 passes / 150 quads / 300 tris；分 pass `64/128, 50/100, 24/48, 12/24`；D 10 格布局 + B 14 海报与 dir 两格布局；A/C/D/B 全 cell 网格探针（不透明 + 亮内容）；A1 两段共面拼合/缝 r≈599.419/y 带/r 范围/aP/左右=−dir·r/UV 连续覆盖 0..1；A5 r=562.58/y/弧/中心 lookA/左右/+r 侧/两厅镜像；`?no=signage`；`?q=low` 4×1024² 全部 cell 已绘制 + 日志。
- **实测**：`[signage] 150 quads · 300 tris · 170–200 ms · 4 atlases 2048²`；`ASTRA.html` 3,240,825 B = **3164.9 KB**（+7.3 KB；`audio-check` 预算 2.9–3.3 MB 内）；`checkall` 17/17；`signage-check` **34/34**；`audio-check` 41/41；`pwa-check` 65/65（`astra-v29.0-2027-01-01`）；`mobile-check` 20/20。
- **截图** `04-output/_r29/astra/`：`view32` / `view32-low` / `view32-nosignage` / `view31` / `view35` / `view36` / `view38` / `view39` / `view40` / `view43`（R28 三联回归）/ `before-gate0` / `before-lookout0` / `close-gate0`（hall0 整条 47 m 长卷）· `close-gate1`（hall1 镜像 + 青）· `lookout0` / `lookout1`（门楣近景）· `backNear0`（后街导览板迁到 B 后仍正确）。
- **看新东西**：`?noui=1&view=32`（主厅中庭远墙长卷）、`?cam=114.5,2.5,-583.8&look=147.4,4.5,-575.4&fov=58`（hall0 长卷近景）、x 取反（hall1）、`?cam=82.53,6,-574.1&look=85.57,19.45,-556.05&fov=58`（观景口门楣近景）、`?view=38`（内街远墙）、`?view=40`（后街三联回归）。
- **已知注意**：① 远墙中轴 r=601 正前方有 r=584 柱列 k=4（t=0.5）——站在柱列线上看门楣时徽章会被柱挡，从 view 32/38 或偏一点角度可见全貌（这是原有柱网，不属贴图问题）；② 观景口门楣从厅内地面可见（view 32/35 远看约 10–15 px 高，属装饰级；近看/夹层可读），`?view=34/43` 在阳台朝 hub 看，看不到它（规划「34 正对」有误）；③ `frieze1`（R28 尽头长卷 2 号）网格探针 maxSum 243 偏低但仍过阈值（其底色很暗、探针落点偏暗部），非回归。


# 交接 · 两个世界（2027-01-01 上午，第二十九轮：占位升级——CIELO 歌剧大幕 / 檐壁铭文 / 站名板 / 发车表 + 环线全图 · ASTRA 星门门楣长卷 + 观景口门楣）

> **用户原话**（2027-01-01）：「**F:\AI\dsh\code-animation\HANDOFF.md 继续制作**」
> 本轮 = 按 `03-notes/texture-expansion-plan.md` 的 R29-A / R29-B 施工：CIELO 新图集 C 做 5 块「占位升级」；ASTRA 用图集 D 余量做星门墙门楣长卷 ×2 厅 + 环心观景口门楣 ×2 厅；独立评审（基线 → after → A/B）+ 文档收尾。合同：`03-notes/astra-round29-stargate-brief.md`、`03-notes/cielo-round29-landmarks-brief.md`、`03-notes/r29-review-brief.md`。

## 第二十九轮现状（先读这段）

### 任务 A · ASTRA 星门门楣长卷 + 观景口门楣（图集 D · ✅，lead）
- `04-output/ASTRA.html` 重建为 **3,240,825 B（3164.9 KB）**（R28 3,233,338 B → **+7.3 KB**）；**仍 4 图集 / 4 passes / 150 quads · 300 tris**（分 pass：A 64/128 · B 50/100 · C 24/48 · D 12/24；**+6 quads / +12 tris**，draw call 不变）；启动 `[signage] 150 quads · 300 tris · 170–200 ms · 4 atlases 2048²`；世界几何 **671,362 tri / 52 观景未动**；PWA `astra-v29.0-2027-01-01`；`signage-check` **34/34** · `checkall` **17/17** · `audio-check` **41/41** · `pwa-check` **65/65** · `mobile-check` **20/20** · `room-lum-check` **4/4**。
- **图集重排（关键决定）**：D 原布局（用高 1932 px）塞不下两条 1700×140 新长卷（shelf packer 总高 2295–2732 px）。把 R28 的 `dir0/dir1`（两张后街导览板 440×480）**迁到图集 B 末行空位** `[936,1544]` / `[1392,1544]`（内容/摆放/世界坐标不变，低画质同为 220×240；B 现 50 quads），释放 D 整行；D 重排为 `ring0 [8,8] · ring1 [924,8] · plaque0 [8,560] · plaque1 [1024,560] · gate0 [8,748] · gate1 [8,904] · frieze0 [8,1060] · frieze1 [8,1376] · lookout0 [8,1692] · lookout1 [8,1807]`（用高 1914 px）。**0 新图集、0 新 draw call**。
- **新美术 `signage-murals-art.js`**（+143 行）：`drawStarGateFrieze` 1700×140（+ `starGateEmblem` / `wingText`）+ `drawHubLookoutLintel` 1080×99 + 文案常量 `STAR_GATE_FRIEZES` / `LOOKOUT_LINTELS`（单一事实源）。`signage.js`：`paintAtlasB` 加 `dir0/1`、`paintAtlasD` 重排 + `gate0/1` + `lookout0/1`；新增第 7/8 节摆放；返回新增 `gatePanes`（4）、`lookoutLintels`（2）、`atlasRegions.{B,D}`；`muralRegions` 保留 `plaque/frieze/ring` + `gate0/gate1/lookout0/lookout1` + `dir0/dir1`（B）。
- **A1 星门墙门楣长卷（4 quads）**：47×3.9 m 带 r 570.5..617.5 × y 2.55..6.45（壁柱 570/618 之间；上离黄铜腰带 6.5 5 cm、下离拱心石顶 2.5 5 cm），贴面 `aP = aF − dir·(0.08/600)`、`aF = h.aFar − dir·0.0002`。每厅 1 个 cell 由 UV 切两段（hall0 x=654 / hall1 x=1046 → 同一 r≈599.419，徽章右侧留白），两段共面无缝。**带子关于星门/钟轴 r=601 不对称**（30.5 m / 16.5 m）；主徽对 r=601；**hall0 金**：`环心站 · 星门 / THE STAR GATE` + 题跋「所有星路，都从这里启程。/ EVERY STAR-ROAD BEGINS HERE」+ 短翼「门后 · 后街四铺：星图书店 · 环心咖啡 · 钟表铺 · 花房 / FOUR SHOPS BEYOND THE GATE」+ 鲸座 / 带环行星；**hall1 青（镜像）**：`环心站 · 星门 / THE STAR GATE` + 「门后是归途，门前是星海。/ BEYOND THE GATE, THE WAY HOME」+ 短翼「调度室 · 热食摊 · 零件铺 · 织补铺」+ 云座 / 月牙。
- **A5 观景口门楣（2 quads）**：`wallQuad(facing +1)`，r=562.58（内墙 / 光带 562.5 前 8 cm）、弧 12 m（halfArc = 6/562.58）、y 18.9..20.0；金/青「环心观景台 / THE HUB LOOKOUT」+「上夹层 · 观景台入口 / UPPER MEZZANINE · ENTRANCE」（hall1「内街侧 · 观景台入口 / ARCADE SIDE · ENTRANCE」）+ 环心圆徽 + 星座 +「环心站 / THE RING STATION · ZONE 02 · LEVEL 2」。**实测原 `M.panelGlow` 暖光带与内墙 rIn=562.5 共面、基线里看不到 → 实际是盖在素墙同位置**。
- **体检 `astra/tools/signage-check.mjs` 19 → 34 条**：4 passes / 150 / 300；分 pass `64/128, 50/100, 24/48, 12/24`；D 10 格布局 + B 14 海报 + dir 两格布局；全 cell 7×3 网格探针（不透明 + 亮内容）；A1 拼合 / 缝 r≈599.419 / y 带 / r 范围 / aP / 左右=−dir·r / UV 连续覆盖 0..1；A5 r=562.58 / y / 弧 / lookA / 左右 / +r / 两厅镜像；`?no=signage`、`?q=low` 4×1024² + 日志。
- 截图 `04-output/_r29/astra/`：`view31 / view32 / view32-low / view32-nosignage / view35 / view36 / view38 / view39 / view40 / view43`、`before-gate0` / `before-lookout0`、`close-gate0`（hall0 整条 47 m 长卷）· `close-gate1`（hall1 镜像青）· `lookout0` / `lookout1` · `backNear0`（R28 导览板迁 B 后仍正确）。

### 任务 B · CIELO 地标占位升级（图集 C · ✅，队友 `cielo-r29`）
- `04-output/CIELO.html` 重建为 **3,732,047 B（3644.6 KB）**（R28 3,707,571 B → **+24,476 B / +23.9 KB**）；新增第 3 张 2048² 图集 **C**（触屏 / 低画质 1024²）：**5 块料 = 5 quads / 10 tris** → 合计 **3 atlases · 3 passes · 66 quads · 132 tris**（`cielo-terrace 5/10 · cielo-avenue 56/112 · cielo-landmarks 5/10`）；**+3 draw calls**（view 17: 67→70）；世界 **2,163,136 tri / 84 观景未动**；PWA `cielo-v29.0-2027-01-01`；`checkall` **31/31** · `signage-check` **121/121** · `pwa-check` **51/51** · `mobile-check` PASS。
- **图集 C 布局**（≈3.0 M px，透明底，5 格全出血不透明）：`curtain [8,8] 1260×1016` · `departures0 [8,1040] 760×660` · `ringMap [784,1040] 760×660` · `stationName [8,1716] 1960×112` · `operaFrieze [8,1844] 1940×60`；`landmarkRegions = {curtain, operaFrieze, stationName, departures0, ringMap}`。
- **5 块料（世界坐标；全部 unlit quad，原位置换 / 前 6 cm）**：
  1. **C1 歌剧舞台大幕《鲸过塔尖》第三幕**：`[124.00, 13.8, −58.0]`，25.2×20.4 m（y 3.6..24.0、z −70.6..−45.4），right [0,0,1]，normal [−1,0,0]；x = 104 − (STAGE.z0 + 1.00)，在太阳椭球最前点 124.06 前 6 cm、旧背板 124.30 前 30 cm、幕布 118.85 后 5.15 m。cell 1260×1016（50 px/m，纵向 49.8）。画面：星夜 / 圆月 / 云海 / 驮着白城的巨鲸 / 塔尖与白城穹顶 + 标题带「白城歌剧院 · 本季歌剧 / 鲸过塔尖 / 第三幕 · 塔尖上的城 · ACT III」。**实测 view 57/55 可见窗只有 cell x≈427..832（世界 z −62.05..−53.95，8.1 m）、y 3.6..约 19.4** → 标题块全部排在窗内，页边只留小星（原先两侧拉丁小字只露「SE」「· SEAS」残字，已删）。
  2. **C6 歌剧院柱廊檐壁铭文**：`[72.06, 19.7, −58.0]`，38.8×1.2 m（y 19.1..20.3、z −77.4..−38.6），normal −X；旧 13 根金条 72.12 前 6 cm（暗板 72.17 / 檐壁 72.20 更后）。画面：深钴蓝 + 金「歌剧院 ·《鲸过塔尖》」居中 + 两侧「白城歌剧院 / 本季歌剧」小字 + 日徽。
  3. **C3 车站正门站名板**：`[58, 18.4, −125.96]`，28×1.6 m（x 44..72、y 17.6..19.2），normal +Z；旧金条 −126.02 前 6 cm、旧板 −126.08 前 12 cm。画面：钴蓝漆底 + 金/象牙「白城中央车站 / CIELO CENTRAL」+ 左「白城环线 THE RING LINE」+ 右「一圈 · 二十六分钟」+ 环徽。
  4. **C4a 售票厅壁画 · 发车时刻**：`[40, 11.7, −160.94]`，7.6×6.6 m（x 36.2..43.8、y 8.4..15.0），normal +Z；外圈金框 cx±4.2 / y 8.0..15.4 留 0.4 m 金边外露；旧金线 −160.95 前 1 cm、金条 −161.00 前 6 cm、蓝底 −161.10。画面：深钴蓝 + 象牙/金 9 行发车表（时刻 / 目的地 / 站台）+ 页脚「白城中央车站 · 售票厅」。
  5. **C4b→ringMap · 环线全图（R29 中途改址）**：原规划售票厅右幅 `(76, 11.7, −160.94)` 被 `station.js:61` **STAIRS[1] 大楼梯实心芯墙**（world x 67.5..82、z −160.9..−151.1）完全埋住、基线里本就不可见 → 保留已画的 760×660「环线全图」cell（126.7 px/m），quad **迁到车站正门左侧素墙 bay**：`[41.8, 13.4, −125.98]`，6.0×5.21 m（x 38.8..44.8、y 10.795..16.005），normal +Z（view 45 屏幕约 190..375 × 410..560 px；view 52 也见）；壁柱 37.8/45.8（柱身净距 38.6/45.0）留 0.2 m、柱头金饰 38.75/44.85 留 0.05 m、离檐口 0.59 m / 站名板 1.6 m / 西拱 2.55 m / 右窗 1.775 m；旧 quad 已删零残留。画面：环线全图（露台 / 玻璃宫 / 歌剧院 / 黄昏市集 / 高架车站 / 云井塔 / 大教堂 / 王宫 / 中央广场 8 站 + 26′ 一圈 1,263 米 + 环线小记：首班 06:40 末班 00:26）+ 页脚「白城中央车站 · 正门 / CIELO CENTRAL」。
- **美术 `cielo/src/signage-art.js` +412 行**：`LM_CELL / LM_PX_PER_M`、`lmCity / lmRingMark / lmNavy`、`drawCurtain / drawStationName / drawOperaFrieze / drawDepartures / drawRingMap`；`signage.js` +99 行：`LANDMARKS` / `paintLandmarkAtlas` / pass 3 `cielo-landmarks` / 返回 `atlases.C` `atlasC` `regionsC` `landmarkRegions` `landmarks`；`main.js` 只改注释（pass 循环未动，日志自动 `N atlases`）。
- **体检 `cielo/tools/signage-check.mjs` 80 → 121 条**（旧 A/B 80 条语义全保留；冲突数字 61/122/2/2/+2 → 66/132/3/3/+3 并注释）：3 passes/3 atlases 各 2048/1024、C 布局 + 透明底 + 5 格四角不透明、像素探针（幕布天空/月/带/金线；站名板底/金边/环徽；发车表底/金线/日徽；环线图底/金轨/环徽；檐壁底/日徽）、5 landmarks 中心/尺寸/cell/ppm/y0/y1/四角/朝向、各块与源码占位距离（124.00/124.06/124.30/118.85；72.06/72.12/72.17/72.20；−125.96/−126.02/−126.08；−160.94/−160.95/−161.00/−161.10/−161.08；ringMap 新址 0.08/0.07/0.52 与柱/拱/窗/钟净距）、旧 (76,−160.94) 无 quad、+3 draw calls、view 57 冒烟 4 条。
- **启动 / 体积**：`[signage] 66 quads · 132 tris · 890 / 913 / 62 ms · 3 atlases 2048²`（view57 冷启 3 次；截图加载实测 857–1489 ms，未 >1.5 s）；`CIELO.html` 3,732,047 B（距 3.88 MB 余 ~148 KB）。
- **实测可读性**：C6 view 51 整条 ~880×27 px（主标 ~20 px 可读，两侧小字 ~10 px 装饰级，近景全读）；C4a view 46 ~150×115 px（表形/标题可辨，9 行小字约 8 px 不可读，近景 8–9 m 全读；底部 ~0.3 m 被夹层栏杆压）；C1 view 57 标题 45 px / 上下行 15 / 13 px；夜 uDim 0.66 均可读不过曝。
- **截图** `04-output/_r29/cielo/`：`base/` 13 张（view57/51/45/46 × day/dusk/night + view55-day）、`after/` 27 张（`view57-{day,dusk,night,low,nosignage}` · `view55-{day,night}` · `view51/45/46 × 三时段` · `view52-day` · `close-curtain-{day,night}` · `close-frieze{,-wide,-night}` · `close-station` · `close-departures{,-night}` · `close-ringmap{,-night}`）、`atlasC-{curtain,departures0,ringMap,stationName,operaFrieze}.png`、`logs/`（baseline / signage-check / checkall / boot-buildms / README）。

### 任务 C · 独立评审（`review-r29` · 总结论：**可交付 PASS，无阻断性 FAIL**）
- `04-output/_r29/review.md`（阶段 1 基线 + 阶段 2 评审）；`_r29/before/`（15 主图 + 5 探针 + 17 裁剪 + 4 回归基线）、`_r29/after/`（42 张 1600×900 实拍 + 8 张裁剪）；全部 after 从当前成品重拍。
- 合同数字实测 PASS：CIELO 3 passes（5/10 · 56/112 · 5/10）= 66/132、A/B/C 2048²、regionsC 5 格、5 landmarks（ringMap@41.8,13.4,−125.98；**旧 76 处无 quad**）、boot `66 quads · 132 tris · 885 ms · 3 atlases 2048²`（多次 62–996 ms；q=low 3×1024²，一次 1794 ms 仍 ≤2 s）、static tris 2,163,136 / views 84、`no=signage=null`；ASTRA 4 passes（64/128 · 50/100 · 24/48 · 12/24）= 150/300、4×2048²、D 布局逐项一致、gatePanes 4（aP 4.962921/4.461857，r 570.5→599.41882→617.5，y 2.55..6.45，u 0/0.38471/1 与 0/0.61529/1）、lookoutLintels 2（r 562.58, halfArc 0.01067, y 18.9..20.0）、boot `150 quads · 300 tris · 177–1040 ms · 4 atlases 2048²`、`built 671362 tris · views 52`；`git diff` 只含约定文件，无 `city.js`/`ring-interior.js`/shared/几何/新依赖。
- 视觉逐项 PASS：不镜像 / 不穿模 / 不漏占位 / 不挡主角 / 风格一致（C1 原金色太阳环 / 9 三角 / 云点全无；C6 无金条残；C3 无露边；A1 两厅分段无接缝、不压钟盘 / 拱心石 / 壁柱 / 腰带；A5 无旧带残影）。回归：`no=signage` 与 before 在目标区逐像素 0 差异（CIELO C1/C6/C3/C4）；ASTRA farwall / lookout meanAbs 0.00 / 0.02；v40 meanAbs 0.02；v44 日/夜 0.00；CIELO v2 x<400 / x>1000 0.0%（26 旗 + 4 牌未动）、v0 前景变化 0.01%（仅动态云 / 鲸 / 鸽）。
- 非阻断备注：① C4 现为「售票厅左幅发车时刻 + 正门环线图」（旧右幅位置无 quad，旧占位仍藏在楼梯芯内）；② 可读性按「近景判逐字、默认 view 判入镜 + 主标可辨」：C6 左右小字、C4a 行字、A1 题跋在默认 view 物理不可读（A1 主标在 v32/v38 ~10–12 px 可读；v36 被门架柱梁重遮、v35 被柱/吊灯挡，仅入镜）；③ hall0 长卷近景机位 r=584 前景柱遮题跋中「星路，」3 字 → `astra-hall0-farwall-alt.png`（cam=124,-6,-570）补证全文；hall1 柱落在「环心站」与「星门」之间，两段均可读；④ 性能：ASTRA 偶发 ~1.04 s、CIELO q=low 一次 1794 ms，均 ≤2 s，未见连续 3 次 >1.2 s。
- 关键发现（驱动两处返工）：C4 右幅被楼梯芯墙埋 → 改址正门左 bay；A5 光带共面不可见 → 实贴素墙；`?noui=1` 不隐藏 HUD（两世界都是加 show；截图用 eval 隐藏 `#hud`）。

### 最终验收（重建后串行，日志 `04-output/_r29/final/`）
ASTRA：`signage-check` **34/34** · `checkall` **17/17** · `audio-check` **41/41**（3164.9 KB 在 2.9–3.3 MB 预算内）· `pwa-check` **65/65** · `mobile-check` **20/20** · `room-lum-check` **4/4**（24 0.459 / 25 0.527 / 26 0.474 / 27 0.549）。CIELO：`checkall` **31/31** · `signage-check` **121/121** · `pwa-check` **51/51** · `mobile-check` PASS（必须 `--port=8134`：默认 8123/CDP 9333 会撞上 room-lum 超时残留的旧 Chrome；`room-lum-check` 首轮也因 34 个并行 Chrome 起不来 view 26/27，空闲后重跑 4/4）。（日志见 `04-output/_r29/final/`，含 `run.log` 汇总）
- **已发布（2027-01-01 10:55 核对）**：`git push` 后 `origin/main` = `f3e2219`（+ 本次 HANDOFF 补记）；线上 <https://lb290.github.io/code-animation/04-output/ASTRA.html> **Content-Length 3,240,825 B**、<https://lb290.github.io/code-animation/04-output/CIELO.html> **3,732,047 B** = 本地成品。提交：`18ea13c`（ASTRA）· `9b63e50`（CIELO）· `2faed7c`（docs）· `f3e2219`（STATUS 事实块）。

## 第二十九轮 30 秒上手
~~~powershell
cd 01-source/astra
node build.mjs
node tools/signage-check.mjs      # 34/34（150 quads / 300 tris / 4 图集；D 重排 + B 末行 dir；默认端口 9333）
node tools/checkall.mjs            # 17/17（671,362 tri / 52 观景）
node tools/audio-check.mjs         # 41/41（体积预算 2.9–3.3 MB）
node tools/pwa-check.mjs           # 65/65（astra-v29.0-2027-01-01）
node tools/mobile-check.mjs        # 20/20
cd ../cielo
node build.mjs
node tools/checkall.mjs            # 31/31
node tools/signage-check.mjs       # 121/121（CDP 9341；3 图集 / 66 quads / 5 landmarks）
node tools/pwa-check.mjs           # 51/51（cielo-v29.0-2027-01-01）
node tools/mobile-check.mjs        # PASS
~~~
看 ASTRA 新东西：`?noui=1&view=32`（主厅中庭远墙长卷）；长卷近景 `?cam=114.5,2.5,-583.8&look=147.4,4.5,-575.4&fov=58`（hall0 金）/ x 取反（hall1 青）；观景口门楣近景 `?cam=82.53,6,-574.1&look=85.57,19.45,-556.05&fov=58`（hall1 x 取反）；`?view=38`（内街远墙）；`?view=40`（后街三联回归）。看 CIELO 新东西：`?noui=1&audio=0&view=57`（歌剧大幕，day/dusk/night）、`?view=51`（檐壁铭文）、`?view=45`（站名板 + 正门左「环线全图」）、`?view=46`（发车时刻）、`?view=55`（观众厅）；对照 `&no=signage`、`&q=low`。

## 第二十九轮已知遗留 / 注意
1. **C4 原「售票厅右幅」位置不可用**：`STAIRS[1]` 实心芯墙（x 67.5..82、z −160.9..−151.1）把 (76, 11.7, −160.94) 完全埋住（占位本身也不可见）；R29 已把「环线全图」改到正门左 bay。规划 §3.2 C4 的「两幅」描述以本合同为准；以后不要往售票厅右半（x>67）贴墙画。
2. **A5 原暖光带共面**：`ring-interior.js:502` 的 `M.panelGlow` 带与内墙 `rIn=562.5` 共面（基线看不到），R29 门楣贴 r=562.58 实际盖在素墙上，效果正常；别再去找「发光带」。
3. **D/B 空位已用掉**：R29 把 dir0/1 迁入 B 末行、D 重排后只剩碎片（约 0.2 M px；gate/frieze 行右侧 316×944 窄条、bottom 126 px）。R30-B 计划里的「A 右列 480×1360 + B 2 格 448×496 + D 余量 ≈0.79 M px」**需重估**：B 2 格已无；A 右列/底条仍在（A：右列 x 1576..2040 顶部约 464×812 + 底部 y 1412..2040 的 2048×628 条）；要贴 A2 24 面竖幅（约 6 款 ×140×620 ≈ 0.52 M px）+ A6/A8 需先核算打包（可能需重排 A，或提前用 R31 的图集 E）。R31-A 第 5 张 2048² 图集 E 仍按规划拍板（先用满既有空位；buildMs > 1.2 s 连续 3 次或触屏告警则降 1024² / 减量）。
4. **远墙中轴柱挡**：r=601 正前方有 r=584 柱列 k=4（t=0.5）——站在柱列线上正看门楣时徽章被柱挡；view 32/38 或偏一点角度可见全貌（原有柱网，不属贴图问题）。
5. **CIELO 可读性口径**：C6 / C4a 在默认观景里字号偏小（规划「字高 ≥ 视距×0.025 m」的估计偏乐观）：C6 view 51 主标 ~20 px、两侧小字 ~10 px；C4a view 46 仅 ~150×115 px、9 行 ~8 px（底 0.3 m 被夹层栏杆压）；C1 只有 8.1 m 可见窗。都已按「主标可读 + 近景可读」验收；R30-A 若做图书馆檐带 / 宴会厅肖像注意同类实测。
6. **体积 / 启动**：ASTRA 3,240,825 B（3.3 MB 上限余 ~220 KB）；CIELO 3,732,047 B（R29 +23.9 KB；距 3.88 MB 余 ~148 KB）。`[signage]` buildMs：ASTRA 177–1040 ms（评审多次；常见 ~180–250 ms，一次 ~1.04 s）；CIELO 62–996 ms（常见 ~0.9 s，view57 冷启 890 / 913 / 62 ms；q=low 一次 1794 ms），均 ≤2 s，未见连续 3 次 >1.2 s。
7. **PWA 版本**：两边 → `astra-v29.0-2027-01-01` / `cielo-v29.0-2027-01-01`；`pwa-check` 断言同步（lead bump）。
8. **`?noui=1` 不隐藏 HUD**（两世界都是加 show）；截图要 `--do=eval:document.getElementById('hud').style.display='none'`。
9. **下一轮建议**：R30-A（CIELO：王宫门廊四旗 C2 / 观景台基座拱上铭文 C5 / 图书馆檐带 C11 / 宴会厅 14 肖像 C12 → 新图集 D，估 ≈2.6 M px、21 quads；先按 §8-7 读占位、三时段实拍、先量遮挡——`portraitZ` 与画廊 12 面板重叠待核）+ R30-B（ASTRA：上层空浅龛竖幅 A2 / 入口旧灯牌 A6 / 夹层净面 A8 → 先重算 A/B/D 空位与打包，必要时开 E 或重排）。

---

# 交接 · 两个世界（2027-01-01 上午，第二十八轮：贴图深化——ASTRA 门洞站名牌 + 后街尽头长卷 / CIELO 大道灯杆旗 + 步道牌 / 贴图扩充规划）

> **用户原话**（2027-01-01）：「**F:\AI\dsh\code-animation\HANDOFF.md 继续做。然后再计划哪里增加贴图可以符合风格并提升视觉效果**」
> 本轮 = 把 R27 遗留的 ASTRA 贴图补完（门洞铭牌 / 后街尽头大墙壁画 / 店幡提亮 / 杆顶收口）+ CIELO 大道长街首贴 + 一份下一阶段的贴图扩充规划（`03-notes/texture-expansion-plan.md`）。

## 第二十八轮现状（先读这段）

### 任务 A · ASTRA 贴图深化（图集 D · ✅）
- `04-output/ASTRA.html` 重建为 **3157.6 KB**（3,233,338 B，含 3 段配乐；R27 3,214,157 B → **+19.2 KB**）；新增第 4 张 2048² 图集 **D**（触屏/低画质 1024²，**8 quads / 16 tris**）→ 合计 **4 atlases · 4 passes · 144 quads · 288 tris**；启动 `[signage] 144 quads · 288 tris · ~180–1100 ms · 4 atlases 2048²`；世界几何 **671,362 tri / 52 观景未动**；PWA `astra-v28.0-2027-01-01`；`checkall` **17/17** · `signage-check` **19/19** · `audio-check` **41/41** · `pwa-check` **65/65** · `mobile-check` **20/20** · `room-lum-check` **4/4**。
- **新模块 `01-source/astra/src/signage-murals-art.js`**（4 个纯 Canvas 2D 版式 + 数据 `STATION_PLAQUES` / `END_FRIEZES` / `RING_CHARTS`）：`drawStationPlaque` 1000×172 · `drawEndFrieze` 1700×300 · `drawBackDirectory` 440×480 · `drawRingMural` 900×536（+ `ringEmblem` / 星座 6 组 / `drawPlanet` / 工具复用 `signage-art.js`）。
- **门洞站名牌 ×2**（`signage.js`）：贴在 `buildPortal` 门上方暗色凹龛（**22.5×3.87 m**，r 580.75..603.25 × y −6.485..−2.615，aFace 前 0.08 m）：hall0「环心站 · 环带主厅 / THE RING CONCOURSE」（SECTION A，金）；hall1「环心站 · 环带内街 / THE RING ARCADE」（SECTION B，青）。左右按「厅内看门：dir=+1 左→右 = r 增、dir=−1 反之」；`_r28/astra/portalHall*.png` 核对不镜像。
- **后街尽头墙三联（每厅 3 quads）**：`aEnd = backA1 − dir·0.0002` 前 0.07 m；观察者沿街看尽头，左→右 = r 减(dir=+1) / r 增(dir=−1)：
  - `frieze` r 580.2..630.8 × y −4.45..4.48（**50.6×8.93 m**）：hall0「星海长卷 / THE LONG VOYAGE」+「愿所有远行者，都能在环心找到归途。」；hall1「千里同途 / ALL ROADS RETURN」+「每一条远路，最后都绕回环心。」（金/青两套色；环心圆徽 + 星座 4 组 + 彗星 + 带环行星 + 双线框）；
  - `dir` r 580.4..591.5 × y −17.255..−5.145（**11.1×12.11 m**）：`后街导览` 四间店（名字/英文/图标/分类从 `RP().ARCADE.rooms` 读：星图书店 / 环心咖啡 / 钟表铺 / 花房 · 调度室 / 热食摊 / 零件铺 / 织补铺），页脚「星图龛 · 沿此街返回」；
  - `ring` r 610.5..630.8 × y −17.245..−5.155（**20.3×12.09 m**）：`环心全图`（hall0）/ `环带货运图`（hall1）——真实角度画法（对接港 270°；主厅 273.1–284.4°、内街 255.6–266.9°、两条后街 284.4–291.9° / 248.1–255.6° 珊瑚高亮 = 你在这里；悬灯画廊 250°、星海长廊 205°；6 辐 + 环心穹顶 + 刻度环），右侧 ①–⑥ 图例 + 题跋「一条环带，六条辐，一颗心。」/「货走千条路，心只一颗。」。
- **店幡提亮 + 杆顶收口**：`T_PLATE = [1.2, 1.22, 1.26, 1.08]`（≈+30%、略暖）；`ring-interior.js` 橱窗竖杆 `box(0.22, 6.8→6.45)`、中心 y −13.75→−13.925（顶 −10.70 藏到海报顶 −10.64 之后；**三角零变化**）。对照 `_r27/shots/after-west.png` vs `_r28/astra/west-after.png`。
- **图集 D 打包**（`Atlas` shelf）：`plaque0/1 [8,8]/[1024,8] 1000×172` · `frieze0/1 [8,196]/[8,512] 1700×300` · `dir0/1 [8,828]/[464,828] 440×480` · `ring0/1 [920,828]/[8,1380] 900×536`；**余 ~0.85 M px** 留 R29-B。
- 体检：`signage-check` **16→19 条**（4 passes / 144 / 288 / 4×2048² / D 5 点探针 / D 布局 / `?no=signage` / `?q=low` 4×1024² + D 探针）。PWA 版本：`astra-sw.js` + `pwa-check.mjs` 断言 → `astra-v28.0-2027-01-01`。
- 截图 `04-output/_r28/astra/`：`view31/35/39/40/43`、`portalHall` / `portalHallNear` / `portalHall1Near`、`backFrieze` / `backNear0` / `backNear1`、`west-after`、`view40-nosignage` / `view40-low`、`preview/a.png` / `b.png`（图集 D 原版预览）；基线 `_r28/base/`；A/B 拼图 `_r28/ab-portalHall.png` / `ab-view39.png` / `ab-view40.png` / `ab-view31.png`。

### 任务 B · CIELO 大道长街首贴（图集 B · ✅，队友 `cielo-avenue`）
- `04-output/CIELO.html` 重建为 **3,707,571 B（3620.7 KB，含 3 段配乐）**（R27 3,659,791 B → **+46.6 KB**）；新增第 2 张 2048² 图集 **B**（触屏/低画质 1024²）：**5 款灯杆旗 × 26 灯柱 × 双面 = 52 quads + 4 块步道 A 字牌 = 56 quads / 112 tris** → 合计 **2 atlases · 2 passes · 61 quads · 122 tris**；`+2 draw calls`（view17 67→69）；世界 **2,163,136 tri / 84 观景未动**；PWA `cielo-v28.0-2027-01-01`；`checkall` **31/31** · `signage-check` **80/80** · `pwa-check` **51/51** · `mobile-check` PASS。
- **关键发现（推翻原「沿街店面」设想）**：`city.js buildBoulevard` 的建楼分支被 `freeSpace` 的 **±21 m 大道走廊判定**永远挡死（x=±(19+d/2)，hx=d/2 → x−hx=19<21）——大道临街实际是 **x=±19.6 栏杆 + 花园**，街区楼在 |x|≥58（真正连续街墙约 x≈±111–113，且是 rng 楼）。所以本轮改为 **灯杆旗 + 步道立牌**（不动 city.js 几何/rng）。
- **灯杆旗**：26 根灯柱（x=±12.2；z = 82,63,44,25,6,−13,−89,−108,−127,−146,−165,−184,−203，每侧 13 根——复刻 `buildStreetLife` 的灯柱循环 + 广场/运河跳过条件）各挂 1 面双面旗：cell 320×680 → **0.96×2.04 m**（`FLAG_PX_PER_M`），布面 y 2.08..4.00、顶部 0.12 m 是画出来的铁艺吊带压在灯柱横臂（y 4.00..4.10）上；两面 quad 在 **z±0.16**（灯柱是 r 0.14→0.085 圆锥，y=2.08 处半径 0.117，±0.075 会切穿灯柱 → 0.16 留 4 cm 余量）；主面 +Z 右=+X、背面 −Z 右=−X（不镜像）；5 款主题按 (lampIndex) 轮换（相邻不同款、对侧不同款）：**鲸过塔尖**（歌剧季）· **环线银轨**（一圈，二十六分钟）· **白城花季** · **星象台**（玻璃宫）· **黄昏市集**（热甘蔗汁/纸风车/小铜鲸）。
- **步道 A 字立牌 ×4**（木架+象牙纸面+钴蓝/珊瑚，双线金框+页脚「白城抄本 · 卷一」）：`guide` 大道长街导览（露台→中央广场→车站 小地图 + 地标方位）(16.5, 46, yaw14°) · `ring` 环线「一圈，二十六分钟」( −16.5, 41) · `opera` 歌剧《鲸过塔尖》本季演出 (16.5, 18) · `market` 黄昏市集 (−16.5, 8)；cell 440×720 @450 px/m → **0.978×1.600 m**，baseY 0.06，主面朝 +Z（从露台往广场走的访客迎面读）+ 12–14° 内倾；四牌均避让 topiary(±14.8)/bench(±12.6)/planter(±8.6)/灯柱(±12.2)/树(±10.4)/栏杆(±19.6)/广场半径 46 m。
- 美术 `signage-art.js` +808 行：`FLAG_CELL 320×680`、`FLAG_PX_PER_M`、`FLAG_THEMES`、`AVE_BOARD_CELL`、`AVE_BOARD_PX_PER_M`、`AVE_BOARD_ART`；`signage.js` +167 行：`LAMP_Z` / `FLAG` / `AVE_BOARDS` / `paintAvenueAtlas`；`main.js`：日志改为 `N atlases 2048²`、两 pass 共用 `uDim = 1 − 0.34×night`（昼 1 / 昏 0.9184 / 夜 0.66）。
- 体检 `cielo/tools/signage-check.mjs` **38→80 条**：2 passes/2 atlases/图集 A 不变/B 9 格布局/26 灯柱 52 旗逐根核对（z 列表、x=±12.2、y 2.08..4.12、z±0.16、避开树冠/灯罩/柱身）/4 牌坐标与净距/不镜像/`?no=signage`/`?q=low`/`?touch=1` 双 1024²/昼昏夜 uDim/`+2 draw calls`/世界 2,163,136。
- 截图 `04-output/_r28/cielo/`：`before-v2-{day,dusk,night}` / `after-v2-{day,dusk,night}`、`after-view0-day` / `after-view70/71/73-day`（广场）、近景 `close-flags-east/west`、`close-flag-opera`、`close-board-{guide,ring,opera,market}`、`close-board-guide-night`、`atlas-A-terrace.png` / `atlas-B-avenue.png`；日志 `baseline-signage.log`（R27 38/38）、`signage-check.log`（80/80）、`checkall.log`（31/31）。

### 任务 C · 贴图扩充规划（✅，队友 `texture-plan`）
- 新增 **`03-notes/texture-expansion-plan.md`**（246 行，§0–§9）+ `04-output/_r28/plan/`（`probe-astra.mjs` / `probe-cielo.mjs` + 输出、`research-astra.md` 42 条、`research-cielo.md` 33 条、8 张现状截图）。
- 结论：**CIELO 先做「占位升级」**（R29-A：歌剧院舞台大幕 25.2×20.4 m @view57、歌剧院檐壁铭文、车站正门站名板 28×1.6 m、售票厅两幅发车表/环线图 → 新图集 C；R30-A：王宫门廊四旗、观景台基座拱上铭文、图书馆檐带、宴会厅 14 肖像 → 新图集 D）；**ASTRA 先做「正对镜头的素墙与空框」**（R29-B：星门墙门楣 47×3.9 m 长卷 ×2 + 观景口门楣 ×2 → 用 D 余量；R30-B：外墙上层 24 个空浅龛竖幅 + 入口旧灯牌 + 夹层净面；R31-A：后街两壁 20 面高墙星幡 + 18 根柱牌 → 需第 5 张图集 E）。
- 拍板（lead 记录在规划 §6/§4）：R31-A 允许 ASTRA 第 5 张 2048² 图集 E，但 R29–R31 须先吃满既有图集空位；若启动 `buildMs` 连续 3 次 >1.2 s 或触屏内存告警则 E 降 1024² 或减量；体积断言暂不放宽（ASTRA 成品 ≤3.3 MB → 新美术代码 ≤15–20 KB/批；CIELO ≤3.7 MB）。

### 最终验收（重建后串行，日志 `04-output/_r28/final/`）
ASTRA：`signage-check` **19/19** · `checkall` **17/17** · `audio-check` **41/41** · `pwa-check` **65/65** · `mobile-check` **20/20** · `room-lum-check` **4/4**（view25 因机器忙重试 2 次后 0.527 ≤ 0.53）。CIELO：`checkall` **31/31** · `signage-check` **80/80** · `pwa-check` **51/51** · `mobile-check` PASS（见 `04-output/_r28/cielo/` 与 `_r28/final/`）。

## 第二十八轮 30 秒上手
~~~powershell
cd 01-source/astra
node build.mjs
node tools/signage-check.mjs      # 19/19（浏览器；4 图集 / 144 quads / 288 tris / D 布局；默认端口 9333）
node tools/checkall.mjs            # 17/17（纯 node；671,362 tri / 52 观景）
node tools/audio-check.mjs         # 41/41（体积预算 2.9–3.3 MB）
node tools/pwa-check.mjs           # 65/65（astra-v28.0-2027-01-01）
node tools/mobile-check.mjs        # 20/20
cd ../cielo
node build.mjs
node tools/checkall.mjs            # 31/31
node tools/signage-check.mjs       # 80/80（CDP 9341；2 图集 / 61 quads / 26 旗 + 4 牌）
node tools/pwa-check.mjs           # 51/51（cielo-v28.0-2027-01-01）
node tools/mobile-check.mjs        # PASS
~~~
看 ASTRA 新东西：门洞站名牌 `?noui=1&cam=46.80,-11.60,-598.17&look=32.26,-5.40,-591.12&fov=66`（内街 x 取反）；后街尽头 `?view=39` / `?view=40` / `?view=43`；近景 `?cam=209.23,-11.40,-563.40&look=223.91,-10.40,-557.73&fov=62`；店幡提亮对比 R27 `?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62`。看 CIELO：`?noui=1&audio=0&view=2`（昼/昏/夜 `&tod=`）、`?cam=14.8,2.7,50&look=12.2,2.9,20&fov=58`（灯杆旗成排）、`?cam=15.4,1.6,49.6&look=16.35,0.92,46&fov=40`（步道牌近景）；对照 `&no=signage`、`&q=low`。

## 第二十八轮已知遗留 / 注意
1. **CIELO 大道临街没有店面建筑**（`buildBoulevard` 建楼分支被 `freeSpace` 的 ±21 m 走廊判定挡死；大道两侧是 x=±19.6 栏杆+花园，街区楼在 |x|≥58 / 连续街墙约 x≈±111–113 且为 rng 楼）。沿街店招/橱窗不可行；R28 用灯杆旗 + 步道牌替代，规划里另有花园栏杆铭牌（C20）与远处街区楼竖幡（C21，需先暴露 `ctx.footprints`）。**不要改 city.js 几何/rng**（世界三角 2,163,136 是体检合同）。
2. **view 2（大道长街）机位下灯杆旗被行道树遮上半截**：灯柱在 x=±12.2，行道树在 x=±10.4 且每 9.5 m 一棵，从路中看灯柱几乎正处在树后 2 m；旗面下半截与标题第二行可见，成排完整效果要走到步道侧/近景（`close-flags-*`）。步道立牌（z 46/41/18/8，x ±16.5）在 view 2 两侧清楚可见。下一轮若要强化 view 2：加/移步道牌，或把旗改挂在更显眼处（但不要动灯/树几何）。
3. **灯杆旗双面、步道牌单面**：旗 front(+Z)/back(−Z) 各 1 quad，UV 同区、right 取反；步道牌单面朝 +Z（背面朝花园/栏杆，正常路线看不到背面）。若以后允许绕到牌后，需加反 UV quad。
4. **ASTRA 图集余量与体积**：D 余约 0.85 M px（R29-B 计划用 0.66 M px）；A 右列/B 2 格/C 满。ASTRA.html 3,233,338 B，距 `audio-check` 3.3 MB 上限余 ~67 KB → R29–R31 新美术代码 ≤15–20 KB/批，超了先与用户/体检商量放宽断言；CIELO 3,707,571 B，距 3.7 MB 余 ~172 KB。
5. **启动耗时**：ASTRA 图集 D 新增 ≈2.45 M px，buildMs 实测 176–1603 ms（波动大，与 CPU 负载有关；低画质 1024² 也测到 1.6 s）；CIELO 两图集实测 **1.38–1.56 s**（16 次 boot 中 11 次；并行/冷机 2.6–3.3 s）。启动 `[signage]` 日志直接读。`buildMs` 红线见规划 §6（ASTRA ≤1.5 s、CIELO ≤2.0 s）。
6. **`room-lum-check` 的 view25 在 CPU 忙时 40 s 等不到探针**（本轮与队友浏览器任务并行时重试 2 次后通过 0.527）；串行空闲时仍 4/4 PASS，不是亮度回归。
7. **`signage-murals-art.js` 的文案单一事实源**：`STATION_PLAQUES` / `END_FRIEZES` / `RING_CHARTS` 在美术文件里；`dir` 的店名/英文从 `RP().ARCADE.rooms` 自动读。改盾牌/长卷文案只改这两处。改后必跑 `signage-check`（布局探针会卡打包位置）。
8. **`?no=signage` / `?q=low` / 触屏 1024² / `window.__astra.signage` / `window.__cielo.signage`** 契约保持；`signage-check` 仍不进纯 node `checkall`；浏览器体检必须串行（并行抢 CDP 端口会假失败）。
9. **下一轮建议**：按 `03-notes/texture-expansion-plan.md` 的 R29-A（CIELO 占位升级四件：歌剧大幕 / 檐壁铭文 / 车站站名板 / 发车表，新图集 C，≈2.9 M px）+ R29-B（ASTRA 星门门楣长卷 ×2 + 观景口门楣 ×2，用 D 余量）。开工前先按规划 §7 的验收清单与 §8 的坑逐条核对；地标区候选（C1–C5）先在 `?tod=day|dusk|night` 实拍确认遮挡再定稿。

---

# 交接 · 两个世界（2026-12-31 → 2027-01-01，第二十七轮：Canvas 2D 贴图管线并入正式版 + 扩展到更多场景）

> **用户原话**（2026-12-31）：「**咱们不用墨线。 Canvas 2D 贴图管线 你可以试一试**」→ 试验后确认：「**可以并入正式版和继续应用到更多场景。你写个交接话术或者文档，我开新会话做**」。

## 第二十七轮现状（先读这段）

### 任务 A（并入正式版 · ✅）
- `04-output/ASTRA.html` 重建为 **3,107.5 KB**（3,182,111 B，含 3 段配乐）；Canvas 2D 画 2 张 2048² 图集，贴两厅 28 间店面（店招 + 橱窗海报 + 高墙店幡）+ 后街 8 间门楣 + 20 个橱窗海报 = **112 quads / 224 tris / 2 passes**；`?no=signage` 回退、`?q=low`/触屏 1024²。世界几何 671,362 tri / 52 观景未动。
- 体检（串行）：`signage-check` 14/14 · `checkall` 17/17 · `audio-check` 41/41 · `pwa-check` 65/65（`astra-sw.js` → `astra-v27.0-2027-01-01`）· `mobile-check` 20/20 · `ring-arcade-check` PASS。A/B 截图 `04-output/_r27/shots/`。
- **`audio-check` 测试竞态修复**：`STEP()` 同步推进模拟时间后补等 `<audio>` 元数据（`duration` 有限）。贴图启动耗时让原有竞态暴露（R26 起配乐层 `shared/scene-music.js` 与断言未改）；修的是测试、不是配乐。

### 任务 B（扩展到更多场景 · ✅）
- **B0 共享核心**：新增 `01-source/shared/signage-core.js`（`Atlas`：shelf packer + `newRow()` + 一次性绘制 + `upload()`；`Batch`；`rectQuad` / `wallRect` / `wallQuad` / `uvOf` / `uploadCanvas` / `LAYOUT`）与 `01-source/shared/glsl/tex.vs.glsl`、`tex.fs.glsl`（新增 `uniform float uDim`）。ASTRA 与 CIELO 都从 shared 引用、彼此不反向 import；ASTRA 旧 `src/glsl/tex.*` 删除。
- **B1 ASTRA 8 间店铺室内**：新增 `src/signage-rooms-art.js`（24 个纯 Canvas 2D 版式 + `ROOM_SIGNS` + `ROOM_PLACEMENTS`），`signage.js` 增 `paintAtlasC` / `sideRect`（用共享 `rectQuad`）；**图集 C 2048²（低画质/触屏 1024²）**，24 张全部挂在各房 a1 侧墙（离墙 0.10 m），每间 3 张：
  星图书店（本月新书榜 / 旧书回收 / 读者公约）· 环心咖啡（价目板 / 今日烘焙 / 今日单品）· 钟表铺（检定证书 / 环心钟表行老海报 / 营业时间）· 花房（花语牌 / 品种价签 / 养护须知）· 调度室（班次表 / 安全须知 / 调度告示）· 热食摊（面食菜单 / 加料·自选 / 今日例汤）· 零件铺（零件索引 / 安装说明 / 规格对照表）· 织补铺（改衣价目 / 尺寸表 / 布料标签）。
  `04-output/ASTRA.html` → **3,138.8 KB**（3,214,157 B）；**3 atlases · 136 quads · 272 tris · 3 passes / +1 draw call**；启动 `[signage] 136 quads · 272 tris · ~600–700 ms · 3 atlases 2048²`。A/B 截图 `04-output/_r27/astra-rooms/`（before/after-44..51、low-44/48、atlasC.png）。
- **B2 CIELO 露台首站**：新增 `cielo/src/signage-art.js`（5 张牌面：木架 + 象牙纸面 + 钴蓝/金/珊瑚）与 `cielo/src/signage.js`；`shaders.js` 用 shared tex shader、`main.js` 加 `P.tex` / `buildCieloSignage` / `__cielo.signage` / 3d 不透明 pass（inst 之后、whale/sky 之前，`polygonOffset(-2,-2)`，`uDim = 1 − 0.34 × night` → 昼 1.0 / 昏 0.9184 / 夜 0.66）。**露台 5 块立牌（透明抠图 1 张 2048² 图集，1 pass / 5 quads / 10 tris / +1 draw call，view 17 draw 67→68）**：露台导览牌 (7.2, 94.4)、白城王宫迎宾告示 (5.6, 109.6)、露台茶席今日茶单 (-9.75, 92.35)、写生角画中世界海报 (-5.05, 87.35)、展签《等一头鲸》(-3.45, 88.12)；均在 y=30.035 地面，离少女 6.76 m / 离画架 1.65 m / 离茶桌 3.16 m，不挡主角；世界 2,163,136 tri 未动。`04-output/CIELO.html` → **3,574.0 KB**（3,659,791 B，R26 3,536.4 KB → +38.5 KB）；`cielo-sw.js` → `cielo-v27.0-2027-01-01`。截图 `04-output/_r27/cielo/final/`（33 张：昼/昏/夜 × v17/west/palace/turn 的 before/after + day v19、`after-mobile-v17.png`、`atlas-2048.png`、`ab-*-3tod.png`、overview）。
- **新体检**：`01-source/astra/tools/signage-check.mjs` 扩到 **16 条**（3 passes / 136 quads / 272 tris / C 2048² 与 1024²）；新增 **`01-source/cielo/tools/signage-check.mjs`（38 条，CDP 9341，含 `?no=signage`、`?q=low`、`?touch=1`、`?tod=day|dusk|night` 的 uDim、+1 draw call、离主角净距、世界三角未动）**；新增 **`01-source/cielo/tools/pwa-check.mjs`（51 条，CIELO 原先没有 pwa-check；独立 dev 构建 `CIELO.pwa.dev.html`、manifest/图标/SW/离线缓存/页面干净）**。
- **最终验收（重建后串行）**：ASTRA `signage-check` **16/16** · `checkall` **17/17** · `audio-check` **41/41** · `pwa-check` **65/65** · `mobile-check` **20/20** · `ring-arcade-check` PASS · `room-lum-check` **4/4**；CIELO `checkall` **31/31** · `signage-check` **38/38** · `mobile-check` PASS · `pwa-check` **51/51**。日志在 `04-output/_r27/final/`。

## 第二十七轮 30 秒上手
~~~powershell
cd 01-source/astra
node build.mjs
node tools/signage-check.mjs      # 16/16（浏览器；3 图集 / 136 quads / 272 tris；默认验 ASTRA.html）
node tools/checkall.mjs            # 17/17（纯 node；671,362 tri / 52 观景）
node tools/audio-check.mjs         # 41/41（浏览器）
node tools/pwa-check.mjs           # 65/65（浏览器；astra-v27.0-2027-01-01）
node tools/mobile-check.mjs        # 20/20（浏览器）
cd ../cielo
node build.mjs
node tools/checkall.mjs            # 31/31（纯 node；2,163,136 tri / 84 观景）
node tools/signage-check.mjs       # 38/38（浏览器；CDP 9341；露台 1 图集 / 5 quads）
node tools/pwa-check.mjs           # 51/51（浏览器；cielo-v27.0-2027-01-01）
node tools/mobile-check.mjs        # PASS
~~~
看 ASTRA 贴图：`?noui=1&cam=78.8,-11.6,-626.06&look=109.23,-10.8,-627.57&fov=62`（主厅西廊）、`?view=39/35/32`、`?view=44..51`（8 间店铺室内）；对照加 `&no=signage`，半分辨率 `&q=low`。看 CIELO 贴图：`?noui=1&audio=0&view=17`（写生角）、`?view=14`（宫殿门前）、`?view=19`（少女与宫殿）、`?tod=day|dusk|night`；对照加 `&no=signage`。`?no=signage` 时 `window.__astra.signage` / `window.__cielo.signage === null`。

## 第二十七轮已知遗留 / 注意
1. **未做的可选项**：ASTRA 主厅门洞「环心站 / THE RING CONCOURSE」铭牌、后街尽头大墙壁画、14 幅高墙店幡远景偏暗与 128×576 分辨率有限、海报上缘黄铜竖杆顶端穿帮——均留给下一轮（A 图集右列 x≈1576..2040 / y 0..1350 仍有约 460×1350 空区可放铭牌）。
2. **CIELO 大道长街未做**：`city.js` 的 `buildBoulevard/blockFill` 立面是 rng 生成、没有稳定锚点，且临街立面被行道树/玻璃宫/大教堂遮挡；下轮先量固定立面再贴 1–2 处门面。本轮只铺露台 + 王宫前庭 1 块。
3. **CIELO 立牌是单面 quad**：背面是镜像文字（现摆放背面都朝栏杆/花坛/宫墙，主视点正面）；不投影、无碰撞；若以后要双面或碰撞需在 `cielo/src` 另做。
4. **显存/启动**：ASTRA 3×2048²（桌面 ≈66 MB；触屏/低画质 3×1024² ≈16.5 MB，+1 draw call）+ CIELO 1×2048²（≈22 MB；低画质 1024² ≈5.5 MB）；启动绘制 ASTRA 图集 C 后 buildMs ≈ 376–742 ms（6 次实测波动）、CIELO 露台 274–329 ms（移动 1024² 57 ms）。运行时切画质不重建图集（与 R26 一致）。
5. **CIELO 的 clean-page 判定**：`signage-check` 忽略 R26 就存在的 4 条启动 warning（3 条 `big static lantern` + 1 条 `big billboard in whale-glow`）和脚本自身 `getImageData` 触发的 Chrome readback 提示；没有 signage 相关 warning/异常。
6. **字体/小字**：两世界都依赖系统 CJK 字体（本机 Noto/雅黑/宋体已验证，其他平台字宽可能略变）；ASTRA 店铺小字（英文副标/页脚/印章）在 1600×900 下约 9–13px 属装饰级，主标题/菜名/价格/正文 16–30px 可读；规格对照表偏密但可读。
7. **`audio-check`** 的 `STEP()` 现会等音频元数据（最多 4 s/步）；无头 Chrome 下若解码异常可能变慢。
8. **CIELO 仍没有 `audio-check`**（只有 `checkall` 31 / `signage-check` 38 / `pwa-check` 51 / `mobile-check`）；`signage-check` / `pwa-check` 都是浏览器体检，不塞进纯 node `checkall`。

---

（以下为第二十六轮及更早交接，保留供查阅）

# 交接 · 两个世界（2026-12-02 深夜 / 跨零点，第二十六轮：真实音源场景配乐——程序化环境音全部停用）

> **2026-12-02 · 第二十六轮**：用户原话「**实际试听了，制作的好听。实际应用上去吧，提交推送。天空鲸城原来的代码背景音也去掉吧**」
> （前半段用户原话：「**能否用 dsh-any-audio 这个插件，制作一些背景音，作为游览时候不同场景的背景音呢？**」，
> 听完试听页后又补了「**星鲸环的环境音太难听了，去掉。就用制作的背景音。**」）。

## 第二十六轮现状（先读这段）

- **6 段场景配乐**（`01-source/scene-audio/`，dsh-any-audio 的 `anyaudio_music` 用 GeneralUser GS SoundFont 按音符渲染）：
  ASTRA 星海 / 穹顶中庭 / 丝绒茶厅；CIELO 露台初见 / 云上鲸背 / 玻璃宫穹。每段 42 s 渲染 → 尾部 2.5 s 等功率折回头部
  → **39.5 s 无缝循环**；六段统一 −18.5 dBFS RMS、峰值 ≤ −1.5。谱子 6 个 JSON（426 音符），改完 `make-scores.mjs` + `make-loops.mjs` 可重做。
- **共享播放层 `01-source/shared/scene-music.js`**：两个 `<audio>` 交替、3 s 等功率交叉淡化（换场景与循环接缝共用）；
  用 `<audio>` 而非 `decodeAudioData`（省 ~30 MB 解码内存）；静音沿用 `astra.audio.v1`；`?audio=0` 强制静音。
- **ASTRA**：分区判定从旧引擎抽成 `src/scene-zone.js`（纯函数，与旧实现 **652 点逐点等价**）；`main.js` 去掉 `SoundDirector`，
  按分区选 3 段曲子（太空/环带/港口/脊柱 → 星海；穹顶/廊桥/站厅/其余房间 → 穹顶；丝绒茶厅 → 茶厅）；`?musicdebug=1` 左上角调试。
- **CIELO**：去掉 `Ambience`，位置规则选 3 段（露台优先 → 玻璃宫 → y>260 高空）；`cielo-sw.js` → `cielo-v26.0-2026-12-02`。
- **内联进单文件**：`ASTRA.html` 612 KB → **3,074.0 KB**（3,147,739 B）、`CIELO.html` 1,061.4 KB → **3,536.4 KB**（3,621,306 B），
  仍然零外部请求；构建默认内联（`--no-music` 调试用）。`astra-sw.js` → `astra-v26.0-2026-12-02`。
- **旧代码退役**：两边 `src/audio.js` 保留源码供对照、**不再打包**（成品里搜不到 `SoundDirector`/`spaceVerb`）；`tools/audio-render.mjs` 删除。
- **`audio-check` 重写（41 条）**：52 观景点分区→选曲合同 / 24 分区映射 / 652 点等价 / 环带两厅·隧道·rim 老合同 /
  成品静态（3 段内联、无旧引擎痕迹、体积预算）/ headless 真实播放（开场选曲、换曲、淡化中间态、循环接缝、静音记忆、`?audio=0`、HUD 入口）。
- **验收（真跑、串行）**：ASTRA `checkall` 17/17、`audio-check` **41/41**、`pwa-check` **65/65**（v26）、`room-lum-check` 4/4、`mobile-check` **20/20**；
  CIELO `checkall` **31/31**、`mobile-check` PASS。世界几何零改动（671,362 tri / 52 观景、2,163,136 tri / 84 观景不变）。

## 第二十六轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs && node tools/audio-check.mjs      # 41 条（分区→选曲 + 真实播放）
cd ../cielo && node build.mjs && node tools/checkall.mjs   # 31/31
~~~
试听：`04-output/_r26/scene-audio/index.html`；进世界按 `M` 开关声音，`?musicdebug=1` 看当前曲子。

## 第二十六轮已知遗留 / 注意

1. **曲子不够**：ASTRA 24 个分区只有 3 段曲子可归类（水月宫/星语阁/环带内街/8 间店铺共用「穹顶」）；CIELO 全城 3 段。要「一区一曲」得补谱（`make-scores.mjs` 加段 → 重渲 → 重建）。
2. **体积/首屏**：单文件 3.0–3.5 MB，swiftshader 下首帧 ~20 s、真实 GPU headless 7.85 s；`room-lum-check` 的探针等待因此从 15 s 提到 **40 s**（改的是页面加载时间，不是亮度）。
3. **CIELO 没有独立声音体检**：只有构建 + 手工 CDP 实测；照 ASTRA 的 `audio-check` 补一份是下一步。
4. **CIELO 选曲是坐标规则**：露台优先（y<60 且离露台中心 <26 m）→ 玻璃宫（到 (104,19) <130 m）→ y>260 高空 → 其余露台曲；玻璃宫与城中切换是硬边界。
5. **交叉淡化边界**：`scene-music.js` 在「旧淡化未走完又换 cue」（<3 s 内连换两景）时 gains 不互补、有短暂音量下凹；正常 3 s 稳定后换景是等功率的。
6. **PWA**：两个 SW 都会缓存 3 MB+ 的 HTML，真机装主屏首次下载要验；`pwa-check` 65/65 只覆盖 ASTRA。
7. **构建默认内联**：`node build.mjs` 不带参数就内联配乐；只想验几何时用 `--no-music`（产物 ~1.0 MB，无音频数据）。
8. **CIELO 的 `?audio=0`** 是本轮新加的（和 ASTRA 对齐），`?musicdebug=1` 也是。

---

# 交接 · 星鲸环「ASTRA」（2026-12-02 晚，第二十五轮：环带内街的 8 间可进入店铺）

> **2026-12-02 · 第二十五轮**：用户原话「**把环形可以进入的房间增加更多**」。
> 做法：在两条后街**朝 hub 的内墙**（r=574）上各开 4 道真门洞，门后各建 4 间可进入的街边小店——
> **两座厅共 8 间新房间**（星图书店 / 环心咖啡 / 钟表铺 / 花房 / 调度室 / 热食摊 / 零件铺 / 织补铺）。
> 环带内部从"两座大厅 + 两条后街"变成"两座大厅 + 两条后街 + 8 间店铺"。

## 第二十五轮现状（先读这段）

- **新契约 `ARCADE`**（`src/ring-interior-plan.js`）：后街内墙开 4 道 4.0 × 6.4 m 门洞（下沿 = 街面 −19.2，没有门槛），
  门后房间 **环向 ≈11.8 m × 径向 11.5 m（562.5..574）× 净高 8.4 m（−19.2..−10.8）**；
  每座厅 4 间，u = 0.2 / 0.4 / 0.6 / 0.8（正好开在原有 5 个店铺立面之间）。
  房间尺寸/门洞/机位全部从 `RP().ARCADE` 读，`ring-interior` / `ring-arcade` / `layout` / `audio` / 体检共读。
- **开真门洞（`ring-interior.js` 的 buildBackStreet）**：内墙、墙裙按洞分段建，洞上方补门楣 + 檐口；
  街面加黄铜门套 / 铜门槛 / 发光招牌 / 雨棚。外墙（r=636）没动。三角 39,966 → **40,054（+88）**。
- **新模块 `src/ring-arcade.js`（18,956 tri）**：8 间店铺的房间本体——地面（按主题换石板/木地板）、天花（梁 + 4 块暖光板）、
  两侧墙 + 竖向护墙板线脚、门内侧墙（带黄铜门套与橱窗）、背墙凹龛 + 黄铜框 + 每间 1 盏点光 / 2 枚静态光斑；
  8 套不同陈设：书架与星图古卷 / 吧台咖啡机与圆桌 / 挂钟与工作台 / 三层花架与大花瓮 / 星图大屏与调度台 /
  菜单牌与两口大锅 / 工具板与零件架 / 试衣镜与布卷架。
- **观景点 44 → 52**（只追加）：44 星图书店 / 45 环心咖啡 / 46 钟表铺 / 47 花房 / 48 调度室 / 49 热食摊 / 50 零件铺 / 51 织补铺；
  `layout` / `astra-check` / `views.mjs` / `audio-check` 同步。
- **声音**：8 间店铺各一个新分区（`shopBook` … `shopTailor`，总计 **24 个分区**）——书架翻页声、咖啡杯碟、钟摆滴答、
  花房鸟鸣水滴、调度室钟/金属、热食摊碗碟与水、零件铺金属、织补铺纸页/钟。`audioBoxes()` 每个盒子加 `kind`
  （hall/back/look/room），R24 的观景台 `rim` 判定改成认 `kind === 'look'`（否则店铺盒子也会被当成观景台）。
- **新体检 `tools/ring-arcade-check.mjs`（第 17 项）**：契约尺寸 / 三角预算 10k..60k / 包络（r 562.2..574.2、y −19.3..−10.2）/
  材质 / 每间正好 1 盏点光 / 确定性 / **合并汤 = stationRing + ringInterior + ringArcade：8 间 × 3 条穿门射线 0 命中 +
  门楣上方与门旁对照射线命中实墙 + 8 间 × 2 条内部射线 0 命中 + 后街中线仍可直穿**。
- **数字**：`ASTRA.html` 611.9 KB（**626,630 B**）/ gzip **202,847**；世界静态 **671,362 tri**（ringArcade 18,956 / ringInterior 40,054）；
  观景 **52**；模块 17 项体检；PWA **v24**。
- **验收（全部真跑、串行）**：`checkall` **17/17**、`ring-arcade-check` PASS、`ring-interior-check` PASS、
  `interior-clearance` **24/24**、`audio-check` **41/41**（24 分区）、`pwa-check` **65/65**（v24）、
  `room-lum-check` **4/4**、`mobile-check` **20/20**、`audio-render --check` **100/100**。没有改 CIELO / CELESTIA / 共享引擎。

## 第二十五轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs && node tools/checkall.mjs        # 17/17（671,362 tri / 52 观景 / 611.9 KB）
node tools/ring-arcade-check.mjs                 # 单跑：8 间店铺 · 门洞真开口 · 空腔 0 命中
node tools/audio-check.mjs                       # 41 条（24 分区，含 8 间店铺）
node tools/pwa-check.mjs                         # 65 条（VERSION astra-v24.0-2026-12-02）
~~~

看新东西：`?view=44`…`?view=51` 八间店铺；从 `?view=39/40`（后街）能直接看到内墙上新开的 4 道店门 + 招牌 + 雨棚。
只建新几何：`?only=ringInterior,ringArcade&view=44`。

## 第二十五轮已知遗留 / 注意

1. **门洞是"墙面开口"，不是厚墙隧道**：后街内墙是一张面（零厚度），门洞两侧的"洞壁"由房间侧墙（`ring-arcade`）承担；
   门内侧墙退后 0.10 m 做黄铜贴脸。以后若把后街墙改成有厚度的墙，门洞内套要跟着改（`ring-interior.js` 的分段逻辑）。
2. **每间店铺只有 1 盏点光**（模块预算 8 盏用满）：亮度靠发光顶板 / 橱窗 / 灯罩，不要随口加灯——超过 8 会红
   `ring-arcade-check` 的灯数断言；确实要加就把别处的灯换成纯发光体。
3. **房间不进 shadow map 覆盖范围**（环带内部在阴影相机外），靠 key light 直照会偏亮——所以墙/地板的 albedo
   压得比环站大厅暗一档（`CL.wall` 是中灰）。改材质前先看 `?view=44` 的墙是否还压得住。
4. **8 间店铺的声景是"房间声"，不是"房间+街道混音"**：进门声区切换有 0.35 s 防抖，站在门槛上会模糊；
   这是 `_pickZone` 的既有行为，不是 bug。
5. 店铺静帧在 `04-output/_r25/rooms/`（gitignore，不入库）；要出图集照 R8/R24 的流程钉 JSON 清单。

---

# 交接 · 星鲸环「ASTRA」（2026-12-02 凌晨，第二十四轮：环境音复听包 + 环心观景台换空间）

> **2026-12-02 · 第二十四轮**：交接单里给的下一步优先级第一位就是「**声音人耳复听**（唯一没做的人耳环节，只调 audio.js）」。
> 这一轮**没有加几何**：把声音从"只能仪器验收"推进到**能被人耳复听**（离线渲染 22 段 WAV + 试听页），
> 补上第十九轮留下的「A2 只防波形、不防比例」的断言缺口，再给环心观景台加一档「从厅里走到环心边」的换空间混响。

## 第二十四轮现状（先读这段）

- **新工具 `tools/audio-render.mjs`**：把环境音的**真实合成图**离线渲染成 WAV——
  页面里把 `window.AudioContext` 临时换成 `OfflineAudioContext`，`audio.js` 照常 `start()/update()`，
  再 `startRendering()` 拿 PCM，在页面里编码成 16-bit WAV 用 fetch POST 回本进程（避免几 MB base64 走 CDP）。
  - 覆盖 **16 个分区 + 环心观景台 / 夹层回廊 / 内街市集 / 后街灯廊 / 环心穹顶 5 个额外地点 = 22 段**，
    每段 30 s / 48 kHz 单声道；前 5 s（4 s 淡入 + 分区滑音）不参与测量。
  - 产物 `04-output/_r24/audio/`（gitignore）：22 个 WAV + `index.html` 试听页（按分区分组、内嵌实测指标）+ `manifest.json`；
    A/B 参照在 `04-output/_r24/audio-before/`（改动前渲染的 42/43 两段）；
    频谱对照图在 `04-output/_r24/audio-spectrum.png`（22 段 × log 频轴：深空族是底部实带 / 八间房是音高细线 / 内街是更低更厚的带）。
  - 渲染前把 `_shotAt` 拉满**关掉偶发点声**：离线 ctx 在 `startRendering()` 前 `currentTime` 恒为 0，
    点声会被全堆到 0 s。这里量的是**底噪层**（sub/drone/air/hum/pad/tex + 两条卷积混响 + 限幅），正是"像不像发动机"要看的东西。
  - `--analyze-only` 只重测磁盘 WAV（改分析算法不用重渲染）；`--views=42,43` 只渲指定机位；`--check` 跑比例断言。
- **补"比例"断言**（第十九轮的缺口：A2 只钉住低频波形/Q，没人量过占比）：
  - 离线：`node tools/audio-render.mjs --check` → **100 PASS / 0 FAIL**
    （深空/结构族 20–120 Hz ≥85% 且质心 ≤110 Hz；室内族 20–120 Hz ≤45%、质心 ≥110 Hz、包络快起伏 ≤22%；
    每段不削波、RMS 在 −40..−18 dBFS）；
  - 实时：`audio-check` **36 → 41 条**（+ 环心观景台 rim 权重、+ 观景台/中庭的长短混响切换 4 条）。
  - **实测结论**：`ringHall` 20–120 Hz **4.7%**、质心 244 Hz——和八间房（4.5–8.7%、203–347 Hz）同一个家族；
    `ringStreet` 31–42%、质心 148–159 Hz，是它**本来就低沉的 F 和弦**（F2 87 Hz + hum 49/98）＋ 260 Hz 宽噪声带，
    但包络快起伏 10–11% 与八间房同族 —— **没有回到 R19 的"发动机"形态**（那次的根因是打拍 + 奇次谐波 + 窄带噪声，A2 仍守着）。
- **环心观景台换空间（只动 `audio.js`）**：新增 `rim` 权重——从 `audioBoxes()` 的观景台盒子算
  （`rIn 553 < 厅内墙 562.5`，阈值读契约 `RP().HALL.rIn`，不写死坐标），站上阳台 = 1、厅内/后街 = 0。
  `_applyGains` 用它把 6.5 s 长混响 spaceWet **+0.30**、2.1 s 短混响 roomWet **×0.55**、air 漏 **0.018**：
  总湿 ≈3.7 → 3.8（不会突然变响），只换尾巴。`stats().wet` 暴露 space/room 两个湿量给体检用。
- **数字**：`ASTRA.html` 600,294 → **600,650 B（586.6 KB）/ gzip 195,109**；世界静态 **652,318 tri**、观景 **44**、
  PWA 仍 v23（这轮没有几何/PWA 改动）。
- **验收（全部真跑、串行）**：`checkall` **16/16**、`ring-interior-check` PASS、`interior-clearance` **24/24**、
  `audio-check` **41/41**、`pwa-check` **65/65**、`room-lum-check` **4/4**、`mobile-check` **20/20**、
  `audio-render --check` **100/100**。没有改 CIELO / CELESTIA / 共享引擎。

## 第二十四轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs && node tools/checkall.mjs       # 16/16（586.6 KB / 652,318 tri / 44 观景）
node tools/audio-check.mjs                      # 41 条（A2 配方 + B 实时分区/混响切换/电平）
node tools/audio-render.mjs --analyze-only      # 只重测已有的 22 段 WAV（秒回，不启 Chrome）
node tools/audio-render.mjs                     # 重渲染 22 段（约 6 分钟，每段一次 headless Chrome）
node tools/audio-render.mjs --check             # 比例断言 100/100（读磁盘 WAV，不启 Chrome）
~~~

听：打开 `04-output/_r24/audio/index.html`（双击即可，逐条试听 22 段）。
A/B：`04-output/_r24/audio-before/` 里是改动前的 42（环心观景台）/43（环心穹顶）。

## 第二十四轮已知遗留 / 注意

1. **复听包是给人耳的**：比例断言只能证明"没有发动机形态"，证明不了"好听"。用户听完若要调，
   只动 `audio.js`（`ROOM_SOUND.ringStreet` 的 tex/padCut/chord 或 `L` 表），**别动视觉**；
   改完必须重渲染再 `--check`，并串行重跑 `audio-check`。
2. **ringStreet 是最暗的一条**（低频占比 31–42%、质心 148–159 Hz）。数据上它是"低和弦"不是"机械噪声"，
   但听感可能偏闷；若要提亮，最安全的做法是 `tex` 中心 260 → 420 Hz、Q 保持 1.0（宽噪声不会变回窄带机械味）。
3. **离线渲染没有偶发点声**（钟 / 鲸鸣 / 金属响）：它们按 `ctx.currentTime` 排期，离线渲染前 currentTime 不前进。
   要连点声一起听只能用实时录制（MediaRecorder），目前没做，也不必要（audio-check 有实时用例）。
4. **`rim` 目前只对应上夹层那一层观景口**：下层看台（y=−9）还没开（见 STATUS §3）；以后加第二个 `LOOK` 时，
   `audioBoxes()` 会多一个观景台盒，rim 自动跟上（判定仍是 `rIn < RP().HALL.rIn`）。
5. 试听页 / WAV 都在 `_r24/`（gitignore，不入库）；要长期归档就把 `manifest.json`（几十 KB）复制进 `03-notes/`。

---

# 交接 · 星鲸环「ASTRA」（2026-12-01 深夜，第二十三轮：环心观景台——站上环带内沿正对穹顶）

> **2026-12-01 · 第二十三轮**：用户「**继续做吧**」「**做好之后提交推送代码**」（承接第二十一/二十二轮的环带内部）。
> 仍沿用 `src/ring-interior-plan.js` 契约，这轮加 `LOOK`（环心观景口）。一句话：**前两轮的"窗"都是发光板，
> 这轮把上夹层的内墙打穿，跨过内拱廊，站到环带内沿上——正对 41 根辐条汇聚的穹顶和脊柱。**

## 第二十三轮现状（先读这段）

- **环心观景台（每座厅一个）**：上夹层（y=+4）的内墙开 **22 m × 13.2 m** 的洞（y 4..17.2），穿过
  **2 m 墙厚 + 内拱廊背墙（I_CAV=560.5）**，阳台从厅内墙（562.5）伸到**内拱廊口（554）**：
  - 阳台板（板厚 0.55）+ 黄铜栏杆（观景口角度范围不装，从夹层走道直接走进阳台）；
  - 2 m 墙厚的内壁 + 厅侧黄铜贴脸 + 门楣发光牌；2 台黄铜望远镜（镜筒朝 hub）+ 2 长椅 + 2 花池 + 顶部暖光带。
  - **station-ring 第二类白名单口**：内拱廊背墙（I_CAV 面）在观景角度范围内按洞口 y 段拆成上下两块；
    洞边缘角插进 `ANG`（边界精确）；同范围的内拱廊窗不画也不记数（窗口账目仍自洽 4,504 / 3,994 亮）。
    **外表面 r=646 的水密性完全不动**（station-ring-check 的穿港/水密射线仍全绿）。
- **观景 42 → 44**（只追加）：42 环心观景台（主厅侧，看穹顶/辐条/脊柱）/ 43 环心穹顶（内街侧，仰视穹顶）。
  这两个机位现在是全 ASTRA 最好的两个画面（阳台栏杆 + 穹顶 + 环带内侧）。
- **声音**：`audioBoxes()` 给阳台加盒子（沿用所属厅分区），`audio-check` EXPECT 补 42/43。
- **体检加固（第 16 项内）**：
  - `rMin` 规则改为「≥553.4，且**低于 560.4 的顶点只允许出现在观景口角度/y 范围内**」（实测 3,528 个、越界 0）；
  - 「两厅 × 3 条穿观景口射线 0 命中」+「观景口上方/角度外对照射线命中实墙」+「阳台板命中」。
- **已发布（2026-12-01 22:50 核对）**：`git push` 后 Pages `status = built`（build commit `be08272` = HEAD）；
  线上 <https://lb290.github.io/code-animation/04-output/ASTRA.html> **Content-Length 600,294 B = 本地成品**。
- **数字**：`ASTRA.html` 596,707 → **600,294 B（586.2 KB）/ gzip 195,317**；世界静态 650,522 → **652,318 tri**
  （ringInterior 39,126 → **39,966**；stationRing 129,400 → **130,356**：多出来的 ANG 边 + 4 扇内拱廊窗让位）；
  观景点 **44**；模块 8 点光 / 18 billboard / 460 浮尘。
- **验收（全部真跑、串行）**：`checkall` **16/16**、`interior-clearance-check` **24/24**、
  `audio-check` **36/36**、`pwa-check` **65/65**（VERSION `astra-v23.0-2026-12-01`）、
  `room-lum-check` **4/4**、`mobile-check` **20/20**；44 张静帧重拍。没有改 CIELO / CELESTIA / 共享引擎。

## 第二十三轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                          # → 04-output/ASTRA.html（586.2 KB / 652,318 tri / 44 观景）
node tools/checkall.mjs                 # 16 项（ring-interior-check 现在含穿观景口射线 + 阳台 + 顶点范围契约）
node tools/ring-interior-check.mjs      # 单跑：40k tri · 2 厅 + 2 后街 + 2 观景台 · deterministic
~~~

看新东西：`?view=42`（环心观景台）/ `?view=43`（环心穹顶）；从主厅中庭 `?view=32` 也能看到
上夹层内墙上的观景口。只建新几何：`?only=stationRing,ringInterior&view=42`。

## 第二十三轮已知遗留 / 注意

1. **观景台"在环带里"是有意的**：阳台伸进内拱廊（r 554..562.5），所以模块 `rMin` 现在是 554；
   体检用"顶点范围契约"（只有观景口角度/y 内的顶点可以 < 560.4）来守住"不碰别处"。
2. **内拱廊背墙现在是第二类白名单口**：以后要在环带内侧再开任何口，必须把角度/y 范围写进
   `ring-interior-plan.js` 的 `LOOK`（或在它旁边加新表），并同时更新 `ring-interior-check` 的顶点范围断言——
   **不要**在 station-ring 里写死角度。
3. **观景口只有上夹层一层**：下层看台（y=−9）没开口。想再加就加第二个 `LOOK`（y −19.2..−6 之类），
   注意别切到内拱廊地板/天花。
4. **后街 + 观景台都用同一个分区声**（ringHall/ringStreet）：阳台盒只比厅盒向内多 8.5 m，
   在阳台上听到的还是厅里的声音——合理，但"站在环心边"可以更有空间感（下一轮可加长混响）。
5. 静帧在 `04-output/_r21/`（gitignore，不入库）；要出图集照 CIELO 的 `final-stills` 流程钉 JSON 清单。

---

# 交接 · 星鲸环「ASTRA」（2026-12-01 晚，第二十二轮：星门变真通道 + 两条后街 + 室内浮尘）

> **2026-12-01 · 第二十二轮**：用户原话「**你看还有什么要改进，新制作的功能，继续做吧**」（承接第二十一轮的环带内部）。
> 没有新施工合同：尺寸仍只从 `src/ring-interior-plan.js` 读，这轮往契约里加 `BACK`（后街截面 + 星门洞）与 3 个机位。
> 一句话：**第二十一轮那两座厅尽头的「星门」原来是假门（发光板 + 实墙），这轮把它打穿，门后接一条后街**。

## 第二十二轮现状（先读这段）

- **星门 → 真通道**：远端墙从「整面墙 + 假星门」改成「带 **18 m × 18.6 m** 洞的墙」——4 块 quad + 门洞内壁 +
  黄铜贴脸 + 拱心石 + 门槛；钟盘移到门楣上方实墙；原来星门里的星尘挪到后街尽头的星图龛。
  `ring-interior-check` 新增：两厅 × 3 条**穿星门射线 0 命中** + 星门上方/旁对照射线命中实墙。
- **两条后街**（`buildBackStreet`，模块 +7,444 tri）：每座厅后面接一条 **78.5 m 长**、截面更小的内街
  （**r 574..636、地面 −19.2 / 天花 +6.4 → 净高 25.6 m**）：
  - 深色钢板地面 + 5 枚黄铜圆章 + 中央黄铜导流线；
  - 深色天花 + 径向主梁 + 两条环梁 + 中央暖光带；
  - 两侧各 5 间店铺立面（凹龛 + 发光橱窗 + 招牌 + 雨棚）+ 墙裙/檐口；
  - 中央水池（黄铜盆 + 发光水面 + 三层喷柱）、长椅 4 / 花池 4 / 灯柱 6 / 吊灯 5；
  - 摊位 3 / 货箱 5 / 吊招牌 3（让后街不空）；
  - 尽头 **16.8 × 12.4 m 星图龛**：黄铜边框 + 64 颗星点 + 罗盘环 + 龛前长椅。
- **室内浮尘**：`ctx.bbDyn` 新增 `ringDust`（**460 点**，两厅 + 两后街，additive、缓慢漂移、种子确定）——
  和太空光尘同一套系统，只是限制在室内；体检断言数量 460 ∈ [200,900]、位置/颜色全有限。
- **观景点 39 → 42**（只追加）：39 后街入口 / 40 后街长街（主厅侧）/ 41 后街灯廊（内街侧）。
- **声音**：`audioBoxes()` 让每座厅 + 它的后街各一个盒子（后街沿用所属厅的 key，同一套房间声）；
  `audio-check` EXPECT 补 39..41；点光重新分配为「每厅 3 + 每后街 1 = 8」（模块上限 8）。
- **已发布（2026-12-01 21:46 核对）**：`git push` 后 Pages `status = built`（build commit `850acf0` = HEAD）；
  线上 <https://lb290.github.io/code-animation/04-output/ASTRA.html> **Content-Length 596,707 B = 本地成品**。
- **数字**：`ASTRA.html` 588,975 → **596,707 B（582.7 KB）/ gzip 193,946**；世界静态 643,078 → **650,522 tri**
  （ringInterior 31,682 → **39,126 tri**，+7,444 全是后街与星门）；观景点 **42**；模块 8 点光 / 18 billboard / 460 浮尘。
- **验收（全部真跑、串行）**：`checkall` **16/16**、`interior-clearance-check` **24/24**、
  `audio-check` **36/36**、`pwa-check` **65/65**（VERSION `astra-v22.0-2026-12-01`）、
  `room-lum-check` **4/4**、`mobile-check` **20/20**；42 张静帧重拍（后街 39/40/41 逐张读图核对）。
  没有改 CIELO / CELESTIA / 共享引擎。

## 第二十二轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                          # → 04-output/ASTRA.html（582.7 KB / 650,522 tri / 42 观景）
node tools/checkall.mjs                 # 16 项（ring-interior-check 现在含星门/后街射线 + 浮尘断言）
node tools/ring-interior-check.mjs      # 单跑：39.1k tri · 2 厅 + 2 后街 · 门洞/星门真开口 · 460 浮尘
~~~

看新东西：`?view=39`（后街入口）`?view=40`（后街长街）`?view=41`（后街灯廊）；
从主厅中庭 `?view=32` 往远端看，星门已经是能飞过去的洞。只建新几何：`?only=stationRing,ringInterior&view=39`。

## 第二十二轮已知遗留 / 注意

1. **后街只有 7.5°（≈78.5 m）**：尽头是星图龛（实墙），再往前是空管腔。要更长就把 `BACK.spanRad` 加大，
   或沿环向接更多扇区——注意风和点光预算（模块点光上限 8，现在正好用满）。
2. **星门洞是矩形**：门楣那道半圆拱只是"假拱"贴脸（在洞口外沿），不是真拱形洞口；要做真拱洞得在
   远端墙和门洞内壁上按半圆分段，别忘记把后街近端墙一起改。
3. **浮尘只在室内**：它不参与几何/阴影，纯 additive 视觉；`Billboards` 预分配 3000，460 点开销可忽略。
4. **后街仍偏"空"**：中央地带除了水池就是地面。下一步优先加"人的痕迹"（咖啡座 / 报刊架 / 告示牌 / 行李车），
   不要再加结构；美术上后街地面压得比主厅暗一档是故意的。
5. 静帧在 `04-output/_r21/`（gitignore，不入库）；要出图集照 CIELO 的 `final-stills` 流程钉 JSON 清单。

---

# 交接 · 星鲸环「ASTRA」（2026-12-01 凌晨，第二十一轮：环带「环形空间内部」变成可飞入的两座站厅）

> **2026-12-01 · 第二十一轮**：用户原话「**把环带「环形空间内部」做成可飞入、可看的装饰**」，并先做任务 A
> （重拍 31 张终版静帧 / 吊索让开走道中线 / 门楣名牌加支撑）。
> 环带从第十五轮起一直是**空心管**：外表面 r=646、内表面 r≈554..560.5、上下 y=±37，管内 r≈562..643 一块几何都没有
> （外舷窗是盲窗），唯一真开口是 270° 对接港那条 92 m 隧道。这轮在隧道两侧切面各开一道 12×10 m 真门洞，
> 进去是两座 117.8×80×45 m 的站厅。合同：[03-notes/astra-round21-ring-interior-brief.md](03-notes/astra-round21-ring-interior-brief.md)。

## 第二十一轮现状（先读这段）

- **新增两座可飞入站厅**（`src/ring-interior.js`，31,682 tri）：
  - `ringHall` **环带主厅**（A1 侧，A1 → A1+11.25°）：大理石地面 + 中央地毯、两排 9 根黄铜柱、两层夹层看台
    （y=−9 / +4，各 5 m 深）+ 两段直跑楼梯、朝 hub 的整排发光拱窗（带窗棂）、朝外与外舷窗 0.75° 网格对齐的
    「真窗」+ 14 间店铺立面、5 盏吊灯、8 张长椅、6 个花池、4 个服务亭、6 面横幅、远端 18×22 m「星门」
    （黄铜拱环 + 星尘点 + 门底青色光带 + 钟盘）。
  - `ringStreet` **环带内街**（A0 侧，A0−11.25° → A0）：同骨架的货运内街——深色钢板月台 + 危险色导流线、
    8 组集装箱、2 台龙门吊（横梁/小车/吊索/吊钩）、5 个市集摊位、6 处货盘、4 面悬挂货牌。
- **两道真门洞**：`station-ring.js` 对接港隧道两块切面墙（A0/A1）从一整块 quad 改成「带 12×10 m 洞的墙」，
  洞尺寸从 `ring-interior-plan.js` 读；门洞下沿 = 隧道装卸月台顶面 = 厅地面 **y=−19.2**（没有悬空门槛，
  从月台能直接走/飞进去）。station-ring 三角 129,388 → **129,400**（+12）。
- **契约 `src/ring-interior-plan.js`**：唯一尺寸真值——厅内墙 562.5（> 内拱廊背墙 560.5）、外墙 642.4
  （< 外舷窗凹龛背板 643.4）、地面 −19.2 / 天花 25.8（净高 45 m）、环向跨度 11.25°（r=600 处 117.8 m）、
  门洞 r 586..598 × y −19.2..−9.2、8 个观景机位、厅盒判定（station-ring / ring-interior / layout / audio / 体检共读）。
- **新体检第 16 项 `tools/ring-interior-check.mjs`**：三角预算（20k..150k）/ 包络（r 560.4..643.4、|y|≤36）/
  无死黑·坏法线 / 点光 ≤8 / 静态 billboard ≤24 / 确定性 / 门洞与月台同高 / **合并汤（stationRing + ringInterior）**：
  两厅 × 3 条穿门射线 0 命中 + 门洞上·旁对照射线命中实墙 + 对接港 5 条穿港射线仍 0 命中 / 厅内 6 条空腔射线 0 命中。
- **观景点 31 → 39**（只追加）：31 环厅入口 / 32 主厅中庭 / 33 夹层回廊 / 34 内窗阳台 / 35 环厅全景 /
  36 内街入口 / 37 货运月台 / 38 内街市集。同步 `astra-check`（39）、`views.mjs` 默认列表、`audio-check` EXPECT。
- **声音**：新增 `ringHall`（warm pad，padCut 1150）/ `ringStreet`（低频货运噪声，padCut 700）两个分区，
  按厅盒 SDF 权重切区（门外隧道仍是 ring）；低频层一行没动，A2 配方断言仍绿。`audio-check` 34 → **36 条**。
- **PWA**：VERSION → `astra-v21.0-2026-12-01`（`pwa-check` 三处前缀同步）。
- **任务 A**（子代理 fixer）：A2 画廊 7 根主索从走道中线 z=0.6 → 桥内沿 **z −8.30 / −6.6 成对**
  （外索收细到 Ø0.52 让开桥栏），长廊 7 组双索 −3.3/+5.1 → **−8.40 / −6.6**，索脚铸件/环带侧锚固/横撑/斜撑跟着挪；
  A3 两处门楣名牌（12×2.3 / 10.4×2.1）从牌匾上沿加 **2 根黄铜吊杆到檐底**（17.45→18.60）+ 2 根斜撑回墙面
  （z ≤ 7.90），不再悬空。三角：画廊 6,766→**6,818**、长廊 10,292→**10,484**。
- **数字**：`ASTRA.html` 563,042 → **588,975 B（575.2 KB）/ gzip 191,596**；世界静态 611,140 → **643,078 tri /
  1,782,608 verts**（+31,938 = ringInterior 31,682 + A2/A3 244 + 门洞 12）；观景点 **39**；体检 **15 → 16 项**。
- **已发布（2026-12-01 00:57 核对）**：`git push` 后 Pages `status = built`（build commit = HEAD `8d349c0`）；
  线上 <https://lb290.github.io/code-animation/04-output/ASTRA.html> **Content-Length 588,975 B = 本地成品**
  （世界静态 643,078 tri / gzip 191,596 B）。
- **验收（全部真跑、串行）**：`checkall` **16/16**、`interior-clearance-check` **24/24**、
  `audio-check` **36/36**、`pwa-check` **65/65**、`room-lum-check` **4/4**、`mobile-check` **20/20**；
  `views.mjs` 出 **39 张终版静帧**（`04-output/_r21/astra-v00..v38.png`，逐张读图核对：环带内部无穿插、
  旧机位 0..30 零回归）。**没有改 CIELO / CELESTIA / 共享引擎**。

## 第二十一轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                          # → 04-output/ASTRA.html（588,975 B / 643,078 tri / 39 观景）
node tools/checkall.mjs                 # 16 项；新增的是 ring-interior-check（门洞射线 + 空腔射线）
node tools/ring-interior-check.mjs      # 单跑：31.7k tri · 2 座厅 · 门洞真开口 · 空腔 0 命中 · deterministic
node tools/interior-clearance-check.mjs # 24 PASS（A2 吊索 / A3 名牌动过之后必跑）
~~~

想直接看新东西：`?view=31`（环厅入口）`?view=32`（主厅中庭）`?view=36`（内街入口）；
只建新几何调试：`?only=stationRing,ringInterior&view=31`。
想复核"门洞是不是真的"：`node tools/ring-interior-check.mjs` 的 [7] 段（合并汤射线）。

## 第二十一轮已知遗留 / 注意

1. **P3「舷窗变真窗」只做了一半**：外墙两排窗是**贴面发光玻璃**（与外舷窗 0.75° 网格对齐），没有在
   r=646 的外表面打洞——因为 `station-ring-check` 有一条「除港口外壳必须水密」的断言。要真看到太空，
   得先改那条断言（新增开口白名单）并写进合同，**不能顺手破**。
2. **P2 内街没铺满整圈**：只做了对接港两侧各 11.25°，其余扇区的管腔仍是空的（外面看不到，不穿帮）。
   再做就往环向延伸（96 段条带、每段 3.75°），尺寸照 `ring-interior-plan.js` 加。
3. **声音只做了仪器验收**：两个新分区没戴耳机听过（主厅 warm pad / 内街低频货运噪声）；内街低频注意
   别又变成"发动机味"（A2 配方断言只防波形不防比例）。
4. **ESM 循环 import 的 TDZ 陷阱**（这轮踩了）：`layout.js` 要 import `ring-interior-plan.js` 的
   `ringViewList()`，plan 又 import layout 的 `ST`；**plan 的模块级 const 一律不能在 `RP()` 里用**
   （必须是 `RP()` 的局部量），否则"先 import plan 的入口"（node 体检）会 TDZ。浏览器里看不到（esbuild 顺序不同）。
5. **第一版是"大白盒"**：45 m 高的象牙白墙 + 4 盏强点光整屏过曝。修法是先加**墙面分带**（墙裙/腰线/墙板线脚/檐口）→
   再压发光面（采光板 0.60、窗玻璃 0.46..0.50）+ 加窗棂 → 最后才降点光（int 0.55..0.78）。
6. **射线体检要避开陈设**：空腔射线第一版打中龙门吊横梁（y=−3），不是几何 bug 是测试路径不当；改走高净空。
7. 静帧在 `04-output/_r21/`（gitignore，不入库）；要出图集照 CIELO 的 `final-stills` 流程钉 JSON 清单。

---

# 交接 · 星鲸环「ASTRA」（2026-11-30 夜，第二十轮：把插进八个房间的「连接杆支撑」修掉）

> **2026-11-30 · 第二十轮**：用户原话「**检查星鲸环，有没有bug，有哪些需要改进的地方，你来检查解决。
> 我发现的问题是 先后创建的八个房间，连接杆支撑侵入到了房间里面，看起来不美观。**」
> 这不是美术问题，是一个**坐标系 bug**，从第十六轮（悬灯画廊）就存在、第十七轮（星海长廊）原样复制，
> 所以「先后创建的八个房间」全中。

## 第二十轮现状（先读这段）

- **症状**：飞进任何一间房，墙角/门口会看到一根黄铜斜杆从地板斜插进室内、末端悬在半空；站在廊桥上，
  每 30 m 有一对斜杆横跨走道；屋顶、门楣名牌、门口台阶、尽头的「星门」也跟着径向偏了 8 m。
- **根因（一句话）**：`interiors-plan.js` 的 `venueFrame()` 给**外壳和房间共用**了一次 `+V·bridgeZ1`（8 m）偏移。
  房间的坐标是「z=0 是房门墙」，需要这个偏移；外壳的坐标本来就是 V 系（桥面 z∈[bridgeZ0,bridgeZ1]、
  房门墙 z=bridgeZ1=8），**不需要**。于是整条廊桥沿径向往外错位 8 m：桥面外沿跑到室内 z=8 处、
  门口斜撑（z 从 7.5 拉到 0.6）正好落进房间 z 0.6..7.5 的空中，屋顶/名牌/台阶/星门同样偏 8 m。
  为什么四轮体检都没抓到：门洞射线、包围盒、房间槽位全在**房间自己的局部坐标**里做，
  外壳错位在那一套坐标里不可见。
- **修法**：
  1. 拆成两套 frame：`shellFrame()`（外壳系，无偏移 → `galleryFrame()` / 新增 `promShellFrame()`）与
     `roomVenueFrame()`（房间系，+bridgeZ1 → `roomFrame(cx)` / `promFrame(cx)`）；
     `world.js` / `astra-check` / `promenade-check` 的外壳改用 shell frame。
  2. 修完后重新扫出三处残留侵入并清掉：画廊门口落脚板（原来铺进室内第一排地板）、两条长廊的「房间之间立面」
     勒脚（18 m 宽，两端各插进邻室 0.1–0.2 m）、星海长廊尽头「星门」（x/z 都超出桥面轮廓，伸进最后那间房）。
  3. 顺带把画廊的**桥面斜撑从走道上移到桥底纵梁**（原来两根杆横跨走道、+7.5 那根站在门口，站在桥上很难看）。
  4. 顺手修 `room-shell.js` 一个潜伏 bug：`S.winSpring ?? 12.5 + 3.5 + 0.75` 的 `??` 右结合（自定义 spring 会把
     窗外光带放到拱脚高度）；当前没有房间传自定义值，所以画面零变化。
  5. 清掉三个模块里没用到的 import / 常量（`GY`、`mixc`/`rgb`/`TAU`/`torus` 等）。
- **新增第 15 项体检 `tools/interior-clearance-check.mjs`（24 条断言）**：把外壳三角换算回**房间局部坐标**再和
  室内空腔做 SAT 相交（8 间 × 0 命中）+ 「桥面外沿 = 房门墙」世界坐标重合（< 1 mm）+ 门口 3 m 内有桥面。
  用旧 bug 的 frame 复跑这份体检：**每间 123 个三角命中** → 以后谁再把两套 frame 混用，checkall 直接红。
- **数字**：`ASTRA.html` 562,936 → **563,042 B（549.8 KB）/ gzip 183,279**；世界静态仍 **611,140 tri**（只挪位置、
  不增面）；观景点仍 31；`checkall` **14 → 15 项**。
- **验收（全部真跑，串行）**：`checkall` **15/15**（新旧 14 项 + interior-clearance 24 条全 PASS）、
  `audio-check` **34/34**、`pwa-check` **65/65**、`room-lum-check` **4/4**（新基线 0.459/0.530/0.474/0.547 ——
  外壳对齐后入门机位只有 view26 -0.004 的变化，旧 BASE 还是 Round 18 施工前的数，已重新基线）、
  `mobile-check` **20/20**。静帧对照：v10/v11/v20/v21 与 16 张室内机位全部重拍（`04-output/_r20/`，不入库）。
- **没有改**：CIELO / CELESTIA / 共享引擎（`cielo/src/*`）一行没动，所以 CIELO 基线不必复跑（沙箱里也没跑）。

## 第二十轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                          # → 04-output/ASTRA.html（563,042 B / 611,140 tri）
node tools/checkall.mjs                 # 15 项；其中 interior-clearance-check 是这轮新增的"不侵入"断言
node tools/interior-clearance-check.mjs # 单跑：24 PASS（想复现 bug 就改 world.js 里 promShellFrame→promFrame(0)）
~~~

要复核"斜撑有没有再插进房间"：`?only=roomGallery,roomTearoom&view=14` 看房间，或
`node tools/interior-clearance-check.mjs` 直接看数字。要复核"走道干不干净"：`view=11`（画廊长桥）。

## 第二十轮已知遗留 / 注意

1. **外壳是整块挪了 8 m**：v10/v20 远景几乎看不出差别（房间自带屋顶与檐口），但**离近了看廊桥/屋顶位置变了**——
   这是修 bug 的正确位置，不是回归。要出图集就重拍，别拿第十七轮的旧图对比判"回归"。
2. **吊索仍然从桥面正中（z≈0.6）升到环带**：这是第十六轮的设计（有索脚铸件），不是本轮 bug；
   如果用户觉得"走在桥上挡路"，下一轮可以把 7 根主索改到桥内沿（z≈-8.5）或做成桥两侧各一根。
3. **名牌是悬空的**：门楣名牌（12×2.3 m）挂在门上方 1 m 处，没有支撑构件；近看有点像漂浮的牌匾。
4. **星海长廊尽头的「星门」**往里收了 1 m、进深收进桥面：与桥端封口的视觉关系变了，若要做"星门可穿过"再加。
5. 下一步仍是 STATUS 里的产品项（游客护照 / 31 张终版静帧）。

## 第十九轮（历史，先读这段）

> **2026-11-29 · 第十九轮**：用户戴上耳机听了第十八轮的声音后：「**星鲸环的背景音有种发动机的声音，不好听，你改改，然后提交推送代码。**」
> 这是第十八轮遗留 1（「只做了仪器验收，没做人耳验收」）收到的第一条真实听感。只改 `astra/src/audio.js` 与
> `astra/tools/audio-check.mjs`，**没有动几何 / 光照 / UI / PWA**，所以没有新的施工合同。

## 第十九轮现状（先读这段）

- **症状**：背景里有一层像发动机 / 空调外机的低频嗡鸣（太空与环带最明显）。
- **根因是低频的「配方」，不是音量**——三处叠加，全在 `audio.js` 的低音层：
  1. **拍频**：次低频是 27.5 / 41.2 / 55 Hz 三个正弦；41.2 与另外两个分别差 13.75 / 13.8 Hz，
     拍频正落在「粗糙度」区间 → 听成发动机怠速的突突；
  2. **奇次谐波**：drone 在 55/110 Hz 上用 `triangle`、结构 hum 在 65.4/98 Hz 上用 `triangle` →
     165 / 275 / 330 Hz 一层稳定的中低频嗡，正是发电机 / 电机的频谱配方；
  3. **窄带机械噪声**：hum 里还叠着一条 140 Hz、Q3.2 的带通噪声（轴承那条带）；且所有层都硬接在正中、幅度恒定，
     像一台恒速机器。
- **修法**（层名 sub / drone / air / hum / pad / tex 全部不变，`audio-check` 的分区契约不动）：
  - 次低频：**27.5 + 55 Hz 两个 sine 八度**（八度融合不打拍），各挂 0.031 / 0.043 Hz 慢呼吸；去掉 41.2；
  - drone：55 / 82.41 / 110 / 164.81 Hz **全部 sine**，每个音一条独立慢呼吸（0.021–0.046 Hz）+
    ±2.2 音分的极慢失谐漂移，低通 240 → 520 Hz；
  - 结构 hum：49 / 98 Hz 两条 **sine（八度）** + 210 Hz **Q0.45 宽噪声带**（听成风穿过桁架），删掉 140 Hz Q3.2 窄带；
  - 室内 pad：四个音从 triangle/sine 混用改成**全 sine**，各自慢呼吸；
  - 新增 `route()`：每层挂一条 **0.007–0.023 Hz 的慢速声像漂移**（不再钉在正中）；
  - 对接港闷响 `_clank` 的方波改正弦（短促的奇次谐波像柴油机闷响）；
  - `L` 表微调：sub 0.042 → 0.046（少了一个音，补回体感）、air 0.026 → 0.032；`master` / `LEVEL` 未动。
- **体检多了 A2 段（4 条「防复发」断言，纯 node、不需要浏览器）**：用 mock AudioContext 起一遍合成器层，断言
  ① 0.5–500 Hz 的振荡器**全部是 sine**；② <300 Hz 的 bandpass **一律 Q ≤ 1.5**；③ 五层都挂了 StereoPanner。
  以后谁把 triangle / 140 Hz 窄带改回来，`audio-check` 直接红（**30 → 34 条**）。
- **数字**：`04-output/ASTRA.html` **562,270 → 562,936 B（549.7 KB）/ gzip 183,256 B**（+666 B 全是音频代码）；
  世界静态 **611,140 tri**（几何零改动；顺带修正：第十八轮文档里的 611,132 记少了 8，`checkall` 与页面构建日志都是 611,140）；观景点仍 31。
- **仪器听感对照**（`audio-check` B 段，真实 AudioContext）：「四个区依次变亮」的判据仍成立 ——
  太空频谱质心 **105 → 75 Hz**（drone 的 165/330 Hz 谐波没了，更「空」）、穹顶 **121 Hz**、水月宫 **164 Hz**；
  另外挂 Analyser 量 2.5 s 的稳态电平：穹顶 **RMS 0.0387 ≈ -28 dBFS**、太空 **0.0328 ≈ -30 dBFS**，
  与第十八轮 -30 dBFS 同档 → **不是变轻，是变干净**。
  （`audio-check` 脚本里那个瞬时读数 0.0139 / peak 0.0705 偏低，是慢呼吸正好走到低谷；同一份代码稳态是 0.033–0.039。）
- **验收（全部真跑，Chrome 可用）**：`build` OK → `audio-check` **34/34 PASS** → `checkall` **14/14 PASS**
  （611,140 tri / 31 观景）→ `room-lum-check` **4/4**（view25 0.529 / view27 0.547，与第十八轮同值，光照未动）→
  `pwa-check` **65/65** → `mobile-check` **20/20** → CIELO `checkall` **31/31**（零改动复跑）。
- **本会话沙箱中途变了**：前半段是 workspace-write（node 起不了 Chrome，只能跑 `audio-check --no-chrome` 的 9 条），
  用户把审批策略改成 danger-full-access 之后 B 段才真跑通（34/34）。以后遇到「CDP did not come up」先看沙箱档位。
- **已发布（2026-11-29 14:0x 核对）**：提交 `94a1c51` 推送后 Pages `status = built`；
  线上 <https://lb290.github.io/code-animation/04-output/ASTRA.html> = **562,936 B = 本地成品**
  （页面里已经找不到旧次低频的 `41.2`，`27.5` 仍在；构建戳 `2026-11-29 05:32 UTC · b4c1aae`）。

## 第十九轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                         # → 04-output/ASTRA.html（549.7 KB / 562,936 B）
node tools/audio-check.mjs             # 34 条：A 分区表 + A2 低频配方 + B 真实音频（要 Chrome）
node tools/audio-check.mjs --no-chrome # 只要 A + A2（9 条，任何沙箱都能跑）
node tools/checkall.mjs                # 14 项几何/世界体检（本轮应仍是 611,140 tri / 31 观景）
~~~

试听三处（耳机）：view1 太空 / view5 穹顶 / view28 水月宫。要再调只动 `src/audio.js` 的 `LEVEL`、
`_applyGains` 的 L 表与 `_buildLayers` 里的慢呼吸参数，**不要动 bloom / 曝光**。

## 第十九轮已知遗留 / 注意

1. **仍然只有一个「人耳」**：这轮修的是用户明确指出的「发动机」；如果还有「太单调 / 某个房间不对 / 太小」，继续按
   「根因在配方不在音量」的思路调（先看 L 表与波形，最后才加音量）。
2. **低频全 sine 的代价是频谱更低**（太空质心 75 Hz）：手机外放听不到 27.5 / 49 Hz，只剩 55 / 98 Hz 与气声，
   手机上「太空很轻」是预期。要补只加 `L.sub` / `L.air` 的系数，**别再引入 triangle**（A2 段会红）。
3. **A2 段是「配方」检查，不是听感检查**：它挡得住「改回 triangle / 窄带」这种回归，挡不住「比例难听」。
4. **计数变了**：`audio-check` 30 → 34 条；STATUS §4 / README / 本页已同步。其他文档里的「30 条」是第十八轮的历史记录。
5. 本轮临时探针放 `04-output/_tmp-audio/`（`.gitignore` 的 `04-output/_*/` 已覆盖，不入库，收尾已删）。

---

# 交接 · 星鲸环「ASTRA」（2026-11-29 上午，第十八轮：让它有声音 —— 程序化环境音 + 两处过曝回灌 + ASTRA PWA）

> **2026-11-29 · 第十八轮**：用户：「**读 HANDOFF.md，你看项目还有什么带改进的，继续改进。**」
> 没有指定方向，按 [STATUS.md](STATUS.md) §3「下一步」挑了三条：**ASTRA 加声音**（第十五轮起就一直写着"要加就新写一个太空 drone"）、
> **两处「回望」过曝回灌**（第十七轮遗留 4）、**ASTRA 的 PWA**（manifest/SW 只覆盖 CIELO，遗留自第十五轮）。
> 施工合同：[03-notes/astra-round18-sound-brief.md](03-notes/astra-round18-sound-brief.md)（声音分区表 / 过曝目标 / PWA 契约 / 工具链现状 / 文件所有权）。

## 第十八轮现状（先读这段）

- **ASTRA 现在是有声的**（`src/audio.js`，628 行，**全程序化 WebAudio，没有一个音频文件**）。
  一个"声音导演"每帧把相机位置翻译成 **10 个分区**的权重 → 驱动固定几层合成器 + 两条卷积混响 + 偶发点声：
  `space`（次低频 drone 27.5/41.2/55 Hz + 星际风 + 最近的**星座鲸呼唤**）、`ring`（结构 hum）、`dock`（港口低鸣 + 闷响）、
  `hub`、`dome`（大教堂长混响 + 五度和声 pad + **风铃**）、两条廊桥（冷风 + 金属共鸣）、**八间房各自的房间声**
  （每间一个 pad 和弦 + 一条材质噪声 + 1–2 个偶发点声：画室鸟鸣 / 茶厅瓷响 / 工坊玻璃 / 书房翻页 /
  星语阁余烬与滴答 / 琉璃海阁浪涌水滴 / 星花暖房鸟鸣 / 水月宫水声水花）。
- **分区判定是"地理"不是"房间号"**：房间用**房间盒子 SDF**（x±21 / y 0..19 / z 0..27，盒外 12 m 衰减）——
  用球判会把门外 13 m 的廊桥判成"在房间里"；对接港用"轴线横向半径 + 是否飞出环带平面"（用球会把整条悬灯画廊吞进去）。
  分区切换有 **0.35 s 时间防抖**（站在门口来回飘时和弦不会一直滑）。
- **电平**：`LEVEL = 4` 统一缩放，实测穹顶 **-30 dBFS RMS / -19 dBFS 峰值**（第一版 -43 dBFS 太轻），
  进 L1 限幅；`M` 键 / HUD「声音」/ 触屏动作条三处同一个开关，状态存 `localStorage['astra.audio.v1']`；
  `?audio=0` 强制静音且**不写**用户设置（自动化截图用）。
- **两处过曝回灌**（`?light=1` 1280×720 口径，只动 bloom/prism 两间的相关面与本地灯，**没动 main.js 的 bloom/曝光**）：
  | 机位 | 改前 | 改后 |
  |---|---|---|
  | view27 星花暖房·回望 | 0.671 | **0.547**（≤0.55） |
  | view25 琉璃海阁·回望 | 0.576 | **0.529**（≤0.53） |
  | view26 星花暖房·入门 | 0.507 | 0.478（漂移 -0.029） |
  | view24 琉璃海阁·入门 | 0.487 | 0.459（漂移 -0.028） |
  bloom 门墙内表面加了"灰绿烤漆背板"（压掉 view27 正对的最大白面）、白橱柜 ×0.62；prism 门墙发光玻璃板/门柱/灯带压暗、
  白躺椅 ×0.76、全息灯 0.47→0.10。世界静态 611,096 → **611,132 tri**（+36：bloom 背板 18 个 quad）。
- **ASTRA 的 PWA**：`src/pwa.js`（只在 http(s) 注入 manifest link + 注册 SW，file:// 静默返回）、
  `04-output/astra.webmanifest`、`04-output/astra-sw.js`（`astra-v18.0-2026-11-29`，导航网络优先 / 离线回落 / 只清 `astra-` 旧缓存）、
  `assets/pwa/astra-{192,512,maskable-512}.png`（**node+`zlib` 手写 PNG 生成**，固定种子 → 逐字节可复现，`--check` 自检）。
- **数字**：单文件 `04-output/ASTRA.html` **527.5 → 549.1 KB（540,133 → 562,270 B）/ gzip 182,585 B**（+22.2 KB 就是声音与 PWA 两个模块 + UI）。
  观景点仍是 **31**（本轮没加机位）。
- **验收（全部串行，日志在 `04-output/_r18/accept.log`）**：`build` OK → `checkall` **14/14 PASS**（ring 40 / core 8 / gallery 61 / painter 42 /
  tearoom 12 / atelier 29 / study 12 / promenade 71 / astral 298 / prism 249 / **bloom 294** / aqua 49 / props 46 / 世界体检：静态 611,132、
  31 观景点、八间房逐 float 确定性、两条长廊门洞/窗洞射线 0 命中）→ `room-lum-check --file=ASTRA.html` **4/4** →
  **`audio-check` 30/30**（新）→ **`pwa-check` 65/65**（新）→ **`mobile-check` 20/20**（原 17 + 3 条声音断言）；
  CIELO `checkall` **31/31**（零改动，复跑确认）。
- **"闪"没有回归**：终版 `?flicker=1`（`--gpu=default`）max|Δ 亮度| **0.0964** / 大跳帧 57，与第十七轮同口径基线 0.0961 / 56 一致。

## 第十八轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                      # → 04-output/ASTRA.html（549.1 KB，单文件，含音频与 PWA 装配）
node tools/checkall.mjs             # 14 项几何/世界体检（不变）
node tools/audio-check.mjs          # 新：30 条声音体检（分区表 + 真实 AudioContext + RMS + 频谱 + 静音记忆）
node tools/pwa-check.mjs            # 新：65 条 PWA 体检（manifest/图标/SW/离线缓存）
node tools/room-lum-check.mjs --file=ASTRA.html   # 新：四机位亮度回归（v24/25/26/27）
node tools/mobile-check.mjs         # 触屏 + 桌面回归（20 条，含声音按钮；--file= 可验 dev 构建）
node tools/gen-astra-icons.mjs --check            # 图标可复现自检
~~~

机位与 URL 参数：`?view=0..30`；`?noui` `?freeze=2` `?cam=&look=&fov=` `?q=low|mid|high` `?only=模块名` `?nomod=…`
`?light=1`（静态亮度探针）`?flicker=1`（绕站 180 步残差）`?diag`（诊断面板现在会显示"声音 开/关 · 分区 · PWA manifest/sw"一行）。
**新**：`?audio=0`（强制静音，不写 localStorage）。`M` 键切声音。

## 第十八轮已知遗留 / 注意

1. **声音只做了"仪器验收"，没做"人耳验收"**：headless 里量了真实 RMS、频谱质心（太空 ~105 Hz < 穹顶 ~120 Hz ≪ 水月宫 ~165 Hz）、
   分区映射、静音记忆，但没有真人戴耳机听过。要调音**只动 `src/audio.js` 顶部 `LEVEL` 与各层系数**
   （`_applyGains` 里的 L 表），**不要动 bloom/曝光**。三处建议试听：view1 太空 / view5 穹顶 / view28 水月宫。
2. **分区锚点是"地理真值"**：`audio.js` 从 `layout.js / interiors-plan.js` 读尺寸（房间盒子、两条廊桥中线、穹顶球心、环半径），
   但 `tools/audio-check.mjs` 里有一张 `EXPECT`（31 个观景点 → 分区）**必须与世界同步**。改房间位置/加长廊要同时改这两处。
3. **音频不许拖垮渲染**：`main.js` 里 `ambience.update` 包了 try/catch，第一次抛异常就 `ready=false` 关掉音频引擎。
   本轮就是被 `AudioParam vs GainNode` 那个 bug 抓到过一次（异常从 drawFrame 抛出去会直接停渲染）。
4. **`?from=easel` 自动开场没有用户手势**：AudioContext 起始是 `suspended`，靠"第一次 pointerdown/keydown 时 resume"救回来；
   headless 里因 `--autoplay-policy=no-user-gesture-required` 复现不了这个问题，真机要留意（从画里进来后点一下就该有声音）。
5. **PWA 只在 http(s) 生效**：`file://` 双击单文件照样能玩，但装不了主屏（manifest/SW 都会被浏览器拒）。
   换版本要改 `04-output/astra-sw.js` 的 `VERSION`（当前 `astra-v18.0-2026-11-29`），activate 会清 `astra-` 前缀旧缓存。
6. **图标是生成的，不要手改 PNG**：`assets/pwa/astra-*.png` 由 `tools/gen-astra-icons.mjs` 用 node+`zlib` 画（固定种子、可复现），
   改设计就改脚本再重跑，`--check` 保证别人重建逐字节一致。
7. **亮度回归脚本 `room-lum-check.mjs`**：默认验 `ASTRA.html`，`--file=` 可验 dev 构建；改 bloom/prism 两间之后必须跑。
   其余六间房的探针数字（0.420 / 0.473 / 0.535 / 0.515 / 0.384 / 0.490 这一档）本轮没动。
8. **`?flicker=1` 在 swiftshader 下跑不完**（180 步 >70 s），要用 `--gpu=default`；它的绝对值仍不能和第十六轮的 0.024 比
   （第十六轮是 30 fps 连续帧，这里是 2°/步的同步扫描），只能同口径 A/B。
9. **第十七轮遗留 1–3 已结清**：`git push` 在 2026-11-29 00:5x 核对过（Pages `built`、线上 ASTRA.html = 540,133 B）；
   本轮推送 `544bc01` 后再次核对：Pages `status = built`、线上 `04-output/ASTRA.html` = **562,270 B = 本地成品**（git blob 同尺寸）；
   `mobile-check` 本轮补跑并加了声音断言（20/20）。
10. **`04-output/_r18/` 不入库**（`.gitignore` 的 `04-output/_*/` 已覆盖）：里面有 accept.log、四机位前后对比 8 张、
    PWA/音频/UI 截图。入库的只有 `04-output/astra.webmanifest`、`04-output/astra-sw.js`、`assets/pwa/astra-*.png` 与源码/文档。
11. **CIELO 一个文件都没动**（复跑 checkall 31/31）；它本来就有 PWA 与环境音。ASTRA 的 `pwa.js` 是照 CIELO 的做法写的，
    两边不共享。

---

# 交接 · 星鲸环「ASTRA」（2026-11-28 深夜，第十七轮：星海长廊 —— 环带另一侧四条水晶长廊下的四间新室内）

> **2026-11-28 · 第十七轮**：用户：「**读 HANDOFF.md 继续做 ASTRA。根据这几个图分别做可进入游览的精美室内**
> （F:/AI/dsh/素材/图片/幻想城市/室内 下的 80481527_p0 / 91183501_p0 / 99749488_p0 / 65014027_p0_副本 四张）」。
> 施工合同：[03-notes/astra-round17-promenade-brief.md](03-notes/astra-round17-promenade-brief.md)（新长廊的坐标系 + 四间房的美术方向 + 截图/体检流程）。

## 第十七轮现状（先读这段）

- **新地点「星海长廊 THE STARSEA PROMENADE」**（`src/promenade.js` + 4 个新房间模块）：环带下沿**另一侧**、
  方位 **205°**（r=636、桥面 y=-86），与第十六轮的悬灯画廊（250°）相距 **487 m**，彼此不重叠。
  208 m 廊桥 + **7 组双索**吊到环带底面 + 7 根外侧斜拉索 + 中央「月针塔」（4 根金柱 + 水晶芯柱 + 月盘灯室）；
  四间房外侧各罩一座**白铜水晶拱顶**（6 榀拱肋 + 拱间玻璃瓦 + 两端发光玻璃山墙 + 屋脊灯亭），
  房与房之间是三座**水晶拱门**立面；桥内沿 13 盏星灯。长廊壳 **10,292 tri**（黄铜画廊是 6,766）。
  美术方向与画廊相反：画廊是「黄铜 + 纸灯笼 + 坡屋顶」的暖色灯阁，长廊是「白铜 + 水晶 + 玻璃拱」的冷色星廊。
- **四间新室内**（各一个模块 + 独立体检，各由一名施工员完成）：
  - `room-astral.js` **星语阁 40,207 tri**：深靛蓝黄铜框墙板 + 绯红绒毯 + 深木书桌（沙漏/水晶球/星图册）、
    玻璃标本罩（发光蓝晶）、5.2 m 星辉水晶柱、11×9 m 彩绘玻璃屏风、绯红翼背椅、两面书架（~90 本 + 7 只标本罐）、
    余烬壁炉、粉紫水晶球吊灯、浑天仪 / 星象地球仪 / 望远镜、6 灯 / 24 光斑 / **92 组陈设**。
  - `room-prism.js` **琉璃海阁 31,714 tri**：冰白 + 钴蓝 + 虹彩，蓝白条纹地 + 钴蓝边带、12 m 深蓝玻璃吧台（12 只发光瓶）、
    玻璃圆桌（月白发光月面球 + 青粉全息方块 + 蛋糕罩 + 马卡龙）、两座月球迷光灯、11 片棱镜玻璃立片、弧形躺椅、
    窗外星海在窗内铺成一条蓝色海平线（发动机无透明材质，用薄雾 + 海平线代替玻璃）；6 灯 / 19 光斑 / 70 组陈设。
  - `room-bloom.js` **星花暖房 41,676 tri**：白铁骨架暖房 + 3.2 m 吊环花灯 + 星尘黑猫（38 颗自发光星点趴长桌）、
    两侧菱形格星空窗、14 m 长桌（玻璃瓶插花/浇水壶/鱼缸宇航员/花瓣罐）、13 m 白橱柜 + 园艺书架、9 组落地花器、
    3 个鸟笼花、3 个吊篮、满地花瓣；6 灯 / 24 光斑 / 95 组陈设。
  - `room-aqua.js` **水月宫 41,682 tri**：两座 4.2×11 m 金框圆柱锦鲤缸（鎏金莲花台 + 水幕 + 缸内锦鲤/水草/珊瑚/气泡）、
    6 m 月镜、8×5 m 发光水池（涟漪/睡莲/兽首吐水）、蓝瓦金柱攒尖亭、青白瓷屏风 4 片、鎏金博古架（16 件青花瓷）、
    樱花树、垂流水帘、8 盏蓝纱灯笼、青玉地面 + 织金地毯；6 灯 / 23 光斑 / 74 组陈设。
- **数字**：世界静态三角 **445,525 → 611,096（+165,571；软上限 90 万）**；单文件 `04-output/ASTRA.html`
  **377.4 → 527.5 KB（540,133 B）/ gzip 175,930 B**；观景点 **20 → 31**（20 星海长廊 / 21 长廊漫步 /
  22–29 四间新房「入门·望窗」/ 30 双廊映月远景；0–19 索引全部不变）；长廊 7 盏点光 + 每间房 6 盏。
- **四间新房亮度实测**（页面内探针 1280×720，口径同第十六轮；目标 0.35–0.52 / 过曝 <9%）：
  星语阁 view22 **0.384 / 过曝 1.5% / 死黑 11.0%**（初版 0.229 / 41.1%，施工员按实测回灌修亮）、
  琉璃海阁 view24 **0.490 / 0.0% / 2.7%**（初版 0.621）、星花暖房 view26 **0.506 / 0.3% / 10.4%**（初版 0.611）、
  水月宫 view28 **0.432 / 2.1% / 7.1%**。画廊四间房同一工具复测 0.420 / 0.473 / 0.535 / 0.515（基线未变）。
- **光污染 A/B 复测（本轮新增的页面内探针替代 screencast）**：`?flicker=1` 同步跑 180 步绕站一圈，
  带新内容 max|Δ亮度| **0.0961** / 大跳帧 56；`?nomod=roomPromenade,roomAstral,roomPrism,roomBloom,roomAqua`
  对照 **0.1007** / 57 —— **新增内容没有抬高帧间亮度残差**（0.096 与第十六轮 0.024 的差别是采样步长，
  180 步/圈 = 2°/步，远粗于 30 fps 连续帧，见遗留 6）。
- **验收（全部串行）**：`node build.mjs` → **527.5 KB**；`node tools/checkall.mjs` → **14/14 PASS**
  （ring 40 / core 8 组 / gallery 61 / painter 42 / tearoom 12 / atelier 29 / study 12 / **promenade 71** /
  **astral 298** / **prism 249** / **bloom 294** / **aqua 49** / props 46 / 世界体检：静态 611,096、观景点 31、
  八间房逐 float 确定性、两条长廊门洞/窗洞射线 0 命中）；31 个观景点终版静帧在 `04-output/_r17/`（含拼版 contact-sheet.png）。

## 第十七轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                     # → 04-output/ASTRA.html（527.5 KB，单文件）
node tools/checkall.mjs            # 14 项：ring / core / gallery / painter / tearoom / atelier / study /
                                   #        promenade / astral / prism / bloom / aqua / props / 世界
node tools/promenade-check.mjs     # 只跑新长廊集成体检：71 PASS
node tools/room-astral-check.mjs   # 单间体检（prism/bloom/aqua 同理）：298 / 249 / 294 / 49 PASS
# 房间作者单独调试：?only=roomAstral / ?only=roomPromenade,roomAqua&view=28
# 亮度/闪：?light=1（静态：平均亮度/过曝/死黑）  ?flicker=1（绕站 180 步的帧亮度残差）—— 用 page_screenshot 拍覆盖层读数
~~~

机位：`?view=0..30`；`?noui` `?freeze=2` `?cam=x,y,z&look=x,y,z&fov=` `?q=low|mid|high` `?only=模块名`
`?nomod=stationRing,stationCore,spaceProps,roomGallery,roomPromenade,roomAstral,...` `?light=1` `?flicker=1` `?diag`。
传送门不变：CIELO 画架 → `ASTRA.html?from=easel`；ASTRA 按 `R` → `CIELO.html?at=easel`。

## 第十七轮已知遗留 / 注意

1. **本轮的"沙箱工具链"变了，务必先读**：这台机器的 DSH 会话是 workspace-write 模式，**node 起不了 Chrome**
   （mojo 命名管道被拦：`platform_channel.cc:112 Check failed: 拒绝访问`）→ `tools/shot.mjs / views.mjs /
   screencast.mjs / mobile-check.mjs` 全部不能跑。截图改用**宿主侧 `page_screenshot` 工具**（URL 带 `?view=`/`?cam=`），
   31 张静帧即由此而来；"闪"的量化用本轮**新加在 `main.js` 里的页面内探针**（`?light=1` / `?flicker=1`，结果打到
   DOM 覆盖层，page_screenshot 直接拍下来）。**`mobile-check` 本轮没跑**（无 Chrome），下一轮在有浏览器权限的会话里补。
2. **子进程的管道也被拦**：node 用 `spawn/execFileSync` + 管道捕获子进程输出会 EPERM。已改三处：
   `astra/build.mjs`（改用 esbuild CLI + `stdio:'ignore'` + stderr 写文件，构建结果与旧版等价）、
   `astra/tools/checkall.mjs`（`stdio:'inherit'`，按退出码判定）、`tools/status.mjs`（git 输出重定向到临时文件）。
   **新写的工具脚本请照这个写法**，否则在本机会假失败。
3. **git push 在本会话里没跑成**（SSH：`ssh.exe: couldn't create signal pipe`；HTTPS：子进程网络挂起），
   需要 danger-full-access 的会话/审批才能推送。**本地已提交**，下一轮先 `git log` 看有没有推上去，
   再核对 Pages（`gh api repos/lb290/code-animation/pages` 的 `status` 必须 `built`）。
4. **两处过亮**：星花暖房「回望」view27 平均亮度 **0.663**、琉璃海阁「回望」view25 **0.583**（都超过 0.52 的上带）；
   原因是"回望"正对白橱柜/白墙 + 门洞外亮桥。若嫌白，只调 `room-bloom.js` 的柜面/墙 albedo 与 `room-prism.js`
   的两三盏点光 int（**别动 bloom 参数**）。四间的「入门」机位都已达标。
5. **发动机无透明材质**（CIELO 同款限制）带来的三处取舍：水月宫两座缸是**开口正面**（全封闭玻璃会挡住锦鲤，
   从两个主视点看进去可读，极端角度看得到开面）；琉璃海阁的窗户没有真玻璃，用"窗外星海辉光 + 海平线"近似；
   星语阁的标本罩/水晶球用暗玻璃 + 高光近似。别再试图加真透明。
6. **`?flicker=1` 的绝对值不能直接和第十六轮的 0.024 比**：那是 30 fps 连续帧，本轮是 180 步/圈（2°/步）的
   同步扫描，单步位移大得多（同场景基线 = 0.10），所以只能做 A/B（带/不带新内容）。别再为了凑 0.024 去改 bloom。
7. **长廊在环带阴影里**（与画廊同理）：外立面靠自发光灯带/水晶拱顶/室内窗光，从远处看是"星空下的玻璃廊"，
   这是设计；要更亮只改 `promenade.js` 的 `M.glass / M.glow` 与 `promenadeLights()`（点光 7 盏，上限 8）。
8. **每间房 6 盏点光**：`nearestLights` 按"离相机最近 12 盏"取；站在长廊桥上会混合 4 间门口与桥灯（already fine）。
   全站 `ctx.points` 现在 5(画廊)+7(长廊)+24(画廊房)+24(新房)+station 的灯，`astra-check` 只卡"每模块 ≤8"。
9. **`?only=roomAstral` 这类模块名是新加的**：`world.js` 里 tag 名是 `roomPromenade / roomAstral / roomPrism /
   roomBloom / roomAqua`；`main.js` 的 `__astra.roomWorld(key, p)` 现在按 venue 自动选 `promToWorld`/`roomToWorld`，
   `__astra.promenadeWorld(p)` 是新助手。`status.mjs` 的观景点计数已同步 31。
10. **`04-output/ASTRA.*.html`（--as= 分施工员构建）、`04-output/_r17/`（静帧/参考图副本）都不入库**（.gitignore 已覆盖）；
    入库的只有 `04-output/ASTRA.html` 与源码/文档。`04-output/_r17/refs/` 里是四张参考图的**工作区副本**
    （原始图在 `F:/AI/dsh/素材/…`，沙箱外，子智能体读不到 → 本轮已复制进来）。

---

# 交接 · 星鲸环「ASTRA」（2026-11-27 凌晨，第十六轮：修"一闪一闪的光污染" + 悬灯画廊四间可进入室内）

> **2026-11-27 · 第十六轮**：用户：「**读 HANDOFF.md 继续做 ASTRA。游览的时候会有一闪一闪的光污染，就像截图发给你的那样。
> 根据这几个图分别做可进入游览的精美室内（素材/图片/幻想城市/室内 下的 111530188_p0 / 68499618_p0 / 68390607_p0 / 46454797_p0）**」。
> 两张截图：①环站被一层暖金色雾蒙住（整屏泛白、星星消失）；②正常画面。施工合同：
> [03-notes/astra-round16-interiors-brief.md](03-notes/astra-round16-interiors-brief.md)（四间房的施工合同 + 坐标系 + 家规）。

## 第十六轮现状（先读这段）

- **"一闪一闪的光污染"根因是 bloom 的采样半径写错，不是内容太亮**：`src/main.js` 的 bloom 模糊把
  `uTexel` 当"屏宽比例"传给 `blur.fs`（`uTexel = 1 / 2.4`），实际偏移 ±1.38 / ±3.23 **整屏 UV**；
  纹理又是 `CLAMP_TO_EDGE` → 采样全部钳在屏幕边缘。**屏幕边缘只要有一块高亮内容（环带亮面擦过画面边缘、
  巨行星晨昏线、舷窗），它的颜色就会被"抹"满全屏**；镜头一转边缘变暗，光雾又消失 —— 正是用户看到的
  "一闪一闪"。实测：改之前 132 s 巡游里 t≈24 s 有 +0.154 的平均亮度尖峰（一帧内）；改之后全长巡游
  最大残差 **0.024**、|残差|>0.03 的帧 **0 帧**（60 s 终版构建复测同样是 0 帧）。
  - 修法（只动 ASTRA，CIELO 一个文件都没碰）：① `uTexel` 改成**真实纹素** `1/src.w`，bloom 拆成
    **两级**（半分辨率细节 + 四分之一分辨率柔光，新增 `rtBloomC`）；② `bright.fs` 把单像素 HDR
    贡献钳到 8.0；③ `bill.fs` 加**近场淡出**（按角半径 `size/dist`，镜头贴到光斑上时淡掉，
    否则 500 个光尘里总有一颗会糊满镜头）。
- **新内容「悬灯画廊 THE LANTERN GALLERY」**（`src/room-gallery.js` + `src/room-shell.js` + 4 个房间模块）：
  环带下沿、方位 **250°**（-Z 偏 -X，窗外正对巨行星；避开 270° 对接港与 6 组底部散热鳍）、
  基准半径 636 m、桥面高 y=-86（环带底面 -37 以下 49 m）。一条 **208 m 廊桥**（黄铜栏杆 / 13 盏灯柱 /
  7 根吊索吊到环带底面 + 7 根外侧斜拉索 / 中央塔直抵环带），桥外侧挂**四间 40×26×18 m 的房**：
  每间一扇 **13 m 拱门**（真开口，通向廊桥）和一扇 **30 m 落地拱窗**（真开口，正对巨行星）。
- **四间房（各自独立模块 + 独立体检，各由一名施工员完成）**：
  - `room-painter.js` **彩窗画室 28,879 tri**：青绿木作+珊瑚粉墙、8×8 彩绘玻璃灯箱、鲸鱼画架、黑猫、鱼缸、字母书架、马赛克地面。
  - `room-tearoom.js` **丝绒茶厅 41,386 tri**：猩红织金地毯+金线护墙+绿丝绒沙发、三盏黄铜烛式吊灯、三层点心架/青花茶具。
  - `room-atelier.js` **玻璃工坊 41,273 tri**：蓝白冷调、草皮+玻璃砖地面、15 m 工作台（绘图屏/蓝图卷）、5 盏玻璃圆灯、熔炉。
  - `room-study.js` **青花书房 46,009 tri**：黑白棋盘大理石、三面青花书柜墙、室内苹果树、蓝丝绒贵妃榻、飘浮书与蝴蝶。
- **数字**：画廊壳 **6,766 tri**；四间房合计 **157,547 tri**；ASTRA 静态三角 **281,212 → 445,525（+164,313，
  软上限 90 万）**；单文件 `04-output/ASTRA.html` **377.4 KB / gzip 123.8 KB**（第十五轮 190.6 KB）；
  观景点 **10 → 20**（10 悬灯画廊外观 / 11 画廊长桥 / 12–19 四间房的入门·回望）。
- **四间房的室内质量**（实拍 1280×720 平均亮度 / 过曝像素 / 参考图对照）：画室 0.354 / 8.6%、
  茶厅 0.432 / 4.1%、工坊 0.510 / 2.1%、书房 0.496 / 5.3%；参考图 0.406 / 4.4%、0.450 / 2.8%、
  0.552 / 4.6%、0.556 / 7.4% —— 都落在同一档。每间 6 盏点光、12–19 个静态光斑、77–106 组可读陈设。
- **验收（全部串行）**：`node build.mjs` → **377.4 KB**；`node tools/checkall.mjs` → **9/9 PASS**
  （ring 40 / core 8 组 / **gallery 61** / **painter 42** / **tearoom 12** / **atelier 29** / **study 12** /
  props 46 / 世界体检：静态 445,525 tri、观景点 20、四间房逐 float 确定性、门洞/窗洞射线 0 命中）；
  `node tools/mobile-check.mjs` → **17 PASS / 0 FAIL**；20 个观景点终版静帧在 `04-output/_r16/`（含拼版 contact-sheet.png）；
  终版构建 60 s 巡游复测：最大亮度残差 **0.025**、>0.03 的帧 **0**。
- **线上已发布（2026-11-27 01:50 补记）**：`056e539..f99f05f` 推送后 GitHub Pages 构建 `built`（没有像第十四轮那样 errored）；
  线上 `https://lb290.github.io/code-animation/04-output/ASTRA.html` = **386,504 B**（= 本地成品），页面里已含
  「悬灯画廊 / THE GALLERY BRIDGE」与 20 个观景点；CIELO 仍是 1,086,892 B（本轮零改动）。以后发布后照旧
  用 `gh api repos/lb290/code-animation/pages` 核对 `status == built`，并核对线上字节数。
- **本轮新增工具/契约**：`src/interiors-plan.js`（画廊/房间/观景点唯一尺寸真值）、`src/room-shell.js`
  （四间房共用墙/门/窗/地台/顶板/线脚）、`tools/room-gallery-check.mjs`（画廊+四间房集成体检 61 条）、
  `tools/screencast.mjs`（CDP 帧序列，用来量化"闪"）、`?only=a,b` URL 参数（只构建指定模块，房间调试用）、
  `__astra.roomWorld(key, p)` / `__astra.galleryWorld(p)`（局部坐标→世界，摆机位用）。

## 第十六轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                     # → 04-output/ASTRA.html（377.4 KB，单文件）
node tools/checkall.mjs            # 9 项：ring / core / gallery / painter / tearoom / atelier / study / props / 世界
node tools/room-gallery-check.mjs  # 只跑集成体检：61 PASS（门洞/窗洞射线、四间房槽位、确定性）
node tools/mobile-check.mjs        # 触屏 + 桌面回归（需要 Chrome，约 4 分钟）
node tools/views.mjs               # 20 个观景点静帧 → 04-output/_r16/astra-vNN.png（需先起 serve）
# 房间作者单独调试：?only=roomPainter&view=12 / ?only=roomGallery,roomStudy&view=18
# 量"闪"：node tools/screencast.mjs --url=... --seconds=60 --out=... --key=Space@1500（Python 算每帧平均亮度残差）
~~~

机位：`?view=0..19`；`?noui` `?freeze=2` `?cam=x,y,z&look=x,y,z&fov=` `?q=low|mid|high` `?only=模块名`
`?nomod=stationRing,stationCore,spaceProps,roomGallery,roomPainter,...` `?diag`。
传送门不变：CIELO 画架 → `ASTRA.html?from=easel`；ASTRA 按 `R` → `CIELO.html?at=easel`。

## 第十六轮已知遗留 / 注意

1. **画廊在环带阴影里**：它挂在环带下沿（y=-86），主光来自另一侧 → 外立面靠自发光灯带/灯笼顶/室内窗光
   发光，白天从远处看偏"夜色中的灯笼"，这是设计；若想更亮，只改 `room-gallery.js` 的 roof/glow 材质与
   `galleryLights()`（点光 5 盏，上限 8）。**不要动 `bloomInt` 去救它**——那会把本次修好的光污染再放大。
2. **四间房没有玻璃**：引擎无透明材质（CIELO 同款限制），30 m 大窗是"真开口 + 黄铜窗棂"，天冷/下雨不负责；
   窗洞射线在体检里是 0 命中，这是有意为之。
3. **房间可以"飞穿"家具**：世界没有碰撞系统，可进入 = 门洞为真。摆件没有碰撞，别按"走不进去"设计。
4. **每间房的三角预算 12,000–52,000**（`astra-check` 与 `room-gallery-check` 都卡）：房间作者若再加内容，
   先跑 `node tools/checkall.mjs`；世界总量还差 45 万，但单间 52k 是"别把一面墙做成 2 万面"的纪律。
5. **四间房各自有 6 盏点光**：`nearestLights` 按"离相机最近 12 盏"取，站在一间房里只会选到本间的灯；
   站在廊桥上会混合 4 间房门口的灯（already fine）。全站 `ctx.points` 现在 5(画廊)+24(房间)+station 的灯，
   `astra-check` 只卡"每模块 ≤8"，没有总数上限。
6. **光污染修的是 ASTRA 的 `src/glsl/blur.fs` 用法（`uTexel` 语义）**：CIELO 的 blur 仍是旧写法（它的
   美术风格一直是"柔光弥散"，且没有本案这种边缘高亮场景），**谁要动 CIELO 的 bloom 必须重新跑
   `cielo/tools/quality-check.mjs` 与 `mobile-check` 留底**。
7. **`04-output/ASTRA.*.html`（`--as=` 分施工员构建）与 `04-output/_r16/` 静帧都不入库**（.gitignore 已覆盖）；
   入库的只有 `04-output/ASTRA.html` 与源码/文档。
8. **观景点 0–9 的索引没变**（旧 URL、旧截图计划、`mobile-check` 的 Digit5→view4 都不受影响），10–19 只在末尾追加；
   `astra-check` 现在断言 `L.views.length === 20`，加机位要同步改。
9. **PWA 仍只覆盖 CIELO**：ASTRA 没有自己的 manifest/service worker（第十五轮遗留，未变）。

---

## 交接 · 天空鲸城「CIELO」（2026-11-26 深夜，第十五轮：画中世界「星鲸环 ASTRA」—— 第二个可游览世界 + 露台画架传送门）

> **2026-11-26 · 第十五轮**：用户：「**现在天空鲸城项目文件是不是太大了，我设想是再做一个新的世界（项目），
> 「天空鲸城 CIELO」从露台的画架上的画，靠近后触发点击事件，进入新的世界。新的世界是在太空中，
> 你先制作一个美丽的太空环境，做一个巨大空间站出来。如果你有更好的想法可以进行实现。**」
> 施工合同：[03-notes/cielo-round15-astra-brief.md](03-notes/cielo-round15-astra-brief.md)（§1 是"文件是不是太大"的实测答案）。

## 第十五轮现状（先读这段）

- **结论是"不塞进同一个文件，另开一个世界"**：CIELO.html 1,061.4 KB / gzip 355.8 KB、静态几何 2,163,136 tri
  （软上限 220 万，已无余量）；把太空世界塞进同一个构建会让单文件与显存一起变重、两套美术互相牵制。
  所以本轮把它做成**第二个项目** `01-source/astra/` → 独立单文件 `04-output/ASTRA.html`
  **195,206 B（190.6 KB）/ gzip 67.3 KB / 静态 281,212 tri**，只在你推门进去时才下载。
  同时**清掉 10 个过期的分施工员构建**（`CIELO.cathedral/opera/salon/rooms/station/train/plaza/orbital/lead/plaza.dev.html`，
  合计 **8.15 MB**），并把 `.gitignore` 里 `04-output/<作品>.*.html`（`--as=` 产物）设成忽略，只留正式成品与 `.dev`。
- **新世界「星鲸环 ASTRA」**（`01-source/astra/`，37 个文件 / 363 KB；**共享引擎、各自世界**）：
  `engine.js` 只读再导出 CIELO 的 `geo/lib3d/math/gl/actor/fx/touch`；本体只有自己的
  `main/world/camera/layout/palette/shaders + glsl/` 与三个内容模块。**主循环从第十三轮管线移植**
  （三档 + 自适应分辨率 + FXAA + bloom + 输出分辨率 unsharp），`lit/bill/inst/add/post` 着色器原样复制，
  **只有天空是新写的**（`space-sky.fs.glsl`）。
- **太空环境**（全解析、无贴图）：深靛紫虚空 + 三瓣星云（大云/丝状/暗尘裂谷）+ 斜贯天空的银河带 +
  **三维格点星场**（不是等距圆柱投影——上一版在天顶会出现"幕布竖纹"）+ 少数四芒亮星 + **环带巨行星**
  （气态条带 / 晨昏线暖边 / 夜面环反照 / 行星环 + 行星在环上的投影）+ 一颗小卫星 + 远处恒星与光晕。
- **环站「鲸环站 THE WHALE CRADLE」**（281,212 tri，三个模块各配纯 node 体检）：
  - `station-ring.js` **129,388 tri**：直径 1,200 m 居住环带（截面 92×74 m、96 扇区、12 道肋拱）、
    **4,512 扇舷窗**（暖金/青绿/熄灯、逐窗亮度抖动）、**可飞入的对接港**（楔形真开口 70.4×52 m + 150 m 舌台
    + 2 座导引塔 + 港内暖光机库/货箱/门式吊车）、**6 组花瓣太阳能帆**（每组 4 片错开）、散热鳍、桅杆信标、检修 greebles；
    内圈回廊 4 条连续光环 + 4 排内壁窗（第一版内圈是黑洞，看不见）。
  - `station-core.js` **128,050 tri**：中央脊柱塔（-300..+460，底部配重引擎 + 顶部灯塔）、**6 条辐条**（肋环/窗带/胶囊舱）、
    鼓座 + **24 肋玻璃穹顶**（r=132）、**北门洞 110 m 宽 × 72 m 高（真开口，门套/门柱/导向灯）**、
    可飞行中庭（r≤120、y 66..252）：星图地面、**56 m 黄铜鲸骨**（6 根吊索）、环廊 + 4 座浑天仪 + 12 串风铃 + 祭坛铜灯。
  - `space-props.js` **23,774 tri**：69 块小行星/冰屑、**3 头「星座鲸」**（401 颗星点 + 淡轮廓管，900/780/700 m，
    1200–3000 m 外）、3 艘货船（系泊/进港/远航剪影）、8 个浮标、远景姊妹站、光尘。
- **可游览**：10 个观景点（0 画中初降 / 1 环站全景 / 2 环带立面 / 3 对接港 / 4 穹顶外 / 5 穹顶中庭 /
  6 鲸骨祭坛 / 7 脊柱塔顶 / 8 环下仰望 / 9 星云远眺）、自由飞行（三档画质；触屏沿用 CIELO 的摇杆/环视/升降/菜单）、
  空格自动巡游（132 s 绕站一周）；`?from=easel` 落地即自动开画（不再要求点第二次）。
- **传送门（CIELO 侧）**：`src/portal.js`（323 行）+ `main.js`（+69 行，全带 Round 15 注释）+ `template.html`（+78 行）。
  画布世界锚点 `(-1.865, 31.24, 88.824)`、法线 `(0.8725, 0, -0.4886)`；近距 ≤5.5 m 且视线夹角 ≤25.8° → 提示 →
  点击画布 / 回车 /（触屏）轻点 → **2.4 s 坠入过渡**（dolly-in + FOV 46→26 + 白/星光扩散）→ `ASTRA.html?from=easel`；
  ASTRA 里按 `R` → `CIELO.html?at=easel`，跳过标题页直接站在画架前并 toast「你从画中归来」。
  **热点未激活时 canvas 点击仍是原来的指针锁定**（桌面零回归）。
- **验收（全部串行）**：
  - CIELO：`node build.mjs` → **1,061.4 KB**；`node tools/checkall.mjs` → **31/31 PASS**（静态三角仍 **2,163,136**）；
    `node tools/portal-check.mjs` → **34 PASS / 0 FAIL**；`node tools/mobile-check.mjs` → **PASS**。
  - ASTRA：`node build.mjs` → **190.6 KB**；`node tools/checkall.mjs` → **4/4 PASS**
    （ring 40 条 / core 8 组 / props 46 条 / 世界体检 24 条；含真门洞射线、内腔 0 顶点、两次构建逐 float 确定性）；
    `node tools/mobile-check.mjs` → **17 PASS / 0 FAIL**。
  - **端到端**：CIELO 画架前点击 → 2.4 s 后 `location.href = ASTRA.html?from=easel` → ASTRA 加载 281,212 tri、
    自动落位观景点 0；ASTRA 按 R → CIELO?at=easel 站在画架前（两条都实测，截图 `04-output/_r15/{e2e_arrive,rt_return}.png`）。
- **抄本**：第 32 页「写生角」补第三段（"画布比画面深一点…那是天空鲸的摇篮在唱歌"），源仍是 `src/lore.js`，
  32 页 / 11,202 字不变，`lore-check` PASS。

## 第十五轮 30 秒上手

~~~powershell
# 新世界（第二项目）
cd F:/AI/dsh/code-animation/01-source/astra
node build.mjs                  # → 04-output/ASTRA.html（190.6 KB，单文件，零外部请求）
node tools/checkall.mjs         # 4 项：ring / core / props / 世界体检
node tools/mobile-check.mjs     # 触屏 + 桌面回归（需要 Chrome，约 3 分钟）
node tools/views.mjs ../../../04-output/_r15/astra   # 10 个观景点静帧（需先起 serve）

# 原世界（回归）
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                  # → 04-output/CIELO.html（1,061.4 KB）
node tools/checkall.mjs         # 31/31
node tools/portal-check.mjs     # 34 条：画架传送门
node tools/mobile-check.mjs     # 触屏/画质/抄本/明信片 + 桌面回归
~~~

机位：`ASTRA.html?view=0..9`；`?noui` `?freeze=2` `?cam=x,y,z&look=x,y,z&fov=` `?q=low|mid|high`
`?nomod=stationRing,stationCore,spaceProps` `?diag`。传送门：`CIELO.html?cam=0.23,31.39,87.65&look=-1.86,31.24,88.82`
是画架前；`CIELO.html?at=easel` 是从画中归来的落位。

## 第十五轮已知遗留 / 注意

1. **两个世界共享引擎、各自持有着色器**：`astra/src/engine.js` 只读引用 CIELO 的 geo/lib3d/math/gl/actor/fx/touch；
   `lit/bill/inst/add/post` 在 ASTRA 是**复制件**。谁要动被共享的引擎文件，必须先跑 CIELO 的 `checkall` + `mobile-check`。
2. **长帆张线在个别机位读成"细竖线"**：太阳能帆的细张线在某些视角近乎正对相机，会在天空里画出发丝般的竖线
   （view 7 上方可见）。**不是渲染 bug** —— core 做过全量射线排查，只有 `no=world` 时消失，就是几何本身。
   要彻底消掉只能给张线加粗或改帆角（`station-ring.js` 的 `SAILS` 常量）。
3. **室内仍偏亮**：中庭已是"暖金大厅"而非白爆（core 把室内 emissive 0.10→0.062、点光 int 降到 0.45–0.80），
   但比 CIELO 室内亮一档；想更沉可先把 `astra/src/palette.js` 的 `LOOK.exposure` 1.04 降到 0.98。
4. **巨行星/星云是天空着色器不是几何**：改行星大小、环倾角、星云颜色只动 `palette.js` 的 `SKY` 与 `space-sky.fs.glsl`；
   `SKY.planetAng` 是角半径（rad），`SKY.planetAxis` 决定环的椭圆姿态。
5. **星场是三维格点**：为消掉等距圆柱投影在天顶的"幕布竖纹"改成 3D 格胞；改 `starLayer` 的 `scale` 即改密度
   （128/240/420 三层，阈值 0.982/0.975/0.962）。
6. **无音频**：ASTRA 本轮没接音频（CIELO 的 `audio.js` 是城市环境音，不适用）；要加就新写一个太空 drone。
7. **观景点只追加**：`astra/src/layout.js` 的 `L.views` 与 `astra-check` 的"观景点 10 个"断言绑定；加机位要同时改断言。
8. **PWA 只覆盖 CIELO**：ASTRA 没有自己的 manifest / service worker，靠静态目录相对链接跳转；
   装主屏幕离线玩仍只有 CIELO。要覆盖照 `cielo.webmanifest / cielo-sw.js` 再来一份（下一轮可选）。
9. **分施工员产物已忽略**：`04-output/CIELO.*.html / ASTRA.*.html`（`--as=` 构建）现在被 `.gitignore` 忽略，
   只留 `CIELO.html / ASTRA.html / CELESTIA.html` 与三份 `.dev.html`。别再把这些中间构建提交进仓库。

---

# 交接 · 天空鲸城「CIELO」（2026-11-25 深夜，第十四轮：云井塔 —— 运河上的水门塔）

> **2026-11-25 · 第十四轮**：用户：「本轮任务（Round 14 · 内容轮）：**精细制作一座新的可飞入幻想建筑（高塔型建筑，
> 内部参考 素材/图片/幻想城市/室内/74981085_p0.jpg）**」——选题不得与既有可进入建筑重复（宫殿/玻璃宫/大教堂/
> 高架车站/歌剧院/云上茶席），需写进 `layout.js` 锚点 + `city.js` 保留矩形（铁路 ≥12 m、不压街区、不挡露台视野带），
> 新模块 + `world.js` 末尾一个 tag + 自有种子，三角 8–14 万，真门洞（飞入射线 0 命中）、内部可读陈设 ≥40 件、
> 室内 albedo 0.42–0.53 / emissive ≤0.145 / 点光 ≤8，追加 3–4 个观景点、1 页抄本 + 1 条 zone、新体检并注册，
> 不许回归第十三轮画质系统。施工合同：[03-notes/cielo-round14-cloudwell-brief.md](03-notes/cielo-round14-cloudwell-brief.md)

## 第十四轮现状（先读这段）

- **新地标「云井塔 THE CLOUDWELL」**：城南大运河上、大道正南尽头的水门塔（`L.cloudwell = {x:0, z:-232, rot:0}`）。
  基座是 42×40 m 水门平台，22 m 宽运河从东西两道拱下穿过；北面 16 级大台阶接回桥头，平台吞掉了原来的 x=0 桥
  （桥栏/桥灯/桥墩落在不透明台体内，**没有删 city.js 任何几何**）。塔身 36 m 直径玻璃+黄铜幕墙（7→89 m），
  北面真门洞 9.2 m 宽（拱脚 16.4 / 拱顶 20.2）；塔内是一座**云井中庭**：地面 r=3.3 圆井（玻璃盖在水面上）+ 12 柱
  黄铜云井亭（玻璃环顶 r=2.7 井口），11 层环形回廊 20→80 m（每层 6 m，内沿 r 9.5、走道到 r 16.8），塔冠 92.4 m
  屋面 + 16 铜柱 + 浅穹顶 + r=2.4 采光洞（直通天空），南侧外挂 7.4 m 直径螺旋楼梯塔（到 84 m）。
- **数字**：新模块 `cloudwell` **65,330 tri** + `cloudwell-hall` **49,077 tri** = **114,407**（预算 8–14 万）；
  场景静态 **2,048,729 → 2,163,136 tri**（+11.4 万，软上限约 220 万）；`04-output/CIELO.html` **1,049.7 KB**；
  世界批数仍 **7 批**（新几何走既有 chunked 分批上传）；点光 +8（室内，全局取最近 12）。
- **室内质量**：门厅 9 组 + 11 层回廊每层 4–5 件 + 6 组吊灯 + 8 面绸幡，合计 **126 组可读陈设**；材质 emissive 最大
  **0.140**、室内反照率中位 **0.477**、8 盏点光按 `CW_LIGHTS` 分布 4→88 m；门厅可飞行体积内摆件全部压到 ≤1.15 m。
- **选址零回归**：平台整体落在 `city.js` 运河走廊保留区（z −248..−216）里，新增的 `RES_RECTS [0,-232,42,40,4]`
  **没有重掷任何街区**——加脚手架前后城市三角逐字节同值（2,048,729 不变）；铁路最近点 66 m（车站直线 z=−146）。
- **观景点 80 → 84**（只追加末尾）：80「云井塔」（运河西岸长焦看全塔）、81「水门大厅」（门厅仰视云井亭）、
  82「云井回廊」（第 6 层正中向上看 11 圈回廊 + 塔冠采光洞）、83「塔顶观云」（塔冠环廊向北看全城）。
- **抄本 31 → 32 页**（+1 区域「云井塔」）：文案源 `03-notes/lore-scene/group-d.json`（3 段 516 字，尺寸全部可核），
  生成物 `src/lore-scene.js` 由 `node tools/build-lore-scene.mjs` 重建；`src/lore.js` 末尾加 1 条 zone
  `{at:[0,20,-232], r:46}`。**建筑朝圣航线加第 8 站**（view 81 + lore cloudwell）。
- **体检 +1**：`tools/cloudwell-check.mjs`（三角预算 / 世界包围盒 / 8 条飞入射线 0 命中 / 5 个内部空腔 0 顶点 /
  真门洞（接近段 0 命中 + 长弦首撞 z<14.4）/ 云井通到 y≥105 / 8 点光 / 两次构建逐 float 确定性），已注册进
  `checkall`：**30 → 31 项，31/31 PASS**。
- **线上发布（2026-11-26 晚补记）**：上一晚推送后 GitHub Pages 没有更新——`6caf700` 的 Pages 构建状态是
  `errored`（Page build failed），`99f2cad` 的构建卡在 `building` 超过 20 小时，线上仍是第十三轮
  旧文件（1,010,205 B）。用 `gh api -X POST repos/lb290/code-animation/pages/builds` 手动重建 → 23 s 后
  `built`；核对线上 `04-output/CIELO.html` = **1,074,887 B**、构建戳 `2026-11-26 12:01 · 99f2cad`（UTC）。
  同时把 PWA 缓存版本升到 `cielo-v14.0-2026-11-26`，新塔进离线包。**以后发布后要核对 Pages 状态**
  （`gh api repos/lb290/code-animation/pages` 的 `status` 必须是 `built`，不能只看 push 输出）。

## 第十四轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                  # → 04-output/CIELO.html（1,049.7 KB，单文件）
node tools/checkall.mjs         # 31 项几何/数据体检（含 cloudwell-check）
node tools/cloudwell-check.mjs  # 只跑新塔：114,407 tri / 8 rays / 5 cavities / deterministic
node tools/mobile-check.mjs     # 触屏/画质/航线/明信片 + 桌面零回归（需 Chrome，约 4 分钟）
node tools/mem-check.mjs        # 受限堆手机模拟 + 桌面
node tools/build-lore-scene.mjs # 改抄本「景」文案后重建 src/lore-scene.js（不要手改生成物）
~~~

机位：`?view=80|81|82|83`（或按 1–0/Z X 翻）。四张留档：`04-output/cielo/_r14_v{80..83}.png`。

## 第十四轮已知遗留 / 注意

1. **楼梯塔只有外壳**：外筒 + 竖肋 + 铜箍 + 锥顶 + 顶饰做了，但 12 开间拱窗与内部螺旋踏步/中柱没做（23:20 截稿），
   从外面看偏「实心筒」。补的时候只改 `src/cloudwell.js buildTurret()`，跑 `cloudwell-check` 即可（塔体在空腔
   豁免圆柱内，不会触发 cavity 断言）。
2. **回廊第 0/1/5 层与楼梯塔咬口**：楼板在 180° 收窄处底面抬高 0.43 m、第 0 层 2.2 m 缺口两侧没有门套收边，
   极近距离可能看到细缝；不影响飞行与体检。
3. **云井亭环顶外缘 r=5.97（brief 写 6.6）**：因为 entrance-hall 空腔从 r=6.0 起算，6.6 会侵入可飞行体积；
   塔冠顶饰改成**镂空中空金冠**，否则会挡第 7 条飞入射线（(0,86,0)→(0,110,0)）。契约 `src/cloudwell-plan.js`
   已把这两处写成注释，改塔时别改回去。
4. **mem-check 与 mobile-check 必须串行**：本轮第一次把两个验收脚本同时跑，两个 headless Chrome 抢同一个
   CDP 端口，桌面堆被读成 324–339 MB（假的，门槛 300 撑爆）、mobile-check 的「新记载角标」也假失败；
   各自单独重跑 → mem-check **15 PASS / 0 FAIL**（手机受限堆 19.7 MB / 桌面 25.1 MB，5 s +160 帧）、
   mobile-check 全 PASS。脚本门槛没有放宽，只是加了注释。
5. **主视角构图**：大道尽头现在被塔挡住（设计即对景）。「露台初见」里塔在画面正中偏小，若觉得碍事可按
   「下一步」里的方案微调（不删塔）。
6. **画质系统零改动**：本轮没有改 `src/main.js` 的分辨率模型/后处理/三档/`?q=?px=?gputarget=`，
   第十三轮验收基线保持不变（手机 2×2 同色块 ≤4%、LapVar ≥200）。

---

# 交接 · 天空鲸城「CIELO」（2026-11-25 晚，第十三轮：画质系统 v2 —— 手机端「不糊了」）

> **2026-11-25 · 第十三轮**：用户：「现在手机上打开不会卡死了，但是建筑的显示效果非常粗糙，你继续优化显示效果，
> 既要流畅，又要精细分辨率高。」配图是手机横屏截图（宫殿门厅，HUD `60 FPS / 2.5 ms cpu / 2049k tris`），
> 柱子和栏杆都是 3–4 像素的大方块。
> 施工/技术记录：[03-notes/cielo-round13-quality.md](03-notes/cielo-round13-quality.md)（含**量出来的根因**、
> 方案、指标前后对比、试过并放弃的背面剔除、已知限制）。

## 第十三轮现状（先读这段）

- **根因是分辨率模型，不是内容**：旧 `resize()` 用 `canvas.width = innerWidth * W.scale`，**完全没算 `devicePixelRatio`**。
  触屏默认档 `scale=0.6` → 手机（dpr 2–3）上场景只渲染 768×349（0.27 MP）再被浏览器双线性放大 **3.3×**；
  低画质档还关掉了 FXAA；自适应只有「开局测一次、只降不升」，档位上限 0.68 → 能跑的手机也永远停在模糊档。
  `tools/quality-check.mjs` 量化：手机 相邻等值像素 **28.4%**、2×2 同色块 **11.0%**、LapVar **115.7**。
- **新分辨率模型**：输出画布按设备像素出（`outScale=min(dpr,2)`，受档位 outCap 限制，dpr≤2 时与屏幕 1:1）；
  场景内部是 `scenePx` 像素预算（三档 0.55–3.2 MP），实际尺寸 = min(预算, 输出像素)；
  预算是「意图」、可保留，转屏/拉大窗口后能自己长回去。
- **两段后处理**：composite（场景内部：FXAA + bloom + tonemap）→ 新 **upscale**（输出分辨率：
  双线性 + 4 tap unsharp + 晕影 + 颗粒 + dither）。FXAA 三档全开。放大不再交给浏览器。
- **自适应分辨率 v2**：用 `EXT_disjoint_timer_query_webgl2` 量真实 GPU ms（避开 vsync 量化），
  每 30 帧一个窗口、降快升慢（0.86× / 1.05×，冷却 3/5 窗口），目标 12.5–14.5 ms；
  最优点按档位写进 `localStorage`（`cielo.px.v2`）→ 第二次打开直接命中。
  兜底：场景预算到 `pxMin` 还超预算 → 降输出分辨率系数 `outMul`（0.62–1.0）。
- **顺手砍成本**：天空从「先全屏画再被建筑盖住」改成**实体之后画、LEQUAL 只着色深度 1.0 的像素**
  （天空 shader ~380 次噪声/像素，室内机位省 90%+）；同机位截图 **逐像素一致**（max diff 1 / mean 0.0）。
- **三档 + 交互**：流畅/均衡/精细（触屏默认**精细**，任何档位在触屏上都不开阴影）；触屏动作条新增
  **「画质」**按钮（选择持久化 `cielo.q.v1`）；桌面 `V` 键；`?q=` / `?px=` / `?gputarget=` 可强制。
- **结果（手机 4 视图均值）**：相邻等值 28.39 → **15.95%**、纹理区重复 9.41 → 2.44%、2×2 同色块
  11.01 → **3.33%**、LapVar 115.7 → **225.2**、边缘 p95 112.2 → 139.3。桌面 1:1 下 LapVar 1283.8 → 2061.5
  （锐化温和，几何/配色零变化）。三档在手机视口：流畅 2.2 MP 输出/0.95 MP 场景/LapVar 227；
  均衡 2.7 MP/1.35 MP/259；精细 **2.56×1.16 MP 输出 = 设备像素**/1.90 MP/463。
- **验收**：`checkall` **30/30 PASS**（几何未动）+ `mem-check` + `mobile-check`（新增画质断言，见
  提交信息与 STATUS 事实块）；手机/桌面 old vs new 截图在 `04-output/_r13/`、指标在 `04-output/_quality/`。
- **成本曲线**（`tools/perf-split.mjs`，headless 桌面 GPU）：`frame_ms ≈ 4.09 + 2.83·MP`（R²=0.99，
  填充率主导）；后处理 1 MP ≈ 2.5 ms 上界（bloom 0.2 ms）；输出分辨率边际 0.2–0.6 ms/MP。

## 第十三轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                  # → 04-output/CIELO.html（986.5 KB，单文件）
node tools/checkall.mjs         # 30 项几何/数据体检
node tools/mobile-check.mjs     # 触屏 + 画质断言 + 主题航线 + 桌面回归（需要 Chrome，约 4 分钟）
node tools/mem-check.mjs        # 内存/完整性验收（受限堆手机模拟 + 桌面）
node tools/quality-check.mjs --tag=baseline --mobile   # 图像指标（锐度/像素化/锯齿），需先起 serve
node tools/perf-split.mjs       # 渲染成本曲线（分辨率 × 世界/天空/后处理开关）
node tools/serve.mjs --host=0.0.0.0
~~~

新 URL 参数：`?q=low|mid|high`（画质档）、`?px=<像素数>`（强制场景预算）、`?gputarget=<ms>`（强制自适应目标）、
`?adaptlog`（控制台打印每次调节窗口的 gpu/预算/动作）。HUD 现在显示 `FPS / gpu ms · cpu ms / 场景 MP · 输出 MP`。

## 第十三轮已知遗留 / 注意

0. **真机验证已通过（2026-11-25 晚）**：用户在手机上实测后反馈「**手机测试效果可以**」——第十三轮画质
   系统验收通过，不再有「建筑粗糙」问题。这一轮的技术结论可以当作后续轮次的基线：
   **动渲染管线（`src/main.js` 的分辨率模型 / 后处理 / 三档）前先跑 `node tools/quality-check.mjs` 留一份指标**，
   改完再对比，别把手机上的清晰度改回去。下一轮（Round 14 · 内容轮）的开场词见
   [03-notes/round14-kickoff-prompt.md](03-notes/round14-kickoff-prompt.md)。
1. **真机帧率仍未测**：只有桌面 GPU 的 GPU ms 与拟合曲线。等 Round 14 新建筑加完，
   再在真机看右上 HUD（`FPS / gpu ms · cpu ms / 场景 MP · 输出 MP`）记录「室外杂乱机位 / 室内」两组数；
   若 `?diag` 里 `sceneEff` 明显低于 `px0`，说明该机型需要在 `src/main.js` 的 `TIERS` 里调低 `gpuMs` 或 `px0`。
2. **首次打开可能先抖 1–2 秒**：自适应收敛期（每 0.5 s 一个窗口），之后稳定；第二台次打开走
   `localStorage` 的已测最优点，抖动基本消失。
3. **放大 pass 的成本上限**：输出 2.2–3.0 MP × 5 tap 在极弱 GPU 上可能 3–10 ms；`outMul` 会兜底
   （输出降到 ~62%²），观感会退一点但不会卡死。
4. **手机默认档仍不是 1:1**：默认精细是「1.4× 上采样 + 输出锐化」；要真 1:1 得用「精细」并让
   自适应把场景预算顶到输出像素（强机型可以）。再往上要移动端几何降级（第十二轮遗留）。
5. **背面剔除不可用**：实测 winding 不一致（view 0 有 12.4% 像素差、view 40 有 28.3%，是墙上的洞），
   修 winding 等于重写全部 module 顶点顺序 —— 已放弃，开关删除，别再试。详见技术记录 §4。
6. **天空后置的深度契约**：天空顶点 z 固定 1.0（= 清屏深度）、必须在所有写深度的实体之后、透明 billboard
   之前画。以后若加「半透明但写深度」的物体，要复查这个顺序。
7. **画质档是设备级持久化**：用户选了「精细」下次打开仍精细；清 localStorage 恢复默认。开局 <30 fps
   时自动降一档（不写 localStorage）。
8. **`W.scale` 语义变了**：现在是「场景像素 / CSS 像素」，可能 >1（旧版 ≤1）。旧的脚本/文档若用
   `scale` 判断画质请改用 `__cielo.stats()` 的 `outW/outH/outPx/scenePx/sceneEff`。
9. 本轮没动任何几何/抄本/航线/明信片内容，`checkall` 30 项全过；明信片改为「把场景预算临时抬到输出像素」
   再 `readPixels`（更清晰，尺寸仍是 1440×960 卡片）。

---
# 交接 · 天空鲸城「CIELO」（2026-11-25 凌晨，第十二轮：手机崩溃（内存）修复 + 主题航线）

> **2026-11-24 23:37**：用户：「先解决两个问题，我发的图片，**1 是在手机上的 chrome 打开崩溃问题**，
> https://lb290.github.io/code-animation/04-output/CIELO.html 这个。**2 是用手机自带浏览器打开没有显示教堂，
> 火车站，大剧院**，打开的是这个地址 …。**解决之后提交推送代码，然后再按产品需要的功能迭代开发**。」
> 配图：① 安卓 Chrome 崩溃页（sad tab）；② 自带浏览器能进城市但 cathedral / station / opera 缺失。
> 施工合同：[03-notes/cielo-round12-mobile-oom-brief.md](03-notes/cielo-round12-mobile-oom-brief.md)。

## 第十二轮现状（先读这段）

- **根因是构建期内存峰值，两个现象同一个病**：桌面打开成品后 `usedJSHeapSize = 1276 MB`（安卓 Chrome renderer 堆上限通常 300–500 MB → 整页 OOM/sad tab）；`src/geo.js` 的 `B` 把顶点 push 进普通 JS number 数组 —— 205 万三角 = 6770 万个 double（542 MB）+ 610 万索引（49 MB），上传前再整块拷 Float32Array/Uint32Array（296 MB）。自带浏览器没崩到底，是因为 `world.js` 的 `tag()` 捕获模块异常后继续构建，内存耗尽时刻落在最后几个模块 → cathedral(122,824) / station(101,910) / opera(101,695) 静默缺失。复现：`--js-flags=--max-old-space-size=350` 时只有 city 模块打印完成，之后构建卡死。
- **修复（只改内存，不动内容）**：`B` 增加 `chunked` 模式（Float32Array/Uint32Array 分块 + 每块有效长度 `used[k]`）；`gl.js` 新增 `meshChunked()`（bufferData 定长 + 逐块 bufferSubData）；`world.js` 按 20 万三角预算在模块边界分批上传（本轮 **7 批**，`world.meshes`），上传后 `reset()` 复用块、构建结束 `release()`；`main.js` 主渲染/阴影 pass 遍历 `world.meshes`。
- **数字**：JS 堆 **1276 MB → 29 MB**；构建 2155 → 1551 ms；静态三角 **2,048,729 不变**；draw calls **60 → 66**；单文件 `04-output/CIELO.html` **978.0 KB**。
- **静默失败变可见**：新增 `ctx.failures`（模块构建失败 / GPU 上传 `gl.getError()` 非零），`?diag` 显示「世界批数 / 构建 ms / JS 堆 / 失败列表」，控制台同步告警。
- **开机画质探测**改为跳过前 40 帧再取 120 帧平均，且**只降不升**（触屏默认 low；自动升档会改变用户看到的画质与发热，要更高画质用 `?q=mid|high`）。
- **新体检**：`tools/geo-acc-check.mjs`（跨块时 chunked 输出与普通数组逐字节相同、`used[]` 覆盖率、`reset()` 复用一致）与 `tools/mem-check.mjs`（受限堆 350 MB 手机模拟 + 桌面，15 条断言：构建完成/无模块失败/分块生效/内容完整/堆 <300MB/帧循环/无异常）。`checkall` 现 **30 项**。
- **产品改进 B「主题航线 · 导览巴士」**（本轮推进）：`src/routes.js` 三条航线（建筑朝圣 7 站 / 童话奇观 7 站 / 云端秘境 5 站，19 站覆盖 16 个抄本页）；抄本头部「主题航线」面板 → 启程 → 相机 `cam.setView()` 逐站过渡 + 停留 12–16 s；顶部航线条显示「第 N / M 站 · 站名」，可暂停/继续/退出/读这一站；手动操作（摇杆/拖视角/WASD/观景键）在镜头稳定 2.4 s 后被判「用户接管」自动退出。`?route=architecture|wonder|secret` 可直接启程（截图/演示）。
- **验收**：`node tools/checkall.mjs` **30/30 PASS**；`node tools/mobile-check.mjs` 全 PASS（新增航线断言：启程 → 18 s 内推进到第 2 站 → 手动拖视角自动退出）；`node tools/mem-check.mjs` **15 PASS / 0 FAIL**；旧 vs 新构建同机位截图（view 0/40/70，1280×720，`?noui&freeze=2&tod=day`）**逐像素一致（max diff 0–1）**；手机模拟（`--mobile --touch --dpr=2`、`--js-flags=--max-old-space-size=200`）全量三角、21 模块、`ctx.failures=[]`、JS 堆 29.3 MB。

## 第十二轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                  # → 04-output/CIELO.html（978.0 KB，单文件，7 批几何）
node tools/checkall.mjs         # 30 项几何/数据体检
node tools/mobile-check.mjs     # 触屏 + 主题航线 + 桌面回归（需要 Chrome，约 4 分钟）
node tools/mem-check.mjs        # 内存/完整性验收：受限堆手机模拟 + 桌面
node tools/serve.mjs --host=0.0.0.0
~~~

URL 新增：`?batch=<tri>` 调分批上传预算（默认 200000，调试用）、`?route=architecture|wonder|secret` 直接启程主题航线（可配 `?freeze=` 截图）。

## 第十二轮已知遗留 / 注意

1. **显存没变小**：顶点缓冲仍是 2.05M tri（≈271 MB VBO + 25 MB IBO，7 个 buffer）。本轮修的是 JS 堆崩溃；若真机仍报 `CONTEXT_LOST_WEBGL`，下一步做**移动端几何降级**（从 city 776k tri 起按档减细分，不删内容）。
2. **城市单批 776,371 tri**（≈103 MB JS 峰值）：批次边界落在模块边界上，city 一个模块就超预算，所以它是单批上限。要更小只能把 city 内部再切段（需给模块加 flush 钩子）。
3. **航线条在窄屏**（`max-width:820px`）贴底显示；真机若与明信片/卡片遮挡再上移。
4. **航线站间是直线镜头过渡**（只过渡位置不做避障），会穿墙 —— 属「导览车」可接受范围；退出航线**不恢复**用户原机位（退出即停在当前站，想回去按露台/观景键）。
5. **抄本不自动打开**：原方案写「每站自动翻页」，实现改成航线条上的「读这一站」按钮（抄本是全屏面板，自动打开会挡住要看的画面）；抵达仍静默记为已显影。
6. **真机帧率仍未测**：只有 headless 相对数据（1280×720：high 17.8 ms/帧）。下一轮请真机 `?perf=1` 记录三档 × 3 观景点。
7. **lore 的 `zone.view` 有多处与观景点序号错位**（如 cathedral→43、opera→54、throne→25），航线按名字/语义配对、用 lore id 打开，不依赖 `zone.view`；下一轮若改抄本 zone 需同步复查 routes-check。

---
# 交接 · 天空鲸城「CIELO」（2026-11-24 晚，第十一轮：安卓平板 + 抄本「景」+ 沙龙星空）

> **2026-11-24 · 第十一轮**：用户：「你作为产品负责人兼技术，继续完善天空鲸城。① 提交并推送代码；② 规定好工作记录格式，为了新开会话也能知道项目情况；③ 天空鲸城需要支持安卓平板使用，局域网连接电脑访问或安卓平板独立运行都可以；④ 你再列出两个产品改进方案并推进一个。」
> 中途追加：⑤「游览中，把建筑的介绍详细……这样标准的介绍就挺好。然后才是跟这个地点有关的故事。」⑥「音乐沙龙的天花板的银河不好看。星象剧场的星空就挺好看的。」
> 施工合同：[03-notes/cielo-round11-android-brief.md](03-notes/cielo-round11-android-brief.md)；记录规范：[03-notes/worklog-format.md](03-notes/worklog-format.md)；产品方案：[03-notes/cielo-product-ideas.md](03-notes/cielo-product-ideas.md)。

## 第十一轮现状（先读这段）

- **安卓平板/手机触屏**（新模块 `src/touch.js`，只在 `html.touch` 下启用）：左半屏按住 = 模拟量摇杆（推得越远越快），右半屏拖动 = 环视（`cam.onMouse` 增益 1.65），右侧「升/降」按住升降，底部 11 个按钮（巡游 / ‹景 / 景› / 导览 / 昼夜 / 烟花 / 摄影 / 明信片 / 露台 / 帮助 / 全屏）。触屏不再请求 pointer lock；桌面端一条触摸事件都不注册。
- **移动质量档**（`src/main.js` 顶部 `TIERS`）：high（阴影开、倍率 0.55–1.0）/ mid / low（关阴影、倍率 0.40–0.68、点光 8、关 FXAA）。触屏默认 low，桌面默认 high；`?q=low|mid|high` 可强制；开局 150 帧按实测帧时间自动调一档（>40 ms 降 low，触屏 <18 ms 升 mid）。
- **PWA / 平板独立运行**：`04-output/cielo.webmanifest` + `cielo-sw.js` + `assets/pwa/icon-{192,512,maskable-512}.png`（图标是鲸背城机位渲染出来的）。GitHub Pages（https）可「添加到主屏幕」，装好后断网可开；`?sw0` 可关。局域网仍是 `node tools/serve.mjs --host=0.0.0.0`（会打印 `http://192.168.x.x:8099/CIELO.html`），http 下浏览器不允许安装/离线缓存，页面照常能玩。
- **抄本「景 → 故事」**：新增 `src/lore-scene.js`（**自动生成**，31 页 / 10,717 字，单一事实源 `03-notes/lore-scene/group-*.json`，用 `node tools/build-lore-scene.mjs` 合成）。guide.js 渲染顺序：标题/引言 → 「景 · 建筑与场景」2–4 段 → 「故事 · 记载」原有 body → 去这里。触屏抄本加了 ✕、上一页/下一页/预读全部。
- **音乐沙龙天花板**（`palace-chambers.js` `cosmosCeiling`）：撤掉 round-9 的宽半透明银河带（用户说像塑料膜），改成星象剧场 `glass-orbital.js skyChart` 的做法：880 颗小星（银河走向上密度渐增）+ 14 颗带光晕与四芒十字的亮星 + 3 组金色星座 + 2 条流星 + 用多层渐变圆盘堆的柔边星云（无硬边色带）。salon 模块 132,264 → **151,610 tri（+19,346，预算 +28,000 内）**，`salon-cosmos-check` 780/780 天花板覆盖 PASS。
- **产品改进 A「明信片工坊」**（新模块 `src/postcard.js`，本轮推进）：任意机位按 `C`（触屏「明信片」）→ 1440×960 明信片（纸边/金框/院徽/编号），画面只取 WebGL 帧缓冲不含 UI；低画质档临时抬到 1.0 倍渲染一帧再截；地名按城区锚点判断（11 片城区，阈值外「云端漫游」）；保存 PNG 或 Web Share 分享。方案 B「主题航线 · 导览巴士」写入 [03-notes/cielo-product-ideas.md](03-notes/cielo-product-ideas.md) 留待下一轮。
- **验收**：`node tools/checkall.mjs` **28/28 PASS**；新增 `node tools/mobile-check.mjs`（CDP 移动视口 + 触摸模拟：触屏层/质量档/摇杆位移/拖拽转向/抄本「景」段/明信片出片/PWA 离线缓存 + 桌面零回归，全 PASS）；单文件 `04-output/CIELO.html` **957.9 KB**；观景点 80、抄本 31 页。

## 第十一轮修订 · 真机试用反馈（2026-11-24 深夜）

用户第一次在手机上试用后提了 4 点，本轮已全部处理：

1. **「手机上的单文件少了大教堂/宫殿一层/茶席」**：同一份构建在 file:// 下实测静态三角 **2,048,729**、抄本 31 页，内容是全的——根因是拷到手机上的是旧构建（或传输不完整）。已加两样东西便于自查：标题页/帮助面板显示**构建戳**（如 2026-11-24 14:57 · 6ab0ef8），以及 `?diag` 诊断面板（构建、协议、静态三角、actor 数、观景/抄本页数、绘制次数）。打开 LAN 版/Pages 和手机版各看一眼，构建戳或三角数不一致就是旧文件。
2. **导览内容默认不显示**：抵达不再自动弹卡片，只静默记入抄本；右下 ☰ 菜单挂「新」角标（桌面是左下角「抄本 · N 条新记载」小胶囊），点开才读。旧的自动卡片行为保留为 `?cards=1`。
3. **按钮太占地方**：底部 11 键动作条默认收起，只留右下角 ☰；点开是动作条，选完自动收起。升/降键保留在右缘（飞行时要一直按）。
4. **不能边飞边转视角**：代码本来就支持双手多点触控（本轮用 CDP 双指实测：左摇杆推进 + 右半屏拖动，位移与 yaw 同时变化），实际体感差主要来自按钮遮挡与视角增益偏钝；增益已从 1.65 提到 2.4，首次进入提示改成「右手同时拖动转视角」。

**新增验收**：`tools/mobile-check.mjs` 增加「菜单默认收起 / 点 ☰ 展开 / 选完自动收起 / 无自动卡片但有新记载角标 / 双指同时移动+转向 / 桌面构建戳」断言；28/28 体检仍 PASS。
## 第十一轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                 # → 04-output/CIELO.html（≈958 KB，单文件）
node tools/checkall.mjs        # 28 项几何/数据体检
node tools/mobile-check.mjs    # 触屏 + 桌面回归（需要 Chrome，1–2 分钟）
node tools/serve.mjs --host=0.0.0.0   # 平板联调，会打印局域网地址
# 抄本「景」文案改动后：
node tools/build-lore-scene.mjs && node build.mjs
~~~

桌面快捷键新增 `C` 明信片；触屏：左摇杆 / 右环视 / 右侧升降 / 底部动作条。URL 新增 `?touch=0|1`、`?q=low|mid|high`、`?sw0`、`?postcard=1`。

## 第十一轮已知遗留 / 注意

1. **真机帧率没测**：只有 headless 相对数据（1280×800，`--disable-gpu-vsync`）：high ~190/167 fps、low ~350/311 fps（v0/v7），相对约 1.8×；不代表安卓平板。下一轮请在真机 `?perf=1` 记录三档 × 3 个观景点的 fps 写回本文件。
2. **PWA 图标 404 只在本地 `serve.mjs` 默认根（04-output）出现**：manifest 图标用 `../assets/pwa/` 相对路径，Pages 上正确；本地要看图标用 `node tools/mobile-check.mjs`（它用仓库根作静态根）或 `node tools/serve.mjs --root=../../..`。
3. **bars 活动条在 390 px 竖屏会横向滚动**（手机横屏/平板无此问题）；如要更完美，窄屏改成两行按钮。
4. **音乐沙龙的星云**仍是"柔和色斑"，不是纯星点；若用户还想更"星象剧场"，下一步只保留星点+星座、把 10 团星云缩到 6 团、透明度再降 30%。
5. **触摸与键盘混用**：接上蓝牙键盘后按键仍可用，触屏层不会自动隐藏（不冲突，只是按钮还在）。
6. **iOS Safari 未适配**（用户只要求安卓）；PWA 的 `orientation: landscape` 在 iOS 上部分忽略。

---
# 交接 · 天空鲸城「CIELO」（2026-11-24 凌晨，第十轮：城市导览抄本 / 云上茶席）

> **2026-11-24 · 第十轮**：用户：「你作为产品负责人兼技术。继续制作天空鲸城。你最近的几次制作我很满意，尤其是 大教堂、音乐沙龙的宇宙顶和展示柜、奇幻「云端星象台」、玻璃宫殿1层爱丽丝奇境风格。天空鲸城内主要建筑、景点、场景的介绍和故事，我希望在游览的时候可以读到，你设计一下。然后其他方面，你继续按照美丽奇幻风格去创造吧。」

## 第十轮现状（先读这段）

- **导览抄本（按 G）**：src/lore.js 31 条记载 / 9 个区域 / 30 个抵达区域；src/guide.js 负责抵达检测、卡片、抄本 UI、进度；template.html 里有卡片与抄本两套 DOM/CSS。
  - 抵达：每 0.22 s 检一次，进入 zone 半径即"显影"。卡片 9 s 自动收起，两卡之间 6.5 s 节流，期间解锁的排进队列依次补弹（不会漏，也不会连弹）。
  - 抄本：左栏按区域分组（已抵达 / 未抵达 / 新），右栏正文 + "去这里（观景点 n）"；未抵达隐藏正文，U 预读全部；进度与预读开关存在 localStorage 的 cielo.almanac.v1 键里。
  - 夜间那一页由 guide.unlockSpecial("night") 在第一次按 N 到夜晚时解锁。
  - 按键优先级：抄本打开时 main.js 的 keydown 直接吞掉所有键（相机不动）：G / Esc 收起、↑↓ / Z X 翻页、U 预读。打开抄本会 exitPointerLock()。
- **云上茶席（src/tea-pavilion.js，本轮新模块）**：L.tea = { x:-240, y:128, z:-268 }，城西南高空的一座浮空小岛（岛上 r≈22 m）：八根金柱 + 浅玻璃穹顶 + 绸幔的开放茶亭、黑白棋盘露台、长桌（茶壶/茶杯/点心架/留声机/扑克牌）、镜池、三龛记忆瓶收藏柜、捧怀表的白兔先生、岛下一圈云。观景点 78「云上茶席」/ 79「茶席长桌」/ 80「镜池仰观」。
- **场景规模**：静态 2,044,187 tri（tea +38,319）、点光 194、静态 billboard 2,113、动态 actor 47、60 draw calls；单文件 04-output/CIELO.html ≈ 872 KB（r9 797 KB）。
- **体检 28/28 PASS**：原 26 个 + 新增 lore-check（数据完整性）+ tea-check（茶席几何，模块 owner 提供）。
- **观景点 80 个**（0..79）。

## 第十轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                 # → 04-output/CIELO.html（≈867 KB，单文件）
node tools/serve.mjs           # http://127.0.0.1:8099
node tools/checkall.mjs        # 28 个体检
# 冻结帧截图（?freeze= 时相机过渡不会推进：新场景用 view= 或 cam= 定位）
node tools/shot.mjs --url="http://127.0.0.1:8099/CIELO.html?noui=1&freeze=2&view=77&tod=day" --w=1280 --h=720 --out=a.png --do=wait:2600 --do=shot:a.png
~~~

浏览器快捷键：G 导览抄本（新）、N 昼夜、F 烟花、P 摄影、H 帮助；URL 参数不变（?view= ?cam= ?tod= ?freeze= ?noui= ?nomod=）。

## 第十轮已知遗留 / 注意

1. **抵达半径是按观景点位置估的**：露台一带 6 条记载彼此很近，一落地就会解锁 2–3 条（靠卡片节流 + 排队保证不连弹）。想更"慢热"就把 lore.js 里这几个 zone.r 调小（当前 8–42 m）。
2. **鲸与云海两页的 zone 很大**（鲸 r=260 以观景点 2 为心；云海是岛缘 r=120），只有真的飞过去/飞到岛缘才会触发。
3. **抄本关闭后不会自动重新锁定指针**，需要点一下画面（浏览器要求用户手势）。
4. **?freeze= 下相机过渡与昼夜过渡都不推进**（既有行为）：截图新场景用 ?view= / ?cam= / ?tod=，不要依赖 setView() 动画；抵达检测在冻结帧下用固定步长 0.24，所以卡片仍会出现。
5. **云上茶席在城西南高空**（y=128），从露台看不见（被大教堂挡住），从城西的观景点只能看到轮廓——发现路径是抄本 LORE 31 + 观景点 78–80。若要让它进主视觉，需要挪 L.tea 并同步 tea-pavilion.js 里的 CITY_A（朝城方位角）。
6. **茶席室内偏高亮**：玻璃穹顶是全透光材质，白天室内几乎没有暗部（想要更沉就降 tea-pavilion.js 的 M_GLASS emissive 或加顶棚软阴影）。
7. **77 机位远处天际线有一根塔尖**会从穹顶后探出一点（不属于茶席，是 city.js 的 distant skyline）——构图时已被云挡掉大半，可接受。
8. **抄本字体依赖系统宋体**（Songti SC / Noto Serif SC / 思源宋体），Linux/Mac 上回退 Georgia；正文宽度按 1070px 设，窄屏 820px 以下左栏收起。

---
# 交接 · 天空鲸城「CIELO」（2026-11-23 深夜，第九轮：彩色宇宙音乐厅 + 宇宙收藏展墙 / 车站二层浮空修复 / 玻璃宫上层星象台 / 深藏青黄铜双层列车 / 中央广场名广场化）

> **2026-11-23 · 第九轮**：用户五条要求：
> ①「刚才做的室内房间有星空顶的那间房，星空顶做成彩色宇宙的效果，有一面墙太空荡了，做成展览区，从宇宙收集来的奇幻物品。」
> ②「火车站二层楼梯的部分，东西浮空了，是为什么？」
> ③「玻璃宫殿的最上层的里面很空旷，并且有很大空间，你做成奇幻风格。」
> ④「火车按图片效果重做，做精细 …… 一节车头，三节车厢，车厢是双层的。」
> ⑤（附图「中央广场」）「地上有一些不整齐的栏杆，不美观。你参考世界著名的广场，把中央广场做好。」
> 施工合同 `03-notes/cielo-round9-brief.md`，静帧清单 `03-notes/cielo-r9-stills.json`，制作笔记 §12。

## 第九轮现状（先读这段）

- **① 音乐沙龙（`palace-chambers.js` 的 SAL，132,264 → 147,068 tri，+14,804）**：
  `skyCeiling()` 换成分层彩色星云顶 `cosmosCeiling()`（深靛紫底 + 品红/青绿/金橙/玫瑰星云 + 银河带 + 星核爆发 + 300 颗彩色星 + 流星），
  西墙（x=x0=11.15，原空白墙）改成**宇宙收藏展墙**：底护墙 → 7 个金龛展柜（瓶中星云 / 陨星碎片 / 被俘获的彗星 /
  星鲸之牙 / 星盘浑天仪 / 月光石 / 异星植物玻璃箱）→ 檐口 → 星图画廊 → 星座饰带 → 悬挂小行星；
  每个展柜有落地基座 + 金标签牌 + 玻璃顶盖（材质系统无透明，正面留空以便看到展品）。
- **② 车站二层浮空**：根因是**站台家具与 4 根车棚柱按等差网格摆放，没有避开楼板上的两个楼梯井开口**（详见下方「为什么浮空」）。
  修法：`station.js` 新增 `platformPlan()` 单一事实源（柱子/长椅/棕榈/行李/推车/时钟/站名牌/花箱/闸机全部井感知），
  井上方柱子改为边柱 + 转移横梁，井口补石材压边 + 连续栏杆（只在楼梯到达口断开）；三角 102,106 → **101,910（−196）**。
- **③ 玻璃宫上层（新模块 `src/glass-orbital.js`，+28,870 tri）**：鼓座/穹顶内部 y 50.7..104.8 的巨大空腔做成
  **云端星象台**：中央巨型黄铜浑天仪/太阳系仪（发光星体 + 行星 + 吊索连到灯笼顶）、y≈53.4 r17.2..20 的**观星回廊**
  （栏杆/望远镜/吊灯，8 根斜拉杆落在 round-6 的 y55.6 环廊下沿）、4 座浮空岛（苔藓/小树/发光果实）、
  300 颗星 / 9 组星座金线 / 8 件吊饰 / 月牙星笼；点光仅 3 个（ORB_POINTS），其余靠 emissive + 205 个 billboard。
- **④ 列车（`rail.js`）**：深藏青近黑 + 黄铜金 · Bell Époque 蒸汽快车。车头重建锅炉/黄铜箍/金冠烟囱/汽包沙箱/
  大前灯/排障器/司机室拱窗/三大动轮+导轮+连杆/缓冲梁；**3 节双层车厢**：两排拱窗（上层更华丽）、金窗框壁柱、
  黄铜腰线、弧形车顶气窗、风挡门、转向架、夜间暖黄窗光。动态三角 5,708 → **27,558**（车头 7,620 / 车厢 6,774+6,390），
  静态 rail 54,918 不变；车宽 3.21 m（限 3.24）、车体高 6.56/6.36 m、地板=轨面+0.62≈站台 28.40；
  间距 0.73 / 1.46 m；`TRAIN_METRICS` 单一来源，`WAKE_LAG`=60.52 与末节后端面一致。
- **⑤ 中央广场（`city.js`）**：删掉旧的 8 段碎弧栏杆（R=45.4、开口与街道无关）、24 个散点花箱、16 棵散树、8 张乱朝向长椅；
  改成一圈 **R=44 连续石栏杆 + 8 根墩柱 + 4 座 boulevard pylon**，只按**真实街口**开 6 个门（x=0 南北大道、z=−14/−60 两条横街）；
  两圈对称 parterre（大理石压边 + 修剪绿篱 + 草坪 + 花带），4 座成对雕像（r=18.5，喷泉轴线两侧）、8 盏铜黑路灯、
  16 张朝喷泉长椅、32 棵同尺寸行道树、16 个石台座修剪球；铺装整体抬到 y=0.075..0.158 并用同心环 × 扇区拼贴，
  **旧横街 0.05 路缘石不再戳出**；共享 rng 精确烧 40 次（后续街区不重掷）。city 三角 +13,952（plaza stage 19,156）。
- **场景规模（1280×720 headless）**：静态 **2,005,868 tri / 60 draw calls / CPU 3.7–9.2 ms**（v70 265 FPS、v7 162 FPS，其余 180–205）；
  点光 **188**、动态 actor 47；单文件 `04-output/CIELO.html` **797.0 KB**（round8 734.4 KB）。
- **体检 26 个全 PASS**：原 21 个 + 新增 `salon-cosmos-check` / `station-stair-check` / `glass-orbital-check` /
  `train-check` / `plaza-check`（统一用 `node tools/checkall.mjs` 跑）。
  为配合新内容，改了 3 条旧断言（都有注释）：`palace-chambers-check` 模块上限 140k→175k；
  `glass-dome-check` 的「palm-house 内部净空」y 带 23..57.4→23..46、upDome 射线到 46、
  玻璃宫点光数 8→8+ORB_POINTS（=11）。
- **观景点 77 个**（0..76；本轮新增 65 宫殿宇宙顶 / 66 宫殿宇宙收藏墙 / 67 车站楼梯井 / 68 车站列车特写 /
  69 列车车头特写 / 70–73 中央广场俯瞰·全景·大道·环廊 / 74–76 玻璃宫星象台·浑天仪·观星回廊）。
- **成品静帧 88 张**（77 观景点 + 顶视日夜 / 夜景露台 / 夜景银轨 / 夜景星顶 / 夜景展墙 / 夜景广场 / 夜景星象台 /
  夜景列车 / 夜景楼梯井 / 黄昏城市），`VIEW_PLAN=03-notes/cielo-r9-stills.json`，拼贴 `python tools/sheet.py`
  → `04-output/cielo/00-contact-sheet.png`（2130×6676）。

## 为什么车站二层「浮空」（给用户的答案）

二层家具（长椅/棕榈/行李）和 4 根车棚立柱过去是按**等差网格**摆的：柱子 x=30+8i、长椅 x=34+11i、棕榈 x=38+14i、行李 x+4。
但站台楼板上挖了**两个楼梯井**（x 36.5–48.5 / 67.5–79.5，z 范围见 `WELLS`）。网格不看洞口，于是 x=38/46、70/78 的柱子
和整排长椅/棕榈/行李正好画在洞口正上方，脚下没有楼板 → 悬空；另有两排长椅 z=−162.2 / −129.8 直接落在前后墙里。
现在柱子/家具全部经 `platformPlan()` 落位：与井口留 0.6 m、只在实心板上、不进墙；井上方车棚改边柱+转移横梁；
井口做石材压边 + 连续栏杆，只在楼梯到达口留口；`station-stair-check.mjs` 在真实几何上从每个 footprint 向下打射线证明有楼板。

## 第九轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                        # → 04-output/CIELO.html（797.0 KB，单文件）
node tools/serve.mjs                  # http://127.0.0.1:8099（已在跑就复用）
node tools/checkall.mjs               # 26 个体检（几何，纯 node，PASS/FAIL 汇总）
$env:VIEW_PLAN='03-notes/cielo-r9-stills.json'; node tools/final-stills.mjs   # 88 张静帧
python tools/sheet.py                 # 拼贴 → 04-output/cielo/00-contact-sheet.png
# 快速看图（绝对路径；SHOT_PORT 每次换一个，避免残留 Chrome 抢端口出现黑帧）：
#   node tools/look.mjs 'F:/AI/dsh/code-animation/04-output/_tmp' 'a=40,33,216|-60,29,199|60'
# 性能（bench 已改到 window.__cielo API）：
#   node tools/bench.mjs 'http://127.0.0.1:8099/CIELO.html?noui=1' '0,4,7,40,70,74' 1280 720 2000 default
~~~

浏览器快捷键不变：**N** 昼夜（白天 → 紫金黄昏 → 星空月夜）；**F** 烟花；URL 参数 `?tod=` `?fw=` `?freeze=` `?cam=` `?look=` `?fov=` `?view=` `?nomod=`。

## 第九轮已知遗留 / 注意

1. **展柜没有正面玻璃**：渲染器材质只有 `[emissive, gloss]`、无透明；正面玻璃会整块挡住展品，所以做成「金柱 + 两侧玻璃 + 玻璃顶盖 + 开放正面」。
2. **音乐沙龙点光已到顶（18 盏）**：`palace-chambers-check` 的 10..18 断言已满；以后任何模块再给套间加灯都要同步放宽。
3. **车站站台家具数量/位置变了**：长椅 8/侧、棕榈 2/侧、行李 2/侧、推车 1/侧、花箱 5/侧（井口那格有意跳过）；时钟/闸机已挪位。
   柱子轴线不完全在原 8 m 栅格上（井两侧是转移跨），近看个别柱头托架与雨棚玻璃肋不对位（纯视觉）。
4. **`glass-dome-check` 的 3 条断言被放宽**（见上）；以后若继续往鼓座内部加东西，注意「y 23..46 净空」这条仍然有效。
5. **星象台的吊索锚在 round-6 的环廊上**（`orbitalHangers()` 的 rod 终点 = r24.2 / y54.95）；内表面半径 DRUM_RIN 26.30 /
   DOME rx29.1 ry45.4 是复制值，landmark 改尺寸必须同步 `glass-orbital.js`。
   极端仰拍 fov ≥85 时画面最上缘会露出既有穹顶灯笼缺口，机位用 fov 78–82。
6. **列车车宽只剩 15 mm 余量**（3.21 / 上限 3.24）；车头↔首车间隙 0.73 m（联轴器尺度），要放松必须同时改
   `TRAIN_METRICS.spacing.first` 与 `buildRailway` 的 `FIRST`；`buildRailway` 仍显式烧掉 192 次共享 rng（不要删）。
7. **广场 6 个门的位置由真实街道决定**：z=−14 / z=−60 两条横街相对广场中心 (−46) 不对称，所以门角不是中心对称，
   但东西镜像严格成立；横街在广场内部被抬高铺装覆盖（广场是步行平台），街口以门柱+门槛收边。
8. **广场外林荫大道的既有深度冲突未动**（boulevard 0.025/0.04 与地面 y=0 叠层）；要修就把 boulevard 铺装整体抬到 0.055+。
9. **`buildPlaza` 固定烧 40 次共享 rng**（保证下游街区不重掷）；改广场时别动这个数。城市街景其余一切照旧。
10. `0x2` 级细节：`tools/_orbdbg.mjs` 是 orbital 施工期临时脚本，可删；`04-output/CIELO.<agent>.html` 是各施工员的分文件构建，最终交付只用 `CIELO.html`。

---
# 交接 · 天空鲸城「CIELO」（2026-11-23，第八轮：铁路改到宫殿背后 / 银钢高架 / 浅蓝科幻列车 / 宫殿一层后部五套间 / 新歌剧院）

> **2026-11-23 · 第八轮**：用户给了一张红框俯视图 + 五条要求：
> ①「你把铁路按我红色标记的路线改一下，现在从宫殿前面通过会影响宫殿的视野，改成从宫殿后面过去。
>    注意把相应的建筑移动一下，不要被火车穿模。」
> ②「高架铁路改成银色钢铁结构。」③「火车改成浅蓝色科幻样式。」
> ④「宫殿1层后面还有很多空间的房间室内没有制作，你按这个路径 `F:\AI\dsh\素材\图片\幻想城市\室内`
>    挑选一些图片作为参考，制作精美的房间，可以进入游览。」
> ⑤「其他主要的建筑，你再找一个，精细制作，可以进入游览。」
> 红框四边反推成世界坐标后（x≈−145..155 / z≈−154..205），只有**南段从 z=64 挪到 z≈200** 是真正要改的，
> 其余三边与旧环线几乎重合 —— 于是只重规划南段 + 两端过渡弯；施工合同 `03-notes/cielo-round8-brief.md`，
> 静帧清单 `03-notes/cielo-r8-stills.json`，制作笔记 `03-notes/cielo-production.md` §11。

## 第八轮现状（先读这段）

- 新模块：`src/palace-chambers.js`（132,264 tri：宫殿一层后部五间可进入豪华套房）、
  `src/opera.js`（101,695 tri：新建可进入的新巴洛克歌剧院）。
- 改线：`src/layout.js` 的 `L.railLoop` 由 82 点重写为 **112 点 / 全长 1263 m**：
  车站直线 z=−146 不变 → 东侧 x=163 延伸到 z=178 → **R=30 圆角** → **南直道 z=200（宫殿后墙 z=182 之后 17.3 m，
  x 133..−126）** → R=30 圆角 → 西侧 x=−156 → 原有西北圆角回车站。最小曲率半径 30 m。
  露台+宫殿被环线整个包住；露台视野带 z 50..92 / |x|<130 内 **0 个采样点**。
- 城市：`city.js` 露台保留区扩到 `|x|≤66 / z≥52`（旧弦让出的前庭不再长楼）；新增歌剧院保留矩形
  `[99,−58,72,82,4]`（按 opera 真实包络 x 67..131 / z −94..−22 反推）；楼栋仍用 `railRectDist()<6.0` 自动退让，
  换线导致街区 rng **重掷一次**（风格/大道/广场/地标不变）。
- 银钢高架：`rail.js` 本地色板换成四级银灰 + 枕木浅灰 + 栏杆顶杆铬色；桥侧檐口下加**青色能量灯带**绕全环。
- 浅蓝科幻列车：`buildLocomotive`/`buildCarriage` 整体重写（流线圆车体 + 收尖车鼻 + 包裹式驾驶舱 + 发光窗带 +
  青色能量线 + 裙板/转向架），**蒸汽系统删除** → 车尾能量尾迹 + 车头冷色火花（解析式）；
  车间距 17.0 / 17.7 m，列车总长 ≈76 m。
- 场景规模（1280×720 headless）：静态 **1,945,898 三角 / 60 draw calls / CPU ≈0.88 ms**，build ≈2.10 s；
  点光 **182**、静止 billboard **1766**、动态 actor 47；单文件 `04-output/CIELO.html` **734.4 KB**。
- **体检 21 个全 PASS**：palace / palace-hall / palace-salon / palace-base / palace-rooms / **palace-chambers** /
  glass-hall / glass-dome / terrace-set / whale / backcity / hero / doves / fish / giraffe / balloons / night /
  **rail-clear** / cathedral / station / **opera**。
- 铁路总检 `rail-clear-check`：城市 477 栋楼到真实曲线最近 **6.36 m**；歌剧院 30.0 m / 宫殿后墙 17.3 m /
  露台+宫殿保留盒 12.0 m / 大教堂 23.8 m / 玻璃宫 20.0 m / 摩天轮 9.5 m / 广场 54 m；桥墩 ≥1.6 m；
  车站段 81 个采样点笔直误差 **0.000 m**；
  **视野带 0 点 / 宫殿背后 270 点 / 八方向射线 8/8 打到环线**（这三条是本轮新增的断言）。
- 可进入性断言：宫殿套间 5 间房中心柱 y1.2..8.0 全空、门厅中心→各房中心射线 0 命中、6 面首撞法线朝内；
  歌剧院 16 段飞入射线 0 命中、外壳 83 条射线 0 泄漏、包厢/舞台/台口 0 命中。
- 观景点 **65 个**（键 1–9 / 0 + Z/X 循环）：49 银轨绕宫 / 50 宫后列车 / 51 列车过宫 /
  52 歌剧院正门 / 53 歌剧院全景 / 54 歌剧院门厅 / 55 歌剧院楼梯 / 56 歌剧院观众厅 / 57 歌剧院穹顶 /
  58 歌剧院舞台 / 59 歌剧院沙龙 / 60 宫殿回望套间 / 61 宫殿画廊 / 62 宫殿大楼梯 / 63 宫殿冬园 /
  64 宫殿书房 / 65 宫殿音乐厅（注：数组下标 0..64，上面是"第几个"）。
- 成品静帧 **73 张**（65 观景点 + 顶视日夜 / 夜景露台 / 夜景银轨 / 夜景套间 / 夜景歌剧院大厅 / 夜景歌剧院外观 /
  黄昏城市），`VIEW_PLAN=03-notes/cielo-r8-stills.json`，拼贴 `python tools/sheet.py`。

## 第八轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                        # → 04-output/CIELO.html（734.4 KB，单文件）
node tools/serve.mjs                  # http://127.0.0.1:8099（已在跑就复用）
node tools/rail-clear-check.mjs       # 铁路：真实曲线距离 + 视野带/宫殿背后/包住宫殿三条新断言
node tools/palace-chambers-check.mjs  # 宫殿套间：空腔/门洞视线/包络/确定性
node tools/opera-check.mjs            # 歌剧院：飞入射线/外壳/净空/确定性
# 73 张成品静帧（PLAN 里逐张带 v/cam/tod/freeze）
$env:VIEW_PLAN='03-notes/cielo-r8-stills.json'; node tools/final-stills.mjs
python tools/sheet.py                 # 拼贴 → 04-output/cielo/00-contact-sheet.png
# 快速看图（绝对路径输出目录；SHOT_PORT 换一个避免和别的任务撞）：
#   node tools/look.mjs 'F:/AI/dsh/code-animation/04-output/_tmp' 'a=40,33,216|-60,29,199|60'
~~~

浏览器快捷键不变：**N** 昼夜（白天 → 紫金黄昏 → 星空月夜）；**F** 烟花；URL 参数 `?tod=` `?fw=` `?freeze=` `?cam=` `?look=` `?fov=` `?view=` `?nomod=`。

## 第八轮已知遗留 / 注意

1. **换线导致街区重掷**：这是挪铁路的必然后果（与第七轮同理）。风格/大道/广场/地标锚点全部不变，
   但具体楼栋与第七轮不同；露台前的 z 52..92 现在是开敞前庭（刻意留空，别再加楼挡视野）。
2. **南直道离宫殿后墙只有 17.3 m**：再往回收会撞进"北区"最后一个街区带（z 196..226），
   所以 z=200 是几何上的折中；列车通过时从露台上看不见（在宫殿背后），从空中看是"银轨绕宫"。
3. **最小曲率半径 30 m**：60 m 长列车过弯有 ~0.9 m 弦切偏移，视觉可接受；再要更顺就把 R 提到 40，
   南直道可用的 x 区间会缩短（要把两端圆角再往外挪）。
4. **银钢在顶视里很亮**：俯视图里环线偏白（银钢 + 青色灯带的代价），斜视/透视下才读出钢结构；
   若想让顶视更清楚，把 `rail.js` 的 `S_LIT` 调暗 10~15% 即可。
5. **青色能量灯带是 MT.glow 几何**：夜里靠 bloom 发光，白天是浅青线；不要把它调成全白（会过曝成白线）。
6. **列车不再是蒸汽**：没有烟柱/汽笛火星了，改成能量尾迹 + 冷色火花；`tools/bench.mjs` 里的页面 API 仍是旧 `__sky`。
7. **宫殿套间与歌剧院都是"掏空 + 内装"**：套间把台基 back mass 换成绕 void 的块体（外观不变），
   门洞契约是 `palace-base.js` 导出的 `CHAMBER_DOORS`；歌剧院是全新体量，城市保留区已按它的包络重算，
   **以后调歌剧院尺寸必须同步 `city.js` 的 `[99,−58,72,82,4]`**，否则街区会被重掷进台阶。
8. **室内亮度仍是项目基线**：套间 albedo 0.42..0.53 / emissive 0.075..0.145；歌剧院中位反照率 0.46 / p95 0.60 /
   最大 emissive 0.14。别把 emissive 抬到 0.2+。
9. **点光候选 182 个、全局只取最近 12**：套间 15 盏、歌剧院 32 盏都排在最后，远处机位里它们挤不进前 12，属预期。
10. **新增模块用自己的本地 mulberry32**（套间 0x8f31a2c7 一类 / 歌剧院 0x3a71e5d9），不消耗 world.js 共享 rng；
    `world.js` 的两个新 tag 排在最后。
11. **宫殿台基外观包围盒不变**（palace-check 的 bbox 仍是 z 95.85..182.94），套间全在内部；`palace-base.js`
   的 `BASE_METRICS` 多了一项 `chamberDoors`，旧断言未改。

---
# 交接 · 天空鲸城「CIELO」（2026-11-22 深夜，第七轮：三个地标摆正 / 大教堂可进入 / 铁路重规划 / 车站可进入）

> **2026-11-22 深夜 · 第七轮**：用户给了一张俯视夜景截图，用红框圈了三个建筑：
> ①「图片是俯视图，红色圈住的几个建筑方向不正，你给摆正了。」
> ②「把教堂制作精美，可以进入。」
> ③「铁路的路线再规划下，不要让铁路火车直接穿透建筑。图片中右上方圈出的建筑，制作精美，可以进入。」
> 逐框对角核对：左框 = **大教堂**（L.cathedral）、上框 = **车站**（L.station）、右框 = **玻璃宫**（L.glassPalace）——
> 三者原来分别 rot=0.10 / 0.40 / -0.22，本轮全部 `rot = 0` 摆正。铁路整条环线按「圆角街道环 + 真实曲线预留」重规划，
> 车站正落在环线直线段上、列车从站内穿过；大教堂与车站都重建成**可进入**的豪华室内。
> 施工合同 `03-notes/cielo-round7-brief.md`，静帧清单 `03-notes/cielo-r7-stills.json`，制作笔记 `03-notes/cielo-production.md` §10。

## 第七轮现状（先读这段）

- 新模块：`src/rail-path.js`（铁路真实曲线唯一来源 + 点到曲线/矩形到曲线距离）、
  `src/cathedral.js`（122,824 tri：掏空可进入的哥特大教堂 + 内装）、`src/station.js`（102,106 tri：环线穿过的高架车站 + 售票厅/站台/车棚）。
- 改动：`layout.js`（三地标 rot=0、`station` 移到 **(58,-146)**、`railLoop` 换成 82 点解析路径、观景点 40→49、view 4 换机位、
  玻璃宫 11 个机位按 rot=0 重算）；`city.js`（铁路走廊改测真实曲线 ≥6 m、大教堂/车站矩形保留区 `RES_RECTS`、
  `nearLandmark()` 补矩形、修掉「挤压时 dd 算了却仍用 d」和「庭院塔 margin -3 绕过保留区」两个旧 bug）；
  `rail.js`（车站范围内不落桥墩）；`arch.js`（`buildBuilding` 可选记录 `ctx.footprints`）；
  `landmark.js`（删掉旧 `buildCathedral` / `buildStation`，只留玻璃宫 + 摩天轮；共享 rng 调用数不变）；
  `world.js`（末尾挂 `cathedral` / `station` 两个 tag）。
- 场景规模（1280×720 headless）：静态 **1,819,518 三角 / 5,317,789 顶点**，build ≈1.87 s；
  夜间另有独立夜窗层 12,750 三角 / 6,363 窗；单文件 `04-output/CIELO.html` **631.0 KB**（第六轮 558.6 KB），2.2M 上限余量约 38 万。
- **体检 19 个全 PASS**：palace / palace-hall / palace-salon / palace-base / palace-rooms / glass-hall / glass-dome /
  terrace-set / whale / backcity / hero / doves / fish / giraffe / balloons / night / **rail-clear** / **cathedral** / **station**。
- 铁路总检 `rail-clear-check`：城市 498 栋楼到真实曲线最近 **6.2 m**；大教堂 23.8 m / 玻璃宫 10.8 m / 露台+王宫 28 m /
  摩天轮轮盘 9.5 m（A 架 31 m）/ 下层露台碗 5.5 m / 广场 54 m；桥墩 ≥7.4 m；车站段 111 个采样点笔直误差 **0.000 m**；
  地标保留区内 0 栋楼。
- 可进入性已断言：大教堂 29 条门洞飞入射线 0 命中、中殿/侧廊/后殿空腔 0 顶点；车站列车包络（z -150..-142、y 27..35.5、
  x 22..94）0 命中、两端 12×14.55 m 车行拱 36 条射线 0 命中、售票厅中轴 0 命中。
- 观景点 **49 个**（键 1–9 / 0 + Z/X 循环；本轮新增 45–48：车站正门 / 售票厅 / 车站列车 / 车站车棚；41–44：大教堂全景 / 中殿 / 回望 / 拱顶；
  40：列车与露台）。
- 成品静帧 **57 张**（49 观景点 + 顶视日夜 / 夜景露台 / 夜景大教堂 / 夜景中殿 / 夜景车站 / 夜景烟花 / 黄昏），
  `VIEW_PLAN=03-notes/cielo-r7-stills.json`，拼贴 `python tools/sheet.py`。

## 第七轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                        # → 04-output/CIELO.html（631.0 KB，单文件）
node tools/serve.mjs                  # http://127.0.0.1:8099（已在跑就复用）
node tools/rail-clear-check.mjs       # 铁路 vs 城市/地标：真实曲线距离总检
node tools/cathedral-check.mjs        # 大教堂：门洞飞入射线 / 中殿空腔 / 包围盒 / 确定性
node tools/station-check.mjs          # 车站：列车包络 / 两端拱 / 售票厅 / 确定性
node tools/palace-check.mjs && node tools/glass-hall-check.mjs && node tools/night-check.mjs
# 57 张成品静帧（PLAN 里逐张带 v/cam/tod/fw/freeze）
$env:VIEW_PLAN='03-notes/cielo-r7-stills.json'; node tools/final-stills.mjs
python tools/sheet.py                 # 拼贴 → 04-output/cielo/00-contact-sheet.png
# 快速看图（绝对路径输出目录；SHOT_PORT 换一个避免和别的任务撞）：
#   node tools/look.mjs 'F:/AI/dsh/code-animation/04-output/_tmp' 'a=-20,40,40|-96,45,-40|64'
~~~

浏览器快捷键不变：**N** 昼夜（白天 → 紫金黄昏 → 星空月夜）；**F** 烟花；URL 参数 `?tod=` `?fw=` `?freeze=` `?cam=` `?look=` `?fov=` `?view=`。

## 第七轮已知遗留 / 注意

1. **城市街区重新掷了一次骰子**：铁路走廊预留改测真实曲线后 `freeSpace()` 的通过/拒绝变了，
   街区建筑的随机序列跟着变——风格/网格/大道/广场不变，但具体楼栋与第六轮不同。这是移动铁路的必然后果。
2. **顶视图里三栋楼已摆正**：大教堂/车站/玻璃宫 rot=0；但玻璃宫机位与内装世界坐标是按旧 rot 换算来的，
   以后再加玻璃宫机位请直接按 rot=0 世界坐标算（不要再套 frameMap 的旧符号）。
3. **铁路最小曲率半径 ≈31 m**（东北角）：60 m 长的列车过弯时车厢有 ~1.4 m 弦切偏移，视觉可接受；
   若要更顺，把 `layout.js railLoop` 第 36~40 点（x≈158~163 / z 34~56 那段）往外挪 3~5 m。
4. **北段 z=64 从露台前掠过**：这是绕开下层露台「碗」（z 71..78.6）与露台崖壁的必然结果，
   观景点 0「露台初见」前景会看到高架桥（刻意保留的构图，列车偶尔从眼前过）。
5. **车站车棚玻璃仍是不透明着色玻璃**（项目全局限制）：室内靠两端车行拱与站台层视角读出，
   拱内已加内层玻璃/内肋/端部钢桁架。
6. **车站前庭大台阶到 z=-106**（属 site 元素，超出建筑 footprint，但在 `city.js` 保留区 x18..98/z-168..-99 内）；
   车站建筑本体严格在 x[22.05,93.95] / z[-165.95,-126.02] / y≤56。
7. **车站站台边缘故意退 0.02 m**（z=-150.02/-141.98）以让整个列车包络盒全空；站台与桥面之间约 0.7 m 设备缝是刻意的。
8. **大教堂门平面在世界 z=-24**（立面塔楼 9 m 厚，穿过塔楼才是中殿；中殿 world z -33..-97，地面 y 0.8、拱顶 y 46）。
9. **室内偏亮仍是项目基线**：新两馆靠 albedo 0.42~0.50 + emissive 0.105~0.115 + 暖点光（大教堂 7 / 车站 8）+ 烛光 billboard。
   别把 emissive 抬到 0.2+，会白到读不出细节。
10. **点光候选更多了**：全局仍只有最近 12 个生效；大教堂/车站的点光在远处机位排不进去，属预期。
11. **新增文件都用自己的本地 mulberry32**（大教堂 0x7cad3d1、车站 0x57a7104e）；world.js 共享 rng 序列未被平移。
    `landmark.js` 里 3 处共享 rng 调用位置/次数不变。
12. `tools/bench.mjs` 里的页面 API 还是旧的 `__sky`，现在是 `window.__cielo`（本轮没修工具，量性能用 shot.mjs eval）。

---
# 交接 · 天空鲸城「CIELO」（2026-11-22 夜，第六轮：玻璃宫归中+热带温室 / 王宫两翼豪华厅 / 昼夜+夜灯+烟花）

> **2026-11-22 夜 · 第六轮**：按用户三条反馈做：
> ①「玻璃宫殿的圆顶有一部分伸出来悬空了，你把它移动到建筑的中心，把玻璃宫殿圆顶做精细豪华，
>    做成植物园热带温室的效果」；
> ②「王宫的宫殿还有一些房间空着，你把那些房间都制作精美可以进入游览」；
> ③「增加白天黑夜的切换，夜晚灯光效果，可以控制放烟花，鲸鱼城市也加上夜晚灯光效果」。
> 本轮把玻璃宫的鼓座/穹顶**归中**（原来整个上体量压在台基前缘、向街面悬挑 30 m），穹顶做成金肋水晶风格，
> 鼓座内部做成**可进入的热带温室**（16 樘开敞拱窗 + 室内雨林 + 台基顶热带花园环）；
> 把王宫两翼的**实心空房间**掏空成两间可飞入的豪华厅（东翼皇家图书馆、西翼大宴会厅），
> 正面各开 7.6 m 拱门；新增**三档昼夜切换**（紫金黄昏 / 星空月夜）、**城市+鲸背城夜灯**、
> **可控烟花**（F 键连发，夜晚自动）。观景点 **30 → 40**，成品静帧 **50 张**（40 日景 + 9 夜/烟花 + 黄昏）。
> 施工合同 `03-notes/cielo-round6-brief.md`，静帧清单 `03-notes/cielo-r6-stills.json`，
> 制作笔记 `03-notes/cielo-production.md` §9。

## 第六轮现状（先读这段）

- 新模块：`src/glass-greenhouse.js`（热带温室 + 台基顶热带花园，~90k tri）、`src/palace-rooms.js`（两厅内装 124,260 tri）、
  `src/daynight.js`（三档调色 + 3 s 过渡）、`src/night-lights.js`（城市夜窗层）、`src/fireworks.js`（解析式烟花）。
- 改动：`src/landmark.js` buildGlassPalace（鼓座/穹顶/灯塔/尖顶/螺旋梯归中 local z=-25 + 16 樘开敞 loggia + 穹顶金肋 +
  台基顶花园）；`src/palace.js`（两翼实心体量→外壳 + 正面拱门 + 调用 palace-rooms）；`src/terrace-set.js` 宫前花箱拆短让门；
  `src/main.js`（昼夜合成、夜窗层、烟花系统、N/F 键、太阳眩光改动态）；`src/palette.js`/glsl（uNight 系列）；
  `src/arch.js`（窗位收集）；`src/whale.js`/`whale-city.js`（鲸背城灯 22→120）；`template.html`（HUD/帮助/加载页）；
  `layout.js` 观景点 30→40；`final-stills.mjs` 支持逐张 PLAN（`VIEW_PLAN`）。
- 场景规模（1280×720 headless）：静态 **1,533,910 三角 / 60 draw calls（夜间 61）/ CPU ≈0.4–0.7 ms**；
  夜间另有独立夜窗层 **12,750 三角（6,103 窗）/ +1 draw call**；build ≈1.7 s；
  单文件 `04-output/CIELO.html` **558.6 KB**（第五轮 468.2 KB），2.2M 上限余量约 66 万。
- **体检 16 个全 PASS**：palace / palace-hall / palace-salon / palace-base / **palace-rooms** / glass-hall /
  **glass-dome** / terrace-set / whale / backcity / hero / doves / fish / giraffe / balloons / **night**。
- 可进入性已断言：玻璃宫温室门廊→鼓座大门→温室内中轴/跨天窗脊/仰视穹顶 0 面；王宫两厅四向入口射线 0 命中、空腔无残留。
- 观景点 **40 个**（键 1–9 / 0 + Z/X 循环）：
  0 露台初见 / 1 鲸临城上 / 2 大道长街 / 3 玻璃宫穹 / 4 高架列车 / 5 钟塔之下 / 6 云上鲸背 /
  7 城中俯瞰 / 8 少女与花 / 9 空中鱼群 / 10 长颈鹿 / 11 气球飘动 / 12 白鸽 / 13 少女与城 /
  14 宫殿门前 / 15 宫殿内厅 / 16 宫殿穹顶 / 17 写生角 / 18 宫殿全景 / 19 少女与宫殿 /
  20 宫殿基座 / 21 宫殿门厅 / 22 宫殿回廊 / 23 宫殿回望 / 24 宫殿王座 / 25 宫殿侧厅 /
  26 玻璃宫门廊 / 27 玻璃宫内厅 / 28 玻璃宫镜池 / 29 玻璃宫天窗 /
  **30 玻璃宫全景 / 31 玻璃宫鼓座 / 32 温室门口 / 33 温室雨林 / 34 温室穹顶 /
  35 王宫图书馆 / 36 王宫宴会厅 / 37 王宫两翼门 / 38 图书馆回望 / 39 玻璃宫前庭**。

## 第六轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                        # → 04-output/CIELO.html（558.6 KB，单文件）
node tools/serve.mjs                  # http://127.0.0.1:8099（已在跑就复用）
node tools/glass-dome-check.mjs       # 玻璃宫：归中/悬挑/温室净空/确定性
node tools/palace-rooms-check.mjs     # 王宫两厅：空腔/门洞射线/三角/确定性
node tools/night-check.mjs            # 昼夜调色/夜窗/烟花解析式/确定性
node tools/palace-check.mjs && node tools/glass-hall-check.mjs && node tools/terrace-set-check.mjs
# 50 张成品静帧（40 日景 + 9 夜景 + 黄昏；PLAN 里逐张带 tod/fw/freeze）
$env:VIEW_PLAN='03-notes/cielo-r6-stills.json'; node tools/final-stills.mjs
python tools/sheet.py                 # 拼贴 → 04-output/cielo/00-contact-sheet.png
# 快速看图（绝对路径输出目录；SHOT_PORT 换一个避免和别的任务撞）：
#   node tools/look.mjs 'F:/AI/dsh/code-animation/04-output/_tmp' 'a=4,33,90|-20,55,-200|62'
~~~

浏览器新按键：**N** 昼夜（白天 → 紫金黄昏 → 星空月夜，3 s 平滑过渡）；**F** 放烟花（一按连发 2~3 发，
夜晚每 6~12 s 自动一发）。URL 参数：`?tod=day|dusk|night`（定档）、`?fw=N`（预置 N 发，静帧用）、
`?fw=0`（完全关闭烟花）、`?freeze=N`（冻结时间，夜窗/烟花逐像素可复现）。

## 第六轮已知遗留 / 注意

1. **穹顶前后檐口各 2.45 m 是对称悬挑**：穹顶 r30 > 台基半深 25，归中后前后各 2.45 m 出檐（视觉上是檐口，
   不再是原来临街 30 m 的悬空）。若想收到 0，需要把穹顶 r 缩到 ≤27.5，会改标志轮廓——留作可选。
2. **玻璃穹顶/鼓座玻璃仍是"不透明着色玻璃"**（没有 alpha 混合）：温室效果靠 16 樘开敞 loggia + 台基顶浓密热带花园
   从外面读出来。要真正透明需要给 lit pass 加透明通道（排序/深度），本轮没做。
3. **螺旋梯踏步底面是白色平板**：个别低机位（如 view 3 仰视、view 39 前庭）会看到梯板从绿带里伸出来，
   不是新几何 bug；要更美需给踏步加金托架/雕花。
4. **室内偏亮仍是项目基线**：室内没有真实光照通道；新两厅靠 albedo 0.68~0.94 + emissive 0.10~0.14 + 暖点光；
   别把 emissive 抬到 0.2+，会白到读不出书架/挂毯细节。
5. **点光候选 114 个、只有最近 12 个生效**：新温室 8 盏、两厅各 7 盏，远处机位里它们排不进最近 12，属预期。
6. **夜间阴影关闭**（shadowOn=0）：夜景靠月光 + 自发光；白天逻辑与第五轮逐像素一致（C 已做同日对照）。
7. **烟花尺寸旋钮**：`src/fireworks.js` 的 `FW_LIMITS.sparkSize`（现 2.8 → 火花 2.5~4.3 世界单位）；
   不要单独放大 gSize 爆闪，会糊成星云。
8. **夜窗数量自适应**：城市窗户 17,610 个，超过 12,000 上限时按 stride 抽样（现 stride 2 → 6,103 窗）。
   以后再加城市窗户，夜景亮度会自动均摊，不会爆三角/预算。
9. **landmark 的 `wp` 已改为 inFrame 约定**（第五轮遗留的 frameMap 符号相反问题本轮一并修掉）；
   老工具 `glass-hall-check` 的 `toL` 仍是旧约定（只用于宽松 bbox 断言，未改别人的工具）。
10. **新增文件都用自己的本地 mulberry32**：不消耗 world.js 共享 rng；landmark/palace 的共享 rng 调用次数不变
    （glass 92 次、palace 0 次），所以第六轮没有平移任何旧模块的随机序列。

---

# 交接 · 天空鲸城「CIELO」（2026-11-22 傍晚，第五轮：宫殿 1 层豪华门厅 + 玻璃宫内装）

> **2026-11-22 傍晚 · 第五轮**：按用户反馈「继续改进天空鲸城。把宫殿的1层做豪华，可以进入游览
> （图1：宫殿下方大片空白挡土墙）」+「把图二的建筑（玻璃宫）做豪华，可以进入游览，
> 参考图3的内饰（深蓝+金、星空彩绘拱顶、黑白棋盘地面、金框怪兔画、拱门外绿色温室、漂浮扑克/茶杯）」，
> 做了两座**真能走进去的豪华室内**：
> ① **宫殿基座层（城市标高 y=0）**：台基掏空成 80×26×22.7 m 的入口大厅，从大道经挡土墙原有大拱门飞入；
>    城市面新增豪华基座立面（巨柱拱廊 / 壁龛雕像 / 大台阶 / 红旗 / 灯柱），内厅有棋盘大理石、金柱拱廊、
>    3 层金格天窗、11.6 m 环廊 + 两侧 45 级大楼梯、后墙 4.4 m 雕像、中央喷泉、5 组吊灯。
> ② **玻璃宫（图2）**：台基由实心块改成壳 + 真门洞 + 敞开金门 + 台基顶玻璃天窗脊；内装是参考图风格的
>    **蓝金奇幻温室大厅**：黑白棋盘地面、镀金拱廊、深蓝+紫粉星云+620 金星的彩绘拱顶、中央玻璃天窗井、
>    青绿温室拱窗、12 幅金框怪奇画（兔/猫/风景）、8 座兔雕像、8 盏烛台吊灯、漂浮扑克与茶杯、镜池莲花喷泉。
> ③ **露台层圆厅 1F 豪华化**：王座+华盖、红金地毯、天鹅绒家具、金框画/镜、蓝织锦、6 盏吊灯、入口金门侍卫。
> 观景点 **20 → 30**；点光名额 8 → 12。施工合同 `03-notes/cielo-round5-brief.md`，
> 制作笔记 `03-notes/cielo-production.md` §8。

## 第五轮现状（先读这段）

- 新模块：`src/palace-base.js`（67,196 tri）、`src/palace-salon.js`（66,056 tri）、
  `src/glass-hall.js`（82,241 tri）、`src/palace-forecourt.js`（lead，5,095 tri）。
- 改动：`src/palace.js` buildPodium（台基挖空 + 门洞）；`src/landmark.js` buildGlassPalace
  （台基壳 + 门洞 + 金门 + 天窗脊，外观其余未动，+1,350 tri）；`src/main.js` + `glsl/lit.fs.glsl` /
  `glsl/whale.fs.glsl` 点光 8→12；`src/world.js` 末尾追加 4 个 tag；`src/layout.js` 观景点 20→30；
  `template.html` 加载页提示；`tools/final-stills.mjs` 0..29。
- 场景规模（1280×720 headless）：静态 **1,298,865 三角 / 59 draw calls / CPU 0.47 ms**；build 1.37 s；
  单文件 `04-output/CIELO.html` **468.2 KB**（第四轮 362.3 KB）。2.2M 上限余量约 90 万。
- 可进入性已断言：宫殿基座 (0,2,60)→(0,3,96)→(0,4,101) 0 遮挡；玻璃宫 local (0,3,6)→(0,4,-10)→(0,5,-30) 0 面；
  抬头天窗视线、后墙绿色温室拱门视线均 0 面。
- 观景点 30 个（键 1–9 / 0 + Z/X 循环）：
  0 露台初见 / 1 鲸临城上 / 2 大道长街 / 3 玻璃宫穹 / 4 高架列车 / 5 钟塔之下 / 6 云上鲸背 /
  7 城中俯瞰 / 8 少女与花 / 9 空中鱼群 / 10 长颈鹿 / 11 气球飘动 / 12 白鸽 / 13 少女与城 /
  14 宫殿门前 / 15 宫殿内厅 / 16 宫殿穹顶 / 17 写生角 / 18 宫殿全景 / 19 少女与宫殿 /
  **20 宫殿基座 / 21 宫殿门厅 / 22 宫殿回廊 / 23 宫殿回望 / 24 宫殿王座 / 25 宫殿侧厅 /
  26 玻璃宫门廊 / 27 玻璃宫内厅 / 28 玻璃宫镜池 / 29 玻璃宫天窗**。

## 第五轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                       # → 04-output/CIELO.html（468.2 KB，单文件）
node tools/serve.mjs                 # http://127.0.0.1:8099（已在跑就复用）
node tools/palace-base-check.mjs     # 基座立面 + 门厅：三角/bbox/门洞净空/确定性
node tools/palace-salon-check.mjs    # 圆厅陈设：三角/中心保护/彩窗净空/确定性
node tools/glass-hall-check.mjs      # 玻璃宫内装：三角/门洞净空/天窗/飞入射线/确定性
node tools/final-stills.mjs          # 30 个观景点静帧 → python tools/sheet.py 拼贴
# 任意机位快速看图（注意输出目录给绝对路径）：
#   node tools/look.mjs 'F:/AI/dsh/code-animation/04-output/_tmp' 'a=0,4,99|0,8,117|84'
~~~

## 第五轮已知遗留 / 注意

1. **室内必然偏亮**：lit.fs 的 key light 对朝上面照加光，室内没有真实光照通道；新室内全部靠
   albedo 0.42~0.62 + emissive ≤0.135 + 点光/烛光 billboard 压住，别把 emissive 调回 0.17+，会白到看不清细节。
2. **点光 95 个、只取最近 12 个**：深室（宫殿门厅 26 m、玻璃宫内厅 46 m）远端只靠自发光；加灯要顺着动线放。
3. **玻璃宫 inFrame rotY 与 landmark frameMap 符号相反**：glass-hall 用 inFrame 约定
   （local X→(cos,0,sin)）；后续往内厅加点光/家具别混用公式，否则整体偏 ~5 m。
4. **台基挖空是"块体重拼"**：palace.js buildPodium 现在由侧块/后块/顶板/前墙 5 块组成，
   改尺寸要同步 `PAL.base.hall` 与 palace-base.js 的墙位（内墙比空腔缩 0.2 m 防闪面）。
5. **挡土墙前不可贴面**：新立面全部在 z≤92.2，与 z=92.6 的墙留 0.25 m；改立面别越过 92.28。
6. **玻璃宫天窗脊有 14 m 在鼓座投影里**：正立面看不到（只有侧后/空中），这是原图布局（穹顶压台基前缘）。
7. **漂浮扑克/茶杯是静态几何**：想要动感要改成 actor（可缓慢升降/自转）。
8. **新模块 rng 全部本地 mulberry32**：不消耗 world.js 的共享 rng，加模块请继续保持；
   world.js 里新 tag 依旧排在最后。
9. **静帧 freeze=9**：花瓣 billboard 在 freeze=3 时可能贴镜头；重拍用 `VIEW_Q="freeze=9"`。

---

# 交接 · 天空鲸城「CIELO」（2026-11-22 下午，第四轮：可进入的欧式宫殿 + 少女写生角）

> **2026-11-22 下午 · 第四轮**：按用户反馈「女孩所在的平台和楼房，做成立体的，能进入的豪华建筑，
> 欧式宫殿；女孩旁边有画架、圆桌椅，地上有植物」，把原来 z=124 那道 **4.6 m 厚的扁平宫殿墙**
> 换成一座**真正能飞进去的宫殿**：30 m 石砌台基 + 6 柱门廊 + 三角山花 + 蓝石板穹顶（开放采光洞）
> + 两翼曼萨德 + 两端角楼 + **直径 30 m 的圆厅内装**（12 柱柱廊 / 壁龛雕像 / 鼓座高窗 / 藻井穹顶 /
> 地面大理石拼花 / 后龛彩窗 / 金色吊灯）；少女旁边加了**画架（带画布/颜料箱/调色板）、欧式圆桌椅、
> 盆栽/花池/宫殿前花箱**。观景点扩到 **20 个**（新增：宫殿门前 / 宫殿内厅 / 宫殿穹顶 / 写生角 /
> 宫殿全景 / 少女与宫殿）。施工契约在 `src/palace-plan.js`，制作笔记见 `03-notes/cielo-production.md` §7。

## 第四轮现状（先读这段）

- 新模块（4 个）：
  - `src/palace-plan.js`（lead 写，**契约**：PAL 尺寸表 + PC 色板 + PM 材质 + pAt/pBox/palaceFrame/YAW）
  - `src/palace.js`（81,528 tri，导出 `buildPalace`）：台基 / 中央主体 / 真开洞大门+筒拱隧道 /
      6 柱门廊+山花 / 两翼+曼萨德 / 端楼 / 鼓座+穹顶（顶部开放采光洞）/ 圆厅结构壳
  - `src/palace-hall.js`（35,025 tri，`buildPalaceHall`）：圆厅内装（12 柱、檐部、10 壁龛+雕像/镜板、
      12 樘鼓座高窗、内穹顶藻井、地面拼花、后龛彩窗、吊灯、室内 10 盏点光）
  - `src/terrace-set.js`（27,834 tri，`buildTerraceSet`）：画架+画布+颜料箱/调色板/笔筒、圆桌+3 椅+
      茶具/画册/烛台、观赏树/盆花/花池/宫殿前两条长花箱
  - 工具：`tools/palace-check.mjs`、`palace-hall-check.mjs`、`terrace-set-check.mjs`、`look.mjs`（任意机位快速出图）
- 集成改动：`world.js` 末尾新增 3 个 tag（palace / palaceHall / terraceSet，放在最后，避免改变
  既有 city/hero/life 的 rng 序列）；`terrace.js` 删除旧 `buildFacade`（未调用的死代码一并清掉）；
  `city.js` 的保留区扩大为 x±60 / z 86..188（不再有街区穿进宫殿）；`life.js` 花瓣 z 上限收到 122
  （不让花瓣飘进圆厅）；`layout.js` 观景点 14 → 20；`final-stills.mjs` 拍 0..19。
- 场景规模（1600×900 headless / 1280×720 CPU 实测）：静态 **1,076,855 三角 / 317.4 万顶点 / 59 draw calls /
  CPU 0.70 ms**；build 1.28 s；单文件 `04-output/CIELO.html` **362.3 KB**（第三轮 277.7 KB）。
- 观景点 20 个（键 1–9 / 0 + Z/X 循环）：
  0 露台初见 / 1 鲸临城上 / 2 大道长街 / 3 玻璃宫穹 / 4 高架列车 / 5 钟塔之下 / 6 云上鲸背 /
  7 城中俯瞰 / 8 少女与花 / 9 空中鱼群 / 10 长颈鹿 / 11 气球飘动 / 12 白鸽 / 13 少女与城 /
  **14 宫殿门前 / 15 宫殿内厅 / 16 宫殿穹顶 / 17 写生角 / 18 宫殿全景 / 19 少女与宫殿**。
- 「能进入」是真的：露台 y=30 从 z=110 沿 +Z 直飞，穿大门（x±4.6、起拱 43.5、顶点 48.1 的筒拱隧道）
  进入圆厅；palace-check 用两条中心线射线 + 净空盒断言保证。圆厅顶部采光洞、后龛彩窗都能看到天空/光。

## 第四轮 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                     # → 04-output/CIELO.html（362.3 KB，单文件）
node tools/serve.mjs               # http://127.0.0.1:8099（注意：本项目的 serve 默认 8099 端口已在跑就复用）
node tools/palace-check.mjs        # 宫殿外观：面数/包围盒/门洞净空/大厅空腔/射线/确定性
node tools/palace-hall-check.mjs   # 圆厅：半径包络/采光洞净空/拼花半径/灯光数量/确定性
node tools/terrace-set-check.mjs   # 写生角：面数/包围盒/避让少女黑猫/确定性
node tools/final-stills.mjs        # 20 个观景点静帧 → python tools/sheet.py 拼贴
# 任意机位快速看图（不写 final-stills）：
#   node tools/look.mjs 04-output/_tmp "name=camX,camY,camZ|lookX,lookY,lookZ|fov"
~~~

## 第四轮已知遗留 / 注意（改之前看）

1. **宫殿正面是背光面**（太阳在 +Z，宫殿朝 -Z）：外观靠 `PM.*` 的自发光 lift + 门廊前 6 盏暖色
   `ctx.points` 提亮；改材质时别把 emissive 改成 0，否则整面墙会变成蓝灰剪影。
2. **门厅是真筒拱**（起拱 43.5 / 顶点 48.1）：palace-check 的顶点净空盒压到 y<43.4 + 中心线射线，
   不是「x±4.4/y31..46 全空」——因为半圆拱在 |x|=4.4 处拱面就是 44.84。想改平顶要同时改顶棚/肩角板。
3. **圆厅内装全在 r≤15.25 内**（palace-hall）；后龛彩窗在 z≈164.36（契约指定，单独豁免包络）。
   内壁/门洞/后龛口径由 palace.js 与 palace-hall.js 互锁，改任一侧要两边一起改。
4. **点光只有 8 个名额**（main.js nearestLights 取相机附近 8 个）：宫殿门廊补光 / 圆厅室内灯都靠
   这个名额，室内机位能看到，远处看不到——这是预期行为。
5. **花瓣/花雨是动态 billboard**：z 已限制在 52..122，但某个 freeze 时刻仍可能有花瓣贴着相机
   （静帧会看到一个很大的粉色椭圆）。拍静帧时换一个 freeze 值即可（final-stills 支持 `VIEW_Q="freeze=9"`）。
6. **侧视机位 (88,40,150) 会被城市 north-quarter 的楼挡住**（城市保留区只到 x±60）；干净侧视用
   `(100,52,205)→(30,42,138)` 或观景点 18（宫殿全景）。
7. **下层露台托座那只白色「碗」**（terrace.js buildLowerTerrace，z≈78.6）不是宫殿几何，低机位会看到。
8. 新模块的 rng 顺序：palace/palaceHall/terraceSet 都排在 world.js 最后，**新增模块请继续往后排**，
   否则会平移 hero/life 的随机数（第三轮的坑，见下）。

---

## 第三轮（历史）

> **2026-11-22**：按用户反馈「把鸽子、空中的鱼群、女孩、长颈鹿做精细，气球要飘动」，
> 重写了四个生灵模块和少女，并把栏杆气球做成真的钟摆动画。场景规模仍是一张静态世界 mesh
> （93.4 万三角）+ 46 个动态 actor（鱼 4 / 鸽 3 / 长颈鹿 16 / 气球 10 / 列车 5 / 摩天轮 2 / 鲸 5 / 飞艇）。
> 新增 6 个观景点（共 14 个）、视频逐帧工具与一版展示片。第三轮详情见 `05-daily/2026-11-22.md`。

- **少女 / 白鸽 / 空中鱼群 / 长颈鹿 / 气球**五个模块已拆分：
  `src/hero.js`、`src/creatures-doves.js`、`src/creatures-fish.js`、`src/creatures-giraffe.js`、
  `src/props-balloons.js`，由 `life.js` 统一调用。每个模块有独立 node 几何体检（`tools/*-check.mjs`）。
- 实例 shader `inst.vs.glsl` 支持三种形变 mode：0 鸟翼、1 鱼尾行波、2 布料慢飘；
  `InstActor.set(i, mt, phase, sway, alpha, mode)` 第 6 参是 mode。
- 观景点 14 个（`layout.js` L.views）：0–7 旧景，8 少女与花、9 空中鱼群、10 长颈鹿、11 气球飘动、
  12 白鸽、13 少女与城。键盘 1–9 / 0 + Z/X 循环。
- 展示片：`04-output/CIELO_天空巡礼.mp4`；相机路径 `03-notes/cielo-r3-video-path.json`；
  逐帧工具 `tools/capture.mjs`（forceTime + 路径 JSON），配乐工程 `.anyaudio/projects/prj_w9xatkb2`。

## 30 秒上手（第三轮版）

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs                 # → 04-output/CIELO.html（278 KB，单文件）
node tools/serve.mjs           # http://127.0.0.1:8099
node tools/final-stills.mjs F:/AI/dsh/code-animation/04-output/cielo/view   # 14 张静帧
node tools/hero-check.mjs && node tools/doves-check.mjs && node tools/fish-check.mjs
node tools/giraffe-check.mjs && node tools/balloons-check.mjs
~~~

第三轮新增/重要文件：
- `src/creatures-doves.js`、`creatures-fish.js`、`creatures-giraffe.js`、`props-balloons.js`
- `src/hero.js`（重写，16.8k tris）、`src/life.js`（拆分后的装配）
- `tools/capture.mjs`、`tools/final-stills.mjs`（14 机位）、五个 `*-check.mjs`
- `03-notes/cielo-round3-brief.md`（给子代理的契约）、`03-notes/cielo-r3-video-path.json`、
  `03-notes/cielo-r3-score.json`（配乐）

---

# 交接 · 天空鲸城「CIELO」（2026-11-21，第二轮：鲸鱼重做）

> **2026-11-21 下午第二轮**：按用户四条反馈（城堡太靠后 / 城堡下有块大圆盘土地 /
> 鲸鱼要放大好几倍、背上应该是另一个城市、角色城市只是众多鲸城之一 / 鲸鱼要更像更精细）
> 重做了整头巨鲸与它背上的城市。和「天空之城 · 灯祭」（CELESTIA）共用同一套自研单文件
> WebGL2 引擎思路，但美术、世界、内容模块全部重写。
> 参考图：`F:/AI/dsh/素材/图片/幻想城市/整体原图.png`（+ 建筑/、空中巨大鲸鱼/、高架铁轨火车/ 三组子图）。

## 30 秒上手

~~~powershell
cd F:/AI/dsh/code-animation/01-source/cielo
node build.mjs              # → 04-output/CIELO.html（单文件，双击离线可开）
node build.mjs --dev        # → 04-output/CIELO.dev.html（真实行号）
node tools/serve.mjs        # http://127.0.0.1:8111
node tools/whale-check.mjs  # 鲸 + 鲸背城市几何体检（面数/包围盒/NaN/栈泄漏/确定性）
node tools/backcity-check.mjs  # 鲸背城市单独体检（面数/占地/穿模/确定性）
VIEW_Q="freeze=8" node tools/final-stills.mjs 04-output/cielo/view   # 拍 8 个观景点
~~~

浏览器快捷键：WASD 飞行 / 鼠标 环视 / QE 升降 / Shift 加速 / 空格 自动巡游（108 s 一圈）/
1–8 观景点 / P 摄影模式 / H 帮助 / M 声音。

## 一句话现状

一座**浮在云海上的白金石造欧陆幻想都市**：30 m 高的弧形大理石露台（少女与黑猫在此）俯瞰
8 万面的城市 —— 120 m 哥特双塔金钟、125 m 白钢玻璃穹顶宫、钢桁架高架蒸汽列车、摩天轮、
广场喷泉、运河。**头顶巡游的是一头 780 m 的浮空巨鲸（局部 260 m × 世界 3 倍放大）**，
**背上驮着一座 236 m 长的人类尺度要塞城市**（73 m 哥特双塔大教堂、25 栋街区、城墙城门、
喷泉广场、花园），鲸背城市在鲸鱼局部空间里以 1:1 米制建造再缩进去；
**远空还有 4 头同样驮着城市的鲸** —— 角色所在的城只是众多鲸城之一。

## 2026-11-21 第二轮做了什么（鲸鱼重做）

| 用户反馈 | 做法 | 落点 |
|---|---|---|
| 城堡太靠后 | 城市整体前移到鲸背**前段**（局部 z≈0…+87，鼻子在 +130），从鲸头方向能看到正门；城中心 z=43 | `whale.js` `CITY_Z/CITY_Y`；`whale-city.js` 内部轴向布局 |
| 城堡下面的大圆盘 | 删掉旧 `ellipsoid` 圆盘地基，改成**贴合鲸背弧度的岩台**：石砌挡土墙（三段岩层）+ 岩石露头 + 藤蔓 + 外圈**鲸皮起隆**（蓝色皮肤鼓起来托住城市），台地只比城市大 1 m 左右 | `whale.js` `backShelf()` |
| 鲸鱼放大好几倍 | 局部 260 m → 世界 **780 m 长 / ~150 m 高**，腹部约 300 m 离地；巡游半径 340、高度 420，相机上限抬到 y≤1150，巡游样条能飞到鲸背高度 | `whale.js` `S=3.0`；`layout.js` `L.whale`；`camera.js` clamp + `TOUR` |
| 背上应该是另一个城市 | 新建 `src/whale-city.js`：**哥特双塔大教堂**（73 m、玫瑰窗、飞扶壁、金十字）+ 25 栋街区 + 城墙/城门/塔楼 + 喷泉广场 + 花园树木，约 **3.9 万三角形**；正面 +Z 朝鲸头 | `whale-city.js` `buildBackCity(b, rng, opts)` |
| 众多鲸鱼城市 | 远空加 **4 头鲸背城市**（低模剪影 + 尖塔群，各约 3 千面，不同轨道/高度/大小） | `whale.js` `POD` / `buildPodWhale()` |
| 鲸鱼要更像、更精细 | 重写躯体：钝头大嘴、宽阔背台、18 道**真实喉褶几何**、双喷气孔、眼睛、藤壶/旧疤；长胸鳍（bezier 弯叶）、**带缺口的宽尾鳍**（下垂）、后置钩状背鳍；深靛蓝背→钴蓝→水线青→近白腹的分色 + 纵向肌理；**专用着色器** wrap 主光 + 云层反弹光（俯视时腹部不塌成剪影） | `whale.js` `KEYS/surf/bodyColor/buildBody/buildFins/buildFlukes`；`src/glsl/whale.fs.glsl`；`main.js` 的 `whale` program |

## 目录（详表见 03-notes/cielo-production.md）

~~~text
01-source/cielo/src/
  main.js        渲染主循环（阴影→天空→静态 mesh→actor→billboard→加法→bloom→FXAA/调色）
  world.js       世界组装（每模块 try/catch，坏了只 warn 不黑屏）
  layout.js      唯一锚点表（露台/大道/广场/教堂/玻璃宫/摩天轮/车站/高架环线/鲸鱼巡游/观景点）
  palette.js     日系动画日间调色板 + LOOK（光照/雾/曝光/调色/辉光）
  geo.js lib3d.js actor.js fx.js audio.js camera.js shaders.js glsl/
  arch.js city.js         Beaux-Arts 建筑生成器 + 城市街区
  landmark.js             哥特钟楼 / 玻璃宫 / 摩天轮 / 车站
  whale.js                780 m 巨鲸（躯体/鳍/尾/鲸背岩台/远空鲸群）+ 鲸背城市装配
  whale-city.js           鲸背上的城市（大教堂/街区/城墙/广场/花园；真实米制、y=0 平地）
  rail.js                 高架 + 蒸汽机车
  terrace.js hero.js      露台雕花栏杆 / 少女 + 黑猫
  life.js                 锦鲤/白鸽/长颈鹿/气球/彩纸/飞艇/藤蔓
  glsl/whale.fs.glsl      巨鲸专用片元着色器（wrap light + 云层反弹 + 取消自阴影）
~~~

## 硬约束 / 坑（改之前必读）

1. **b.push() 必须 16 个 float**（末位 1），否则变换栈 NaN、之后所有几何消失（geo.js 会 warn 并修）。
2. **每个 push 必须配对 pop**（鲸背城市 2322/2322 已对齐；`whale-check.mjs` 会断言 stackDepth=1）。
3. **billboard pass 必须传 uProj/uView**（曾经漏过，导致所有云/气球/蒸汽不可见）。
4. **主光 sunDir.z 必须为正**（来自主视角背后）：城市立面朝 +Z，反了整城变蓝灰阴面。
5. 反照率保持 0.45–0.85（线性），纯白会过曝；阴影面用蓝紫（uShadowTint），不要压黑。
6. 顶点/索引必须来自同一个 B；instanced actor 的 capacity ≥ fill 返回数。
7. shot.mjs 不要放进管道（| tail / | head 会静默不截图）；用 --gpu=default。
8. 所有随机走传入的 rng（mulberry32），禁止 Math.random。
9. 三角面上限 2.2M（当前静态世界 ~92 万 + 动态鲸 ~7 万）。
10. **颜色参数不能传材质数组**：`b.quad(...)` 写成三角形却留 4 个点会把 `MT.stone`（[0,0.1]）当颜色，
    片元会变成荧光带。`geo.js` 现在会兜底成灰色并打印调用栈 —— 见到 `[geo] bad colour` 就按栈去修。
11. **鲸背城市的米制**：城市按真实米制（|x|≤63、z∈[-120,120]、y≤74）建在 y=0 平地，
    由 `whale.js` 用 `scale(CITY_CS/S)` 缩进鲸鱼局部空间；`CITY_CS=1.12`。改城市尺寸要同步
    改 `CITY_HX/CITY_HZ`（岩台轮廓）与 `whale-check` 期望值。
12. **巨鲸不能采样阴影图**：780 m 的躯体在 2048² shadow 覆盖外会自遮蔽出一道硬边横贯腹部，
    `whale.fs.glsl` 里已直接 `return 1.0`（形体靠 wrap light）。

## 已知遗留

- 鲸鱼在近距离仍是**风格化塑形**：喉褶在 100 m 内能看出是几何脊，再近会露出低模棱线；
  胸鳍从正下方看会变成细长条（鳍面近似竖直），这是当前朝向的取舍。
- 鲸背台地与城市底座之间仍有约 1 m 的缝（岩台/藤蔓遮住大半）；城市外轮廓是八边形倒角，
  岩台是圆弧超椭圆，四个斜角偶尔能看到直线边。
- 鲸背城市从正上方看**屋顶偏暗**（板岩顶背光），若想更像参考图（夜景暖灯）需要单独一套夜光。
- 远处 4 头鲸主要靠剪影，雾里偏淡；想更显眼要再抬高度/加轮廓光。
- 城中城的 `city.js` 里 `buildBlocks` 仍有一条 `mansard()` 山花的历史 bug 已修（`arch.js:316` quad→tri），
  但其他模块没逐行审过颜色参数。
- 少女 4.5k tris 略超预算；正面脸可读性有限。

---
---

# 交接 · 天空之城「鱼灯」

> **最后更新：2026-11-20 23:55（第二轮「建筑精细化 + 环街夜市」收尾后）**
> 新会话先读这一页。项目结构、命令、红线、坑、下一步都在这里，**不要重头摸**。

---

## 0. 五分钟上手（开工检查单）

```powershell
cd F:\AI\dsh\code-animation\01-source\skycity
node build.mjs                          # → 04-output/CELESTIA.html（现 145.0 KB）
node tools/buildings-check.mjs          # 建筑三档 LOD —— 必须 PASS
node tools/stack-check.mjs              # 变换栈泄漏 —— 必须 PASS
node tools/street-check.mjs             # 街市预算/占道 —— 必须 PASS
node tools/serve.mjs                    # http://127.0.0.1:8099 （可能已在跑，直接复用）
```

看画面最快的三种方式：
1. **街景**：`http://127.0.0.1:8099/CELESTIA.html?view=1&noui=1`（键盘 2 也是它）
2. **单栋建筑**：`?lab=1&angle=38&dist=15&eye=3.2&floors=2&detail=2`（`?lab=1` 是这一轮加的实验室）
3. **成品图**：`node tools/final-stills.mjs` + `python tools/sheet.py`（约 3 分钟）

**动手前先读**（按顺序）：
1. 本页 §5 的硬约束（尤其 transform stack / 核心体内缩 / 零法线 / 确定性随机）
2. `03-notes/building-spec.md` §9「实施对照」——规格里哪些做了、哪些故意没做
3. `03-notes/skycity-production.md` §3.7「建筑精细化与街市」——这一轮的实现内幕

---

## 1. 一句话现状

`04-output/CELESTIA.html`（单文件 WebGL2 场景，**145.0 KB / 148,432 字节**，双击离线可用）
是一座可自由飞行的云海灯祭小镇。**第二轮（2026-11-20 晚）完成**：

1. **建筑精细化（用户明确要求）**：24 栋盒子町屋 → **71 栋程序化仿古木构**：半木构核心体、
   深檐 + 椽头阵列、二层挑台 + 朱漆栏杆、格子窗 / 虫笼窗（暖纸自发光）、腰檐、暖帘、
   横竖招牌、幡旗、山墙博风板 + 悬鱼、曲面瓦顶 + 瓦垄 + 鬼瓦；三档建模 LOD（hero 3.7k / mid 1.26k / far 184 面）。
2. **环街夜市**：`town.js` 把 71 栋按「内排朝外 + 外排朝内」排成 5 m 宽的环街，主景弧高模、
   背排补天际线、环外稀疏远景排补整圈；石板街面贴合岛面。`street.js` 铺 12 屋台 / 9 道跨街灯串 /
   7 幡 / 4 竖招牌 / 5 布雨棚 / 21 件零碎。
3. **修掉三个真 bug**（详见 §9 与生产笔记 §3.7）：
   - `torii()` 变换栈泄漏 → 鸟居之后**所有几何**被叠加变换带走，整座小镇被移走
     （这是「街景相机里看不到房子」的根因）；
   - 挑台层的 2F 窗纸藏进核心体里 → 核心体内缩改为 `d-1.0`；
   - 退化三角形零法线 → 光照 NaN → 屏幕纯黑大方块。
4. 附带：建筑/灯柱/幡改为**贴合岛面高度**（新 `terrain.js`）；view 1 机位移进环街；
   新增 `?lab=1` 建筑实验室与三个常态化体检工具。

**下一件大事见 §10 第 1 条。**

---

## 2. 交付物在哪

| 文件 | 说明 |
|---|---|
| `04-output/CELESTIA.html` | **主交付**：单文件场景，**145.0 KB**，双击打开、离线可用（file:// 已实测） |
| `04-output/CELESTIA.dev.html` | 未压缩调试版（**232 KB**，232 KB 是未压缩 JS 的体积，正常） |
| `04-output/skycity/01…08.png` | 8 个观景点 1600×900 静帧（2026-11-20 22:47 由最终构建重拍） |
| `04-output/skycity/09-fish-hero.png` / `10-fish-detail.png` | 鱼灯近景 / 纸面特写 |
| `04-output/skycity/00-contact-sheet.png` | 8 图拼贴（1970×570） |
| `04-output/skycity/_look/` | 本轮 look-dev 过程图 72 张（**不是成品**，可随时整目录删） |

---

## 3. 参考与文档地图

| 文件 | 什么时候读 |
|---|---|
| `03-notes/building-spec.md` | **改建筑先读**。1 间 = 2.0 m 模数、构件尺寸表、色板 Y 值、三档面数预算、10 条静帧验收判据、§9 实施对照 |
| `03-notes/skycity-production.md` | 场景总制作笔记。§3.3 鱼灯、§3.6 性能诊断、**§3.7 建筑精细化与街市** |
| `03-notes/perf-skycity-2026-11-20.md` | 主循环性能报告 + 第二轮复测附录 |
| `05-daily/2026-11-20.md` | 当天两轮工作的流水（第二轮在文末） |
| `03-notes/lumina-skycity-study.md` / `abyssal-garden-study.md` | 更早的空间母题 / 单文件工程范式参考 |
| 参考图 `F:\AI\dsh\素材\图片\38986652_p0.jpg` | 金鱼提灯 + 夜景灯祭木构街（建筑/纸面/鳍的美术来源） |

---

## 4. 代码地图（这一轮新增 / 改动）

```
01-source/skycity/
  src/buildings.js   ★新增 21 KB  buildMachiya(b, ctx, rng, opts)：参数化町屋（1–3 层 / 挑台 / 三档 LOD）
  src/street.js      ★新增 31 KB  buildStreetFestival(b, ctx, rng, o)：屋台/灯串/幡/竖招牌/雨棚/零碎
                            （子代理写；顶部有 K 别名层：新色名优先、旧色名/rgb() 兜底，可留可清）
  src/town.js        ★新增 6.5 KB buildTown(b, ctx, rng)：环街布局（内排/外排/back row/稀疏远景排/
                            转角楼/石板街），并 try/catch 包住 street 模块——street 抛错只 warn，不会黑屏
  src/terrain.js     ★新增 0.9 KB islandY() / mainIslandY()：岛面高度函数（world.js 与 town.js 共用）
  src/geo.js         ★改    + bar3 / fretGrid / railing / dougong / eaveRoof / roofGable 六个建筑原语；
                             roofGable 支持 gableCol/bargeCol/ornamentCol；tri() 零长法线回落 [0,1,0]
  src/world.js       ★改    buildTown 接入（旧 house()/stall() 已删）；岛面高度改用 terrain.js；
                             rim 灯柱/幡落地；岛心环法线显式朝上；**torii() 补第 3 个 pop**
  src/main.js        ★改    ?lab=1 建筑实验室；?no=static|world|fall|bb|cloud|puff|halo|bloom 调试开关；
                             bloom 阈值 0.88→1.02
  src/shaders.js     ★改    LIT_FS 零法线安全阀（黑方块修复）
  src/palette.js     ★改    + 14 个 machiya 色（timberDark/tileSlate/paperWindow/goldLeaf/vermilion…）
  src/camera.js      ★改    view 1「灯市」机位 = (33,4.0,32) look (7,6.5,44) fov 62（原来的 r≈52 在建筑体内）
  tools/buildings-check.mjs ★新增 三档 LOD 面数 / 包围盒 / 非有限 / 零法线 / 预算
  tools/stack-check.mjs     ★新增 变换栈泄漏（构建后打印仍挂着的 push 调用栈）
  tools/street-check.mjs    ★新增 街市预算 / 占道 / 确定性（子代理）
```

数据流一句话：`buildWorld(gl)`（world.js）里按序拼 island → 台地 → 塔/钟楼/鸟居 → **buildTown()（建筑 + 街市 + 石板街）**
→ 桥/灯串/瀑布/云团，全部累进同一个 `B` builder，最后 `b.build()` 上传成**一张静态 mesh**（单 draw call）。
街市里的灯笼/点光在建筑内部用 `b.tp()` 转成世界坐标后写进 `ctx.lanterns / ctx.points`。

---

## 5. 硬约束（改任何几何前必须知道）

1. 鱼灯 body / fin 两遍着色器**各画各的索引缓冲**。
2. 鳍用**预乘 alpha** `blendFunc(ONE, ONE_MINUS_SRC_ALPHA)`（改回纯加性会洗成灰白）。
3. `sheet()` 法线定向必须用**逐顶点** `refFn(u,v)`（常量会让鱼腹半边翻面）。
4. **每一个 `b.push()` 必须配对 `b.pop()`**：世界是一张合并 mesh，未配对的 push 会静默地把之后
   所有几何乘上那个变换（本轮的整镇位移事故）。改完 world/town/street/buildings 跑 `node tools/stack-check.mjs`。
5. **有挑台的楼层，核心体要内缩**：2F 立面为挑台内退 0.34 m，核心体外皮必须退到它后面（`coreD = d - 1.0`），
   否则窗纸被核心体盖住，远看是一面暗墙。
6. **不要给退化三角形留零法线**：`tri()` 已回落 [0,1,0]；新原语若自己传法线必须非零。
7. 建筑 / 街市所有随机走传入的 `rng`（mulberry32），**不要用 Math.random**，否则静帧不可复现。
8. `ctx.lanterns / ctx.points` 的坐标是**世界坐标**：建筑内部先用 `b.tp([x,y,z])` 转换。
9. **色板键名是跨模块契约**：`palette.js` 的 machiya 14 键被 buildings/street 共用，
   改名会同时波及两个模块（street.js 有兜底、buildings.js 没有）。要改就一次改全。

---

## 6. 命令（都在 `01-source/skycity` 下跑）

```powershell
node build.mjs                 # → 04-output/CELESTIA.html（压缩；会打印 KB）
node build.mjs --dev           # → 04-output/CELESTIA.dev.html（真实行号）
node tools/serve.mjs           # http://127.0.0.1:8099   ← 截图前必须先起（现在可能已在跑）
node tools/final-stills.mjs    # 重拍 10 张成品图（每张换端口，约 3 分钟）+ 之后 python tools/sheet.py
node tools/buildings-check.mjs # 建筑三档 LOD / 包围盒 / 预算
node tools/stack-check.mjs     # 变换栈泄漏（也会打印 world tris / lanterns / points）
node tools/street-check.mjs    # 街市预算 / 占道 / 确定性
node tools/bench.mjs 'http://127.0.0.1:8099/CELESTIA.html?noui=1&freeze=6' 0,1,4,7 1280 720 2500  # 帧时间
node tools/probe.mjs 'http://127.0.0.1:8099/CELESTIA.html?view=4' 'JSON.stringify(__sky.perf.snapshot)' 6000
```

**建筑 look-dev**（调建筑主要靠它）
```
?lab=1                                    一栋町屋、暗场、相机自动绕行
&angle=38&dist=15&eye=3.2&fov=46          固定机位（角度/距离/相机高/视角）
&floors=1..3 &detail=0..2 &w= &d= &seed=  换尺寸/层数/细节档/随机种子
```

**场景定机位 / 调试**
```
?freeze=6&cam=112,32,43&look=76.5,27,29.5&fov=45   任意确定性机位（截图主用）
?view=0..7&noui=1                                  预设观景点（1 = 灯市街景）
?perf=1                                            性能诊断覆盖层
?no=static|world|fall|bb|cloud|puff|halo|bloom     临时关某个 pass（排查渲染问题用）
?tune=uRim:0.2,uKeyInt:1.2                         临时改 shader uniform
```

> 截图是 headless Chrome + CDP（`tools/shot.mjs`）。**并行/连续拍多张时每张给不同 `--port`**，
> 否则会撞端口失败（final-stills / views 已自动递增）。`--gpu=default` 走真显卡。

---

## 7. 性能与预算（GTX 1070 Ti / 1280×720 / headless 每帧 `gl.finish`）

| 视图 | 整帧 ms / GPU ms | 绘制三角形 | calls |
|---|---|---|---|
| view 0（云上之城） | 0.64 / 0.54 | 386k | 74 |
| view 1（灯市 · 街） | 0.66 / 0.58 | 297k | 44 |
| view 4（鲤群） | 0.69 / 0.59 | 308k | 44 |
| view 7（高塔） | 0.81 / 0.69 | 390k | 74 |

- 世界静态 mesh：**176,692 三角形 / 517,668 顶点**（上一版 49k / 147k）。
- 建筑：71 栋，115,768 三角形；街市 58 件，15,840 三角形。
- 灯笼 billboard 625 个、点光候选 126 个（每帧只取最近 3 盏城市点光）。
- **单文件 145.0 KB，红线 150 KB —— 只剩 3.4% 余量**：
  几何是在运行时生成的，加建筑**几乎不涨文件体积**（只涨代码），**涨字节的是新代码/新参数**。
  每次 `node build.mjs` 都看一眼 KB。
- 上一轮结论不变：headed 浏览器 56 fps 是 60Hz 垂直同步封顶；「演示只有 30 帧」先看 `?perf=1` 判定行，
  别为不存在的瓶颈降画质。

---

## 8. 调参入口

| 想改什么 | 位置 |
|---|---|
| 建筑比例 / 层数分布 / 面宽 | `buildings.js` 顶部 dims 与 `bayW`；`town.js` `packRow` 的 `wMin/wMax/floors` |
| 建筑细节档（hero 弧范围） | `town.js` `detailFn: (a) => a > 0.42 && a < 2.08 ? 2 : 1` |
| 街宽 / 环街半径 / 覆盖弧 | `town.js` `TOWN`（roadR/faceIn/faceOut/a0/a1）——**改完必跑 street-check 占道项** |
| 屋檐出挑 / 坡度 / 翘角 | `buildings.js` `roofOver`、`roofH`、`roofGable({over, curve, lift})` |
| 窗纸亮度 / 暖帘色 / 招牌 | `buildings.js` `M.paper/paperHot`、`norenCol`；色板 `palette.js` |
| 摊位密度 / 灯串高度 / 数量 | `street.js` 顶部常量与 `buildStreetFestival` 的计数 |
| 岛面高度 | `terrain.js`（world.js 的 islandTop 与 town.js 必须共用同一函数，别各写一份） |
| 鱼灯（体型/鳍/纸面/灯心） | `fish.js` PROFILE 与各鳍函数、`shaders.js` FISH_FS/FISH_FIN_FS、`main.js` FISH_* 常量 |
| 鱼灯数量 / 天灯 / bloom 阈值 | `main.js` 顶部常量（SMALL_FISH_COUNT / SKY_LANTERN_COUNT / BRIGHT_THRESHOLD） |

---

## 9. 已知问题 / 别当成 bug

- **小镇主景弧只覆盖 a∈[0.12, 2.78]**（约 150°），其余是一圈**稀疏远景排**（detail 0：只有两面发光窗带 +
  平面屋顶，近看就是「平板房」）。01/02/03/04/08 五个机位看不出；自由飞行绕到背面（a≈3.5–6）会明显看到
  一排平房与石板路。**这是 §10 第 1 条要补的**（把平房换成 mid 档）。
- **中层 / 上层台地基本是空的**（只有塔 / 钟楼 / 树 / 石灯笼 / 鸟居）。01、03 机位显得「镇子贴着台地边一圈」。
- **建筑近景（<2 m）能看到取舍**：屋檐下是单层薄面、瓦垄是色带 + 亮条而不是真瓦、栏杆是方棂。
  面数预算（hero ~3.7k/栋）下的有意选择，见 building-spec §9。
- **灯笼 billboard 近看是纸片**，密集处会糊成光团（bloom 阈值已抬到 1.02）。
- **06 岛底机位很暗是正常的**（背光 + 云海）。
- **view 7 高塔的预设角度仍有幡旗黑块**：final-stills 已改用自定义机位（152,84,-126）绕开；
  根治需给 `world.js banner()` 加自发光 / 双面光。
- **`?lab=1` 仍会构建整个世界**（~0.6 s）再只画一栋楼——它是取景模式，不是省资源模式。
- **`?no=...` 是调试开关**，不影响默认行为，可长期保留；不需要就当不存在。
- `04-output/skycity/_look/` 是过程图（72 张），交付前可整目录删；
  `tools/jobs-*.json` 是更早几轮截图任务留下的清单，也可以删。

---

## 10. 下一步建议（按优先级，带落点与验收）

### 1) 把环街补成完整一圈 ← **最便宜的画面提升**
现状只铺了 150° 主景弧。做法：`town.js` `buildTown()` 里，给 `packRow` 再加一段
`a0: TOWN.a1 + 0.2, a1: TOWN.a0 + Math.PI*2 - 0.2`、`rf: TOWN.faceIn/faceOut`、`detail: 1`、gap 1.5–2.5。
- 成本：约 +12–16 栋 mid 档 ≈ +15–20k 三角形；**文件体积不涨**；GPU +0.03 ms 量级。
- 注意：`street.js` 的摊位/灯串是按 `o.a0/a1` 自动铺的，弧变长后密度会变稀 —— 要么同时调大计数，要么只在背面补建筑不补街市。
- 验收：`node build.mjs`（<150 KB）→ 三个体检全绿 → 拍**背面三段机位**：
  1. `?cam=-38.6,3.2,-24&look=-25.4,4.2,-45.2&fov=62`（背面街心沿切线，现在是一排**detail 0 平板房**）
  2. `?cam=-38.6,3.2,-24&look=-41.9,4.5,10.3&fov=62`（同一位置望向主景弧，能同时看到平房 → 高模的过渡）
  3. `?view=0` / `?view=2` 复查整体轮廓
  对比底片：`04-output/skycity/_look/back1.png`、`back2.png`（背面现状；删 `_look/` 前先看一眼）。

### 2) 台地加戏
中层（r≈30，y≈9.6）/ 上层（r≈16，y≈19.6）台地加 6–8 个屋台 + 若干幡 + 灯串（复用 `street.js` 的构件函数，
或把 street 里的小件拆成可复用模块）。验收：`01-hero` / `03-overlook` 里台地不再空。

### 3) 屋顶 / 近景再进一步（若还想更像参考图）
真瓦垄（每 0.3 m 一条凸瓦 + 瓦当）、2F 挑台下吊灯笼、格子窗横棂细分。注意 hero 面数预算 5.2k/栋。

### 4) 其它（便宜、可穿插）
- 鱼灯片元按 LOD 传 `uLod` 跳过高频噪声层（软渲染机器用）；
- 视频化：`shot.mjs --do=eval:...` 按帧推进 `__sky` 时间逐帧截图 → ffmpeg，做一段鱼灯穿街；
- 根治 view 7 幡旗黑块（`banner()` 自发光/双面光）；
- 清 `street.js` 的 `K` 别名层（并行开发遗留，功能无碍）。

---

## 11. 并行子代理经验（如果下次还用 Agent Teams）

这一轮用了两个子代理（spec 写规格、street 写街市），效果不错，经验：

1. **规格先行**：spec 代理先产出 `building-spec.md`，主代理据此实现，减少来回。
2. **文件范围写死**：每个子代理只允许动自己文件（`street.js` + `street-check.mjs`），
   主代理动 buildings/town/world；共享的只有 `palette.js` 的键名——**并行前冻结键名**，
   否则像这一轮中途改名，street 只能靠别名层兜。
3. **给子代理可自测的硬契约**：street 代理自己写了 `tools/street-check.mjs`（面数/占道/确定性），
   主代理只做集成，合并成本很低。
4. **主代理不要和子代理同时 build 同一产物**：`04-output/CELESTIA.html` 只由主代理构建，
   子代理用 node 端几何体检（不依赖 GL/服务器）。

---

## 12. 本轮收尾审计（留给下一次确认）

- [x] `node build.mjs` → CELESTIA.html **145.0 KB**（<150）
- [x] `tools/buildings-check.mjs` → PASS（hero 2.5–4.7k / mid 1.26k / far 184）
- [x] `tools/stack-check.mjs` → PASS（world tris 176,692，lanterns 625，points 126，0 泄漏）
- [x] `tools/street-check.mjs` → PASS（58 件 / 16,208 tris / 82 灯笼 / 3 点光 / 0 占道）
- [x] `[world]` 日志：verts 517,668，**zeroNormals 0**，nonFinite 0
- [x] file:// 离线实开：正常构建、无外部请求
- [x] 10 张静帧 + 拼贴重拍（22:47–22:49，基于最终构建）
- [x] 文档同步：HANDOFF / README / 生产笔记 §3.7 / building-spec §9 / perf 附录 / 当日日志 + 索引
- [ ] 唯一没做：**环街背面弧段**（§10 第 1 条）—— 现状底片 `_look/back1.png`、`_look/back2.png`

---

## 13. 收尾时记得写当天日志

每天的工作记录在 `05-daily/YYYY-MM-DD.md`（模板 `_template.md`，索引在 `05-daily/README.md`）。
一轮工作结束、或者要收手之前，**先把当天条目补上**：目标 / 做了什么 / 动了哪些文件 / 产物 / 坑与发现 / 下次接着做。
交接文档（本页）只写「当前状态 + 怎么继续」。

---

## 14. 给新会话的第一句话

复制这句就行：

> 读 `F:\AI\dsh\code-animation\HANDOFF.md`（先跑一遍 §0 的开工检查单），
> 然后做 §10 第 1 条：把环街补成完整一圈（`town.js` 的 `packRow` 加背面弧段，detail 1，+12–16 栋），
> 验收用背面机位 + `?view=0/2`，别超 150 KB。

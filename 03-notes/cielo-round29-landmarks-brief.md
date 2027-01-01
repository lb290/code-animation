# R29-A 施工合同 · CIELO 占位升级（新图集 C：歌剧大幕 / 歌剧院檐壁铭文 / 车站站名板 / 售票厅发车表+环线图）

> 轮次：Round 29（2027-01-01）· 负责人：cielo-r29（队友）· 共享任务：task-1 · 依据：`03-notes/texture-expansion-plan.md` §3.2 C1/C6/C3/C4、§4 R29-A、§5/§6/§7/§8
> 工作目录 `F:/AI/dsh/code-animation`。开工先 `team_task_get({task_id:"task-1"})` → `team_task_update` claim（expected_revision），完成后 complete。

## 0. 先读
1. `03-notes/texture-expansion-plan.md` 的 §1.2（CIELO 风格）、§2（现状）、§3.2 C1/C3/C4/C6、§5/§6/§7/§8。
2. `01-source/cielo/src/signage.js`（208 行，A/B 图集 + pass + 返回字段）、`signage-art.js`（工具：`P`、`F_SERIF/F_SANS/F_LAT`、`text/fitPx/trackW/wrapLines/paper/paperBorder/sunEmblem/star4/diamond/ruleDiamond/cloud/whale/sprig/seal/skyline/stand/aveHeader/aveFooter/flgBase` 等）、`main.js` 的 signage 段（约 277-292、900、1066-1084）。
3. 占位几何：`opera.js` 的 `STAGE`（73 行）、`buildPortico`（约 680-700）、`buildStageDetail`（约 1686-1745）；`station.js` 的 `ZF/XW0`（37-42 行）、站名板（约 488-495）、售票厅壁画/发车表（约 785-800、1429-1441）。
4. `01-source/cielo/tools/signage-check.mjs`（254 行，80 条；端口 9341）、`01-source/shared/signage-core.js`。
5. 基线：`cd 01-source/cielo && node tools/signage-check.mjs`（80/80）；R28 基线成品副本 `04-output/_r29/base-CIELO.html`（before 截图用，别覆盖）。

## 1. 四块料（全部是「原位置换」：盖在程序占位前面 0.06 m；不动几何/rng）
**先以源码常量自算坐标并实拍核对——下面坐标已按当前源码核算，但以你的源码复核为准。**

### C1 · 歌剧院舞台大幕《鲸过塔尖》第三幕（最大一块，view 57 正对）
- 占位：`buildStageDetail` 里 `STAGE = {x:14, z0:-21.0, z1:-14.5, h:26.0}`，`FY = POD = 3.6`；背板 `qZp(STAGE.z0+0.70, −12.6..12.6, FY..STAGE.h−2.0)` → 局部 z −20.30，y 3.6..24.0；云点/太阳/山形占位在 z0+0.74..0.86（太阳椭球 z 半径 0.08 → 最前到局部 z ≈ −20.06）。
- **规划文档写的「局部 z=−25.1 / 世界 x=129.1」有误**（那是旧值/别处常数）；正确映射：`世界 = (104 − lz, ly, −58 + lx)`。幕布平面 zc=−14.85（世界 x=118.85），背板在局部 z≈−20.3（世界 x≈124.3）。
- **贴面**：局部 z = `STAGE.z0 + 1.00` = **−20.00 → 世界 x = 124.00**（在太阳最前点 −20.06 前 6 cm；在幕布后 5.15 m；别碰幕布/台口/舞台道具）。法线朝观众 = 世界 **−X**；观众在 x<124 看 +X：左→右 = **世界 z 增**（= 局部 x 增）。所以 `wallRect(center=[124.00, 13.8, −58.0], right=[0,0,1], up=[0,1,0], w=25.2, h=20.4)`，cell **1260×1016**（50 px/m，25.2×20.4 m）。
- 画面：「鲸过塔尖」第三幕布景——夜空/云海/远处白城塔尖、巨鲸驮城游过塔尖的剪影、月/星、舞台透视（可以做成带两侧暗角台口框的绘景幕布，外沿加一道金线；因为是舞台布景，允许比室外牌更浓的色与光）。主标题「鲸过塔尖」+ 小字「第三幕 · 塔尖上的城 / ACT III」可放在下方或上方暗部，字高 ≥0.8 m（≥40 px）；**不要盖住画面中心主体**。夜景靠 `uDim=0.66` + 画内亮部（月亮/星/鲸背高光/城窗）。
- 注意：幕布（红绒，±3.1..±9.1，中间开口 ±3.1）会遮住画面两侧约 25%；`?view=57` 先拍基线看实际可见范围再定构图中心（规划说 view 57 正对；也可看 view 55 观众厅）。侧翼被幕布遮是正常。

### C6 · 歌剧院柱廊檐壁铭文（view 51 正对，38 m 外）
- 占位：`buildPortico` 檐壁块 `bx(±19.4, COL_TOP+0.75 .. ENT_TOP−1.05, FRONT..COL_Z+1.6)`：局部 x ±19.4、y 19.1..20.3、局部 z 27..31.8 → **世界 x=72.2，z −77.4..−38.6（38.8×1.2 m）**；暗铭板 + 13 根金条在局部 z 31.78..31.88 → 世界 x 72.12..72.22（金条最前 72.12）。
- **贴面**：世界 **x = 72.06**（金条前 6 cm），y 19.1..20.3，z −77.4..−38.6；法线 **−X**；观众在 x<72 看 +X：左→右 = **z 增**（左 z=−77.4 → 右 z=−38.6）。`wallRect(center=[72.06, 19.7, −58.0], right=[0,0,1], up=[0,1,0], w=38.8, h=1.16)`（或 h 1.2），cell **1940×58**（50 px/m）或 1940×60。
- 画面：深钴蓝/墨蓝底 + 金/象牙字（与歌剧院金饰带一体，远看是「金饰带上的字」）：居中「歌剧院 · 本季《鲸过塔尖》」+ 两侧「THE OPERA HOUSE」或「OPERA · CIELO」小字，可加星点/菱形/细金线收边。主标题字高 ≥0.85 m（≥42 px；38 m 外刚好可读），英文 ≥0.28 倍。别用暗底暗字。

### C3 · 车站正门站名板（view 45 正对，24 m 外）
- 占位：`station.js` ZF=−126；站名板 `bx(44..72, 17.6..19.2, ZF−0.44..ZF−0.08)` 深板 + 内框金 (44.3..71.7, 17.8..19.0) + 13 根金条 (z ZF−0.06..ZF−0.02) → 最前 z=−126.02。
- **贴面**：**中心 (58, 18.4, −125.96)**（金条前 6 cm），28.0×1.6 m（x 44..72, y 17.6..19.2），法线 +Z，观众在 z>−126：右 = +X。cell **1960×112**（70 px/m）。上方钟盘 y 24.6、壁柱顶 16.6，不碰；不压金框内缘？**整块 28×1.6 盖住内框与金条（金框被盖是设计内的整体替换；外沿可自己画金框）**。
- 画面：「白城中央车站 / CIELO CENTRAL」大字（字高 ≥0.9 m → ≥63 px；站名板上沿可加小字「环线 · THE RING LINE」/ 两端「①」等；配色：象牙/金底 + 钴蓝字，或深钴蓝底 + 金/象牙字——选与站房金色调协调的一款，view 45 实拍确认）。

### C4 · 售票厅两幅壁画：左「发车时刻 DEPARTURES」右「环线全图」（view 46 正对）
- 占位：HZ0=−161.5；蓝内场 `qZp(HZ0+0.4, cx±3.8, 8.4..15.0)`，金条 rows（z HZ0+0.42..0.5 → 最前 −161.0），金框 cx±4.2, y 8.0..15.4（z HZ0+0.2..0.42）。
- **贴面**：两幅中心 **(40, 11.7, −160.94)** 与 **(76, 11.7, −160.94)**（金条前 6 cm），各 **7.6×6.6 m**（x 36.2..43.8 / 72.2..79.8；y 8.4..15.0），法线 +Z，观众在厅内 z>−160.9：右 = +X。cell **760×660**（100 px/m）。**留出外圈金框（cx±4.2 / y 8.0..15.4）可见**；大钟在 (58,12.4) 与两幅不重叠。
- 左幅「发车时刻 / DEPARTURES」：深钴蓝底 + 象牙/金字表格（9 行：时刻 · 目的地 · 站台；地名用 lore：露台、中央广场、玻璃宫、大教堂、云井塔、歌剧院、茶席/云上茶席、王宫、黄昏市集…；站台 1–6；发车时刻如 06:40 / 07:15 … 26 分钟一班之类可自洽），表头 + 细金线分行 + 底部小字「白城环线 · 每二十六分钟一班 / THE ALMANAC OF CIELO」。字高：行字 ≥0.42 m（≥42 px），表头 ≥0.55 m。
- 右幅「环线全图 · 一圈，二十六分钟」：同一底色 + 金/珊瑚/象牙的简化环线图（环线圆环 + 7–9 个站点圆点与站名，或线性线路图 + 地标剪影），顶部标题「环线 · 一圈，二十六分钟 / THE RING LINE」，可加小字「白城抄本 · 卷一」。别做二维码/现代地铁标识（保持「抄本/年鉴」感）。
- 两幅都要在夜（uDim 0.66）可读：亮底亮字/深底亮金，不要深棕小字。

## 2. 摆放与管线（01-source/cielo/src/signage.js）
- 新增 **图集 C**（2048²，`Atlas(2048, scale, {bg:'rgba(0,0,0,0)'})`，透明底）与 `paintLandmarkAtlas(scale)`；`buildCieloSignage` 追加第三个 `Batch` 与第三个 pass：`{ name: 'cielo-landmarks', tex: texC, mesh, quads, tris }`。A/B 图集、露台 5 牌、灯杆旗 52 面、步道牌 4 块**一律不动**。
- 返回对象保留全部旧字段（`passes/atlases/regions/regionsB/boards/banners/avenueBoards/lampZ/atlas/atlasWidth/uDim/quads/tris/buildMs/scale`），新增：`atlases.C`、`regionsC`、`landmarkRegions`（如 `{curtain, operaFrieze, stationName, departures0, departures1}`）与 `landmarks` 列表（每块含 `{name, region, center, right, up, normal, w, h, corners, cell, pxPerM, y0, y1}`，供体检逐块核对；`corners` = [BL,BR,TR,TL] 从前看）。
- `main.js` 的 pass 循环不用改（`SIGNAGE.passes` 自动多一个；`uDim` 共用）；只把注释里的「两张图集」改成三张（可选）。日志自动为 `[signage] 66 quads · 132 tris · N ms · 3 atlases 2048²`。
- 参考打包顺序（已验证可塞）：`curtain 1260×1016 [8,8]` → `departures0 760×660 [8,1040]`、`departures1 [784,1040]` → `stationName 1960×112 [8,1716]` → `operaFrieze 1940×58 [8,1844]`；实际以 `regionsC` 为准并写进体检（总 ≈2.6 M px，留余量）。
- 贴面偏移 0.06 m + pass 自带 `polygonOffset(-2,-2)`、depthMask；不要改 `main.js` 的 pass 渲染顺序/混合状态。

## 3. 体检（01-source/cielo/tools/signage-check.mjs，端口 9341，`--gpu=default`）
- 同步常量：**N_QUADS 61→66、N_TRIS 122→132**；passes 2→3（`cielo-terrace,cielo-avenue,cielo-landmarks`）；图集 A/B 断言（5 牌、9 cell、透明抠图、布局、26 灯柱 52 旗、4 步道牌、净距、双面 UV）**原样保留**；`+2 draw calls` → **`+3 draw calls`**；boot log `66 quads · 132 tris · 3 atlases 2048²`；全分辨率/低画质/触屏三图集 2048/1024；world tris 2,163,136；`?no=signage`；day/dusk/night uDim 1 / 0.9184 / 0.66；无异常 warning（沿用 BASELINE_WARN + readback 过滤）。
- 新增 ~20+ 条：C 图集透明底 + 5 cell 已绘制探针（深底亮部 + 亮底暗部，探针点自己挑有代表性的）；C 布局（shelf 顺序与坐标）；4 块料逐个核对：中心/宽高/朝向（normal）/right 方向/四角 / 贴面在占位前（x=124.00 对应歌剧院占位最前 −20.06；operaFrieze x=72.06 vs 金条 72.12；stationName z=−125.96 vs −126.02；departures z=−160.94 vs −161.0）；歌剧院幕布/台口/太阳占位仍在前或在后（不穿模：幕布 x=118.85 < 124.0；观众侧）；车站金框仍露（外圈 cx±4.2 在 C4 外）；天空/全景 view 抽一条不异常即可。目标 **100+ PASS / 0 FAIL**。
- 断言只增不删；改旧断言只允许改与新事实冲突的数字/名称，注释写清。

## 4. 构建 + 截图（04-output/_r29/cielo/）
- `cd 01-source/cielo && node build.mjs` → `04-output/CIELO.html`（保持 ≤3.88 MB / 约 ≤3700 KB；新代码尽量 ≤20 KB）。`node tools/checkall.mjs` 31/31。`node tools/signage-check.mjs` 全 PASS。
- **不要跑** pwa/mobile/audio；**不要改** `04-output/cielo-sw.js`、`tools/pwa-check.mjs`（lead 统一 bump v29）；不要 git commit / push；不要改 shared/ASTRA/docs/city.js。
- 截图用 `01-source/cielo/tools/shot.mjs --port=9362 --gpu=default --w=1600 --h=900`（**别用 9333/9341/9351**），隐藏 HUD `--do=eval:document.getElementById('hud').style.display='none'`（或 `?noui=1`）。before 用 `04-output/_r29/base-CIELO.html`（file URL 同参数）。每块至少：before/after 同机位 + 三时段（day/dusk/night；大幕/室内至少 day+night）+ 近景自定机位（`?cam=x,y,z&look=x,y,z&fov=`）+ `?no=signage` 一张 + `?q=low` 一张。view：57 舞台、55 观众厅、51 歌剧院正门、45 车站正门、46 车站售票厅。**逐张 read_image**：文字不镜像、不溢出 cell、不穿模、不压死占位（可见占位露头 = 要修）、不挡主角、夜间可读不过曝；占位完全被盖掉（无金条/三角/云点露头）。
- 发现：先写清 `C1 可见宽度`（幕布遮多少）、`C6` 在 view 51 的实际可读性、`C4` 行字在 view 46 的可读性（截图实测）。

## 5. 风险/坑
- **坐标/左右**：CIELO 贴图无背面剔除 → 背面会镜像；四块都只朝一个主视面（C1 朝 −X、C6 朝 −X、C3/C4 朝 +Z）。写 quad 时用 `wallRect(center, right, up, w, h)`，`right` 必须让「从前看」左→右为正：C1/C6 `right=[0,0,1]`（世界 z 增），C3/C4 `right=[1,0,0]`。截图验证（文字读起来正常 = right 对了）。
- **别盖错方向**：C1 贴面世界 x=124.00（不是 129.1）；若贴到 124.3 之后会被背板/占位挡住（看不到或闪烁）。C6 世界 x=72.06；C3 z=−125.96；C4 z=−160.94。
- **不要动** `opera.js` / `station.js` / `city.js`（世界三角 2,163,136 是合同）；不要为了贴图改 rng。
- **系统 CJK 字体**：本机 Noto/雅黑/宋体/Georgia 可用；用 `trackW/fitPx/wrapLines` 量宽，留 8–10% 余量，不要用 `ctx.letterSpacing`。
- **性能**：新图集 2.6 M px 绘制预计 +0.3–0.6 s；`[signage]` buildMs 实测 3 次（目标 ≤2.0 s，>2.5 s 连续 3 次要报告并考虑把幕布 cell 降到 ~1000×808）。
- 体积：`CIELO.html` 现 3,707,571 B；新美术+摆放代码预算 ≤20 KB。

## 6. 交付回复（给 lead）
task-1 状态；改了哪些文件；最终 passes/atlases/quads/tris；图集 C 布局表（regionsC）与 5 cell 尺寸；4 块料的最终世界坐标/尺寸/法线/贴面偏移；`CIELO.html` 字节数与 KB、启动日志（3 次 buildMs）；`checkall` 与 `signage-check` 的 PASS 数字（日志存 `04-output/_r29/cielo/`）；截图文件名清单；局限/风险/待 lead 处理项（如 PWA bump）。

---

## 7. 中途变更（R29 评审发现 · lead 拍板，2026-01-01 10:08）

1. **C4 右幅「环线全图」改址（原 (76, 11.7, −160.94) 作废）**：独立评审基线实测——售票厅右幅占位被 `station.js:61` 的 **STAIRS[1] 大楼梯实心芯墙**（world x 67.5..82、z −160.9..−151.1）完全埋住，基线 view 46 里本就不可见，贴在那里等于浪费。**决定**：保留已画的 `环线全图` cell（760×660，126.7 px/m），quad 迁到 **车站正门左侧素墙 bay**：center **[41.8, 13.4, −125.98]**、w **6.0**、h **5.21**、right **[1,0,0]**、normal **[0,0,1]**（朝 +Z）。bay 净宽 x 38.75..44.85（壁柱 37.8/45.8 ±0.95；capitals 到 y 16.6），quad x 38.8..44.8、y 10.79..16.0；墙面 −126.04 前 6 cm；名称改 `ringMap`。view 45（24 m 外正对，屏幕约 190..375 × 410..560 px 的米色素墙）与 view 52 可见；不压壁柱/拱窗/站名板。总数仍 **66 quads / 132 tris / 3 passes / 3 atlases / 5 landmarks**（旧 (76,…) quad 删除）。
2. **C1 大幕标题带叠字**：`drawCurtain` 的 `THE OPERA HOUSE`（x=74）/`SEASON OF THE WHALE`（右对齐 W−74）放在 y=by0+86，与大标题「鲸过塔尖」（82 px，基线 828）同高带且落在 view 57 开口必然被幕布遮住的页边 → 从幕布开口看只露「SE」「· SEAS」残字贴在标题两侧。改法：两行拉丁小字移到标题带顶部一行（避开 752 的「白城歌剧院 · 本季歌剧」）或删掉，只保留开口内（局部 x≈380..880）能完整读到的居中块。
3. **验收口径（评审基线记录）**：view 46 只能验左幅「发车时刻」（右幅已迁走）；C4 左幅在 view 46 仅约 120×133 px（~15.8 px/m，行字 0.42 m≈6.6 px，底约 0.3 m 被夹层栏杆压）→ 按「主标可读 + 年鉴表格质感」判，行字用近景核；C6 在 view 51 屏幕仅 ≈565×15 px（主标 0.85 m ≈10–11 px）→ 主标可读即可，英文/小字用近景核；A5 原 `M.panelGlow` 暖光带与内墙 rIn=562.5 共面，基线里看不到 → A5 实际贴在素墙上（盖的是同位置的光带 quad），重点查与黄铜贴脸 (17.2..18.3) 留 0.6 m 素墙是否协调、不压洞内灯带、无 z-fight。`?noui=1` 不隐藏 HUD（反加 show），截图需 `eval` 隐藏 `#hud`。

---

## 8. 实现回填（R29-A 交付记录 · cielo-r29 / lead 汇总）
- **成品**：`04-output/CIELO.html` = **3,732,047 B（3644.6 KB）**（R28 3,707,571 B → +24,476 B / +23.9 KB；≤3.88 MB / ≤3700 KB）；**3 atlases（A/B/C 2048²；触屏/?q=low 3×1024²）· 3 passes（cielo-terrace / cielo-avenue / cielo-landmarks）· 66 quads · 132 tris · +3 draw calls · 5 landmarks**；world 2,163,136 tri / 84 观景未动。
- **图集 C 布局（regionsC）**：`curtain [8,8,1260,1016]` · `departures0 [8,1040,760,660]` · `ringMap [784,1040,760,660]` · `stationName [8,1716,1960,112]` · `operaFrieze [8,1844,1940,60]`（≈3.0 M px；透明底、5 格全出血四角不透明）；`landmarkRegions = {curtain, operaFrieze, stationName, departures0, ringMap}`。
- **5 块料最终世界坐标**（见 §7 与 logs/README）：curtain `[124.00,13.8,−58.0]` 25.2×20.4（right [0,0,1] / normal [−1,0,0]）· operaFrieze `[72.06,19.7,−58.0]` 38.8×1.2（同向）· stationName `[58,18.4,−125.96]` 28×1.6（right [1,0,0] / normal [0,0,1]）· departures0 `[40,11.7,−160.94]` 7.6×6.6（同向）· ringMap `[41.8,13.4,−125.98]` 6.0×5.21（同向）。
- **代码**：`signage-art.js` +412 行（`LM_CELL` / `LM_PX_PER_M`、`lmCity` / `lmRingMark` / `lmNavy`、`drawCurtain` / `drawStationName` / `drawOperaFrieze` / `drawDepartures` / `drawRingMap`）；`signage.js` +99 行（`LANDMARKS` / `paintLandmarkAtlas` / pass 3 / 返回 `atlases.C` `atlasC` `regionsC` `landmarkRegions` `landmarks`）；`main.js` 仅注释。
- **体检**：`signage-check.mjs` 80 → **121 条**（全部 PASS；旧 A/B 80 条语义保留；冲突数字 61/122/2/2/+2 → 66/132/3/3/+3 并注释；新增 41 条：3 passes/3 atlases 各 2048/1024、C 布局+透明底+四角不透明、6 组像素探针、5 landmarks 中心/尺寸/cell/ppm/y0/y1/四角/朝向、各块与占位距离、旧 (76,−160.94) 无 quad、+3 draw calls、view 57 冒烟）。`checkall` 31/31；`pwa-check` 51/51；`mobile-check` PASS（lead 串行复跑）。
- **启动/体积**：`[signage] 66 quads · 132 tris · 890 / 913 / 62 ms · 3 atlases 2048²`（view57 冷启 3 次；截图加载 857–1489 ms）。
- **实测可读性**：C1 view 57 标题 ~45 px / 上下行 ~15、13 px，可见窗仅 cell x≈427..832（8.1 m）；C6 view 51 整条 ~880×27 px（主标 ~20 px，两侧 ~10 px 装饰级；近景全读）；C4a view 46 ~150×115 px（表形/标题可辨，9 行小字 ~8 px 不可读，近景 8–9 m 全读；底 ~0.3 m 被夹层栏杆压）；夜 uDim 0.66 均可读不过曝。
- **交付记录**：`04-output/_r29/cielo/logs/README.md`（布局/坐标/截图清单/局限）；截图 `base/` 13、`after/` 27、`atlasC-*.png` 5；日志 `baseline-signage.log` / `signage-check.log` / `checkall.log` / `boot-buildms.log`。

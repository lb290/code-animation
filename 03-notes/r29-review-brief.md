# R29 独立验收合同 · 基线截图 → after A/B → 合同/回归核对

> 轮次：Round 29 · 负责人：review-r29（队友，read-only 评审）· 共享任务：task-3 · 工作目录 `F:/AI/dsh/code-animation`
> 开工先 `team_task_get({task_id:"task-3"})` → claim；阶段 1 完成后可结束本轮（变 inactive）；lead 会说「after ready」再继续阶段 2。**你只写 `04-output/_r29/before/`、`04-output/_r29/after/`、`04-output/_r29/review.md`；不改任何源码/成品；不 git commit。**

## 本轮要验收的东西（R29）
- **CIELO 新增图集 C（3 passes / 3 atlases / 66 quads / 132 tris）**，4 块新贴图：
  1. C1 歌剧舞台大幕《鲸过塔尖》第三幕：世界 x=124.00（占位背板前 6 cm），z −70.6..−45.4，y 3.6..24.0，25.2×20.4 m，朝 −X；view 57 正对。
  2. C6 歌剧院柱廊檐壁铭文：世界 x=72.06（金条前 6 cm），z −77.4..−38.6，y 19.1..20.3，38.8×1.2 m，朝 −X；view 51 正对。
  3. C3 车站正门站名板：中心 (58, 18.4, −125.96)（金条前 6 cm），28.0×1.6 m，朝 +Z；view 45 正对。
  4. C4 售票厅两幅：中心 (40, 11.7, −160.94) 与 (76, 11.7, −160.94)（金条前 6 cm），各 7.6×6.6 m，朝 +Z；view 46 正对。
- **ASTRA 图集 D 加 4 cell + 6 quads（仍 4 passes / 4 atlases / 150 quads / 300 tris）**：
  1. A1 星门墙门楣长卷：两厅各 2 quads（共 4），r 570.5..617.5 × y 2.55..6.45（47×3.9 m），贴面 aP = aF − dir·(0.08/600)；view 31/32/35（hall0）· 36/38（hall1）可入镜。
  2. A5 环心观景口门楣：两厅各 1 quad（共 2），r=562.58（发光带前 8 cm）、弧 12 m、y 18.9..20.0；从厅内看内墙（view 31/32/35 或自定机位）可见。
- 两世界：世界三角不变（ASTRA 671,362 / CIELO 2,163,136）、观景不变（52 / 84）、R27/R28 贴图不动、`?no=signage`/`?q=low`/触屏 1024² 契约不变、PWA 版本在验收时可能是 v29（lead bump）。
- 合同：`03-notes/astra-round29-stargate-brief.md`、`03-notes/cielo-round29-landmarks-brief.md`。

## 工具
- 截图：`node 01-source/cielo/tools/shot.mjs --port=9351 --gpu=default --w=1600 --h=900 --url=<file-url> --do=wait:9000 --do=shot:<out.png>`；加 `--do=eval:...` 可读页面状态（输出行 `eval → JSON`）。**端口只用 9351**（9333 ASTRA 体检、9341 CIELO 体检、9361/9362 实现者截图）。一次只跑一个 Chrome 最稳（别并行）。隐藏 HUD：URL 加 `?noui=1`（CIELO 与 ASTRA 都支持；CIELO 再加 `&audio=0`）。
- file URL：`file:///F:/AI/dsh/code-animation/04-output/<file>.html?noui=1&audio=0&view=57`。
- 拼图/读图：直接 `read_image` 逐张看；需要 A/B 拼图可用 `04-output/_r28/make_ab.py` 的思路（或 `tools.load_workspace_dependencies` 的 python + PIL），拼图放 `04-output/_r29/after/ab-*.png`。
- 基线成品副本：`04-output/_r29/base-ASTRA.html`（R28）、`04-output/_r29/base-CIELO.html`（R28）——**before 只能拍这两个文件**（实现者会重建 `04-output/ASTRA.html` / `CIELO.html`）。

## 阶段 1（现在做）· BEFORE 基线
拍 into `04-output/_r29/before/`（1600×900）：
- CIELO（base-CIELO.html）：`view=57` day + night；`view=55` day；`view=51` day/dusk/night；`view=45` day + night；`view=46` day + night。
- ASTRA（base-ASTRA.html）：`view=31,32,35,36,38` day（远墙星门）；自定机位贴近远墙（从厅内 25–35 m 处正看远墙长卷区）：hall0 `cam=115.58,-6.00,-582.65&look=149.04,4.50,-582.23&fov=62`（可调），hall1 x/z 取反 `cam=-115.58,-6.00,-582.65&look=-149.04,4.50,-582.23&fov=62`；观景口门楣：从厅内看内墙 r=562.5、y 19.45：hall0 `cam=78.83,6.00,-594.80&look=86.10,19.45,-559.41&fov=62`（中心在 (86.10,19.45,−559.41)），hall1 `cam=-78.83,6.00,-594.80&look=-86.10,19.45,-559.41&fov=62`；`view=40`（对照，后街 R28 三联不应回归）。机位可微调到长卷/门楣清楚入镜。
- 读每张图，记下：现状是什么（占位/素墙/发光带）、新贴图将盖住什么、画面里有哪些遮挡（幕布/柱/树/夹层栏杆/钟盘）、哪些机位最适合做 A/B。
- 写 `04-output/_r29/review.md` 的「阶段 1 · 基线」小节（含截图清单 + 观察 + 风险预判），然后结束本轮（lead 会收到完成通知）。

## 阶段 2（lead 发消息「after ready」后）· AFTER + A/B + 评审
1. 拍 after 到 `04-output/_r29/after/`：与 before **完全同机位同参数**，文件改成 `04-output/CIELO.html` / `ASTRA.html`；每块加近景（自定 `cam/look/fov` 让新贴图占满画面）+ `?no=signage` 对照 + `?q=low` 一张（看 1024² 可读性）+ CIELO 三时段。另加两世界旧贴图回归图：CIELO `view=0`（露台 5 牌）、`view=2` day（大道 26 旗 + 4 牌）；ASTRA `view=40`（后街三联）、`view=44`（店铺室内）day/night 各一，确认没被动过。
2. 逐项评审（每条给 PASS / FAIL / 备注 + 证据截图名）：
   - **不镜像**：所有新文字从主视点读起来顺序正常（C1 画面如有字、C6/C3/C4、A1 两厅、A5 两厅）。
   - **不穿模/不漏占位**：C1 无 9 块三角/5 云点/太阳环露头；C6 无 13 金条露头；C3 无金条露头；C4 无金条格/金底条露头；A1 不压壁柱/拱心石/钟盘/腰带；A5 完全盖住原发光带且不压黄铜贴脸；无 z-fight 闪纹、无接缝缺口/错位（A1 两段拼接处）。
   - **可读**：按 view 实拍判断主标题/正文是否读得出（阈值：字高 ≈ 视距×0.025 m）；C1 幕布遮住多少、A1 在 view 31/32/35 是否太小或清楚、C4 行字在 view 46、C6 在 view 51、A5 在厅内是否读得出。
   - **不挡/不遮主角**：C1 不遮幕布/台口；A5 不压观景口；不挡 R27/R28 已有牌/长卷/站名牌。
   - **风格**：色板/字体/母题与 R27/R28 一致；无照片、无现代霓虹/真实品牌/二维码；CIELO 夜（uDim 0.66）可读不过曝，ASTRA 金/青两套对应正确（hall0 主厅 金 / hall1 内街 青）。
   - **未碰区域**：旧贴图回归图与 before 一致；世界几何无变化。
3. 合同数字核对：用 shot `--do=eval:` 读 `window.__astra.signage` / `window.__cielo.signage`（passes/quads/tris/atlases/尺寸/新增 regions 与 placements）与 `window.__astra.tri`/`__cielo.tri`、boot log `[signage] ...`、`?no=signage`（SIGNAGE=null）、`?q=low`（1024²）；`git diff --stat` 确认只动了约定文件（`cielo/src/{signage-art,signage,main}.js`、`cielo/tools/signage-check.mjs`、`astra/src/{signage-murals-art,signage}.js`、`astra/tools/signage-check.mjs`、两个成品、`astra-sw.js`/`cielo-sw.js`/pwa-check 由 lead 改、docs/briefs）；**无 `city.js`/`ring-interior.js`/`shared/`/几何改动**；无第三方依赖。
4. 把结论写进 `04-output/_r29/review.md` 的「阶段 2 · 评审」：总结论（可交付 / 有待修项）、逐项 PASS/FAIL、问题清单（按严重度，带截图与位置/字号/数值建议）。**发现问题不要自己改源码**——写清楚给 lead/实现者修。

## 备注
- 浏览器体检（signage-check/checkall/audio/pwa/mobile/room-lum）由实现者与 lead 跑；你只做独立截图/状态探针/评审（若想补跑 `checkall` 等纯 node 体检也行，别占用 9333/9341/9361/9362）。
- 若 before 期间像素/时间有限，优先：CIELO 57/51/45/46（day）+ 51/45/57 night；ASTRA 32/35/36/38 + 远墙 close（hall0/hall1）+ 观景口 close（hall0）。

---

## 中途变更（阶段 2 开始前必读）
- **CIELO C4 右幅改址**：因你阶段 1 发现「(76, 11.7, −160.94) 被 STAIRS[1] 楼梯芯墙完全埋住」，lead 已拍板：`环线全图` cell 保留，quad **迁到车站正门左侧素墙 bay**：center **[41.8, 13.4, −125.98]**、w 6.0 × h 5.21、朝 +Z、right [1,0,0]（view 45 屏幕约 190..375 × 410..560 px 的米色墙）。阶段 2 请按此验收（view 45 新增一块「环线全图」；view 46 只有左幅「发车时刻」；旧 (76,…) 处应无 quad、无残留）。总数仍 66 quads / 132 tris / 3 passes / 3 atlases / 5 landmarks。
- **C1 大幕标题带叠字**已反馈给 cielo-r29 修（`THE OPERA HOUSE`/`SEASON OF THE WHALE` 两侧页边残字），after 里应看到干净居中标题块。
- 评审口径按你阶段 1 的三条发现：C4 左幅/view 46 与 C6/view 51 按「主标可读 + 近景核行字」判；A5 按「盖同位置光带、贴素墙、不压黄铜贴脸/洞内灯带、无 z-fight」判。
- before/ 里的 15 张主图是 R28 基线；after 机位保持一致（隐藏 HUD 用 eval）。`ASTRA.html` 已重建为 150 quads / 300 tris / 4 atlases，3164.9 KB；CIELO 重建后请以实际数字为准。

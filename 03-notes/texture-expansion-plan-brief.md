# R28 任务单 · 贴图扩充规划文档

> 共享任务：task-2（先 team_task_get + claim，完成后 complete）。工作目录 F:/AI/dsh/code-animation。产出：`03-notes/texture-expansion-plan.md`（只写这一份文档 + 04-output/_r28/plan/ 下探针/截图；不改源码、不重建成品、不 commit）。

## 目的
用户原话：「**继续做。然后再计划哪里增加贴图可以符合风格并提升视觉效果**」。R28 正在做 ASTRA（门洞站名牌 + 后街尽头壁画，图集 D）与 CIELO（大道灯杆旗 + 步道立牌，图集 B）。你要写的是**下一步贴图扩充的落地规划**：哪里再加 Canvas 2D 贴图，既符合两个世界各自的美术风格，又能明显提升观感；带真实坐标、尺寸、内容、优先级、预算与验收。

## 先读
- STATUS.md、HANDOFF.md 顶部 R27/R28 段、03-notes/canvas-texture-handoff.md、03-notes/round27-kickoff-prompt.md、03-notes/worklog-format.md。
- 两个世界的源码：astra/src/signage.js、signage-art.js、signage-rooms-art.js、ring-interior-plan.js、ring-interior.js、ring-arcade.js、layout.js、palette.js；cielo/src/signage.js、signage-art.js、layout.js、city.js（lamp、buildBoulevard、buildStreetLife）、palace-*.js、glass-*.js、opera.js、station.js、tea-pavilion.js、cloudwell*.js、cathedral.js、lore.js、guide.js、palette.js。
- R28 进行中的改动：ASTRA 图集 D = 门洞站名牌 ×2 + 后街尽头（横幅长卷 ×2 + 导览竖牌 ×2 + 环心全图 ×2）= 8 quads → 共 144 quads / 288 tris / 4 passes；CIELO 图集 B = 26 根灯柱 52 片双面旗 + 4 块步道立牌（最终数字读 01-source/cielo/src/signage.js 与成品日志；若还没写完就写「见 R28 收尾」并留占位）。

## 硬要求
1. **坐标必须有出处**：从源码常量/函数推（可写 node 小脚本 import、或读 ring-interior-plan.js / layout.js），别猜；没量过的标「待量」。每个条目写：世界/区域、模块+行号或常量、位置（世界坐标或局部参数）、表面尺寸/朝向、建议内容（中文标题+英文小字+文案要点）、图像比例/cell 尺寸/px-per-m、优先级 P0/P1/P2、遮挡/穿模风险、预估图集面积与 quad 数。
2. **风格规则先行**：两个世界各自的色板、字体、版式语汇（ASTRA：深蓝底/金/青绿/奶油纸、衬线大字竖排店幡、星图星座、霓虹感；CIELO：象牙纸/钴蓝/金/珊瑚、抄本/白城/鲸/环线世界观、昼夜 uDim）；什么绝对不上：墨线/描边 pass、写实照片贴图、真实品牌/现代广告、挡住主角（少女、画架、鲸、长颈鹿）、破坏既有观景构图。
3. **按视觉收益/成本排序**，不要平均撒网：每批 2-4 项、能独立验收。至少覆盖：
   - ASTRA：主厅/内街高墙（14 组 -7.4..6.8 中段墙板线脚、y 7.0..17.7 浅龛、夹层回廊墙、入口门洞两侧大墙、后街两侧店铺立面上方、星图龛周边、8 间店铺的背墙/侧墙/天花；两座长廊与 8 间房现有墙面；环心观景台周边；站厅门楣/柱身/地标牌）。
   - CIELO：大道（已做灯杆旗；可扩展：26 根灯柱夜间变化、花园栏杆铭牌、街区楼 x=±58 朝向大道的立面/屋顶大字、步道摊位 A 字牌、广场环廊/喷泉周边告示牌）；露台（已 5 牌）；玻璃宫（门廊、蓝色大厅、镜池、温室、星象台回廊）；歌剧院（正门山花下剧目牌、门厅海报、观众厅）；车站（站名牌、时刻表、线路图、站台告示）；云井塔；云上茶席；王宫（门廊、画廊、图书馆、宴会厅、宇宙收藏墙）；大教堂。每条给出「现在是什么面/为什么值得贴」。
4. **重要事实（写进「已知坑」）**：CIELO 大道临街没有店面建筑——city.js 的 buildBoulevard 建楼分支被 freeSpace 的 ±21m 走廊判定永远挡掉（x=±19+d/2 → x-hx=19<21），实际是 x=±19.6 栏杆+花园，街区楼在 |x|≥58；所以「沿街店面店招」不可行，替代是灯杆旗/步道立牌/花园栏杆/远处街区楼立面。其他坑：单面 quad 背面镜像（双面要 2 quads 反 UV）；贴图不光照，CIELO 夜用 uDim（昼1/昏0.918/夜0.66）；系统 CJK 字体（Noto/雅黑/宋体）字宽平台差异；覆盖层要朝观察者让 0.05-0.15m + polygonOffset(-2,-2)；贴图不投影不进阴影；ASTRA 观景点 52 固定、CIELO 84 固定，不要加机位；`?no=signage`/`?q=low`/触屏 1024² 契约；图集预算（每 2048² RGBA8+mip≈22MB、+1 draw call；桌面单世界 ≤3-4 张；触屏 1024²）。
5. **预算与验收**：写清每批图集增量和体检命令（ASTRA：signage-check/checkall/audio-check/pwa-check/mobile-check/ring-*；CIELO：checkall/signage-check/pwa-check/mobile-check），以及截图机位（`?view=`/`?cam=`）。
6. 结构建议：0 一分钟结论（Top 5 推荐）｜1 风格与评判标准｜2 现状盘点（R28 后数字）｜3 可贴表面清单（ASTRA 表 / CIELO 表）｜4 推荐批次路线（R29/R30/R31）｜5 美术模板与复用（函数/cell/字号/色值）｜6 图集与性能预算｜7 验收清单｜8 已知坑｜9 附录（探针脚本/坐标推导）。中文，像 HANDOFF/STATUS 一样事实、数字、路径、命令；可适当表格。篇幅 200-350 行。

## 可选（时间允许）
- 用 shot.mjs 拍 4-6 张候选空面现状图（`--port=9351`，输出到 04-output/_r28/plan/），把文件名写进文档，证明「这里现在确实空/值得贴」。别用 9333/9341（其他人在用）。
- 写一个或几个小探针 mjs（放 04-output/_r28/plan/，不放进 01-source）把坐标算出来贴进表格。

## 交付回复
文档路径、章节摘要、你核实过的关键坐标/表面清单、未核实项、需要 lead 补的 R28 最终数字。
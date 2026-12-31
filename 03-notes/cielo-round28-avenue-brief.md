# R28 施工合同 · CIELO 大道长街贴图（灯杆旗 + 步道立牌）

> 轮次：Round 28（2026-12-31/2027-01-01）· 负责人：cielo-avenue（teammate）· 共享任务：task-1
> 工作目录 F:/AI/dsh/code-animation。先 team_task_get({task_id:"task-1"}) 并用当前 revision claim，完成后 complete。

## 0. 先读
1. STATUS.md 第 0-4 节、HANDOFF.md 顶部 R27 段、03-notes/canvas-texture-handoff.md（§1-§3、§7）、03-notes/round27-kickoff-prompt.md。
2. 源码：01-source/cielo/src/signage.js、signage-art.js、main.js 的 signage 段落（约 270-290、895-905、1061-1084 行）、01-source/shared/signage-core.js、01-source/shared/glsl/tex.*.glsl、01-source/cielo/tools/signage-check.mjs、01-source/cielo/src/city.js 的 lamp() / buildBoulevard() / buildStreetLife() 大道灯柱与行道树段落、01-source/cielo/src/palette.js、lore.js（尤其 avenue/station/train/opera/glass/terrace）、guide.js 少许。
3. 基线：cd 01-source/cielo && node tools/signage-check.mjs（应 38/38，端口 9341，约 1-2 分钟）；node tools/checkall.mjs（31/31）。

## 1. 关键事实（已在源码核实，别再走弯路）
- **CIELO 大道临街店面不存在**：city.js buildBoulevard 的 buildBuilding 分支被 freeSpace 的 boulevard corridor（|x|<21）判定永远挡住（x=±(19+d/2)，hx=d/2 → x-hx=19<21），所以大道两侧实际是 x=±19.6 的栏杆+花园（balustrade/lawn/hedge/花带/树），街区楼在 |x|≥58。**不要改 city.js 几何/rng；世界三角必须保持 2,163,136。**
- **大道灯柱**：lamp(b,rng, x=±12.2, z, h=4.6)，z = 82, 63, 44, 25, 6, -13, -32, -51, -70, -89, -108, -127, -146, -165, -184, -203，其中 |z − L.plaza.z| < 30 与 |z − CANAL.z| < 24 的跳过 → 实际每侧 13 根：82,63,44,25,6,-13,-89,-108,-127,-146,-165,-184,-203（以代码/体检实测为准）。柱顶 y≈4.77；横臂 box(0.95,0.1,0.1) 在 y=4.0..4.1（中心 4.05，沿 X ±0.475）；灯罩 y≈4.6-5.7。
- **步道障碍**：行道树 x=±10.4（树冠中心 y≈4.8、半径约 1.85）；topiary x=±14.8（z=70,36,2,-32,-66? 以代码为准）；bench x=±12.6（z=65,39,13,-13,-143,-169,-195 等，以代码为准）；planter x=±8.6；路灯 x=±12.2；栏杆 x=±19.6。步道 x∈[13,19.5] 基本空旷。
- **贴图管线**：shared `Atlas`（2048² shelf packer，坐标用基准 2048；scale=0.5 → 1024²）、`Batch`、`wallRect(batch, uv, tint, center, right, up, w, h)`；tex shader 未光照、RGBA8→pow2.2、alpha<0.02 discard、uDim 按 curLook.night（昼 1.0 / 昏 0.9184 / 夜 0.66）。绘制 pass 在 main.js 3d：polygonOffset(-2,-2)、depthMask true、disable BLEND、所有实体与 inst 之后、天空之前；每张图集 +1 draw call。`window.__cielo.signage` 暴露给体检。?no=signage 回退、?q=low/TOUCH 半分辨率。
- 贴图不投影、不进阴影、不碰撞。无 backface cull → 双面展示必须 2 个 quad（背面用正确 UV：viewer 在 −Z 侧时 right=−X）。

## 2. 交付物
### 2.1 美术（01-source/cielo/src/signage-art.js）
新增两类 Canvas 2D 作品，风格延续露台立牌：象牙纸、钴蓝/金/珊瑚、衬线中文+小号英文；原创虚构，不撞现实品牌；可引用 lore 专名：白城、露台、鲸、环线/银轨「一圈，二十六分钟」、歌剧院、歌剧《鲸过塔尖》、玻璃宫/云端星象台、中央广场、云井塔、热甘蔗汁/纸风车/小铜鲸、抄本。
- **灯杆旗（banner）**：竖幅，建议 cell 320×640（世界约 1.0m×2.0m），透明抠图——顶部画铁艺吊臂/绳扣（挂在灯柱横臂下），主体是双面可读的旗布。5 款主题：① 歌剧季《鲸过塔尖》② 环线 · 一圈二十六分钟（银轨列车）③ 白城花季 ④ 玻璃宫 · 云端星象台 ⑤ 中央广场 · 黄昏市集。每款一个主图形 + 3-6 字主标题 + 英文小字；配色轮换（夜蓝+金 / 象牙+钴蓝+珊瑚 / 青绿+金 等），远处要读得清。
- **步道 A 字立牌（board）**：3-5 块，与露台导览牌同一套「木架+纸面」语言、内容不同，建议 cell ~420×680（世界 ~0.95×1.55m，按 PX_PER_M）。内容建议：① 大道长街导览「露台 ⇄ 中央广场 ⇄ 车站」带小地图/地标 ② 环线「一圈，二十六分钟」时刻/线路 ③ 歌剧《鲸过塔尖》本季演出（歌剧院方向）④ 市集小告示「热甘蔗汁 · 纸风车 · 小铜鲸——树影下，傍晚」⑤ 可选：玻璃宫星象台。文案短、可读；页脚可写「白城抄本 · 卷一」。
- 复用 fitPx/trackW/wrapLines/paper/stand 等已有工具；不要溢出格子；背景保持 alpha=0。

### 2.2 摆放（01-source/cielo/src/signage.js）
- 保留 R27 露台 5 块立牌（guide/notice/tea/poster/label）位置与外观不变。
- 新增 **图集 B**（ATLAS_SIZE 2048，透明底；1024² on low/touch），放 5 款旗 + 步道牌。`buildCieloSignage` 返回 2 个 passes：`cielo-terrace`（原图集 A）与 `cielo-avenue`（图集 B）；暴露 atlases/regions/banners/avenueBoards 等供体检；别破坏现有字段：atlas/atlasWidth/boards/regions/uDim/passes/quads/tris。
- **灯杆旗**：每根灯柱一面旗、双面：x 居中于灯柱 (±12.2, z)，平面法线 ±Z，旗面宽约 0.96m、高约 1.92m，顶部 y≈4.0、底 y≈2.08；两片 quad 分别在 z+0.075 与 z−0.075（避开横臂/灯柱），正面 viewer 从 +Z 看（right=+X），背面 viewer 从 −Z 看（right=−X）。26 根 × 2 = 52 quads；图案按 (lampIndex + side?) % 5 轮换，避免相邻同款；tint ≈ [1,1,1,1.0]。
- **步道立牌**：4 块左右，直立在 y≈0.05 步道上（可 0.06 防 z-fight），用 wallRect + 底边贴地。放在 x≈±16.5 步道、避开 topiary/bench/灯柱/树，且从 view 2 大道长街能看到；朝向沿街（行人从露台往广场走时迎面读，主面法线大致 +Z，可略内倾 yaw 10-20°）。写入 avenueBoards 列表 {name,x,y,z,w,h,facing,...}。
- 全部进同一 Batch/图集 B。

### 2.3 接入与日志（01-source/cielo/src/main.js）
- 启动日志改为 `[signage] N quads · M tris · T ms · 2 atlases 2048²`（低画质 1024²）；uDim 逻辑不变（两图集共用）。
- `__cielo.signage` 保持可用。

### 2.4 体检（01-source/cielo/tools/signage-check.mjs，端口 9341）
覆盖新契约并保持全 PASS：2 passes / 2 atlases；新 quads/tris 数；图集 A 仍 5 块露台牌 + 透明底；图集 B 已绘制 + bg 透明；26 根灯柱 52 片旗（逐根核对 x=±12.2、z 在合法列表、y 范围、双面 z 偏移）；步道牌坐标/离 topiary/bench/灯柱/树最小距离、在步道上（不侵入车道 |x|>13、不穿栏杆 <19.4）；?no=signage 回退；?q=low 与 ?touch=1 → 1024²；?tod=day/dusk/night 的 uDim 与 quads 不变；+2 draw calls（相对 no=signage）；世界静态三角 = 2,163,136；无异常 warning。原 38 条里合理的保留，与「1 atlas」冲突的改写；脚本内部串行。

### 2.5 构建 + 截图
- cd 01-source/cielo && node build.mjs → 04-output/CIELO.html。
- 截图放 04-output/_r28/cielo/：view=2 大道长街 day/dusk/night 的 before（可先拍基线，或临时用 &no=signage 作对照）/after；view=0 露台初见 after；view 70/71/73 广场 after；灯杆旗近景一张（如 ?cam=12,3.2,40&look=12.2,3.4,25&fov=50）；步道立牌近景一张；?no=signage 对照一张。用 shot.mjs；**截图端口用 --port=9343，体检用 --port=9341；不要用 9333（lead 在用）**。隐藏 HUD：--do=eval:document.getElementById('hud').style.display='none'。逐张 read_image 检查：旗子不镜像、不悬空、不穿灯柱、夜里不过曝/不过暗；立牌不挡路不穿模。
- 跑 node tools/checkall.mjs（31/31）。**不要跑 pwa/mobile/audio；不要改 04-output/cielo-sw.js**（版本 lead 统一 bump）；不要改 04-output 其它文件。

## 3. 边界
- 只改：01-source/cielo/src/signage.js、signage-art.js、main.js（signage 段落）、tools/signage-check.mjs；产出 04-output/CIELO.html、04-output/_r28/cielo/*。不改 shared、ASTRA、docs、city.js。不要 git commit / push。
- 拿不准的设计（旗面是否略偏道路侧、立牌具体 z）以截图为准。时间预算约 40-60 分钟：先最小可用（5 旗 + 3 牌 + 接入 + 体检）再精修。

## 4. 交付回复（给 lead）
task-1 状态；改了哪些文件；最终 passes/atlases/quads/tris；图集 A/B cell 布局；灯柱旗 26 根/52 quads；步道牌清单（name,x,z,w,h,yaw）；构建大小与启动日志；checkall 与 signage-check 的 PASS 数字；截图文件名；局限/风险/待 lead 处理项。

# 每日记录 · 工作日志

按日期记录每天/每段会话做了什么，**给未来的自己（或新会话）看**。

## 约定（完整规范见 [../03-notes/worklog-format.md](../03-notes/worklog-format.md)）

- 一个工作日一个文件：`YYYY-MM-DD.md`，中文，不求文采，求「三天后还能看懂」。
- 固定六段：**目标 / 做了什么 / 动了哪些文件 / 产物 / 坑与发现 / 下次接着做**。
- 写**事实、数字、路径、命令**；不写「调了一下午」。
- 「坑与发现」必须写清**根因**；未完成写 🚧 / ⏸ 并说明等什么。
- 成品图片、视频、单文件 HTML 都放 `04-output/`，这里只写路径。
- 收尾时同步更新根目录 `STATUS.md`（现状）和 `HANDOFF.md`（本轮历史）。
- 新建条目：复制 [`_template.md`](_template.md)，改名字。

## 索引

| 日期 | 主题 | 关键产物 |
|---|---|---|
| 2026-11-18 | AETHER 粒子短片：分镜/粒子/HDR/音频合成/成片 | `04-output/AETHER_1080p.mp4` |
| 2026-11-19 | 天空之城 · 灯祭（实时 WebGL2 场景）首版 + 鱼灯整体重做 | `04-output/CELESTIA.html`、`04-output/skycity/` |
| 2026-11-20 | 鱼灯二轮打磨 + 性能诊断；夜里：建筑精细化（71 栋仿古木构）+ 环街夜市 + 三个真 bug 修复 | `04-output/CELESTIA.html`、`03-notes/perf-skycity-2026-11-20.md`、`03-notes/building-spec.md` |
| 2026-11-21 | CIELO 天空鲸城立项；第二轮：整头巨鲸重做 + 鲸背城市 + 远空鲸群 | `04-output/CIELO.html`、`04-output/cielo/` |
| 2026-11-22 | CIELO 第三轮：少女/白鸽/空中鱼群/长颈鹿精细重做、气球飘动；14 观景点 + 展示片 + 配乐 | `04-output/CIELO.html`、`04-output/CIELO_天空巡礼.mp4` |
| 2026-11-22–23 | CIELO 第四–九轮：可进入宫殿/歌剧院/教堂/车站/玻璃宫 + 昼夜/烟花/列车/广场/星象台/宇宙顶 | `04-output/CIELO.html`、`03-notes/cielo-production.md` |
| 2026-11-23 | CIELO 第十轮：城市导览抄本（31 条/9 区域）+ 云上茶席；80 观景点；28/28 体检 | `04-output/CIELO.html`、`03-notes/cielo-round11-android-brief.md` |
| 2026-11-24 | CIELO 第十一轮：安卓平板（触摸/质量档/PWA）+ 抄本「景」详解 + 音乐沙龙星空重做 | `04-output/CIELO.html`、`STATUS.md` |
| 2026-12-31 | 精读 threejs-anime-dioramas；ASTRA Canvas 2D 贴图管线试验（112 quads / 2 draw calls）+ R27 交接 | `03-notes/threejs-anime-dioramas-study.md`、`03-notes/canvas-texture-handoff.md`、`04-output/ASTRA.texlab.html` |
| 2027-01-01 | R27：贴图并入正式版 ASTRA（112 quads）+ B0 共享核心 + B1 8 间店铺室内 24 张（136 quads / 3 图集）+ B2 CIELO 露台 5 块立牌（1 图集）+ CIELO pwa-check | `04-output/ASTRA.html`、`04-output/CIELO.html`、`01-source/shared/signage-core.js`、`05-daily/2027-01-01.md` |

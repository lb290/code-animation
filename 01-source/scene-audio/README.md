# 场景背景音（R26 · 已接进两个世界）

给两个可游览世界写的场景配乐：6 段、每段 39.5 s 无缝循环，真实音源（GeneralUser GS SoundFont）按音符渲染，
谱子是 JSON，能改、能重渲、能在剪辑台里调。**R26 起两个世界的程序化环境音都停用，游览时只放这套配乐。**

## 1. 六个场景

| # | 场景 | 世界 | 调性 / 情绪 | 编制 | 用在哪 |
|---|---|---|---|---|---|
| 01 | 星海 · 环站全景 | ASTRA | D 小调 · 虚空、辽阔 | 低音提琴 / 慢弦乐 / 合唱 / 竖琴 / 水晶 | 太空 / 环带 / 对接港 / 脊柱 |
| 02 | 穹顶中庭 · 鲸骨祭坛 | ASTRA | F 大调 · 暖、宏大 | 弦乐 / 大提琴 / 编钟 / 合唱 / 圆号 | 穹顶 / 两条廊桥 / 站厅 / 其余房间 |
| 03 | 丝绒茶厅 | ASTRA | G 大调 · 3/4 拍、亲密 | 钢琴 / 大提琴 / 竖琴 / 单簧管 | 丝绒茶厅 |
| 04 | 露台初见 | CIELO | C 大调 · 明亮、轻 | 弦乐 / 竖琴 / 长笛 / 钢片琴 | 露台与城中默认 |
| 05 | 云上鲸背 | CIELO | 降 E 大调 · 壮阔 | 大提琴 / 慢弦乐 / 圆号 / 合唱 / 竖琴 | 高空（y > 260） |
| 06 | 玻璃宫穹 | CIELO | A 大调 · 水晶感 | 大提琴 / 弦乐 / 钢片琴 / 颤音琴 / 合唱 | 玻璃宫（x≈104, z≈19，半径 130 m 内） |

## 2. 文件在哪

| 内容 | 路径 |
|---|---|
| 谱子（6 个 JSON，426 个音符） | `01-source/scene-audio/scores/` |
| 写谱脚本 / 循环折叠脚本 | `01-source/scene-audio/make-scores.mjs` · `make-loops.mjs` |
| 共享播放模块（两个世界共用） | `01-source/shared/scene-music.js` |
| 游戏用 mp3（生成物，不入库） | `01-source/scene-audio/music/` |
| 试听页 | `04-output/_r26/scene-audio/index.html` |
| 剪辑台工程 | `.anyaudio/projects/prj_bzez9bf0`（星鲸环）· `prj_izsfxdei`（天空鲸城） |
| 成品中间件 | `04-output/_r26/scene-audio/` 下 `cues/`（42 s 带尾音）、`loops/`（39.5 s 无缝）、`audio/`（试听 mp3） |

## 3. 声音规格（合同）

- 循环：先渲 42 s（含混响尾巴），把尾部 2.5 s 用等功率交叉淡化折回头部 → 39.5 s；接缝跳变 −20 ~ −31 dBFS。
- 响度：六段统一 −18.5 dBFS RMS（02 被峰值顶住，−18.8），峰值 ≤ −1.5 dBFS。
- 编码：48 kHz 渲染 → 128 kbps mp3（44.1 kHz）内联进 HTML；每段约 619 KB。
- 播放：两个 `<audio>` 交替，3 s 等功率交叉淡化（换场景与循环接缝共用）；音乐层目标音量 0.55；
  循环不靠 `<audio loop>`（MP3 编码器 padding 会在接缝留几十毫秒静音）。

## 4. 怎么接的（两个世界同一套）

| 世界 | 构建 | 成品 | 选曲 | 分区来源 |
|---|---|---|---|---|
| ASTRA | `node 01-source/astra/build.mjs`（默认内联，`--no-music` 调试用） | `04-output/ASTRA.html` ≈ 3.0 MB | `src/scene-zone.js` 的分区 → 3 段曲子 | 从旧环境音引擎抽出的纯函数（与旧实现 652 点逐点等价） |
| CIELO | `node 01-source/cielo/build.mjs`（同上） | `04-output/CIELO.html` ≈ 3.5 MB | 位置规则：玻璃宫 / 高空 / 其余 | 写在一个 `classifyScene()` 里 |

两个世界原来的程序化环境音（`src/audio.js`）**保留在源码里供历史对照，已不被打包**（成品里搜不到 `SoundDirector` / `spaceVerb`）。

## 5. 怎么改 / 怎么重做

```powershell
# 1) 改谱子：编辑 01-source/scene-audio/scores/*.json，或改 make-scores.mjs 后重跑
node 01-source/scene-audio/make-scores.mjs

# 2) 重渲（在剪辑台里重渲工程），再折叠成循环
node 01-source/scene-audio/make-loops.mjs 04-output/_r26/scene-audio/cues 04-output/_r26/scene-audio/loops

# 3) 生成游戏用 mp3（3+3 段 128 kbps）
ffmpeg -i 04-output/_r26/scene-audio/loops/01-astra-space.wav -codec:a libmp3lame -b:a 128k -ar 44100 01-source/scene-audio/music/01-astra-space.mp3

# 4) 重建两个世界
node 01-source/astra/build.mjs && node 01-source/cielo/build.mjs
```

规矩：改音量改片段增益，不重渲；只有改音符、换乐器才重新生成。

## 6. 体检

- `node 01-source/astra/tools/audio-check.mjs`：**41 条**——52 个观景点的分区与选曲合同、24 种分区都能映射到曲子、
  与旧实现 652 点等价、环带两座站厅 / 隧道 / 环心观景台 rim 的老合同、成品静态（3 段内联 / 无旧引擎痕迹 / 体积预算）、
  headless Chrome 真实播放（开场选曲 / 换曲 / 交叉淡化中间态 / 循环接缝 / 静音与记忆 / `?audio=0` / HUD 入口 / 无异常）。
- CIELO 目前没有独立的声音体检：`checkall` 31 项是几何；音乐接入靠构建 + 手工 CDP 实测（见 05-daily/2026-12-02.md）。

## 7. 已知遗留

- 21 个分区只有 3 段曲子可归类（水月宫、星语阁、环带内街等），想要「一区一曲」还得补谱。
- CIELO 只有 3 段曲子覆盖全城，玻璃宫 ↔ 高空的切换点是固定坐标规则，不是真实空间分区。
- PWA：两个世界的 SW 版本已升到 v26 / v26；ASTRA 的离线壳会缓存 3 MB 的 HTML。

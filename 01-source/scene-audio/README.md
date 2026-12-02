# 场景背景音（R26 试作）

给两个可游览世界写的场景配乐：6 段、每段 39.5 s 无缝循环，真实音源（GeneralUser GS SoundFont）按音符渲染，谱子是 JSON，能改、能重渲、能在剪辑台里调。

> 本轮决定（2026-12-02）：星鲸环 ASTRA 现有的程序化环境音不再使用（用户听感：难听），游览时只放这套配乐。CIELO 的环境音这一轮不动。

## 1. 六个场景

| # | 场景 | 世界 | 调性 / 情绪 | 编制 |
|---|---|---|---|---|
| 01 | 星海 · 环站全景 | ASTRA 太空 | D 小调 · 虚空、辽阔 | 低音提琴 / 慢弦乐 / 合唱 / 竖琴 / 水晶 |
| 02 | 穹顶中庭 · 鲸骨祭坛 | ASTRA 大空间 | F 大调 · 暖、宏大 | 弦乐 / 大提琴 / 编钟 / 合唱 / 圆号 |
| 03 | 丝绒茶厅 | ASTRA 小房间 | G 大调 · 3/4 拍、亲密 | 钢琴 / 大提琴 / 竖琴 / 单簧管 |
| 04 | 露台初见 | CIELO 露台 | C 大调 · 明亮、轻 | 弦乐 / 竖琴 / 长笛 / 钢片琴 |
| 05 | 云上鲸背 | CIELO 高空 | 降 E 大调 · 壮阔 | 大提琴 / 慢弦乐 / 圆号 / 合唱 / 竖琴 |
| 06 | 玻璃宫穹 | CIELO 玻璃宫 | A 大调 · 水晶感 | 大提琴 / 弦乐 / 钢片琴 / 颤音琴 / 合唱 |

## 2. 文件在哪

| 内容 | 路径 |
|---|---|
| 谱子（6 个 JSON，426 个音符） | `01-source/scene-audio/scores/` |
| 写谱脚本（改完重跑即可） | `01-source/scene-audio/make-scores.mjs` |
| 循环折叠脚本 | `01-source/scene-audio/make-loops.mjs` |
| 游戏用 mp3（3 段 × 128 kbps，构建时内联；生成物，不入库） | `01-source/scene-audio/music/` |
| 试听页 | `04-output/_r26/scene-audio/index.html`（双击打开，不需要服务器） |
| 对照版世界 | `04-output/ASTRA.music.html`（3.09 MB，双击打开） |
| 剪辑台工程 | `.anyaudio/projects/prj_bzez9bf0`（星鲸环）· `prj_izsfxdei`（天空鲸城） |
| 成品 | `04-output/_r26/scene-audio/` 下 `cues/`（42 s 带尾音）、`loops/`（39.5 s 无缝）、`audio/`（试听 mp3） |

## 3. 怎么改 / 怎么重做

```powershell
# 1) 改谱子：直接编辑 01-source/scene-audio/scores/*.json，或改 make-scores.mjs 里的音符表后重跑
node 01-source/scene-audio/make-scores.mjs

# 2) 重渲：在剪辑台里对工程重渲，再折叠成循环
node 01-source/scene-audio/make-loops.mjs 04-output/_r26/scene-audio/cues 04-output/_r26/scene-audio/loops

# 3) 生成游戏用 mp3（128 kbps，3 段）
ffmpeg -i 04-output/_r26/scene-audio/loops/01-astra-space.wav -codec:a libmp3lame -b:a 128k -ar 44100 01-source/scene-audio/music/01-astra-space.mp3

# 4) 构建对照版世界（默认 ASTRA.html 不受影响）
node 01-source/astra/build.mjs --as=music --music
```

规矩：改音量改片段增益，不重渲；只有改音符、换乐器才重新生成。工程里的素材是冻结的，别覆盖。

## 4. 声音规格

- 循环：先渲 42 s（含混响尾巴），把尾部 2.5 s 用等功率交叉淡化折回头部，得 39.5 s，接缝样本连续；实测接缝跳变 −20 ~ −31 dBFS，听不到「咔」。
- 响度：六段统一 −18.5 dBFS RMS（02 被峰值顶住，−18.8），峰值 ≤ −1.5 dBFS，切场景不跳音量。
- 采样：48 kHz / 16-bit / 立体声；试听页与游戏内联都用 128 kbps mp3。

## 5. 接进 ASTRA：方案 A 已实现（对照版）

按用户选择走方案 A（内联、单文件、零外部请求）。实际落地时只用 ASTRA 需要的 3 段，体积预算有富余，码率从 80 提到 128 kbps，音质与试听页一致。

| 项 | 值 |
|---|---|
| 构建命令 | `node 01-source/astra/build.mjs --as=music --music` |
| 产物 | `04-output/ASTRA.music.html` · 3,092 KB（默认 ASTRA.html 仍是 612 KB，未动） |
| 内联音频 | 3 段 × 128 kbps mp3 = 1.86 MB → base64 2.42 MB |
| 运行时 | `src/scene-music.js`：两个 `<audio>` 交替，3 s 等功率交叉淡化 |
| 选曲 | 相机位置 → `SoundDirector.classify()` 分区 → 曲子 |
| 开关 | 沿用 HUD「声音」与 `localStorage['astra.audio.v1']` |

分区 → 曲子（只有 3 段，其余就近归类）：

| 分区 | 曲子 |
|---|---|
| space / ring / dock / hub | 01 星海 · 环站全景 |
| dome / galleryBridge / promBridge / 环带两座站厅 / 其余八间房与店铺 | 02 穹顶中庭 · 鲸骨祭坛 |
| tearoom | 03 丝绒茶厅 |

实现要点：

1. 数据只在 `--music` 时注入成 `window.__ASTRA_MUSIC`；默认构建没有它，`music.enabled === false`，整条路径退回程序化环境音——所以对照版和原版是同一份源码的两个产物。
2. 变体里程序化环境音完全不启动（`ambience.ready === false`、没有 AudioContext），只保留它的 `classify()` 做分区判定。
3. 循环不靠 `<audio loop>`（MP3 编码器 padding 可能让接缝多出几十毫秒静音）：播到 `duration − 3 s` 时用第二个 `<audio>` 接同一段并交叉淡化，接缝被淡化完全盖住。
4. 用 `<audio>` 而不是 `decodeAudioData`：一段 39.5 s 立体声解码成 float32 约 15 MB，两个缓冲 30 MB；`<audio>` 由浏览器流式解码。
5. 调试：`?musicdebug=1` 左上角显示当前曲子 / 播放位置 / 两个元素的淡化进度。

验收（2026-12-02，headless Chrome + CDP 实测）：

- `?view=1` → 星海，`?view=5` → 穹顶，`?view=14` → 茶厅，切换正确；交叉淡化中间态 gains 0.26/0.74 → 1/0。
- 循环接缝：把当前元素拨到 36.2 s，0.9 s 后已换源、曲子不变、gains 0.85/0.15 → 无缝。
- 静音 / 恢复：元素音量 0 → 0.55，`astra.audio.v1` 正常写入。
- 程序化环境音未启动；控制台无报错；671,362 tri / 52 观景不变。

## 6. 还没做

- PWA 离线包：变体没走 PWA 构建，装主屏离线这一条还没验。
- `audio-check`（41 条）还是程序化环境音的断言，变体需要一套「每个 zone 选到正确曲子 + 淡化时长 + 不叠两条同时满音量」的新断言。
- 其余 21 个分区只有 3 段曲子可归类，想要「一区一曲」还得补谱（比如水月宫、星语阁、环带内街）。
- STATUS / HANDOFF / 日记 / README 的收尾还没写；默认 `ASTRA.html` 也没重建（源码现在比成品多 4 KB 的配乐模块，是 gated 掉的）。

## 7. 备选方案（没采用）

| 方案 | 体积 | 为什么没选 |
|---|---|---|
| B 内联 128 kbps × 6 段 | 约 5.6 MB | ASTRA 只需要 3 段，按 A 的体积预算提到 128 k 已够，不必全量内联 |
| C 外挂 6 个 mp3 | HTML 612 KB + 3.7 MB 素材 | 打破「零外部请求」硬约束，PWA 要补缓存、弱网首进没声 |
| D 浏览器现场合成 | +约 20 KB | 音色变成电子合成，不是试听页里 SoundFont 的声音 |

## 8. 循环与响度验收清单

- 六段循环各听两遍：接缝（第 39.5 s → 0 s）不应有「咔」或混响断尾。
- 切场景时音量不跳（六段同一 RMS）。
- 峰值 ≤ −1.5 dBFS，无削波。

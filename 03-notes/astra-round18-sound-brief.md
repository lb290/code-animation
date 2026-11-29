# 第十八轮施工合同 · ASTRA「让它有声音」+ 两处过曝回灌 + ASTRA PWA

> 2026-11-29 · 用户：「读 HANDOFF.md，你看项目还有什么带改进的，继续改进。」
> 本轮选题来自 [STATUS.md](../STATUS.md) §3「下一步」里的 2 / 3 / PWA 三项（第 1 项推送+Pages 已在 2026-11-29 00:5x 核对完毕）。
> 三条线互不越界，**文件所有权见 §5**；lead 负责集成、总体验收、文档与发布。

## 0. 本轮要解决的三件事

1. **ASTRA 一直没有声音**（第十五轮起就写着「要加就新写一个太空 drone」）——本轮补上**全程序化 WebAudio 环境音**
   （无任何音频文件，成品仍是单个 HTML，零外部请求）。
2. **两处「回望」机位过亮**（第十七轮遗留 4）：星花暖房 view27 实测 **0.671**、琉璃海阁 view25 **0.576**，
   都高于室内上带 0.52。只调这两间的 albedo / 点光，**不许动 bloom 参数**。
3. **ASTRA 没有 PWA**（manifest / service worker 只覆盖 CIELO）：给它一套自己的离线壳 + 主屏图标。

## 1. 声音（lead 自己做）

### 1.1 原则
- **全程序化**：只用 WebAudio（振荡器 / 噪声 / 卷积混响 / 滤波器），**不新增任何音频文件**，构建后不请求外部资源。
- **安静**：目标"有空间感但不抢画面"。master ≈ 0.5，各层单层增益 0.02–0.09；任何时刻 RMS 不许超过 -18 dBFS 的听感量级。
- **不破坏零回归**：桌面/触屏 UI、键盘、截图（`?noui` / `?freeze`）行为不变；无用户手势时**不自动播放**
  （只有 startExperience 里启动，浏览器自动播放策略不变）。
- **可测**：`__astra.audio()` 暴露 `{ zone, ready, muted, master, layers, sampleRate }`，供 `tools/audio-check.mjs` 断言。

### 1.2 分区（按相机位置，平滑交叉淡入淡出；阈值是实现细节，以能通过下面断言为准）

| zone | 判定 | 声音性格 |
|---|---|---|
| `space` | 其余 | 次低频 drone（27.5 / 41.2 Hz 微失谐）+ 极稀疏的**星座鲸呼唤**（正弦扫频 4 s，长混响）+ 远处金属 ping |
| `ring` | 环带环面 220 m 壳内（`\|dist_torus\| < 220`） | 增加环带结构低频 hum（65 / 98 Hz + 120 Hz 噪声带） |
| `dock` | 距对接港锚点 `(0,-20,-636)` < 360 m | 港口工业 hum + 偶发闷响（clank） |
| `dome` | 距 `(0,130,0)` < 118 m | 大教堂混响（长 impulse）+ 开阔五度和声 pad + **12 串风铃**的单音（五声音阶，随机声像） |
| `hub` | `rxy < 200` 且 `\|y\| < 500` | 脊柱塔内部机械低鸣 |
| `galleryBridge` / `promBridge` | 距廊桥中线 < 22 m（y 在桥面 ±16 m） | 冷风 + 极轻的金属共鸣（长廊"空旷"感） |
| 8 间房（`painter/tearoom/atelier/study/astral/prism/bloom/aqua`） | 距房间中心 < 34 m 优先；淡出到 48 m | 每间一个**和弦 pad**（低频、柔和、低通）+ 一条**材质噪声** + 1–2 个**偶发点声**（见下） |

房间的"签名声"（偶发、间隔 4–20 s、单次增益 ≤0.05）：

| 房间 | pad 和弦（MIDI） | 噪声 texture | 偶发 |
|---|---|---|---|
| 彩窗画室 painter | 60 64 67 71 | 鸟鸣（bp 2.2 kHz, Q 2） | 鸟叫 2–3 声 |
| 丝绒茶厅 tearoom | 53 57 60 64 | 暖室内（lp 900） | 极轻的瓷杯碰响 |
| 玻璃工坊 atelier | 55 59 62 66 | 玻璃泛音（bp 3.1 kHz） | 玻璃轻响 |
| 青花书房 study | 50 57 62 66 | 纸页（bp 1.6 kHz） | 翻页沙沙 |
| 星语阁 astral | 45 52 57 60 | 余烬（bp 700） | 壁炉余烬噼啪 + 浑天仪滴答 |
| 琉璃海阁 prism | 48 55 60 64 | 海浪（lp 500 慢包络） | 浪涌 + 水滴 |
| 星花暖房 bloom | 55 59 62 67 | 花园（bp 2.6 kHz） | 鸟叫 + 花瓣落水 |
| 水月宫 aqua | 50 54 57 62 | 水下（bp 400 宽） | 水滴 / 锦鲤摆尾水花 |

### 1.3 UI / 交互
- 桌面：HUD 右下多一颗 `声音` 按钮（`#btn-audio`，与 `画质` 同排，位置用**行内样式**，不改 head 里的 CSS），
  `M` 键切换；help 面板加一行；加载页按键提示加 `M 声音`。
- 触屏：动作条加 `<button data-act="audio">声音</button>`。
- 状态持久化 `localStorage['astra.audio.v1'] = 'off' | 'on'`；默认开。
- `?audio=0` 强制静音、`?audio=off` 同义（自动化截图用）；静音只是 master 增益 0，不销毁节点。

## 2. 两处过曝回灌（lum-fix）

### 2.1 现状（2026-11-29 00:2x 本会话实测，口径 = `?light=1` 1280×720）
| 机位 | 平均亮度 | 过曝 >.96 | 死黑 <.02 |
|---|---|---|---|
| view 26 星花暖房·入门 | 0.507 | 0.6% | 9.8% |
| **view 27 星花暖房·回望** | **0.671** | 0.9% | 3.9% |
| view 24 琉璃海阁·入门 | 0.487 | 0.0% | 7.4% |
| **view 25 琉璃海阁·回望** | **0.576** | 0.6% | 4.2% |

### 2.2 目标
- view 27 ≤ **0.55**、view 25 ≤ **0.53**；同时**入门机位漂移 ≤0.03**（26 仍 ≥0.45、24 仍 ≥0.45），过曝 < 9%、死黑 < 14%。
- 手法：只动 `src/room-bloom.js` 与 `src/room-prism.js` 里"回望方向正对的那几块面"的 albedo / emissive，
  以及这两间自己的点光 `int`（各 ≤6 盏、int ≤6 的既有约束不变）。
  **不许动 `main.js` 的 bloom / 曝光 / tonemap，不许动别的房间，不许删陈设。**
- 回望机位是 `view 27` / `view 25`（= 房间 `wide` 机位，正对门墙）；改动前先拍三张图确认是哪几块面在"白到发光"：
  view 26/27（bloom）、view 24/25（prism），要是觉得构图可疑再加一张自定义 `?cam=&look=` 近景。

### 2.3 验收
- `node tools/room-bloom-check.mjs` 与 `node tools/room-prism-check.mjs` 全 PASS（三角预算/确定性/门洞/窗洞都不能变红）；
- 新写 `tools/room-lum-check.mjs`：起 serve（自己找端口）→ 用 `../cielo/tools/shot.mjs` 打开
  `ASTRA.lumfix.dev.html?noui=1&view=<N>&light=1`，从页面日志里解析 `[lum] LIGHT PROBE ... mean luminance <x>`，
  断言 view 27 ≤ 0.55、view 25 ≤ 0.53、view 26 ≥ 0.45、view 24 ≥ 0.45、四个机位过曝 < 9%；
  退出码 0 = PASS。**（这条脚本要能在本轮之后长期复用：它跑的就是 final 的 ASTRA.html 也行，用 `--file=` 参数指定构建产物名。）**
- 交付：`04-output/_r18/lum/{bloom-26,bloom-27,prism-24,prism-25}.png` 四张前后对比（改动前后各一组，共 8 张，用 shot.mjs 的 `--do=shot:` 即可）

## 3. ASTRA PWA（pwa-smith）

### 3.1 要交付
1. `04-output/astra.webmanifest`：name「星鲸环 · ASTRA」/ short_name「星鲸环」/ `start_url:"./ASTRA.html"` /
   `scope:"./"` / `display:"standalone"` / `orientation:"landscape"` / theme `#0b1030` / background `#05060f` / 3 个图标。
2. `assets/pwa/astra-192.png`、`astra-512.png`、`astra-maskable-512.png`：**自己用 node 生成**（zlib 手写 PNG，零依赖），
   画面 = 深靛紫背景 + 一颗带环的行星（与 ASTRA 标题页 `#loading .crest` 同气质），maskable 版四周留 12% 安全边。
   生成脚本 `tools/gen-astra-icons.mjs` 一起入库（别人能重现）。
3. `04-output/astra-sw.js`：照抄 `cielo-sw.js` 的结构（版本号 `astra-v18.0-2026-11-29`），
   导航请求**网络优先**、离线回落缓存；只缓存 ASTRA.html + manifest + 三个图标。
4. `01-source/astra/src/pwa.js`：导出 `installPWA()`——**只在 http(s) 下**注入 `<link rel="manifest" href="astra.webmanifest">`
   并 `navigator.serviceWorker.register('astra-sw.js').catch(()=>{})`（与 CIELO 同一套做法，file:// 打开不报错）。
   **lead 会在 `main.js` 里加两行调用它，你不要动 `main.js` / `template.html`。**
5. `01-source/astra/tools/pwa-check.mjs`：起 serve（仓库根）+ `../cielo/tools/shot.mjs` 打开
   `ASTRA.pwa.dev.html?noui=1`，断言：manifest link 存在、manifest 能解析且 `start_url`/3 个图标都在、
   service worker 注册成功、`caches` 里有 `astra-` 前缀的缓存且能 match 到 `./ASTRA.html`、页面无异常。退出码 0 = PASS。
6. `03-notes/astra-pwa.md`：一页说明（为什么注入而不是写进 head、图标怎么生成、换版本号流程、怎么在手机装）。

### 3.2 约束
- **不入库**：`04-output/ASTRA.pwa.dev.html`（`.gitignore` 已覆盖 `04-output/ASTRA.*.html`）。
- 图标 PNG 入库（`assets/pwa/` 现在入库，CIELO 的图标就在里面）。
- manifest 的图标路径按 CIELO 的写法用 `../assets/pwa/astra-*.png`。

## 4. 本会话的工具链（2026-11-29 实测，和第十七轮不一样！）

- **Chrome 可以起了**：`mobile-check` 已经跑通 **17 PASS / 0 FAIL**。截图/交互用 `node ../cielo/tools/shot.mjs`：
  ```powershell
  cd F:/AI/dsh/code-animation/01-source/astra
  node build.mjs --dev --as=<key>     # → 04-output/ASTRA.<key>.dev.html（不要覆盖 ASTRA.html）
  # 起静态服务器（仓库根，端口自己找，别抢 8123/8133）：
  cd ../cielo; node tools/serve.mjs --port=8124 --root=../../..
  # 截图 / 读页面日志：
  cd ../astra; node ../cielo/tools/shot.mjs --url="http://127.0.0.1:8124/04-output/ASTRA.<key>.dev.html?noui=1&view=27&light=1" --w=1280 --h=720 --do=wait:6000 --do=shot:../../04-output/_r18/lum/x.png
  ```
  `shot.mjs` 会把页面 console 打到 stdout（`--- page log ---`），`[lum]` 那行就有可解析的数字；`log:<js表达式>` 步骤也能取 DOM 文本。
- `?light=1`（静态亮度探针）与 `?flicker=1`（绕站 180 步残差）仍在 `main.js` 里，用法不变。
- `page_screenshot`（宿主侧）也还能用，但它对 `?light=1` 的覆盖层不如 shot.mjs 好读数字。
- **验收必须串行跑**：不要和别人同时起 Chrome（CDP 端口 + GPU 会互相干扰）。

## 5. 文件所有权（本轮并行，别越界）

| 谁 | 可写文件 | 产物 |
|---|---|---|
| **lead** | `src/audio.js`(新) `src/main.js` `template.html`(body) `tools/audio-check.mjs`(新) `04-output/ASTRA.html` 文档 | 声音 + 集成 + 总体验收 + 发布 |
| **lum-fix** | `src/room-bloom.js` `src/room-prism.js` `tools/room-lum-check.mjs`(新) `04-output/_r18/lum/*` | 两处过曝回灌 + 亮度回归脚本 |
| **pwa-smith** | `04-output/astra.webmanifest`(新) `04-output/astra-sw.js`(新) `assets/pwa/astra-*`(新) `src/pwa.js`(新) `tools/gen-astra-icons.mjs`(新) `tools/pwa-check.mjs`(新) `03-notes/astra-pwa.md`(新) | PWA 离线壳 + 图标 |

共同约定：
- **各自构建自己的 `--as=<key>.dev.html`**，谁都不要写 `04-output/ASTRA.html`（lead 最后构建）。
- 改 `src/*` 会同时进所有构建（esbuild 打全包）：别人的构建可能因为你正在写而短暂失败，**看报错文件名**，
  不是你的文件就等 30–60 秒重试，绝不去改别人的文件。
- 纯 node 的体检脚本必须退出码 0；**不要放宽已有断言**。
- 汇报格式：做了什么（≤6 行）+ 数字（三角数 / PASS 数 / 亮度前后）+ 产物路径。

## 6. 总体验收（lead 收口，串行）

1. `cd 01-source/astra; node build.mjs` → `04-output/ASTRA.html`（记录 KB / gzip）
2. `node tools/checkall.mjs` → 必须 **14/14 PASS**
3. `node tools/audio-check.mjs` → 新脚本，必须全 PASS
4. `node tools/pwa-check.mjs` → 全 PASS
5. `node tools/mobile-check.mjs` → **17+ PASS / 0 FAIL**（新增声音按钮断言）
6. `node tools/room-lum-check.mjs --file=ASTRA.html` → 两处回望达标
7. 31 个观景点静帧（可选重拍 view 25/27 进 `04-output/_r18/`），CIELO 零改动（不重建也要说明）
8. 文档：HANDOFF 第十八轮段、STATUS 事实块+下一步、`05-daily/2026-11-29.md`、README/首页补声音与 PWA
9. `git commit` → `git push` → `gh api repos/lb290/code-animation/pages` 的 `status == built` → 核对线上 ASTRA.html 字节数

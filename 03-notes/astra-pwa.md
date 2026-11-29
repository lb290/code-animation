# ASTRA · PWA 离线壳与主屏图标（第十八轮）

> 2026-11-29 · 交付人：pwa-smith · 对应合同 `03-notes/astra-round18-sound-brief.md` §3
> 目标：星鲸环 ASTRA 和 CIELO 一样能「添加到主屏幕」、断网也能打开，并有一套自己的图标。

## 1. 交付清单

| 文件 | 作用 |
|---|---|
| `04-output/astra.webmanifest` | PWA manifest：名字 / 主题色 / 横屏 standalone / 3 枚图标 |
| `04-output/astra-sw.js` | Service Worker 离线壳（版本 `astra-v18.0-2026-11-29`） |
| `assets/pwa/astra-192.png` | 主屏图标 192×192（any） |
| `assets/pwa/astra-512.png` | 主屏图标 512×512（any） |
| `assets/pwa/astra-maskable-512.png` | Android 自适应图标 512×512（maskable，内容缩到中央 70%） |
| `01-source/astra/src/pwa.js` | 浏览器侧装配：只在 http(s) 下注入 manifest + 注册 SW，`installPWA()` |
| `01-source/astra/tools/gen-astra-icons.mjs` | 图标生成器（node + zlib 手写 PNG，零依赖，逐字节可复现） |
| `01-source/astra/tools/pwa-check.mjs` | 纯 node 自动体检（自起 serve + Chrome，退出码 0 = 全 PASS） |

构建产物 `04-output/ASTRA.pwa.dev.html` 只是体检用的中间件（`.gitignore` 已覆盖），不入库；
正式产物仍是 lead 构建的 `04-output/ASTRA.html`。

## 2. 为什么用 JS 注入 manifest（而不是写进 template.html）

`<link rel="manifest">` 只在 http(s) 下有意义：直接双击单文件（`file://`）时浏览器会去读它，
但 `file://` 下的跨文件读取被 CORS 拦，控制台会留一条红字，而且本来也装不了 PWA。
所以 `src/pwa.js` 在启动时按 `location.protocol` 判断：

- `file://`：**静默返回**，页面上不多任何东西、控制台干净（与以前双击即玩的行为完全一致）；
- `http(s)`：注入 `<link rel="manifest" href="astra.webmanifest">`（相对 `ASTRA.html`，两者同在
  `04-output/`），补一条 `apple-touch-icon`（iOS 不读 manifest 的 icons），并
  `navigator.serviceWorker.register('astra-sw.js').catch(() => {})`。

注册失败只 catch 掉、不打扰用户：局域网 http 不是安全上下文，浏览器会拒绝注册，这时只是没有
离线能力，页面照常跑。`127.0.0.1 / localhost / https` 下才会真正注册。

该模块零依赖、幂等；返回 `{ supported, manifest, sw }` 并挂在 `window.__astraPWA` 上供体检脚本调用。

### lead 在 main.js 里要加的两行

```js
// ① 文件顶部 import 区最后一行之后（现在最后一行是 import { SoundDirector } from './audio.js';，约第 17 行）
import { installPWA } from './pwa.js';

// ② 启动接线段最后：if (NOUI) { ... } 块之后、ready(); 之前（约第 904 行）
installPWA();   // Round 18：http(s) 下注入 manifest + 注册离线壳（file:// 静默跳过）
```

两行都加完（且没有别的施工员正在改 main.js）时，`node tools/pwa-check.mjs` 的最后一条 SKIP 会变成
7 条断言，总分从 58 PASS 升到 65 PASS / 0 FAIL。

## 3. 图标是怎么生成的

`node tools/gen-astra-icons.mjs` 用 **node + zlib 手写 PNG**（零依赖：自己算 CRC32、写 IHDR/IDAT/IEND、
`deflateSync`），画面完全由代码画出来：

- 背景 = 标题页 `#loading` 的同款配色：`#0d1132 → #070a1d → #04050e` 竖渐变 + 右上紫 / 左下蓝 /
  底部暖金三团 radial 光 + 一点暗角；
- 主体 = 标题页 `#loading .crest` 那颗**带环行星**：蓝紫球体（右上一点高光、边缘蓝紫大气辉光）、
  金色环（`rotate(-16deg)` 与 CSS 徽记一致、前后遮挡正确、含一条细卡西尼缝）；
- 几颗星：固定种子的 mulberry32 撒 66 颗小星 + 4 颗带十字星芒的亮星；
- 4×4 超采样，环与球的边缘干净；**不用 `Math.random`**，同一 Node 版本重跑逐字节一致。

```powershell
cd F:/AI/dsh/code-animation/01-source/astra
node tools/gen-astra-icons.mjs            # 重新生成三枚图标（会自检 PNG：签名 / CRC / 尺寸 / 解压长度）
node tools/gen-astra-icons.mjs --check    # 不写盘，只比较磁盘文件与重新生成结果是否逐字节相同
```

想换画面：改脚本顶部的 `STYLE`（圆心 / 球半径 / 环长短轴 / 倾斜 / 星星数量与种子）和
`renderIcon()` 里的配色；想加尺寸：改 `ICONS` 表，并同步 `04-output/astra.webmanifest` 的 `icons`。
maskable 版把画面缩到 70%（`scale: 0.70`），四周 ≥15% 安全边（要求 ≥12%），裁成圆 / 圆角方都不会切到环。

## 4. 换版本流程

1. 改 `04-output/astra-sw.js` 顶部的 `VERSION`（如 `astra-v18.1-2026-12-xx`）。**不换版本的 SW 是同一份 SW，
   浏览器不会重新安装**，离线用户会一直看旧缓存。activate 会清掉所有 `astra-` 前缀的旧缓存。
2. 重新构建正式产物：`cd 01-source/astra; node build.mjs` → `04-output/ASTRA.html`（lead 做，不要用 `--as=` 的 dev 版发布）。
3. 跑体检：`node tools/pwa-check.mjs`（会自己构建 `ASTRA.pwa.dev.html`、起 serve + Chrome）。退出码 0 才发布。
4. `git commit && git push` → 等 GitHub Pages `status == built`（`gh api repos/lb290/code-animation/pages`），
   核对线上 `04-output/ASTRA.html` 字节数。
5. 线上验证（手机 / 桌面 Chrome）：
   - 开 `https://lb290.github.io/code-animation/04-output/ASTRA.html`，DevTools → Application →
     Service Workers 应显示 `astra-sw.js`、状态 activated；Cache Storage 里有 `astra-v18.0-2026-11-29`；
   - 页面刷新一次拿新版：导航请求是**网络优先**，联网时刷新就是最新构建（缓存只在断网时兜底）；
   - 断网（飞行模式）后从主屏图标打开，应能进到 ASTRA 标题页。

## 5. 手机怎么装到主屏

前提：**https 的 GitHub Pages 地址**（局域网 http 装不了——不是安全上下文）。

- **Android Chrome**：打开上面那个 ASTRA 页面 → 右上 ⋮ →「安装应用 / 添加到主屏幕」→ 桌面上出现
  「星鲸环」图标，点开是全屏横屏 standalone，状态栏收起。
- **iOS Safari**：打开页面 → 分享 → 「添加到主屏幕」→ 名字「星鲸环」。iOS 不读 manifest 的 icons，
  用的是 `apple-touch-icon`（192 那张）。
- 第一次必须**联网**打开一次把 `ASTRA.html` 装进缓存；之后断网也能从主屏打开。
  缓存内容 = `ASTRA.html`（540 KB 单文件）+ manifest + 三枚图标，总共约 1.5 MB。

## 6. 已知限制

- **只缓存这一页**：CORE 就是 `ASTRA.html` + manifest + 3 图标。ASTRA 是零外部请求的单文件，
  所以够了；将来若引入外部音频 / 纹理，要同步把 URL 加进 `CORE`。
- **scope 只到 `04-output/`**（`scope: "./"`）：PWA 的 `start_url` 是 `./ASTRA.html`，图标在
  `../assets/pwa/`——所以 manifest、SW 必须和 `ASTRA.html` 同目录，挪文件要一起挪。
- **局域网 http 不能装**：Service Worker 需要安全上下文，`--host=0.0.0.0` 的真机预览只能看画面，
  不能「添加到主屏 / 离线」。要离线请用 Pages（https）。
- **导航网络优先**意味着弱网时首屏会先等网络（有连接但很慢时不会立刻回落缓存，只在一路 `fetch` 失败后回落）。
  这是故意的：避免发版后用户看两次旧版。
- **iOS 横屏提示可能被忽略**：manifest 的 `orientation: "landscape"` 在 iOS 主屏应用上不保证生效，
  部分机型需手动转屏；Android / 桌面正常。
- **图标更新可能滞后**：浏览器会缓存图标与 manifest；换图标后老用户可能要继续用旧的，重装 / 清缓存才更新。
- `04-output/ASTRA.pwa.dev.html` 是体检中间产物，不要发布、不要提交；`node build.mjs` 不带
  `--as=` 时也不会生成它。

## 7. 体检覆盖（`tools/pwa-check.mjs`）

自起静态服务器（仓库根，自动找空闲端口，默认 8130；CDP 默认 9335）→ 构建 `--dev --as=pwa` →
用 `../cielo/tools/shot.mjs` 在真实 Chrome 里打开页面，断言：

- manifest：能解析、`start_url` / `scope` / `display` / 主题色 / 3 个图标齐全；**每个图标 200 + `image/png` +
  PNG 头尺寸与声明一致**；
- SW：页面里注册 `04-output/astra-sw.js`（scope `04-output/`）→ 等到 activated → `caches.keys()` 有
  `astra-v18` 前缀 → `caches.match('./ASTRA.html')` 命中 → 页面被 SW 接管；
- 页面无 exception / console error；`src/pwa.js` 源码契约（导出 `installPWA`、零 import、只认 http(s)、
  注入 manifest、注册 SW、挂 `window.__astraPWA`）；SW 源码版本 / CORE / 清理前缀；图标重跑逐字节一致；
- 若 lead 已把 `pwa.js` 接进 `main.js`（`window.__astraPWA` 存在），额外断言 `installPWA()` 返回
  `{manifest:true, sw:true}` 且幂等；**没接则打印 SKIP，不算失败**（不阻塞集成顺序）。

实测：集成前 **58 PASS / 0 FAIL / 1 SKIP**；接入 `installPWA()` 后 **65 PASS / 0 FAIL**。

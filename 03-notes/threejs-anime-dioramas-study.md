# threejs-anime-dioramas 精读笔记 —— 两个纯 Three.js 程序化三渲二微缩场景

> 参考仓库：[iamdevindeng/threejs-anime-dioramas](https://github.com/iamdevindeng/threejs-anime-dioramas)（2026-12-15 创建，30 stars，约 17.7 MB，单次提交）
> 本地副本：`02-refs/threejs-anime-dioramas/`（zip 下载解压，已 gitignore；下载原因：首次 git clone 在本机网络下超时，codeload zip 约 7 s 下完）
> 笔记日期：2026-12-31 · 阅读范围：README ×2、PROMPT ×2、SCENE_SPEC、TEAM_SPEC、美术评审、QA 报告、全部引擎/后处理/水面/天气/特效模块与两个构建脚本

> **一句话结论**：这是同一套 DeepSeek Harness + Agent Teams 做出来的「提示词 → 美术合同 → 多代理分工 → 独立评审 → 量化 QA」完整样板；画面上的核心配方是 **四阶卡通渐变 + 屏幕空间墨线 + 克制 Bloom/高调调色 + 色块化平面反射 + 全 GPU 天气粒子**，工程上的核心配方是 **把几千个零件按材质顶点色合批成几十个 draw call**。
>
> **最值得偷的 6 件事**
> 1. **`Batch` 建模 DSL**：`box/rbox/cyl/cylBetween/lathe/tube/extrude...` 全部烘进顶点色再 `mergeGeometries`，一个模块的几千件东西 = 4–6 个 draw call（`sunshower-harbor/src/core.js:223-371`）。我们 `01-source/cielo/src/geo.js` 的 `B` 类已经是同一路线，这份仓库是最佳交叉验证。
> 2. **深度/法线墨线只放在一个全屏 shader 里**：amayadori 用 **纯深度** 8 向双半径相对差（便宜、干净）；harbor 用 **法线 + 对数深度比**（多一遍几何，但能描出折线）。两套都没上重后处理框架，harbor 连 Bloom/调色/墨线/纸纹都合在一个 composite shader 里。
> 3. **镜面反射的两种玩法**：amayadori 用 `Reflector` + 6 次拉伸采样做「湿路竖条水痕」；harbor 自己镜像相机、只把物体覆盖度写进 alpha，然后在接收面把反射 **按明度压成 4 阶青绿/深蓝/米白/暖金色块**，再用世界空间网格打碎（`water.js:121-151`）。后者才是「动画背景美术」味的关键。
> 4. **全 GPU、零逐帧 CPU 的天气**：雨丝是静态四边形缓冲 + 顶点着色器里 `mod()` 算下落，片元只做尾淡头亮；檐滴、水冠、玻璃雨痕、灯下光锥、尘埃、彩虹全是单 `uTime` 驱动。fx.js 全部动效只占约 14 个 draw call。
> 5. **室内可读性配方**：暖色 `MeshBasic/glow` 平涂 + 2–3 盏暖点光 + 玻璃 `opacity 0.10–0.16, depthWrite:false` + 冷色室外光；招牌/商品/包装全部 Canvas 2D 现画，先 `document.fonts.load` 再画贴图（否则字体没加载会烘成 fallback 字体）。
> 6. **镜头与验收像产品一样钉死**：默认机位用投影包围盒在 9 种视口逐一验「底座完整入画」；交互、动效周期、帧率、冷启动、console error、外部请求都留了数字与截图。QA 真的抓出了「冷启动 17.8 s」「路灯挡住贩卖机」「倒影糊成油膜」「信号灯背面是空白板」这类只有看画面才发现的问题。

> **许可提醒**：仓库 **没有 LICENSE 文件**，默认保留所有权利。技术思路、数值、构图方法可以学；源码片段、截图、字体（Zen Maru Gothic 本身是 OFL，但仓库只带了子集）不要直接拷进我们的成品。仓库里的品牌、店名、船名、文案均为原创虚构，无真实商标。

---

## 0. 获取与本地实测

| 项 | 雨夜便利店 · あまやどりマート | 太阳雨渔港 · 潮見港 |
|---|---|---|
| 单文件成品 | `amayadori-mart/index.html` 约 1.30 MB | `sunshower-harbor/dist/index.html` 约 1.19 MB |
| 源码规模 | 10 个模块，约 9 千行（interior 2,609 / street 2,862 / fx 1,451） | 15 个模块，约 15 千行（boats 2,796 / props 3,171 / buildings 2,202 / life 1,176 / weather 1,295） |
| 依赖 | three 0.170、esbuild、playwright-core（仅构建/截图） | 同左 |
| 画布 / 世界尺度 | 15 × 15 m 底座；y=0 为台面 | 22 × 22 m 底座；台面 y=0、水面 y=−0.62、海床 y=−2.92 |
| 默认机位 | (13.7, 12.48, 23.95) → (0.2, 0.55, 0.30)，FOV 31 | (18.5, 12.4, 34.6) → (0.2, 0.2, 3.6)，FOV 34 |
| 本机无头实测（1600×1000） | 就绪 4.7 s；1,142 个 mesh；43 个 shader program；console 0 报错 | 就绪 6.5 s；**861 draw calls / 4,057,820 tris**；建场景 1.38 s（props 1.27 s 占大头）；console 0 报错 |
| 本机无头帧率 | 启动后约 32 fps（与渔港同为 32，判断是无头环境 rAF 上限，不代表真机） | 约 32 fps；`frameMs 7.5`（GPU 帧耗时本身不高） |
| 作者自报（M2 Pro） | 1600×1000 约 60 fps；冷启动 8–15 s（QA 实测 11.5–17.8 s） | 1600×1000 约 60 fps；建场景约 1.2 s |

本地验证脚本放在 `02-refs/threejs-anime-dioramas/_verify/`（随 02-refs 一起被忽略）：
- `cdp-shot.mjs`：起 headless Chrome（远程调试 9333）→ 打开 URL → 轮询 `__READY__/__harborReady` → 打印渲染统计与 3 s rAF 帧数 → 存 PNG。比 `chrome --screenshot` 靠谱：后者不等待真实 shader 编译，便利店只截到夜雾。
- `amayadori-cdp.png`、`harbor-cdp.png`：本机实拍（与仓库 shots 一致，确认离线成品完整可跑）。

---

## 1. 代码地图（想抄哪块看哪块）

### 雨夜便利店（amayadori-mart）

| 文件 | 行数 | 职责 | 关键点 |
|---|---|---|---|
| `src/lib.js` | 282 | 色板、toon ramp、glow、Canvas 贴图、接触阴影、圆角盒、inverted-hull 描边、LAYOUT | `TOON_RAMP` 4×1 `[88,148,212,255]`；`glow()` 把 `MeshBasic` 颜色乘 >1 推过 Bloom 阈值 |
| `src/engine.js` | 464 | 渲染器、OrbitControls、ToonEdgePass、UnrealBloom、Grade、灯光、响应式 | 后处理三件套顺序：墨线 HDR pass → bloom → ACES/4-tap AA/暗角/颗粒 |
| `src/world.js` | 633 | 漆木底座、路面、标线、斑马线、**湿路 Reflector 自定义 shader** | 镜面只铺在路面多边形上，`renderOrder 10` |
| `src/store.js` / `store-art.js` | 615 / 408 | 店面外壳、玻璃、自动门、雨棚、招牌 Canvas 绘制 | 自动门 17.5 s 周期；招牌微闪 12.4 s 一次 |
| `src/interior.js` | 2,609 | 便利店内部约 1,300 件商品、6 门冷柜、关东煮、咖啡机、杂志、收银 | 重复小件走 `INST` → `InstancedMesh` + 每实例色；4,444 实例 |
| `src/street.js` | 2,862 | 贩卖机、自行车、电线杆、信号灯、公告栏、小巷、猫…… | 16 s 信号灯循环；大量 Canvas 招牌 |
| `src/fx.js` | 1,451 | 雨 3 层、水冠、檐滴、排水管、积水、玻璃雨痕、雾、光锥、尘埃 | 全 GPU 缓冲，14 个 draw call；透明 `renderOrder` 33–56 有严格顺序表 |
| `src/main.js` | 64 | 先等字体 → 分模块 build → `startApp` | 先画两帧 CSS 夜雾，再 `setTimeout(boot, 30)` |

### 太阳雨渔港（sunshower-harbor）

| 文件 | 行数 | 职责 | 关键点 |
|---|---|---|---|
| `src/core.js` | 501 | 色板、LAYOUT、Batch、Canvas、水彩斑、字体 | 所有模块只 import 这里，坐标统一世界系 |
| `src/main.js` | 322 | 相机/响应式、太阳+半球+补光（2048 阴影）、事件节拍、env、调试钩子 | `computeEnv` 统一产出 `{time,dt,rain,sun,gust,event}` |
| `src/post.js` | 391 | 两次平面反射、主画面 HDR、法线深度、合成（Bloom/调色/墨线/纸纹） | 单 composite shader 完成全部后期 |
| `src/water.js` | 594 | 色块反射水面、水洼 SDF、水体剖面玻璃、泡沫 | 水面用世界坐标网格打碎倒影；水洼是 6 个 SDF 椭圆 |
| `src/weather.js` | 1,295 | 天穹 shader、云图集、雨、光束、尘埃、彩虹、灯塔光 | HDR 天穹值 1.2–1.5；云图集 1024×512 手绘 7 层 |
| `src/boats.js` | 2,796 | 4 艘船 + 驾驶舱内景 + 缆绳/浮标/旗 | 2048 贴图图集装下所有船名、雷达、海图；船体放样 |
| `src/buildings.js` | 2,202 | 渔协仓库、候船室、全部室内陈设 | `Batch` 分组：toon / 暖玻璃 / 冰 / glow |
| `src/props.js` | 3,171 | 乐器箱、透明伞、招牌、贩卖机、鱼箱、网架、绞盘、滑道小艇… | 5 个 Batch（toon/glow/shine/glass/canopy）+ QuadBatch 贴花 |
| `src/world.js` | 791 | 底座、码头、岸壁、台阶、系船柱、灯柱电线、海床滑道 | 程序化混凝土/砌石/潮位/警示条贴图 |
| `src/seabed.js` / `hill.js` / `lighthouse.js` | 336 / 374 / 329 | 水下内容、山坡民家、防波堤灯塔消波块 | 全部并入各自 Batch |
| `src/textures.js` | 671 | 混凝土、砌石、潮位线、铜牌、海床沉积层… | Canvas 程序化 + 水彩斑 + 颗粒 |
| `src/life.js` | 1,176 | 海鸥、鱼群、气泡、船体轻晃、缆绳、旗帜、鳍 | 全部 `t` 的确定性函数 |

---

## 2. 三渲二材质与光照

### 2.1 色板是美术方向的硬约束

- amayadori：深靛蓝/墨青夜色（`night #0b1226`、`asphalt #1a2439`、`ink #10142a`）对暖奶油/橘（`cream #fff0cf`、`warm #ffcb82`、`coral #ff7868`），再点几颗薄荷/青（`teal #2e9b9a`、`mint #8fe0cf`）做贩卖机与冷柜。
- harbor：海玻璃青 + 奶白 + 湿水泥灰白为主（`seaGlass #9fe3d8`、`aqua #64cfcd`、`concrete #d7d8cf`、`cream #f1e8d2`），暖金/黄铜/珊瑚橙/警示黄只做点缀（`brass #d6a653`、`coral #f07a55`、`yellow #f4c646`）。
- 色板直接以 `PALETTE` 常量放 `lib.js/core.js`，所有模块只从这里取色 —— 这是跨 6 个代理还能保持同一色调的根本原因（比“大家沟通一下”可靠）。

### 2.2 两套卡通渐变（都是 DataTexture，不用图片）

amayadori 最硬的 4 阶（`lib.js:59-68`，Nearest + Nearest）：

~~~js
const data = new Uint8Array([88, 88, 88, 255, 148, 148, 148, 255, 212, 212, 212, 255, 255, 255, 255, 255]);
const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
tex.minFilter = tex.magFilter = THREE.NearestFilter;
~~~

harbor 用 32×1 的渐变贴图，在每档边界留一点 0.82–1.0 的软过渡，避免影子边缘锯齿（`core.js:151-175`）：

~~~js
GRADIENT_SOFT  = [0.58, 0.77, 0.92, 1.0]
GRADIENT_ROUND = [0.52, 0.70, 0.86, 1.0]
// 每档最后 18% 用 smoothstep(0.82,1.0,local) 过渡到下一档；NearestFilter 采样，LinearFilter 放大
~~~

材质分工（两个项目一致）：
- `toon()` / `MeshToonMaterial + gradientMap`：所有吃光的实体（墙、船、道具、地面）。
- `basic()` / `MeshBasicMaterial`：商品、包装、贴花、亮招牌、室内货架 —— 不参与光照，保证「室内永远比室外亮、颜色永远鲜」。
- `glow()`：`MeshBasicMaterial` 颜色乘 1.6+，`toneMapped:false`，专门推过 Bloom 阈值（灯箱、灯罩、LED、贩卖机灯箱）。
- 玻璃：`MeshBasicMaterial`，`transparent, opacity 0.10–0.16, depthWrite:false, side:DoubleSide`，不影响内部可读性。

### 2.3 光照

| | amayadori（夜） | harbor（太阳雨） |
|---|---|---|
| 阴影贴图 | **关闭**（`shadowMap.enabled=false`）；用径向渐变贴图的接触阴影 + 屏幕空间墨线 + 月亮方向光区分体块 | 开；2048 PCFSoft，正交 ±18.5，`bias −0.00035 / normalBias 0.045 / radius 2.4` |
| 主光 | 冷月 `#b3cffb` 0.95 @ (−8.5,15,10.5) | 暖阳 `#ffefcc` 3.6 @ (−12.5,18.5,10.5)，随 `env.sun` 0.87–1.13 呼吸 |
| 环境 | 半球 `#8fb2ea/#252033` 0.62 + 暖补光 `#ffc290` 0.30 | 半球 `#f4fcff/#86b1ae` 1.2 + 冷补光 `#cfeaf3` 0.3 + Ambient 0.11 |
| 点光 | 3 盏室内暖光 3.4–3.6（距离 7）+ 2 盏雨棚下 1.9–2.2（距离约 5.3） | 12 盏（仓库/候船室/船舱/贩卖机），强度随太阳呼吸 |
| 观感 | 冷暖分区靠灯：暖光只舔门头、雨棚、贩卖机正面，街道其余留给蓝 | 高调低对比：让每个朝向镜头的立面都有亮面 |

要点：**便利店没有一盏真阴影**，但看起来「有体积」——靠的是冷/暖分区 + 接触阴影贴片 + 墨线 + Bloom + 湿路倒影。对性能友好（少一遍 shadow pass、少一个灯），视觉收益大。

### 2.4 `Batch`：代码建模 → 顶点色合批

`core.js:223-371` 的 `Batch` 是一个很顺手的「代码建模 DSL」：

~~~js
const toon = new Batch(toonVertexMaterial(), { name: "props-static" });
toon.box(1.2, 0.8, 0.6, "#d7d8cf", x, y, z, ry);
toon.cyl(0.08, 0.1, 1.4, "#4d6c80", x, y, z);
toon.tube(points, 0.03, "#8b6444");     // CatmullRom 缆绳
toon.lathe(profile, "#f1e8d2", x, y, z); // 浮标/灯罩
const mesh = toon.into(group);           // 合并后 1 个 draw call
~~~

实现细节（抄的时候注意）：
1. `addRaw` 先把带索引的几何 `toNonIndexed()`、`clone()`；有 `matrix` 就 `applyMatrix4`；缺法线就 `computeVertexNormals`。
2. 顶点色 `Float32Array(count*3)` 填 `new THREE.Color(color)` 的线性分量；`keepUv` 才保留 `uv`，否则删掉多余属性。
3. 最后 `mergeGeometries(parts, false)`，一个 `Mesh` 设 `castShadow/receiveShadow`。
4. `Batch` 只负责**静态**部分；会动的（旗、缆绳、船体、猫）保留为独立 mesh/group，在 `update()` 里动。

成果对照：harbor 全场景 **861 calls / 406 万三角形**（含 2 次反射、主画面、法线深度、合成）；amayadori 因为大量商品/街景是独立 mesh（1,142 mesh + 4,444 实例），要 **2,432 calls / 121 万三角形**，QA 直接把它列为「性能余量小」的风险项。**同样的画面密度，合批与否是 3 倍 draw call 差距。**

### 2.5 Canvas 2D 贴图：招牌、商品、包装、船名、海报

- `makeCanvasTexture(w,h,draw)` → `CanvasTexture`，`colorSpace = SRGBColorSpace`，`anisotropy 8`，默认开 mipmap。招牌用 1024–2048，商品/小标签 128–512。
- 字体：amayadori 打包 **Zen Maru Gothic** Bold/Black 子集（每个 woff2 约 90 KB），`@font-face` base64 内联；启动时 `document.fonts.load("700 48px ...", "雨宿りマート ...")` + `document.fonts.ready` 之后才画贴图。**这一步不做，Canvas 会把文字画成系统兜底字体**。
- harbor 不内联字体，直接用系统日文字体栈（Hiragino/PingFang/Yu Gothic…），跨平台一致性靠 macOS/移动端都有的字形；离线仍可跑（字形回退）。
- 船名/雷达/海图/潮汐表/照片/护身符/传单全部画进一张 **2048 图集**，再按 UV 贴到无数小平面/贴花上；这是细节密度/贴图数之间的平衡术。
- 字体子集化脚本 `scripts/subset-fonts.py`（fonttools + brotli），按实际用到的文案取字形。

### 2.6 几何：小零件也是可读的「故事」

- 便利店：6 门冷柜 240 瓶/罐/盒、饭团 36 个、便当 20+、杂志 30 本、约 1,300 件商品；关东煮 6 格配萝卜/蛋/魔芋/竹轮/油豆腐；收银 POS 屏显示 ¥650；挂钟 9:41；猫在箱子上呼吸；自动门 17.5 s 开合；信号灯 16 s 循环；招牌 12.4 s 偶发微闪。
- 渔港：4 艘船（驾驶舱有舵、雷达屏、海图、潮汐表、保温壶、黄雨衣、护身符、渔获照片）；仓库有黑板拍卖价、磅秤、雨靴、散落冰块；候船室有收音机、热水壶、绿萝、歪挂钟；还有落在水洼里的倒影、两只乐器硬箱与一把透明伞。
- 共同法则：**主角区域（店面/码头）细节密度拉满，背面也要有内容（后门、配电箱、通风百叶、管线）；每件东西都要落在地上（接触阴影/底座/栏杆），并带原创日文文案。**

---

## 3. 后处理：墨线 + 泛光 + 调色（两套实现）

| | amayadori：EffectComposer 三 pass | harbor：单 composite shader |
|---|---|---|
| 墨线输入 | 纯深度（主场景 HDR RT 自带 `DepthTexture`） | 法线 RT + 深度 RT（`scene.overrideMaterial = normalMat` 单独渲染一遍） |
| 采样 | 8 向 × 2 半径（1.35 / 2.45 px） | 8 向 × 1 半径（1.15 px） |
| 判据 | `r = abs(d − dc) / max(dc, 0.5)`，取 `max(r1, r2*0.86)`；`smoothstep(0.0038, 0.0120, r)`；`pow(line, 0.68)` | 对数深度比 `abs(log(dC/dN))`，`smoothstep(0.013, 0.034)`；法线差 `1 − dot(nC,nN)`，`smoothstep(0.22, 0.6)`；`max(dEdge, nEdge*0.72)` |
| 手绘感 | 每像素 `wobble = 0.92 + 0.08*hash(floor(gl_FragCoord.xy*0.35))` | 墨色按受光暖度混一点暖墨；不做抖动 |
| 墨色 | 近黑靛蓝 `#050711` | 青墨 `rgb(0.052, 0.19, 0.235)`（= `#0d303c` 附近），亮面最多 35% 掺暖 |
| 混合 | `mix(col, ink, clamp(line*0.98, 0, 0.955))` | `mix(col, ink, edge*0.9)` |
| 排除 | 只渲染场景，不含雨/FX（fx 在 layer 3，镜像 layer 0）；阴影关闭 | `noOutline`、透明材质、Sprite/Line/Points、`depthWrite:false`；天空 layer 2 不参与法线 pass；**水面留在深度 pass 里当遮挡体**，避免俯视时墨线画到水下 |
| 其它 | UnrealBloom(0.26, 0.52, 1.02) → Grade：4-tap AA 20%、ACES、饱和度 1.12、青影抬升、sRGB、暗角 0.28、动态颗粒 0.012 | 8 向双环 Bloom（阈值 0.82/0.86）→ `1 − exp(−c·exposure)` → 抬影/对比 1.045/饱和 1.22/暖高光 → 墨线 → 左上太阳光晕 → 暗角 → 静态纸纹 |

关键代码（harbor `post.js:100-123`）：

~~~glsl
float dC = linearDepth(texture2D(tDepth, uv).x);
// 8 向：相对 log 深度差 + 法线夹角
float dl = abs(log(max(dC, 0.01) / max(dN, 0.01)));
dEdge = max(dEdge, smoothstep(0.013, 0.034, dl));
float nd = 1.0 - clamp(dot(normalize(nC), nN), -1.0, 1.0);
nEdge = max(nEdge, smoothstep(0.22, 0.6, nd));
float edge = clamp(max(dEdge, nEdge * 0.72), 0.0, 1.0);
col = mix(col, ink, edge * 0.9);
~~~

经验：
- **纯深度版**（amayadori）线条更少、更干净，适合夜景/暗背景、硬边盒子多、不想多渲染一遍几何的场景；代价是内部折线（窗框、墙角）几乎不描。
- **法线+深度版**（harbor）能描出物体内部的结构线（窗框、瓦片、砖缝），更接近手绘背景美术；代价是多一遍全场景几何（4M tris × 2）。
- 阈值是**尺度相关**的：amayadori 用 `max(dc, 0.5)` 做归一，harbor 用 log 比；改到别的尺度/相机要重调。
- harbor 的 `normalRT` 用 `UnsignedByte` + `Nearest`（法线编码 `n*0.5+0.5`），深度 `UnsignedInt` + 透视深度线性化；**normal pass 用 `overrideMaterial`，原材质/顶点色全部不用**，所以很快。
- 粒子/雨丝/玻璃/贴花一定要排除，否则墨线会把雨丝勾成黑线。方法：透明材质自动排除 + `userData.noOutline` + layer 分离（harbor：天气/天空 layer 2；amayadori：FX layer 3）。
- 墨线颜色别用纯黑：夜景用靛蓝、白天用青墨，并允许在亮面上掺暖，线条就不会像 CAD。

---

## 4. 镜面反射与水体（最出彩的部分）

### 4.1 amayadori：Reflector + 湿路 shader

- `new Reflector(ShapeGeometry(路面多边形), { clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, multisample: 2, shader: makeWetShader() })`，只铺在路面与侧路，不在人行道/底座上；`rotation.x = −π/2, y = 0.046`，`transparent, depthWrite:false, renderOrder 10`。
- 自定义 shader（`world.js:306-396`）本质是「把反射当油彩抹」：
  - 4 层 fbm + 1 层细噪声算扰动；**6 次采样**，每次偏移在竖向拉长（`dist.y*(0.65+fi*0.34) − fi*0.0028`），像水痕向下拖；
  - `wet = smoothstep(0.32,0.80,fbm(wp*0.42+4.7))` 决定哪里湿；`fresnel = pow(1−V.y, 2.2)`；
  - `alpha = mix(0.18,0.50,wet) * mix(0.64,1.0,fresnel) + 0.035`，再按反射亮度压暗（暗倒影更透明 = 深水槽）、乘竖向 streak 噪声；
  - **暖冷分色**：`warmth = smoothstep(0.015,0.30, refl.r − refl.b)`，冷光乘 `(0.84,0.93,1.05)`、暖光乘 `(1.15,0.96,0.82)`；
  - 加湿沥青闪点；`toneMapped` 保留（走管线）。
- FX 的雨丝/水洼在 layer 3，Reflector 的虚拟相机只渲染 layer 0，所以倒影里没有雨和水花，画面干净。

### 4.2 harbor：手动镜像相机 + 色块化倒影

**几何**：不依赖 Reflector，`post.js:270-316` 直接算镜像相机：

~~~js
reflectCam.position.set(cam.x, 2*planeY - cam.y, cam.z);
// target 同样按 planeY 翻 y，up 的 y 取反
reflectCam.up.set(up.x, -up.y, up.z);
reflectCam.lookAt(target);
texMatrix = bias(0.5 偏移) * projection * matrixWorldInverse;
// 裁掉镜面以下的几何：clippingPlanes = [Plane((0,1,0), -planeY + 0.015)]
// clearColor alpha = 0；只渲染 layer 0 的物体 -> alpha 即物体覆盖度
~~~

两次反射：水面 1152×720（反射水面 `planeY = −0.62`）、水洼 768×480（`planeY = 0.028`）；半浮点 RT、`LinearFilter`。

**水面接收 shader（`water.js:104-203`）**：
1. 水体底色：3 个正弦叠加 `wv`，按 0.32/0.50/0.68 三档 `step` 混出 `deep → mid → light → pale` 四阶海玻璃青带（`cSeaDeep #17748e`、`cSeaMid #229cac`、`cSeaLight #57c8c4`、`cSeaPale #a9e9df`）。
2. 反射：反射贴图 alpha 先 `smoothstep(0.26, 0.66, rf.a)` 成覆盖度；把反射颜色 `pow(rgb, 1/2.2)` 解码成视觉亮度 `ol`，再按 `0.30/0.52/0.74` 三档 `step` 换成 `深蓝 → 中青 → 亮青 → 米白` 四色（`#0f4b69/#1f7d97/#62c3cb/#f5fffa`）；暖色（救生圈、锈、红白灯塔、贩卖机）按 `r−b` 单独换 `cWarm #ffe0a0` / `cCoral #f58f6d`；暗部偏绿。
3. 打碎：世界坐标网格 `cellSize = (0.64, 0.35)`，每格随机抖动 UV 0.007/0.013 + 两组波；`waveBand` 与每格相位 `cellCut` 决定 `breakup`，让倒影「碎 → 合」。
4. 近岸：`edgeDist(p)` 是到码头/平台/台阶的近似 SDF（矩形距离场）；边缘压暗成水质感 AO，再叠一圈泡沫（`cFoam #fffdf2`）+ 消波块周身 `foamRing`。
5. 雨圈：`rippleLayer` 在世界网格里每格一个随机相位/颜色的双半径圆环，按 `uRain` 调强度；粼光：世界网格 twinkle + 横向拉长的高光短划；再加一条暖色 sun path 与远景雾。
6. 最后 `pow(col, 2.2)` 转回线性写进 HDR 管线 —— **反射 RT 是线性的，所以色块阈值要在解码后的视觉亮度域里做**。

**水洼**（`water.js:256-346`）：整张 22×22 平面 + 6 个带噪声扰动的椭圆 SDF，`f>1.42 discard`；椭圆内先填天空色带，再混入「甲板反射」并同样压成 4 阶 + 暖色；叠雨圈、闪点、深色湿边；alpha = 内 0.86 + 光晕 0.28 + 边 0.12。水洼只加一次甲板镜像 pass（半分辨率），比每块水洼单独渲染便宜得多。

**水体剖面**（`water.js:216-242, 460-513`）：正/右/后三面半透明玻璃平面，`top #61dbd6 → bot #12708a` 渐变 + 世界 x+z 的焦散带 + 顶部水线亮边 + alpha 0.25–0.55；另加几根发光边框。海床、鱼、锚链都是真几何，位于水面下；从上看水面是不透明遮挡，从侧面透过玻璃看到「鱼缸」。

### 4.3 对比与取舍

| | Reflector 路线 | 手动镜像 + 色块化 |
|---|---|---|
| 代码量 | 少（three 自带） | 多（相机、裁剪平面、纹理矩阵、RT 管理） |
| 画面 | 写实湿路 / 真实倒影被搅动 | 二次元背景美术：倒影是概括的色块 |
| 适配 | 单个平面（路面） | 任意多个水平面（水面/水洼），可做不同分辨率和风格 |
| 我们手写 WebGL2 | 没有 Reflector，需自己实现镜像 pass | **这一套就是实现说明**，可直接移植 |

---

## 5. 天气、天空与生命感（全 GPU、确定性）

### 5.1 雨

amayadori（`fx.js:150-289`）：雨不是粒子系统，是三层**静态四边形缓冲**：

| 层 | 数量 | 顶/底 | 速度 | 长度 | 宽度 | alpha | 颜色 | 混合 | 距离淡出 |
|---|---|---|---|---|---|---|---|---|---|
| veil | 260 | 9.4 / 0.3 | 6–9 | .38–.78 | .012–.024 | .032–.068 | `#6a88d8` | additive | 3–8 |
| mid | 780 | 7.6 / 0.05 | 9.5–14 | .26–.50 | .012–.024 | .10–.22 | `#bcd6ff` | normal | 0.8–2.6 |
| near | 118 | 8.6 / 0.05 | 11–15.5 | .42–.80 | .018–.034 | .15–.32 | `#c8e0ff` | additive | 2–6 |

顶点着色器（每滴保存 `aBase = (x, z, phase)`）：

~~~glsl
float fallen = mod(aBase.z * H + uTime * speed, H);
vec3 head = vec3(aBase.x + wind.x * fallen, uTop - fallen, aBase.y + wind.y * fallen);
vec3 p = head - dir * ((1.0 - aCorner.y) * len);      // 尾部在上/后，头在下
vec3 side = normalize(cross(dir, normalize(cameraPosition - p))); // 雨丝面向相机
p += side * aCorner.x * width * ...;
float fadeIn = smoothstep(0.0, 1.1, fallen);           // 顶部淡入
float fadeOut = 1.0 - smoothstep(H - 0.5, H, fallen);   // 落地淡出
~~~

片元：`along = pow(uv.y, 1.5)`（尾淡头亮）+ `across = exp(−uv.x²·3.2)`（软边）；`alpha < 0.0025 discard`。**0 逐帧 CPU、0 分配、0 贴图**。

配套（同一文件）：水冠（落地溅起的小水花，片元画倒 V/环）、檐滴与排水管（重力抛物线 + 落点同心圆环）、玻璃上缓慢下滑的水珠（按时间积分 + 拖尾）、8 处积水（镜像倒影 + 涟漪 + 雨圈 + 光晕）、低雾、路灯光锥（加法锥体）、尘埃（点精灵，在光锥内漂浮）。透明 `renderOrder` 33–56 有明确顺序（水洼 33/35 → 水冠 38 → 檐滴环 39 → 玻璃 44/45 → 檐滴珠 46 → 排水管 47 → 雾 48 → 光锥 50 → 尘埃 51 → 远雨 54 → 中雨 55 → 近雨 56）。

harbor 的雨是暖金色（`RAIN_COLORS.gold = [1.60, 1.02, 0.48]` 线性 HDR、`white = [1.78, 1.60, 1.24]`），和薄云/光柱/水面闪点一起构成「太阳雨」。

### 5.2 天空、云、彩虹、光柱

- **天穹**（`weather.js:91-157`）：半径 80 的 BackSide 球，`depthWrite/depthTest=false`；`e=d.y` 做低空暖光 → 奶白地平线 → 浅青 → 天顶青；`az=atan(d.z,d.x)` 喂 2D fbm 做缓慢流动的水彩云洗；左上方向由**相机朝向现算** `glowDirForCamera`（上左 0.28/0.26 + 真太阳 0.08 混合），所以无论怎么转，金色光晕都在画面左上，构图稳定。颜色直接写 HDR（1.2–1.5），交给 composite 做曝光/泛光。
- **云图集**（`weather.js:233-334`）：1024×512 一张图 4 格积云，每格 **7 层**画：淡紫蓝底 → 奶油主体（9–11 个穹顶球）→ 低处奶油腹 → 高光冠 → 左上暖桃色受光边 → 右下冷影 → 两端水彩拖尾；最后 `toothPixels` 给 alpha/亮度加纸纹。用 billboard 场（`makeBillboardField`）实例化到天上一圈，随相机 wrap。
- **光柱**（`weather.js:614-736`）：14 条加法混合的 billboard 长条沿 `−SUN_DIR` 摆放（天空 3 条宽软光 + 仓库高窗 2 条 + 候船室 + 海面 + 船舱…），每条有 core/soft 两层、`seed` 缓慢摆动、随 `env.sun` 呼吸；尘埃点只在光柱附近。
- **彩虹**（`weather.js:812-860`）：一张 plane 上的 UV 着色器，`rr = length(p)*uExtent`，`ang = atan(p.y,p.x)`；半径被 3 层 fbm/噪声推弯（水彩晃动），`q=(rr+扰动−0.845)/0.215` 做 0.215 宽的带 + 外侧 0.22 的雾；6 色由内到外：长春花蓝 → 青 → 薄荷 → 黄油 → 桃 → 珊瑚（`uCols[6]`）；`tears` 让边缘像手撕，`foot` 淡出两脚；alpha 乘事件量 `uAmt`。
- **灯塔光束**：加法锥/长条 + 水面光斑，按事件量扫过右侧海面。

### 5.3 事件与节奏（最值得抄的「导演层」）

`main.js:150-186`：环境不散落在各模块里，`computeEnv(t,dt)` 每帧只产出：

~~~js
{ time, dt, rain, sun, gust, event: { rainbow: rbVal, lighthouse: lhVal } }
~~~

- 灯塔：约 19.5 s 首次亮，4.8–6.6 s；之后间隔 34–60 s。
- 彩虹：约 31–32 s 首次，持续 9.5–12 s；之后间隔 42–68 s；同时 `rain = baseRain * (1 − 0.82*lull)` 降到约 18%，雨势变弱才显彩虹。
- `sun` 用 3 个低频正弦叠做薄云明暗；`gust` 同法做阵风。太阳/半球/补光强度、水面 `uRain`、云、雨、光柱全部读同一份 env，所以「云一遮，光柱、水面高光、雨色一起变」。
- `easeEvent(now,start,dur,rise,fall)`：升 1.6 s / 落 2.8 s 的 smoothstep 包络，事件永远不硬切。
- 所有待机动作（船升沉/横摇/纵摇、缆绳紧松、海鸥盘旋、鱼群、水珠）都是 `t` 的确定性函数，刷新即重演；没有累积状态，除事件调度用 `Math.random` 排下一次时间。

### 5.4 生命感清单（照抄就能用）

- 船：`position.y += sin(t*a+ph)*amp`、横摇、纵摇；缆绳按船位移算松弛/绷紧；轮胎护舷在船与码头间轻碰。
- 海鸥：高空 5 只沿不同半径/高度的椭圆环飞 + 1 只定时贴水掠行；3 只停在系船柱/船顶栏杆；翅膀扇动。
- 鱼群：4 群小鱼沿闭合曲线游动 + 2 处气泡柱；海草随水摆；消波块边浪花明暗脉动。
- 细小：船舷/灯罩/伞沿/屋檐偶发水珠下落 + 小水花；玻璃上的雨痕；纸张/旗帜/风向袋/渔网/暖帘轻摆；售货机灯箱微亮；空调风扇转；关东煮/咖啡蒸汽；猫呼吸。

---

## 6. 构图、镜头、交互（「无 UI 的可收藏模型」）

- **底座即画框**：完整正方形台座 + 漆面/黄铜线/铜铭牌；所有东西落在台面上；纯色摄影棚背景（夜：深蓝渐变 + 几个柔光；昼：浅青奶白 + 太阳光晕）；画面里没有按钮、没有 HUD、没有标题。
- **默认机位是 3/4 俯视**，让正面 + 右侧面 + 底座三边同时入画；amayadori 主视角后改成 `(13.7,12.48,23.95)→(0.2,0.55,0.30)`，FOV 31：底座 1600×1000 投影 x 133–1360、y 330–941，招牌与湿路倒影同时可读。
- **响应式**：
  - amayadori：`aspect < 1.05` 时 `fov = 2·atan(0.40/aspect)`（390×844 → 84.5°），`aspect < 1.45` 用 35.5，否则 31 —— 保证竖屏底座宽度约占 80% 且不裁切；DPR 夹在 1.3–2.0。
  - harbor：`aspect≥1.5` FOV 34、距离 ×1；1.05–1.5 之间 FOV 34+8k、距离 1+0.12k；小于 1.05 时 FOV 42+5k、距离 1.12+1.03k（k 按 aspect 归一）；DPR 上限 1.65。
- **OrbitControls 手感**：damping 0.065–0.07；距离限制（amayadori 9.2–46；harbor 7.5–50×scale）；polar 0.28–1.48 / 0.32–1.44（不许钻到台面下）；target 夹在模型内（±2.6 / ±6.8）；鼠标右键平移；触屏单指转、双指缩放+平移；`contextmenu` 阻止；`touch-action:none`。
- **复位**：双击或 R。amayadori 先临时关 damping + `controls.update()` 清掉残余惯性再 snap（否则回位会漂 0.3 m）；harbor 是 0.9 s `1−(1−t)³` 缓动 lerp 回位。
- **无 UI 但有可发现性**：canvas `aria-label` + 光标 grab/grabbing + 首屏 CSS 雾；无任何常驻文字/按钮。
- **调试钩子**（非 UI）：`window.__amayadori.lookAt/reset`、`window.__harbor.triggerRainbow()/triggerLighthouse()/setView()/pause()/getState()`、`?noedge/?nobloom/?nomirror` 旗标；QA 全靠这些。

---

## 7. 协作与验收：同一套 Harness 下的实战记录

### 7.1 流程

1. **一条长提示词**（`PROMPT.md`，约 600–1,200 字）：先定「微缩场景、第三视角、完整正方形底座、可拖拽旋转缩放、无 UI」，再逐条列举要有哪些东西、光怎么打、雨怎么下、氛围像什么动画、动效清单、不要人物/不要真实品牌。
2. **Lead 写合同**：`SCENE_SPEC.md` / `TEAM_SPEC.md` —— 世界坐标（底座/店面/橱窗/台阶/水面的精确区间）、模块 API（`buildX(ctx) → {group, update(time,dt,env)}`）、每个代理只准改自己的文件、性能护栏（每模块 draw call 预算、贴图尺寸上限）、层/透明约定、共享 LAYOUT 锚点（船位、系船柱、灯位、山丘坐标…）。
3. **代理分工**：lead 负责底座/片区/后处理/整合；interior-artist / street-artist / fx-artist（便利店），boatwright / architect / prop-master / skyweaver / tide-life（渔港）；之后 **独立 art-director** 评审 + **独立 qa-engineer** 量化验收；lead 统一修 P0/P1 后重建。
4. **交付**：单文件 HTML + 源码 + README + 截图 + 评审/QA 报告 + 构建/预览/截图脚本。

### 7.2 评审与 QA 真正抓到的（值得引以为戒）

| 问题 | 发现方式 | 修法 |
|---|---|---|
| 默认机位太远/太近、竖屏底座只占 64% 宽、底座被裁 | 用 three 投影数学算底座包围盒；9 种视口逐一列 px 边距 | 改机位/目标点/FOV；竖屏 `2·atan(0.40/aspect)`；`clampTarget` 下限调到 0.55 |
| 路灯杆 + 两块路牌正好挡住两台贩卖机；A 字牌挡「おでん」 | 在 hero 机位放大截图 + 低机位对比 | 灯杆外移/路牌上移/立牌挪位 |
| 湿路倒影在高机位糊成「油膜」、出现等高线环 | 同一倒影在低机位很美 → 判断是角度/扰动问题 | 扰动/模糊降 25–35%，暖色从棕改琥珀桃，加竖向水痕，降低默认机位 |
| 信号灯熄灭的镜片仍很亮，像三灯全亮 | 截局部放大 | 熄灭镜片压暗 45% |
| 从背面看信号灯是一块空白奶白板 | 绕到背后截图 + 射线拾取定位到 `trafficSignal` 的 Box | 加检修盖/螺栓/把手 |
| 冷启动 11.5–17.8 s 主线程卡死（43 个 program、12 盏灯、189 贴图） | fresh profile 计时 + `?noedge` 对照实验，定位 `edgeScene` 首次编译占 11–14 s | 先画两帧 CSS 夜雾、`setTimeout` 再 boot、canvas 0.9 s 淡入；最终 README 记 8–15 s |
| 复位后仍漂 0.3 m | 采样相机坐标 | reset 前关 damping、清惯性 |
| 2,432 draw calls / 1.21 M tris 余量小 | `renderer.info` | 记录风险；harbor 用 Batch 做到 861 calls / 4.06 M tris |

### 7.3 可以直接借的 QA 手法

- **构图**：`Vector3.project(camera)` 算底座 8 个角 / 包围盒，对每个视口验证 `0<ndc<1` 且留安全边；不要靠肉眼。
- **时序**：页面内以 130–140 ms 采样门位/信号灯状态/招牌亮度，跑完整周期再看相位与时长；不要看单帧。
- **动效**：固定间隔截同区域，比较平均像素差；与静态基线对照（如雨区 1.58 vs 静态 0.70），证明「在动」且不是噪声。
- **交互**：真实鼠标/触摸事件驱动，读相机球坐标（az/polar/radius）与 target 是否按预期变化、是否夹紧；不是只调函数。
- **缺陷定位**：对可疑像素做 raycast，打印命中的 mesh 名/材质/世界坐标，再精准改代码。
- **离线**：`file://` 直接打开、监听请求列表、断网、看 `console` 与 `pageerror`；检查 `body.innerText === ""` 证明无 UI。
- **冷启动**：每次 fresh browser profile，记录 `performance.now()` 分阶段耗时（fonts/world/store/interior/street/fx/engine/edgeScene/firstRender）与首次 `__READY__`；用 `?noedge` 之类的开关做消融定位。

### 7.4 仓库本身的坑 / 注意

- 没有 LICENSE；`package.json` 依赖 `playwright-core`，`scripts/shot.mjs` 里 Chrome 路径写死为 macOS（`/Applications/Google Chrome.app/...`），在 Windows 要改 `executablePath`。
- 单提交仓库，无开发历史；QA 报告里部分数字是 preview 阶段（H1 机位修改前），最终 README 有更新说明。
- amayadori 的 `index.html` 是构建产物（1.3 MB），`preview.html` 是预览别名；harbor 用 `dist/index.html`。
- three.js 在打包时内联；字体子集只含用到的日文字形（新增文案要重跑 `subset-fonts.py`，否则缺字）。
- 没有真实人物；所有品牌/店名/文案原创；对「不要真实品牌」这条执行得很干净。

---

## 8. 迁移到我们的手写 WebGL2 世界（CIELO / ASTRA）

### 8.1 我们已有什么（避免重复造轮子）

读了 `01-source/astra/src/glsl/lit.fs.glsl`、`composite.fs.glsl`、`upscale.fs.glsl`、`main.js`、`01-source/cielo/src/geo.js` 后对照：

| 能力 | 我们现状 | 与该仓库对比 |
|---|---|---|
| 卡通明暗 | 已有 cel key light：`band = smoothstep(−0.12,0.20,ndl)` + `cap = smoothstep(0.55,0.96,ndl)`，软 3 段；冷边 rim、12 盏点光、3×3 PCF 阴影、夜间发光强化、空气透视 | 我们是**软三阶 + 全物理量**；仓库是**硬四阶 + 顶点色平涂 + 局域暖光**。库里的 ramp 数值与「暖底/亮面补光」可借，但不用推翻已有 lit |
| 建模/合批 | `cielo/src/geo.js` 的 `B` 类 + 各模块静态合并进 `world.meshes`；`inst.vs/fs` 实例化与形变 | 与 `Batch` 同一思路；我们已做得更彻底。仓库的价值是「怎样用 `B` 式 API 排出高密度微缩场景」的范例 |
| 后处理 | 3 级 bloom + ACES + FXAA + 输出放大/锐化；`rtScene` 深度是 renderbuffer（**不可采样**） | 缺 **屏幕空间墨线**；缺「高调水彩」调色分支（抬青影、纸纹、日晕） |
| 反射/湿面 | 没有平面反射/水洼 pass | 缺一整类画面语言；若做雨夜/港湾/室内水面场景，这是最大增量 |
| 雨/天气 | 没有 3D 雨丝；只有颗粒 | 缺 GPU 雨丝/水冠/檐滴/彩虹；这套代码移植成本低（静态 attrib + uTime） |
| 2D 贴图 | 极少 Canvas（`postcard.js` 用 2D 画明信片）；招牌多为几何/着色 | 若要做「满墙日文招牌/商品包装/海报」，Canvas2D→纹理是最快路径；需处理字体加载与子集化 |
| 相机 | 飞行/巡游/观景点 | 这是**完全不同的交互**：仓库是 OrbitControls 的「看模型」；挪过来只适合做「微缩展台/观景小场景」，不适合直接套到飞行世界上 |

### 8.2 建议的落地顺序（按性价比）

**A. 墨线后处理（最值得先做，独立可回退）**
- 方案一（便宜）：把 `rtScene` 的深度附件改成可采样 `DEPTH_COMPONENT24` 纹理（或加一遍只写深度的全场景 pass），在 `composite.fs.glsl` 的 FXAA 之后、Bloom 之前加 8 向相对深度差，走 amayadori 的 `max(dc, 0.5)` 归一；阈值在 ASTRA 的尺度上重调（先用 `0.006–0.02` 做参数扫）。
- 方案二（更像手绘）：加半/全分辨率 `normal+depth` pass（`overrideMaterial` 的等价物：统一用 `lit` 的顶点位置 + 世界法线输出 `n*0.5+0.5`，深度用现有顶点着色器），走 harbor 的 log 深度 + 法线夹角；4M 三角形场景要控制成本，可只让近景/建筑入 pass 或降到半分辨率。
- 细节：透明/加法/粒子/天空必须排除（用 actor 表打标或 layer 位）；夜间墨色用靛蓝、白天用青墨；墨线强度做成 0–1 uniform，方便 `?outline=0/1` 对照与移动端降级。
- 预期收益：截图立刻从「3D 渲染」变成「动画背景」；对现有世界是纯加法，不改世界内容。

**B. 雨 + 湿面（做成一个「天气模式」或只给某个区域）**
- 在 `add`/`lit` 管线里加一组静态四边形缓冲：每滴 `(x,z,phase)` + shape，顶点里 `mod()` 下落；3 层（veil/mid/near），camera-facing 用 `cross(dir, toCam)`；透明、depthWrite false、放在加法/半透明 pass 之后。
- 若要倒影：只对「近景地面/水面」做半分辨率镜像 pass（镜像 view 矩阵 + 裁剪平面，把被镜像物体画进 RT，alpha=覆盖度），接收着色器按 harbor 的四阶色块 + 网格打碎。大世界建议只对局部区域（如一个广场/露台）做，或低画质关掉。
- 仅加雨丝 + 屏幕空间水纹（不改世界几何）也能先拿到 70% 的氛围。

**C. 2D 招牌/包装贴图**
- 加一个 `canvasTexture()` 工具 + 字体预加载；先做 5–10 块「景点铭牌/店招/船名」贴到现有几何上测效果。ASTRA 的观景台、店铺、长廊入口都有天然的位置。
- 字体用系统字体栈可避免打包体积；若要统一字形再子集化内联（每个 90 KB 级）。

**D. 纸纹 / 水彩调色 / 天空洗色**
- 在 `upscale.fs.glsl` 或新 composite 分支里加静态纸纹（屏幕坐标 hash，别用时间噪声）、低对比抬青影、左上日晕；做画质档位开关，别改默认（现有 CIELO/ASTRA 的夜景/太空调色已调好）。

**E. 验收工具**
- 把 7.3 的构图包围盒、时序采样、像素 diff、`file://` 离线、冷启动分阶段计时做成 `tools/` 脚本；我们已有 `astra-check`/`pwa-check` 等 17 项体检，可以加「构图/墨线/反射」检查，不改现有检查。

### 8.3 一个新作品的机会

仓库证明：**「一个正方形底座 + 3/4 俯视 + 可拖拽」本身就足以撑起一个可传播的作品**，不需要开放世界。我们若想在 CIELO/ASTRA 之外开一条新线，最省力的路线是「用现有 `B` 建模 DSL + 现有渲染器，做一个 15–22 m 的微缩场景」，直接复用本笔记第 2–6 章：四阶 toon + 深度墨线 + 色块反射水面 + 雨/雾/光锥 + Canvas 招牌 + 一个偶发事件（烟花/彩虹/灯塔）。这比在 1.2 km 环站里加同款效果便宜一个数量级，也更容易把单文件体积、移动端帧率守住。

---

## 9. 速查：数值与位置

| 项目 | 值 |
|---|---|
| amayadori toon ramp | `[88,148,212,255]` 4×1 |
| harbor toon ramps | `[0.58,0.77,0.92,1.0]` / `[0.52,0.70,0.86,1.0]` 32×1 |
| amayadori 墨线 | 深度 8 向，半径 1.35/2.45 px，`smoothstep(0.0038,0.0120)`，`pow(0.68)`，`wobble 0.92±0.08`，墨 `#050711`，上限 0.955 |
| harbor 墨线 | 法线+深度 8 向 1.15 px，log 深度 `smoothstep(0.013,0.034)`，法线 `smoothstep(0.22,0.6)`，权重 0.72，墨 `rgb(0.052,0.19,0.235)`，混 0.9 |
| amayadori Bloom | `UnrealBloomPass(strength 0.26, radius 0.52, threshold 1.02)` |
| harbor 合成 | 曝光 1.11；`1−exp(−c·exp)`；抬影 `mix(col, (0.82,0.94,0.94), 0.06)`；对比 1.045；饱和 1.22；暗角 mix 0.9–1.0；纸纹 0.018/0.02/0.01 |
| 水面四阶（深/中/亮/米白） | `#0f4b69 / #1f7d97 / #62c3cb / #f5fffa`，阈值 0.30/0.52/0.74 |
| 水体四阶（deep/mid/light/pale） | `#17748e / #229cac / #57c8c4 / #a9e9df`，阈值 0.32/0.50/0.68 |
| 暖色反射 | `cWarm #ffe0a0`（`r−b` 门槛 0.16–0.42）乘 0.42–0.88；`cCoral #f58f6d`（0.24–0.58）乘 0.6 |
| 雨层（amayadori） | 260/780/118；速度 6–15.5；长度 0.26–0.80；宽度 0.012–0.034；alpha 0.032–0.32 |
| 事件 | 灯塔 19.5 s 起、持续 4.8–6.6 s、间隔 34–60 s；彩虹 31–32 s 起、持续 9.5–12 s、间隔 42–68 s、雨量 ×0.18 |
| amayadori 机位/限制 | cam (13.7,12.48,23.95) → (0.2,0.55,0.30)，FOV 31；距离 9.2–46；polar 0.28–1.48；target x/z ±2.6、y 0.55–3.4 |
| harbor 机位/限制 | cam (18.5,12.4,34.6) → (0.2,0.2,3.6)，FOV 34；距离 7.5–50×scale；polar 0.32–1.44；target ±6.8、y 0–3.8 |
| 单文件 | 1.26–1.30 MB（内联字体）/ 1.19 MB（系统字体）；three r170 内联 |
| 性能 | 便利店 2,432 calls / 1.21 M tris / 43 programs / 12 lights / 1,142 meshes；渔港 861 calls / 4.06 M tris / 12 lights |

### 文件位置索引

- 便利店：`amayadori-mart/src/lib.js:59-68`（ramp）、`225-248`（hull 描边）、`engine.js:83-199`（墨线 pass）、`359`（bloom）、`367-385`（响应式/DPR）、`398-415`（复位）、`world.js:306-396`（湿路 shader）、`591-604`（Reflector）、`fx.js:150-289`（雨）、`fx.js:1-28`（FX 注释：布局/透明顺序/预算）。
- 渔港：`src/core.js:151-201`（ramp/材质）、`223-371`（Batch）、`383-398`（Canvas）、`src/post.js:36-146`（合成）、`270-316`（镜像相机）、`328-381`（渲染顺序）、`src/water.js:104-203`（水面）、`256-346`（水洼）、`460-513`（剖面）、`src/weather.js:91-157`（天穹）、`233-334`（云图集）、`812-860`（彩虹）、`src/main.js:150-186`（事件/env）。
- 合同/评审/QA：`amayadori-mart/SCENE_SPEC.md`、`shots/review-art-director.md`、`shots/qa-report.md`；`sunshower-harbor/TEAM_SPEC.md`。


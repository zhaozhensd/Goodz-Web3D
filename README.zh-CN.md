<div align="center">

# ✨ Goodz-Web3D

**在浏览器里真实地「盘谷子、赏闪卡」—— 开源 WebGL 电子谷子与收藏卡牌 3D 渲染引擎**

**▶ [在浏览器里转转看：web3d.goodz.ai](https://web3d.goodz.ai/zh/)**

[English](./README.md) | **简体中文** | [日本語](./README.ja.md)

[![Website (Global)](https://img.shields.io/badge/Website_(Global)-goodz.ai-5B8CFF.svg)](https://goodz.ai/)
[![Website (CN)](https://img.shields.io/badge/Website_(CN)-goodz.work-FF6B81.svg)](https://goodz.work/)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Babylon.js](https://img.shields.io/badge/Babylon.js-9.x-BB464B.svg)](https://www.babylonjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF.svg)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933.svg)](https://nodejs.org/)

🌐 **官网**：国际站 [https://goodz.ai/](https://goodz.ai/) ｜ 国内站 [https://goodz.work/](https://goodz.work/)

</div>

---

## 3D 渲染效果预览

以下预览均直接录制自本仓库内置示例（基于 Babylon.js + 自研 GLSL 着色器在浏览器中实时 WebGL 渲染）：

[对比 11 种吧唧膜的实际效果](./docs/badge-films.md)

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/card.gif" alt="多工艺收藏卡牌 3D 示例" width="260" /><br />
      <strong>多工艺收藏卡牌</strong><br />
      <sub>多层镭射、局部烫金、光油与折光暗纹</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/ugc-card.gif" alt="UGC 卡牌 3D 示例" width="260" /><br />
      <strong>UGC 卡牌</strong><br />
      <sub>自定义卡图、Card_Lit 光照与折光暗纹工艺</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/instant-film.gif" alt="拍立得相纸 3D 示例" width="260" /><br />
      <strong>拍立得相纸</strong><br />
      <sub>相纸肌理法线与烫金 / 烫银反光工艺</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/badge.gif" alt="吧唧 3D 示例" width="260" /><br />
      <strong>金属吧唧</strong><br />
      <sub>镭射闪光、金属拉丝背面与别针实时阴影</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/ugc-badge.gif" alt="UGC 吧唧 3D 示例" width="260" /><br />
      <strong>UGC 吧唧</strong><br />
      <sub>自定义传图 + 多套镭射膜镀层材质预设</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/foil-pack.gif" alt="实物盲袋包装 3D 示例" width="260" /><br />
      <strong>实物盲袋 / 吧唧包</strong><br />
      <sub>金属镭射包装袋正背面与封口贴纸材质</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-charm.gif" alt="亚克力吊坠 3D 示例" width="260" /><br />
      <strong>亚克力吊坠</strong><br />
      <sub>厚玻璃折射、边缘高光、双面夹层与金属钥匙链</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-standee.gif" alt="亚克力立牌 3D 示例" width="260" /><br />
      <strong>亚克力立牌</strong><br />
      <sub>异形动漫角色切边、斜切棱边与椭圆水晶底座</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-block.gif" alt="亚克力方砖 3D 示例" width="260" /><br />
      <strong>亚克力方砖</strong><br />
      <sub>厚侧壁玻璃折射与双面夹层印刷</sub>
    </td>
  </tr>
</table>

---

## 为什么做 Goodz-Web3D？

实体谷子与收藏卡牌的灵魂从来不只是一张平面图，而是**指尖转动物件那一刻的光影流转**——

- **收藏卡牌 / 闪卡**在光线下交错浮现的**多层镭射、局部光油、烫金、覆膜、折光暗纹与双层 Fresnel 高光**；
- **吧唧**在不同角度下浮现的**细闪、镭射底纹、局部烫金**，以及背面金属拉丝与别针投下的微阴影；
- **拍立得相纸**表面的**珠光质感与烫金 / 烫银**；
- **厚亚克力挂件、立牌、方砖**切面中透出的**透明玻璃折射、边缘高光与双面夹层印刷**。

**Goodz-Web3D** 将这些实体周边与卡牌工艺搬进浏览器：基于 **Babylon.js + TypeScript + 自定义 GLSL 着色器**，采用完整的 **Linear Color Space** 渲染管线，让用户在桌面端与移动端都能零安装、低门槛地体验「电子谷子」与「3D 闪卡」的真实材质与手感。

---

## 下载与快速启动

### 环境要求

- **Node.js** `>= 22.12.0`（CI 使用 Node.js 24）
- **npm**（随 Node.js 附带）
- **Git**（也可直接从 GitHub 页面下载 ZIP 压缩包）

### 1. 克隆或下载代码

```bash
git clone https://github.com/Goodz-Team/Goodz-Web3D.git
cd Goodz-Web3D
```

> 也可以直接在 [GitHub 仓库页](https://github.com/Goodz-Team/Goodz-Web3D) 点击 **Code → Download ZIP** 下载并解压到本地目录。

### 2. 安装依赖

```bash
npm install
```

### 3. 启动本地开发服务器

```bash
npm run dev
```

Vite 启动后（默认端口 `5173`），在浏览器中打开即可体验：

- **演示站点首页（支持中 / 英双语切换）**：`http://localhost:5173/`（也可直接指定 `http://localhost:5173/?lang=zh` 或 `http://localhost:5173/?lang=en`）
- **零后端 Embed SDK 演练场**：`http://localhost:5173/embed-demo.html` — 内置跨品类直传 `cardDetail` 预设，支持实时编辑 JSON、控制旋转、切换透明背景与导出 PNG 截图 / Alpha Map。
- [打开流麻独立示例](http://localhost:5173/liquid-glitter.html?lang=zh)体验旋转和沉降，或[复制 SDK 接入代码](#流麻)换成自己的图。

### 4. 生产构建、本地预览与校验

```bash
npm run build             # 生产构建（输出站点页面与嵌入入口 dist/embed/goodz-viewer.es.js）
npm run preview           # 本地预览生产构建（http://localhost:4173/）

npm run typecheck         # TypeScript 类型检查（tsc --noEmit）
npm run lint              # ESLint 代码规范检查
npm run check             # 类型检查 + ESLint
npm test                  # 运行 src/ 下的全部单元测试
npm run ci                # 完整 CI 门禁：check + test + build
npm run docs:debug:check  # 校验 debug URL 参数文档同步
```

开发和预览服务默认只监听本机。需要用手机查看时，运行 `npm run dev -- --host`，或在构建后运行 `npm run preview -- --host`，然后用手机打开 Vite 显示的 Network 地址。请仅在可信网络中使用 `--host`。

生产构建输出的 `dist/` 为纯静态资源，可直接部署到 Nginx、Cloudflare Pages、Vercel、GitHub Pages，或使用 `npm run preview` 本地预览。

---

## 支持的电子谷子与卡牌品类

引擎已支持 **10 大品类**，通过轻量 Catalog 注册，按需用 `import()` 加载各品类的查看器。

| 品类 | ID | 工艺与视觉亮点 | 着色器家族 |
| :--- | :--- | :--- | :--- |
| 🏅 **吧唧** | `batchi` | 金属底材、镭射层、局部烫金、可切换细闪、背面拉丝与别针实时阴影 | `CardBag` |
| 🎨 **UGC 吧唧** | `ugc-badge` | 支持动态传图 + 多套镀膜 / 镭射膜材质预设自由切换 | `CardBag` |
| 🎞️ **拍立得 / 相纸** | `instant_film` | 相纸表面法线肌理、烫金 / 烫银工艺反光 | `CardBag` |
| 💎 **亚克力吊坠** | `acrylic` | 多 Pass 玻璃折射、边缘高光、双面夹层贴纸 + 金属钥匙链五金 | `Glass` + `Sticker` + `CardBag` |
| 🧍 **亚克力立牌** | `acrylic_stand` | 独立立牌与底座结构、玻璃透明折射与环境反射 | `Glass` + `Sticker` |
| 🧊 **亚克力方砖** | `acrylic_block` | 横款 / 竖款双面印刷方砖、厚侧壁折射与边缘高光 | `Glass` + `Sticker` |
| 🫧 **流麻** | `liquid_glitter` | 樱花幻彩用矩形薄腔，雨幕流麻用双油腔圆盘，均可倒置和摇动。方砖支持自定义亮片和油色。 | `glitter` + `rain-lens` + `glitter-foil` + `glitter-oil` |
| 🃏 **多工艺卡牌** | `card` | 24 阶段 Unlit 工艺管线（双层镭射、光油、覆膜、烫金、折光、双层 Fresnel） | `Card` + `CardBag` |
| ✨ **UGC 卡牌** | `ugc-card` | 动态正背卡图与工艺遮罩，支持光照卡牌与多套材质预设 | `CardBag` + `Card_Lit` |
| 🛍️ **实物包装 / 吧唧包** | `physical` | 盲袋袋身正背面镭射材质 + 可替换封口贴纸 | `CardBag` |

> `public/assets/demo/` 提供**全部 10 个品类**的示范图与模型，仅限本仓库演示使用，详见 [开源协议与演示素材声明](#开源协议与演示素材声明)。

### 流麻

运行 `npm run dev`，打开独立示例[樱花幻彩](http://localhost:5173/liquid-glitter.html?lang=zh)或[雨幕流麻](http://localhost:5173/liquid-glitter.html?lang=zh&style=rain)（[源码](./liquid-glitter.html)）。点击「倒置」「摇一摇」，或调用 `viewer.invertLiquidGlitter()` 和 `viewer.shakeLiquidGlitter()`。独立示例和 SDK 演练场都能用滑条实时调节油速、亮片数量、大小和扬起力度。

点击下表中的预设查看 JSON。设置 `liquid_style` 时，`main_texture` 和 `main_texture_back` 要换成 `./assets/demo/liquid-glitter/` 下对应的前后图。省略 `liquid_style` 时沿用下方代码中的方砖。

| SDK 演练场 | `liquid_style` | 前图 / 后图 | 亮片数量（默认值） |
| --- | --- | --- | --- |
| [樱花幻彩](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter) | `sakura` | `portrait.webp` / `sakura.webp` | 50–15000（10500） |
| [雨幕流麻](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-rain) | `rain` | `rain-portrait.webp` / `rain-garden.webp` | 前腔 0–256（50）· 后腔 0–10000（7200） |
| [九尾 · 星砂](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-clear) · [九尾 · 碧月](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-moon) | 省略 | 见下方示例 | 50–1000（400） |

接入自己的网页无需后端。运行 `npm run build`，把下面的 HTML 保存为 `dist/try.html`，再运行 `npm run preview`，打开 [try.html](http://localhost:4173/try.html)。部署时保留同级的 `embed/` 和 `assets/` 目录。

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Liquid Glitter · 流麻</title>
<div id="viewer" style="position: fixed; inset: 0"></div>
<script type="module">
  import { mountGoodzViewer } from "./embed/goodz-viewer.es.js";

  const front = "./assets/demo/acrylic/wts1-3/front.webp";
  const card = {
    id: 14,
    name: "九尾 · 碧月",
    type: "liquid_glitter",
    base_img_ui: front,
    main_texture: front,
    main_texture_back: "./assets/demo/card/thbh1-56/front.webp",
    glitter_texture: "./assets/demo/liquid-glitter/shapes.svg",
    glitter_count: 400,
    glitter_size: 1,
    glitter_lift: 1,
    liquid_color: "#349FC745",
    liquid_speed: 0.5,
    settle_seconds: 8
  };

  const viewer = await mountGoodzViewer({
    container: document.getElementById("viewer"),
    cardDetail: { card }
  });
  viewer.setRotation(25, -8);
</script>
```

- 前后主图**各一张**，构图对齐，前图留出透明区域，最长边不超过 2048 像素。樱花和方砖建议用 1200 × 1800 像素的竖图，雨幕用方图裁圆。
- 亮片数量填整数，樱花和方砖用 `glitter_count`。大小 `glitter_size` 为 0.5 到 2 倍，默认 1 倍。扬起力度 `glitter_lift` 为 0 到 2 倍，雨幕前后腔默认均为 0.2 倍，樱花和方砖默认 1 倍。
- 可选的 `liquid_speed` 设置油速倍率，填 0.25 到 2 之间的数字。樱花和方砖在省略或无效时使用 1。调用 `viewer.setLiquidSpeed(0.5)` 可实时调整当前流麻的油速，无需重建场景。

调用 `viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` 时可以只传要修改的字段。数量和大小立即生效，扬起力度影响随后的转动。

**雨幕流麻**可在独立示例和演练场选择前腔碎箔或后腔细闪。滑条只调节选中的油腔，倒置和摇动仍作用于整盘。在 `card` 的 `rain_front` 和 `rain_rear` 中分别设置 `speed`、`count`、`size` 和 `lift`。油速优先使用各腔有效的 `speed`，其次使用显式传入且有效的 `liquid_speed`，最后使用前腔 0.5、后腔 1.2 的默认值。数量设为 0 只隐藏该腔亮片。

两腔独立按实际时间模拟，油液流动未经实测黏度标定。调高 `speed`，油更易流动，沉降更快，松手后余流更久。调低后阻力增大，亮片更快跟随油流，余流更短。`lift` 控制转动和摇晃对油液的驱动力，设为 0 仍保留重力和已有余流。`size` 影响阻力和沉降。增大 `count` 会让亮片更密集，彼此接触会减缓运动、改变堆形。

调用 `viewer.setRainChamber("front", { speed: 0.5 })` 可恢复前腔默认油速，`viewer.setRainChamber("rear", { count: 0 })` 可隐藏后腔细闪。JSON 中未指定的单项沿用对应的顶层参数，顶层 `glitter_count`（50–10000）按 50∶7200 分配给前后腔。`setLiquidSpeed` 和 `setGlitterOptions` 同时修改两腔的对应参数。

**以下参数仅适用于方砖**。两个方砖预设的油速均为 0.5×，按默认沉降时间约 16 秒沉定，调到 1× 时约 8 秒。

- 可选的 `glitter_texture` 使用透明底图，可放单个形状，也可将多个正方形格子横排。[示例图集](./public/assets/demo/liquid-glitter/shapes.svg)为 1024 × 256 像素。省略、加载失败或最长边超过 1024 像素时，自动使用内置圆形和星形。
- 可选的 `liquid_color` 使用 `#RRGGBB` 时默认不透明度为 28%，也可用 `#RRGGBBAA` 自定不透明度。省略时油液无色。
- 可选的 `settle_seconds` 设置 1× 油速下的基准沉降秒数，填 1 到 60 之间的数字。省略或无效时默认为 8 秒。亮片充分扬起后，实际沉降时间约为 `settle_seconds / liquid_speed` 秒。

文件名使用英文，跨域图片需允许 CORS。演示素材仅供本仓库试用，正式发布前请换成自己的图片。详见[流麻品类说明](./src/categories/liquid-glitter/README.md)。

---

## 核心渲染与工程亮点

### 1. 全链路 Linear Color Space 管线
- 统一在线性色彩空间内完成贴图解码、HDR 箔面与高光能量叠加、环境反射和最终色调映射，告别「靠肉眼硬调参数」的发灰或过曝问题。
- 内置 **EXR 环境反射探针解码**（支持提前预取与后台渐进式 HDR Prefilter，大幅压缩首帧等待时间）、**实时方向光阴影贴图**与可配置的 **Bloom / Lift-Gamma-Gain** 后处理链。

### 2. 四套自研 GLSL 材质着色器家族
- **`CardBag` (`src/cardbag/`)**：光照金属、镭射立方体贴图反射、细闪、烫金与五金材质核心，供吧唧、相纸、盲袋与钥匙链复用。
- **`Card` (`src/card/`)**：Unlit 多阶段卡牌工艺着色器，通过 Cubemap + Ramp + Fresnel 精准还原复杂纸卡覆膜与折光层次。
- **`Card_Lit` (`src/categories/ugc-card/cardLit/`)**：利用 WebGL2 `sampler2DArray` 打包多张工艺贴图，在严格受限的纹理采样器上限内实现丰富光照卡面。
- **`Glass & Sticker` (`src/categories/acrylic/`)**：基于局部 `RenderTargetTexture` 只重绘玻璃背后的贴纸层以实现低开销折射，配合独立侧壁高光 Pass 还原厚亚克力立体感。

### 3. 为真实产品与移动端打磨的嵌入 SDK
除了独立的演示站点外，Goodz-Web3D 还内置开箱即用的 **ESM & iframe 嵌入能力（`dist/embed/goodz-viewer.es.js`）**：
- **零后端也能跑**：支持直接传入 `cardDetail` JSON 与图片 URL，也支持对接 `/api/card-detail`、`/api/ugc-detail`。
- **丝滑轮播切换**：内置**双 Canvas 交叉淡入**与隐藏 Canvas 后台 `preload()` 预建场景，切换谷子不黑屏、不闪 loading。
- **丰富的交互与导出接口**：支持代码控制朝向（`setRotation` / `getRotation`）、自定义正方形取景框（`setDisplayRegion`）、透明背景悬浮展示，以及直接导出高清 **PNG 截图**与物体轮廓 **Alpha Map**。
- **移动端 & iOS Safari 专项兼容**：DPR 限制、视口自适应取景、WebGL 上下文丢失恢复以及 iOS WebKit 纹理/缓冲兼容保护。

---

## 嵌入使用一瞥

只需几行代码，就能把一枚可拖拽把玩的 3D 电子谷子嵌入任意网页：

```html
<div id="viewer" style="width: 480px; height: 480px;"></div>
<script type="module">
  import { mountGoodzViewer } from "./embed/goodz-viewer.es.js";

  const viewer = await mountGoodzViewer({
    container: document.getElementById("viewer"),
    displayRegion: { width: 440, center: { x: 240, y: 240 } },
    cardDetail: {
      card: {
        id: 1,
        type: "ugc-badge",
        name: "我的定制吧唧",
        // 演示图只供在本仓库里试跑，放到自己的网页上请换成你自己的图。
        base_img_ui: "./assets/demo/badge/astrolabe-front.webp",
        main_texture: "./assets/demo/badge/astrolabe-front.webp",
        main_texture_back: null
      },
      materials: {
        id: "badge-001",
        Front: ["Mat_BadgeLaserFilm_001"],
        Middle: [],
        Back: [],
        Main: [],
        Front_DisplayCase: [],
        Middle_DisplayCase: [],
        Back_DisplayCase: []
      }
    },
    transparentBackground: true
  });

  // 平滑旋转到指定视角（单位：度）
  viewer.setRotation(25, -10, { animate: true });

  // 导出高清渲染图或透明轮廓 Alpha Map
  const screenshot = await viewer.getDisplayRegionScreenshot?.();
  const alphaMask = await viewer.getDisplayRegionAlphaMap?.();

  // 卸载时释放资源
  // viewer.dispose();
</script>
```

如需通过 iframe 嵌入，部署 `dist/embed.html` 后传入查询参数（`cardId` / `ugcId`、`apiBaseUrl`、`v` / `assetVersion`、`pixelRatio`、`preview=1`、`transparentBackground=true`、`showSparkleToggle=1`、`regionWidth`、`regionCenterX`、`regionCenterY`）即可。

---

## 架构概览

```text
Goodz-Web3D/
├── docs/media/           # README 高帧率 3D 演示 GIF
├── public/
│   ├── embed.html        # iframe 嵌入入口页
│   ├── embed-demo.html   # 零后端交互式 Embed SDK 演练场
│   └── assets/           # 跨品类共享基础 3D 模型（GLB）、通用工艺贴图、EXR 反射探针与演示素材
├── src/
│   ├── app/              # 独立演示站壳层（支持中/英双语切换与 Hash 路由）
│   ├── cardbag/          # CardBag 光照 / 金属 / 镭射 / 烫金着色器系统
│   ├── card/             # Card 24 阶段 Unlit 卡牌工艺着色器
│   ├── categories/       # 10 大品类的场景配置、材质预设与懒加载 Viewer
│   ├── config/           # 运行时开关、平台策略与可选 CDN 源站配置
│   ├── debug/            # 调试 URL 参数、环形缓冲日志与加载时间线
│   ├── embed/            # 外部接入 ESM SDK（双 Canvas 切换、预载、销毁）
│   ├── platform/         # WebGL / iOS Safari 兼容层与 CORS / 贴图尺寸校验
│   ├── rendering/        # EXR 反射探针、实时阴影、后处理链与 Cubemap 工具
│   └── runtime/          # 通用 Viewer 装配、拖拽旋转手势、移动端取景与截图导出
├── scripts/              # 维护脚本（TS 代码导航、debug 文档校验）
└── .github/workflows/    # GitHub Actions CI 工作流
```

> **关于代码理解**：核心模块目录下都配有说明文档，想深入了解架构、材质参数或 Shader 实现，直接 `git clone` 下来让 AI 解读就好 😉
>
> 运行时调试 URL 参数（如 `?debug`、`?unityPostDebug=1`、`?cardDebug=3`）见 [`src/debug/README.md`](./src/debug/README.md)。

---

## 开源协议与演示素材声明

- **源代码**：本仓库中的全部源代码、GLSL 着色器、脚本与文档基于 [Apache License 2.0](./LICENSE) 协议开源。
- **演示素材与商标（仅限展示）**：`public/assets/demo/` 下的示范贴图与 3D 模型、`docs/media/` 下的预览素材，以及 Goodz 品牌名称与商标**仅限本仓库演示使用，保留所有权利（All Rights Reserved）**，不包含在 Apache-2.0 授权范围内，请勿用于商业用途或二次分发；对外发布或二次开发时请替换为自有素材。详情见 [`NOTICE`](./NOTICE)。
- **独立项目**：GoodZ Web3D 与 Web3D Consortium 没有隶属关系，也未获其认可或背书。

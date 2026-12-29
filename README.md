<div align="center">

# ✨ Goodz-Web3D

**Bring physical collectibles & trading cards to life in the browser — an open-source WebGL 3D rendering engine for digital goods and cards.**

**▶ [Try it in your browser: web3d.goodz.ai](https://web3d.goodz.ai)**

**English** | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

[![Website (Global)](https://img.shields.io/badge/Website_(Global)-goodz.ai-5B8CFF.svg)](https://goodz.ai/)
[![Website (CN)](https://img.shields.io/badge/Website_(CN)-goodz.work-FF6B81.svg)](https://goodz.work/)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)
[![Babylon.js](https://img.shields.io/badge/Babylon.js-9.x-BB464B.svg)](https://www.babylonjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF.svg)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.12-339933.svg)](https://nodejs.org/)

🌐 **Official Websites**: Global [https://goodz.ai/](https://goodz.ai/) ｜ China [https://goodz.work/](https://goodz.work/)

</div>

---

## Live 3D Showcase

All previews below are captured directly from the built-in demos in this repository (rendered live in WebGL via Babylon.js + custom GLSL shaders):

[Compare all 11 badge films](./docs/badge-films.md)

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/card.gif" alt="Multi-Craft Collectible Card 3D Demo" width="260" /><br />
      <strong>Collectible Card</strong><br />
      <sub>Multi-stage holo, gold foil, gloss &amp; refraction</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/ugc-card.gif" alt="UGC Card 3D Demo" width="260" /><br />
      <strong>UGC Card</strong><br />
      <sub>Custom artwork, Card_Lit lighting &amp; micro-prism refraction</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/instant-film.gif" alt="Instant Film Print 3D Demo" width="260" /><br />
      <strong>Instant Film</strong><br />
      <sub>Surface grain &amp; gold / silver hot-stamping foil</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/badge.gif" alt="Tin Badge 3D Demo" width="260" /><br />
      <strong>Tin Badge</strong><br />
      <sub>Laser sparkle, brushed metal &amp; real-time pin shadow</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/ugc-badge.gif" alt="UGC Badge 3D Demo" width="260" /><br />
      <strong>UGC Badge</strong><br />
      <sub>Custom user artwork + switchable laser film presets</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/foil-pack.gif" alt="Foil Blind Bag Pack 3D Demo" width="260" /><br />
      <strong>Foil Pack</strong><br />
      <sub>Metallic foil blind-bag pouch &amp; collector seal sticker</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-charm.gif" alt="Acrylic Charm 3D Demo" width="260" /><br />
      <strong>Acrylic Charm</strong><br />
      <sub>Glass refraction, bevel rim &amp; metallic keyring</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-standee.gif" alt="Acrylic Standee 3D Demo" width="260" /><br />
      <strong>Acrylic Standee</strong><br />
      <sub>Die-cut anime crystal panel, bevel rim &amp; oval base</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/media/acrylic-block.gif" alt="Acrylic Block 3D Demo" width="260" /><br />
      <strong>Acrylic Block</strong><br />
      <sub>Thick side-wall glass refraction &amp; double-sided print</sub>
    </td>
  </tr>
</table>

---

## Why Goodz-Web3D?

The magic of physical collectibles and trading cards is never just a flat image—it is **how light plays across the surface the moment you tilt and turn it in your hand**:

- **Trading / Collectible Cards** with multi-layer **holographic foil, selective gloss varnish, metallic hot-stamping, clear coating, micro-prism refraction patterns, and dual Fresnel highlights**;
- **Tin Badges** with angle-dependent **glitter sparkle, laser patterns, spot gold foil**, plus brushed-metal backs and real-time shadows cast by the safety pin;
- **Instant Film Prints** with subtle paper micro-normals and **gold / silver foil stamping**;
- **Thick Acrylic Charms, Standees & Blocks** with **transparent glass refraction, glowing edge bevels, and layered double-sided prints**.

**Goodz-Web3D** brings these tactile physical craft effects directly into desktop and mobile browsers—built with **Babylon.js + TypeScript + custom GLSL shaders** on a full **Linear Color Space** pipeline, with zero installation required for end users.

---

## Download & Quick Start

### Prerequisites

- **Node.js** `>= 22.12.0` (CI runs on Node.js 24)
- **npm** (bundled with Node.js)
- **Git** (optional if downloading the ZIP archive directly from GitHub)

### 1. Clone or Download

```bash
git clone https://github.com/Goodz-Team/Goodz-Web3D.git
cd Goodz-Web3D
```

> Or click **Code → Download ZIP** on [GitHub](https://github.com/Goodz-Team/Goodz-Web3D), extract the archive, and open a terminal inside the folder.

### 2. Install Dependencies

```bash
npm install
```

### 3. Start the Local Dev Server

```bash
npm run dev
```

Once Vite starts (default port `5173`), open in your browser:

- **Demo Showcase App (EN / 中文 toggleable)**: `http://localhost:5173/` (or `http://localhost:5173/?lang=en` / `http://localhost:5173/?lang=zh`)
- **Zero-Backend Embed SDK Playground**: `http://localhost:5173/embed-demo.html` — switch presets, edit `cardDetail` JSON live, control rotation, toggle transparent background, and export PNG screenshots or alpha maps.
- [Try Liquid Glitter (流麻)](http://localhost:5173/liquid-glitter.html?lang=en) with the built-in artwork. [Copy the SDK example](#liquid-glitter-流麻) to use your own images.

### 4. Production Build, Preview & Verification

```bash
npm run build             # Build web app + ESM embed bundle (dist/embed/goodz-viewer.es.js)
npm run preview           # Preview the production build at http://localhost:4173/

npm run typecheck         # TypeScript check (tsc --noEmit)
npm run lint              # ESLint
npm run check             # typecheck + lint
npm test                  # Run unit tests under src/
npm run ci                # Full CI gate: check + test + build
npm run docs:debug:check  # Verify debug URL parameter documentation
```

Both servers listen on localhost by default. To test on a phone, use `npm run dev -- --host` or, after building, `npm run preview -- --host` and open the Network URL shown by Vite. Use `--host` only on a trusted network.

Deploy the generated `dist/` folder to any static host (Nginx, Cloudflare Pages, Vercel, GitHub Pages, or `npm run preview`).

---

## Supported Categories

The catalog covers **10 collectible categories** and loads each viewer on demand with `import()`.

| Category | ID | Craft & Visual Highlights | Shader Family |
| :--- | :--- | :--- | :--- |
| 🏅 **Tin Badges** | `batchi` | Metallic base, laser foil, spot hot-stamping, sparkle toggle, brushed back & real-time pin shadows | `CardBag` |
| 🎨 **UGC Badges** | `ugc-badge` | Dynamic user artwork + switchable laser film / coating presets | `CardBag` |
| 🎞️ **Instant Film** | `instant_film` | Film paper normal grain + gold / silver foil stamping | `CardBag` |
| 💎 **Acrylic Charms** | `acrylic` | Multi-pass glass refraction, glowing edge bevels, double-sided print + metallic keyring | `Glass` + `Sticker` + `CardBag` |
| 🧍 **Acrylic Standees** | `acrylic_stand` | Independent vertical stand & base plate, glass transparency & environment reflections | `Glass` + `Sticker` |
| 🧊 **Acrylic Blocks** | `acrylic_block` | Landscape / portrait thick acrylic blocks with side-wall refraction & edge highlights | `Glass` + `Sticker` |
| 🫧 **Liquid Glitter (流麻)** | `liquid_glitter` | Invert or shake a rectangular Sakura card or a two-chamber Rain Garden disc. Acrylic blocks support custom flake shapes and oil colors. | `glitter` + `rain-lens` + `glitter-foil` + `glitter-oil` |
| 🃏 **Collectible Cards** | `card` | 24-stage Unlit craft pipeline (dual laser, gloss varnish, coating, hot-stamping, refraction, dual Fresnel) | `Card` + `CardBag` |
| ✨ **UGC Cards** | `ugc-card` | Dynamic front/back artwork & craft masks with lit card shaders & presets | `CardBag` + `Card_Lit` |
| 🛍️ **Foil Packs** | `physical` | Foil blind-bag pouch front/back shaders + replaceable collector seal sticker | `CardBag` |

> `public/assets/demo/` includes sample artwork for **all 10 categories**. Use it only to try this repository. See [License & Demo Assets Notice](#license--demo-assets-notice).

### Liquid Glitter (流麻)

Run `npm run dev` and open the [Sakura](http://localhost:5173/liquid-glitter.html?lang=en) or [Rain Garden](http://localhost:5173/liquid-glitter.html?lang=en&style=rain) standalone demo ([source](./liquid-glitter.html)). Try **Invert** and **Shake**, or call `viewer.invertLiquidGlitter()` and `viewer.shakeLiquidGlitter()`. The demo and SDK playground have live sliders for oil speed, flake count, size and lift.

Choose a preset below to inspect the JSON. Set `liquid_style` and use the matching `main_texture` and `main_texture_back` from `./assets/demo/liquid-glitter/`. Without `liquid_style`, the SDK renders the acrylic block shown below.

| SDK playground | `liquid_style` | Front / back | Flake count (default) |
| --- | --- | --- | --- |
| [Sakura](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter) | `sakura` | `portrait.webp` / `sakura.webp` | 50–15000 (10500) |
| [Rain Garden](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-rain) | `rain` | `rain-portrait.webp` / `rain-garden.webp` | Front 0–256 (50) · Rear 0–10000 (7200) |
| [Clear block](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-clear) · [Tinted block](http://localhost:5173/embed-demo.html?lang=en&preset=liquid-glitter-moon) | Omit | See example below | 50–1000 (400) |

To embed the viewer without a backend, run `npm run build`, save this HTML as `dist/try.html`, then run `npm run preview` and open [try.html](http://localhost:4173/try.html). Keep `embed/` and `assets/` together when deploying.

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

- Use **two aligned images** with some transparency in the front and a maximum long edge of 2048 px each. Use portrait images (e.g. 1200 × 1800 px) for Sakura and the block, or square images for Rain Garden’s circular crop.
- Use whole numbers for flake counts. Sakura and the block use `glitter_count`. `glitter_size` accepts 0.5–2× and defaults to 1×. `glitter_lift` accepts 0–2× and defaults to 0.2× in both Rain Garden chambers or 1× for Sakura and the block.
- Optional `liquid_speed` sets the oil speed multiplier. Use a number from 0.25 to 2. Sakura and the block default to 1 if the value is missing or invalid. Call `viewer.setLiquidSpeed(0.5)` to change the current item's speed without rebuilding the scene.

`viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` accepts any subset of these options. Count and size change immediately. Lift affects subsequent turns.

**Rain Garden** lets you select the front foil or rear glitter in either demo. The sliders affect only the selected chamber. Invert and Shake move the entire disc. Set `rain_front` and `rain_rear` on `card` using `speed`, `count`, `size` and `lift`. Each chamber uses its own valid `speed` first, then an explicitly supplied valid `liquid_speed`, then its default (front 0.5, rear 1.2). A count of 0 hides only that chamber’s flakes.

Each chamber simulates flow in real time. The model approximates oil behavior without measured viscosity data. Raise `speed` for freer flow, faster settling and a longer swirl. Lower it for more drag, quicker response to currents and a shorter swirl. `lift` controls stirring from turns and shakes. At 0, gravity and existing currents still act. `size` affects drag and settling. Increasing `count` brings more flakes into contact, slowing them and changing how they pile up.

Call `viewer.setRainChamber("front", { speed: 0.5 })` to restore the default front speed or `viewer.setRainChamber("rear", { count: 0 })` to hide the fine glitter. Omitted JSON fields inherit the corresponding top-level settings. A top-level `glitter_count` of 50–10000 splits the total in a 50∶7200 ratio. `setLiquidSpeed` and `setGlitterOptions` update the specified fields in both chambers.

**Acrylic block settings** apply only when you omit `liquid_style`. The block presets use 0.5× oil speed. The flakes settle in about 16 seconds at 0.5× or 8 seconds at 1×.

- Optional `glitter_texture` takes a single shape or a horizontal strip of square cells on a transparent background. The [example atlas](./public/assets/demo/liquid-glitter/shapes.svg) is 1024 × 256 px. If the image is missing, fails to load or exceeds 1024 px on either side, the viewer uses circles and stars.
- Optional `liquid_color` accepts `#RRGGBB` at 28% opacity or `#RRGGBBAA` for custom opacity. Omit it for clear oil.
- Optional `settle_seconds` sets the settling time at 1×. Use a number from 1 to 60. Missing or invalid values default to 8 seconds. After a strong turn, the flakes take about `settle_seconds / liquid_speed` seconds to settle.

Use filenames with ASCII characters and enable CORS for remote images. Replace the repository’s demo images with your own before publishing. See the [Liquid Glitter guide](./src/categories/liquid-glitter/README.md).

---

## Rendering & Engineering Highlights

### 1. End-to-End Linear Color Space Pipeline
- Texture decoding, HDR foil/specular energy accumulation, environment reflection, and tone mapping all run consistently in linear color space—eliminating washed-out greys and clipped highlights.
- Built-in **EXR reflection probe decoding** (with prefetch & progressive background HDR prefiltering), **real-time directional shadow maps**, and configurable **Bloom + Lift/Gamma/Gain** post-processing.

### 2. Four Custom GLSL Shader Families
- **`CardBag` (`src/cardbag/`)**: Lit metallic, laser cubemap reflection, glitter sparkle, hot-stamping, and hardware shaders shared by badges, instant film, foil packs, and keyrings.
- **`Card` (`src/card/`)**: Unlit multi-stage card craft shader reproducing layered foil, varnish, coating, hot-stamping, and refraction via cubemaps + ramps + dual Fresnel.
- **`Card_Lit` (`src/categories/ugc-card/cardLit/`)**: Packs 2D craft maps into a WebGL2 `sampler2DArray` to deliver rich lit card surfaces within WebGL2's 16-texture-unit limit.
- **`Glass & Sticker` (`src/categories/acrylic/`)**: Uses a dedicated `RenderTargetTexture` for behind-glass sticker layers to achieve low-overhead refraction alongside crisp beveled edge highlights.

### 3. Production & Mobile-Ready Embed SDK
Beyond the standalone demo app, Goodz-Web3D builds a drop-in **ESM & iframe SDK (`dist/embed/goodz-viewer.es.js`)**:
- **Zero-Backend Mode**: Pass `cardDetail` JSON + image URLs directly, or connect to `/api/card-detail` and `/api/ugc-detail`.
- **Seamless Carousel Switching**: Dual-canvas crossfade transitions and hidden-canvas background `preload()` eliminate black flashes and redundant loading spinners.
- **Programmatic Controls & Export**: `setRotation()` / `getRotation()`, `setDisplayRegion()`, transparent background mode, high-DPI **PNG screenshot** (`getDisplayRegionScreenshot`), and silhouette **Alpha Map** (`getDisplayRegionAlphaMap`).
- **Mobile & iOS Safari Hardening**: DPR clamping, responsive framing, WebGL context loss/recovery, and iOS WebKit buffer/texture guards.

---

## Embed SDK Quick Glance

Embed an interactive 3D collectible into any web page in just a few lines:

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
        name: "My Custom Badge",
        // Demo art, for trying this repository only. Use your own images on your site.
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

  // Smoothly animate orientation (degrees)
  viewer.setRotation(25, -10, { animate: true });

  // Export rendered PNG or transparent silhouette Alpha Map
  const screenshot = await viewer.getDisplayRegionScreenshot?.();
  const alphaMask = await viewer.getDisplayRegionAlphaMap?.();

  // Clean up on unmount
  // viewer.dispose();
</script>
```

For iframe embedding, deploy `dist/embed.html` and pass query parameters (`cardId` / `ugcId`, `apiBaseUrl`, `v` / `assetVersion`, `pixelRatio`, `preview=1`, `transparentBackground=true`, `showSparkleToggle=1`, `regionWidth`, `regionCenterX`, `regionCenterY`).

---

## Architecture Overview

```text
Goodz-Web3D/
├── docs/media/           # High-FPS README showcase GIFs
├── public/
│   ├── embed.html        # iframe embed entry
│   ├── embed-demo.html   # Zero-backend interactive Embed SDK Playground
│   └── assets/           # Shared base GLB models, effect textures, EXR probes & local demos
├── src/
│   ├── app/              # Standalone bilingual (EN / 中文) demo SPA shell & hash router
│   ├── cardbag/          # CardBag lit metallic / laser / glitter / hot-stamping shaders
│   ├── card/             # Card 24-stage Unlit collectible card shaders
│   ├── categories/       # Catalogs, scene configs, presets & lazy-loaded viewers for 10 categories
│   ├── config/           # Runtime switches, platform policies & optional CDN origin map
│   ├── debug/            # Debug URL flags, ring-buffer logger & loading timeline
│   ├── embed/            # ESM embed SDK (mountGoodzViewer, preloading, dual-canvas swap)
│   ├── platform/         # WebGL / iOS Safari guards, CORS image loader & size limits
│   ├── rendering/        # EXR reflection probes, real-time shadows, post-processing & cubemaps
│   └── runtime/          # Shared viewer assembly, turntable gestures, framing & capture
├── scripts/              # Maintenance scripts (TS navigation, debug docs check)
└── .github/workflows/    # GitHub Actions CI
```

> **Tip for exploring the codebase**: Every core module directory contains its own documentation (`README.md`). Want to dive deep into the architecture, material parameters, or GLSL shaders? Just `git clone` the repository and let AI walk you through it 😉
>
> For runtime debug URL parameters (e.g. `?debug`, `?unityPostDebug=1`, `?cardDebug=3`), see [`src/debug/README.md`](./src/debug/README.md).

---

## License & Demo Assets Notice

- **Source Code**: All source code, shaders, scripts, and documentation in this repository are licensed under the [Apache License, Version 2.0](./LICENSE).
- **Demo Assets & Trademarks (Demonstration Only)**: Demonstration artwork, textures, sample 3D models under `public/assets/demo/`, showcase media under `docs/media/`, and Goodz brand names/trademarks are **All Rights Reserved** and are provided strictly for demonstrating this repository — they are **not** licensed under Apache-2.0 for commercial reuse or redistribution. Replace them with your own assets when deploying. See [`NOTICE`](./NOTICE) for full details.
- **Independent Project**: GoodZ Web3D is not affiliated with or endorsed by the Web3D Consortium.

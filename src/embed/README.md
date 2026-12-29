# embed

`embed` 是外部网页接入 Goodz-Web3D 查看器的 ESM 入口模块。它不渲染站点首页、目录或 hash 路由，只负责在调用方容器里挂载 3D viewer。

`mountGoodzViewer` 与 `mountGoodzViewerPreview` 接收同样的参数；普通入口读取 `card.main_texture`，预览入口读取 `card.main_texture_sample`。

## 主要文件

- `goodz-viewer.ts`：导出 ESM 接入 API（`mountGoodzViewer`、`mountGoodzViewerPreview`、`warmupGoodzViewerCommon`），管理双 canvas 切换、loading/error UI、实例级资源 base/version、预载（`preload`）、朝向控制（`setRotation` / `getRotation`）、截图/Alpha Map 导出与生命周期销毁。支持三种数据来源：`cardDetail`（推荐，直传 JSON 不依赖后端）、`cardId`（经 `/api/card-detail`）和 `ugcId`（经 `/api/ugc-detail`）。
- `cardDetailApi.ts`：请求 `/api/card-detail` 与 `/api/ugc-detail` 的类型定义与 fetch 封装。
- `cardDetailItem.ts`：将 `CardDetailResult` 转换为各品类（`batchi`、`instant_film`、`acrylic`、`acrylic_stand`、`liquid_glitter`、`card`、`physical`、`ugc-badge`、`ugc-card`）的 viewer item。
- `embedSurface.ts`：嵌入样式、canvas、加载/错误提示、展示区域调试层及细闪开关。
- `embedDisposal.ts`：统一销毁 viewer、WebGL context 与相关 DOM/监听器。
- `serialTaskQueue.ts`：按调用顺序串行执行异步场景构建，单次失败不阻断后续任务。

## 流麻

运行 `npm run dev`，打开[独立页面](http://localhost:5173/liquid-glitter.html?lang=zh)切换[樱花幻彩](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter)与[雨幕流麻](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-rain)，也可在演练场选择[星砂](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-clear)和[碧月](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-moon)预设。设置 `cardDetail.card.type` 为 `liquid_glitter`，保留商品的 `id`、`name` 和缩略图 `base_img_ui`。缩略图可复用前图。无需传入 `base_3d_web`。

`liquid_style` 选 `sakura` 时用 2∶3 的前后图，亮片 50–15000 片，默认 10500 片。选 `rain` 时用方图，前腔碎箔和后腔细闪可分别调节。两款均可调用 `viewer.invertLiquidGlitter()` 倒置或复原，调用 `viewer.shakeLiquidGlitter()` 摇动。省略款式时沿用方砖。

- `main_texture` 和 `main_texture_back` 分别为必填的前景图和背景图 URL。前景图需保留透明区域，让亮片和背景透出来。
- 方砖的 `glitter_texture` 为可选的亮片图集 URL。省略或加载失败时使用内置圆形和星形。
- `glitter_count` 为亮片数量（方砖为 50 到 1000 的整数），`glitter_size` 为大小倍率（0.5 到 2），`glitter_lift` 为扬起力度倍率（0 到 2）。力度为 0 时，转动不再主动扬起亮片。亮片数量按款式取默认值，大小默认 1。扬起力度在雨幕前后腔均默认 0.2，樱花和方砖默认 1。
- 方砖的 `liquid_color` 为可选的液体颜色，例如 `#349FC745`。省略时液体透明。
- `liquid_speed` 为可选的油速倍率，接受 0.25 到 2 之间的数字。樱花和方砖在省略或无效时使用 1。
- 方砖的 `settle_seconds` 为 1× 油速下的基准沉降秒数，接受 1 到 60 之间的数字，省略或无效时使用 8。充分扬起后，亮片约需 `settle_seconds / liquid_speed` 秒沉定。

两款九尾方砖演示都从 0.5× 开始，按默认基准约 16 秒沉定。独立页面和演练场均可用滑条调节油速、亮片数量、大小和扬起力度。

调用 `viewer.setLiquidSpeed(0.5)` 可实时调节当前流麻的油速，无需重建场景。`viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` 可只传要修改的字段。数量和大小立即生效，扬起力度影响随后的转动。

### 雨幕双油腔

`liquid_style` 为 `rain` 时，独立页面和演练场的四个滑条仅调节选中的油腔。倒置和摇动仍作用于整盘。油速优先使用各腔有效的 `speed`，其次使用显式传入且有效的 `liquid_speed`，最后使用前腔 0.5、后腔 1.2 的默认值。以下是 `card` 中两腔的默认配置。

```json
{
  "rain_front": { "speed": 0.5, "count": 50, "size": 1, "lift": 0.2 },
  "rain_rear": { "speed": 1.2, "count": 7200, "size": 1, "lift": 0.2 }
}
```

- `count` 填整数，前腔 0–256，后腔 0–10000。0 只隐藏该腔亮片。`speed`、`size`、`lift` 的范围分别与 `liquid_speed`、`glitter_size`、`glitter_lift` 相同。
- 两个油腔分别按实际时间模拟。`speed` 越高，油越易流动，沉降越快，松手后余流越久。调低后阻力增大，亮片更快跟随油流，余流更短。该参数近似控制流动性，未经实测黏度标定。
- `lift` 控制转动和摇晃对油液的驱动力，0 仍保留重力和已有余流。`size` 影响阻力和沉降。`count` 增大时，亮片更密集，彼此接触会减缓运动并改变堆积。
- JSON 中省略的单项沿用对应的顶层参数，顶层 `glitter_count`（50–10000）按 50∶7200 分配给前后腔，前腔至少保留 1 片。单独设置 `rain_front.count` 为 0 仍可隐藏前腔碎箔。
- `viewer.setRainChamber("front", { speed: 0.5 })` 只改前腔油速。`viewer.setRainChamber("rear", { count: 0 })` 只隐藏后腔细闪。可只传要修改的字段。`setLiquidSpeed` 和 `setGlitterOptions` 同时更新两腔的对应字段。

### 预载与切换

沿用[完整 HTML 示例](../../README.zh-CN.md#流麻)中的 `viewer` 和 `card`，可以在同一容器预载并切换到无色油液和内置亮片。直传数据以对象引用匹配预载，修改参数时创建新对象，激活时复用预载的 `cardDetail`。

```js
const next = {
  cardDetail: {
    card: { ...card, id: 15, name: "九尾 · 星砂", glitter_texture: null, liquid_color: null, liquid_speed: 0.5 }
  }
};
await viewer.preload(next);
await viewer.update(next);
viewer.setRotation(45, 0);
```

切换失败时旧画面保留，修正数据后可再次调用 `update`。卸载容器前调用 `viewer.dispose()`。更多细节见[流麻素材规格](../categories/liquid-glitter/README.md#自定义素材)。

## 路径与部署约定

- `npm run build` 同时输出应用页面和嵌入入口 `dist/embed/goodz-viewer.es.js`。
- 未传 `apiBaseUrl` 且未设置 `VITE_API_BASE` 时，生产构建默认从 `import.meta.url` 上一级推导部署根目录（部署时保持 `embed/` 与 `assets/` 同级）；本地开发模式回退到 `window.location.origin`。
- 嵌入 viewer 默认使用不透明清屏背景；传入 `transparentBackground: true` 时透出宿主页面底色。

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

运行 `npm run dev`，打开[独立页面](http://localhost:5173/liquid-glitter.html?lang=zh)或切换演练场的[星砂](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-clear)和[碧月](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter)预设。设置 `cardDetail.card.type` 为 `liquid_glitter`，保留商品的 `id`、`name` 和缩略图 `base_img_ui`。缩略图可复用前图。SDK 自带竖款方砖模型，无需传入 `base_3d_web`。

- `main_texture` 和 `main_texture_back` 分别为必填的前景图和背景图 URL。前景图需保留透明区域，让亮片和背景透出来。
- `glitter_texture` 为可选的亮片图集 URL。省略或加载失败时使用内置圆形和星形。
- `glitter_count` 为亮片数量（50 到 1000 的整数），`glitter_size` 为大小倍率（0.5 到 2），`glitter_lift` 为扬起力度倍率（0 到 2）。力度为 0 时，转动不再扬起亮片。省略或无效的字段分别使用默认值 400、1、1。
- `liquid_color` 为可选的液体颜色，例如 `#349FC745`。省略时液体透明。
- `liquid_speed` 为可选的油速倍率，接受 0.25 到 2 之间的数字。省略、非数字或越界时使用 1，原有接入保持原速。
- `settle_seconds` 为 1× 油速下的基准沉降秒数，接受 1 到 60 之间的数字，省略或无效时使用 8。充分扬起后，亮片约需 `settle_seconds / liquid_speed` 秒沉定。

独立页面、演练场的两个预设和站内两款流麻都从 0.5× 开始，按默认基准约 16 秒沉定。独立页面和两个预设均可用滑条调节油速、亮片数量、大小和扬起力度。

调用 `viewer.setLiquidSpeed(0.5)` 可实时调节当前流麻的油速，无需重建场景。`viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` 可只传要修改的字段。数量和大小立即生效，扬起力度影响随后的转动。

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

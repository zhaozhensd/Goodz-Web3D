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

打开 `/embed-demo.html?preset=liquid-glitter` 可直接试转。设置 `cardDetail.card.type` 为 `liquid_glitter`，保留商品的 `id`、`name` 和缩略图 `base_img_ui`。SDK 使用内置竖款方砖模型，无需传入 `base_3d_web`。

- `main_texture` 和 `main_texture_back` 分别为必填的前景图和背景图 URL。前景图需保留透明区域，让亮片和背景透出来。
- `glitter_texture` 为可选的亮片图集 URL。省略或加载失败时使用内置圆形和星形。
- `liquid_color` 为可选的液体颜色，例如 `#349FC745`。省略时液体透明。

## 路径与部署约定

- `npm run build` 同时输出应用页面和嵌入入口 `dist/embed/goodz-viewer.es.js`。
- 未传 `apiBaseUrl` 且未设置 `VITE_API_BASE` 时，生产构建默认从 `import.meta.url` 上一级推导部署根目录（部署时保持 `embed/` 与 `assets/` 同级）；本地开发模式回退到 `window.location.origin`。
- 嵌入 viewer 默认使用不透明清屏背景；传入 `transparentBackground: true` 时透出宿主页面底色。

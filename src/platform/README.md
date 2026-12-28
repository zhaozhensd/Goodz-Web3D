# platform

`platform` 负责浏览器和 WebGL 平台差异处理，不承载 Unity 视觉还原参数。

## 主要文件

- `webgl.ts`：同步 canvas back buffer、在 iOS Safari 上按需创建 native WebGL context、检查 Babylon drawing buffer 是否可绘制，并在 WebGL 无法输出时显示静态 fallback；默认回退图复用跨品类 `assets/shared/textures/bases/Tex_Badge_002.webp`。fallback 使用容器内局部节点，重复失败不累积，槽位释放或成功激活时移除。
- `webglContextLifecycle.ts`：只负责释放不再复用的 canvas WebGL context。embed viewer 在 Babylon runtime 销毁后调用它；站内共享 canvas 不使用强制 context loss。
- `imageLimits.ts`：统一校验浏览器图片和代码生成贴图的尺寸。PNG、JPEG、WebP 等交给浏览器解码，支持带查询参数及无扩展名的网络 URL。自动收集时跳过 `.rgba/.exr` 等非浏览器图片格式。默认图片和生成贴图限制最长边为 1024，3D 谷子主图为 2048。跨域图片通过 `loadSharedImageElement` 走匿名 CORS 和共享缓存，必要时绕过缓存，以 Blob URL 重试并在结束时释放。
- `babylonRgbdTextureGuard.ts` 识别包含 `data:` 前缀的 Babylon 内置 BRDF 查找表，保留 RGBD 编码并登记到引擎的贴图缓存中，以便上下文恢复时重建。
- `babylonShaderCompileGuard.ts` 禁用并行着色器编译，避免异步检查访问已释放的 WebGL 程序。启用 `restoreNativeContext` 时，恢复事件会在引擎重建着色器前再次应用保护。

## 约束

- iOS Safari native WebGL context 使用和 PC 渲染链路一致的关键属性：`antialias=false`、`stencil=true`、`preserveDrawingBuffer=true`，不指定 `low-power`。这里保留 native context 预创建是为了稳定 iOS drawing buffer，不要为了关 MSAA 删除这条平台路径。
- back buffer 按 canvas 的实际显示矩形和渲染倍率计算，而不是只看 `clientWidth`。默认渲染倍率来自 DPR 和平台上限；外部嵌入可以通过 ESM/iframe 的 `pixelRatio` 显式提高。外部嵌入方可能用 CSS transform 缩放弹窗，必须避免把低分辨率 canvas 再拉大造成模糊。
- 平台代码只处理浏览器、canvas、context、back buffer 和 fallback。阴影、反射、后处理、材质和 shader 逻辑应放在 `runtime/`、`rendering/` 或 `cardbag/`。
- 新增兼容逻辑时保留可诊断日志，避免重复探测和静默降级。

# 流麻

运行 `npm run dev`，在首页选择「流麻」，对比两个示例。

| 示例 | 站内地址 | 外观 |
| --- | --- | --- |
| 九尾 · 星砂 | `#/liquid_glitter/demo-liquid-glitter` | 无色油液，内置圆形和四角星 |
| 九尾 · 碧月 | `#/liquid_glitter/demo-liquid-moon` | 青蓝色油液，自定义五角星、月牙、心形和六边形 |

打开后，400 片亮片在夹层里翻转、下沉。等亮片堆在底部，先轻轻拨动方砖，再快速左右转动。轻拨只扰动表层，快转会卷起更多亮片。松手后，充分扬起的亮片约 8 秒沉定。

- 正面看，亮片应透过前景图的透明区域显示，不能盖住九尾狐。
- 转到侧面，透过玻璃能看到不同深度的亮片。转到背面，不透明卡图应挡住亮片。
- 示例复用仓库内的 `wts1-3` 和 `thbh1-56`，仅供本项目演示。透过前景看到的是背面印刷图的镜像。

## 自定义素材

打开 `/embed-demo.html?lang=zh&preset=liquid-glitter`，在预设的 `card` 中修改字段，点击「应用 JSON」。接入 SDK 时，将[完整示例](../../../README.zh-CN.md#流麻)作为 `cardDetail` 传给 `mountGoodzViewer`。跨域图片需要允许 CORS。

- `main_texture` 和 `main_texture_back` 分别为前后图，建议各 1200 × 1800 像素，最长边不超过 2048 像素。前图需要透明区域。
- `glitter_texture` 用透明底图，白色可完整保留亮片的变彩，其他颜色会为亮片着色。单个形状建议用正方形。图宽是图高的整数倍时，按正方形从左向右切分，例如[示例图集](../../../public/assets/demo/liquid-glitter/shapes.svg)为 1024 × 256 像素，共四格。每格四周留少量透明边。省略、加载失败或最长边超过 1024 像素时使用内置形状。
- `liquid_color` 接受 `#RRGGBB` 或 `#RRGGBBAA`。六位色的基准不透明度为 28%，八位色用最后两位指定不透明度。省略或格式无效时油液无色，仍保留表面高光。

## 渲染与运动

外壳使用竖款方砖 `cube-002.glb`。折射抓屏组按内侧贴纸、亮片、油液、外侧贴纸的顺序绘制，然后绘制玻璃侧壁。

`glitter.ts` 使用薄实例批量绘制亮片，按每片的朝向与视角计算金属反射和全息色。亮片贴图异步就绪后替换内置形状。`oil.ts` 用折射光在夹层内行进的距离估算油色浓淡，并在内壁附近画出弯月面高光。转动时油面随之波动，松手后波动逐渐衰减。

`simulation.ts` 从转盘相邻帧的偏航角和俯仰角计算转速，手拖、`setRotation()` 和自动回正都能带动亮片。底边分为 32 个区域，按落下顺序累积堆高，转动时先卷起表层。沉定后停止粒子计算和矩阵上传。用 `createGlitterSimulation` 的第二个参数 `settleSeconds` 调节沉降时间。

运行 `node --import tsx --test src/categories/liquid-glitter/glitter.test.mjs src/embed/cardDetailItem.test.mjs` 检查字段映射、油色、波动、亮片边界、扬起幅度、沉降时间和休眠唤醒。

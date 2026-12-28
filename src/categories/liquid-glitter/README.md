# 流麻

运行 `npm run dev`，打开[独立 SDK 示例](http://localhost:5173/liquid-glitter.html?lang=zh)试转（[源码](../../../liquid-glitter.html)），或在首页选择「流麻」，对比两款外观。

| 示例 | 站内地址 | 外观 |
| --- | --- | --- |
| 九尾 · 星砂 | `#/liquid_glitter/demo-liquid-glitter` | 无色油液，内置圆形和四角星 |
| 九尾 · 碧月 | `#/liquid_glitter/demo-liquid-moon` | 青蓝色油液，自定义五角星、月牙、心形和六边形 |

打开后，400 片亮片在夹层里翻转、下沉。等亮片堆在底部，先轻轻拨动方砖，再快速左右转动。轻拨只扰动表层，快转会卷起更多亮片。松手后，充分扬起的亮片约 8 秒沉定。

- 正面看，亮片应透过前景图的透明区域显示，不能盖住九尾狐。
- 转到侧面，透过玻璃能看到不同深度的亮片。转到背面，不透明卡图应挡住亮片。
- 示例复用仓库内的 `wts1-3` 和 `thbh1-56`，仅供本项目演示。透过前景看到的是背面印刷图的镜像。

## 自定义素材

在演练场选择[星砂](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-clear)或[碧月](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter)，修改 `card` 后点击「应用 JSON」。复制[独立网页示例](../../../README.zh-CN.md#流麻)接入 SDK，或参考[预载与切换](../../embed/README.md#流麻)。素材文件名使用英文，跨域图片需要允许 CORS。

- `main_texture` 和 `main_texture_back` 分别为前后图，建议各 1200 × 1800 像素，最长边不超过 2048 像素。前图需要透明区域。
- `glitter_texture` 用透明底图，白色可完整保留亮片的变彩，其他颜色会为亮片着色。单个形状建议用正方形。图宽是图高的整数倍时，按正方形从左向右切分，例如[示例图集](../../../public/assets/demo/liquid-glitter/shapes.svg)为 1024 × 256 像素，共四格。每格四周留少量透明边。省略、加载失败或最长边超过 1024 像素时使用内置形状。
- `liquid_color` 接受 `#RRGGBB` 或 `#RRGGBBAA`。六位色的基准不透明度为 28%，八位色用最后两位指定不透明度。省略或格式无效时油液无色，仍保留表面高光。
- `settle_seconds` 接受 1 到 60 之间的数字，默认 8。充分扬起后，距离底部较近的亮片会先落下，最后几片的落底时间接近设定值。

## 渲染与运动

外壳使用竖款方砖 `cube-002.glb`。折射抓屏组按内侧贴纸、亮片、油液、外侧贴纸的顺序绘制，然后绘制玻璃侧壁。

`glitter.ts` 使用薄实例批量绘制亮片，按每片的朝向与视角计算金属反射和全息色。亮片贴图异步就绪后替换内置形状。`oil.ts` 用折射光在夹层内行进的距离估算油色浓淡，并在内壁附近画出弯月面高光。转动时油面随之波动，松手后波动逐渐衰减。

`simulation.ts` 从转盘相邻帧的偏航角和俯仰角计算转速，手拖、`setRotation()` 和自动回正都能带动亮片。底边分为 32 个区域，按落下顺序累积堆高，转动时先卷起表层。沉定后停止粒子计算和矩阵上传。SDK 的 `settle_seconds` 通过 `item.settleSeconds` 传入 `createGlitterSimulation`。

## 移动端与 iPhone Safari

iOS 或主要输入为触摸的设备默认最多按 2 倍像素比绘制。SDK 显式传入的 `pixelRatio` 仍按引擎范围生效。移动端保留两盏灯、环境反射和全部 400 片亮片，跳过实时阴影和 HDR 预滤波。画层会略亮。亮片全部沉定后，渲染上限降到每秒 15 帧，拖动或重新扬起时解除限制。

Safari 预创建原生 WebGL 上下文后，流麻把同一画布交给 Babylon 监听上下文恢复。恢复时重新生成玻璃折射抓屏资源，重新上传立方体贴图和亮片矩阵，沉定的亮片无需再次拖动就能显示。

真机检查时，分别在竖屏和横屏打开两个示例。拖动后旋转屏幕，确认方砖仍完整可见。等亮片沉定，切到后台再返回，检查底部堆积、贴图、侧面反光和再次拖动。使用嵌入示例时，再切换预设并检查透明截图。

运行 `node --import tsx --test src/categories/liquid-glitter/glitter.test.mjs src/embed/cardDetailItem.test.mjs` 检查字段映射、油色、波动、亮片边界、扬起幅度、沉降时间、休眠唤醒和上下文恢复时的矩阵上传。

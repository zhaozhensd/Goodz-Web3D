# 流麻

运行 `npm run dev`，打开[独立 SDK 示例](http://localhost:5173/liquid-glitter.html?lang=zh)试转（[源码](../../../liquid-glitter.html)），或在首页选择「流麻」，对比四款外观。

| 示例 | 站内地址 | 外观 |
| --- | --- | --- |
| 樱花幻彩 | `#/liquid_glitter/sakura` | 圆角薄腔，六角珠光亮片在人物后方流动 |
| 雨幕流麻 | `#/liquid_glitter/rain` | 光栅圆盘、双油腔、水滴与涟漪底座 |
| 九尾 · 星砂 | `#/liquid_glitter/demo-liquid-glitter` | 无色油液，内置圆形和四角星 |
| 九尾 · 碧月 | `#/liquid_glitter/demo-liquid-moon` | 青蓝色油液，自定义五角星、月牙、心形和六边形 |

## 樱花幻彩与雨幕流麻

这两款的制作方式和演示图来自 `web3dview` 的 `src/categories/liuma` 与 `public/assets/liuma`。本项目将圆角几何和随机数函数放在本目录，两款都不需要外部模型。樱花默认油速为 1 倍。拖动查看前后画层，点击「倒置」让亮片从原位置落向另一端，再点一次翻回。点击「摇一摇」可打散堆积。

- [樱花幻彩](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter) 使用 `liquid_style: "sakura"`。用 2∶3 竖版透明人物 `portrait.webp` 和樱花背板 `sakura.webp`。背板也用于封边折射。默认 10500 片，可调 50–15000。倒置沿原路平滑翻转，`sakura.ts` 用 14 列、56 行估计堆高，近壁的亮片沉得慢。
- [雨幕流麻](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-rain) 使用 `liquid_style: "rain"`。用方形透明人物 `rain-portrait.webp` 和背板 `rain-garden.webp`，按圆盘裁切。前腔默认 50 片碎箔，后腔默认 7200 粒细闪。倒置立即旋转 180°，两层分别模拟接触与沉降。光栅透光区和水痕位置按人物构图设置，更换插画时需检查 `rain/optics.ts` 和 `rain/water.ts`。
- 在 SDK 中调用 `viewer.invertLiquidGlitter()` 或 `viewer.shakeLiquidGlitter()`。四个滑条对应油速、数量、大小和扬起力度，倒置引起的重力沉降与扬起力度无关。新款的亮片和光学效果由各自的着色器生成，`glitter_texture`、`liquid_color` 和 `settle_seconds` 仅用于方砖。

### 雨幕双油腔

独立示例和演练场都可选择前腔或后腔，再用四个滑条实时调节。倒置和摇动仍作用于整盘。两个油腔可独立设置以下参数，数量设为 0 只隐藏该腔亮片。

| `card` 字段 | 亮片 | 数量 `count`（整数） |
| --- | --- | --- |
| `rain_front` | 前腔碎箔 | 0–256，默认 50 |
| `rain_rear` | 后腔细闪 | 0–10000，默认 7200 |

两个油腔分别按实际时间模拟。油速优先使用各腔有效的 `speed`，其次使用显式传入且有效的 `liquid_speed`，最后使用前腔 0.5、后腔 1.2 的默认值。前后腔的亮片大小 `size` 均默认为 1，扬起力度 `lift` 均默认为 0.2。油液流动采用交互近似，未经实测黏度标定。

- 调高油速 `speed`（0.25–2）可让油液更易流动，亮片沉得更快，松手后余流更久。调低时阻力增大，亮片更快跟随油流，余流更快消退。
- 扬起力度 `lift`（0–2）控制转动或摇晃时带动油液的强度。设为 0 后，重力和已有余流仍会带动亮片。
- 大小 `size`（0.5–2）影响单片阻力和沉降。增加 `count` 会提高亮片浓度，更多接触会阻碍流动、改变堆形。

未指定的单项沿用顶层参数，顶层 `glitter_count`（50–10000）按 50∶7200 分配。调用 `viewer.setRainChamber("rear", { size: 1.2 })` 只放大后腔细闪。`setLiquidSpeed` 和 `setGlitterOptions` 同时修改两腔。详见 [SDK 示例](../../embed/README.md#雨幕双油腔)。

## 九尾方砖

省略 `liquid_style` 时沿用方砖。默认有 400 片亮片在夹层里翻转、下沉。等亮片堆在底部，先轻轻拨动方砖，再快速左右转动。轻拨只扰动表层，快转会卷起更多亮片。

两款九尾方砖演示的初始油速均为 0.5×，松手后充分扬起的亮片约 16 秒沉定。将油速调到 1×，再快速转动方砖，亮片约 8 秒沉定。

- 正面看，亮片应透过前景图的透明区域显示，不能盖住九尾狐。
- 转到侧面，透过玻璃能看到不同深度的亮片。转到背面，不透明卡图应挡住亮片。
- 示例复用仓库内的 `wts1-3` 和 `thbh1-56`，仅供本项目演示。透过前景看到的是背面印刷图的镜像。

## 自定义素材

在演练场选择[星砂](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-clear)或[碧月](http://localhost:5173/embed-demo.html?lang=zh&preset=liquid-glitter-moon)，修改 `card` 后点击「应用 JSON」。复制[独立网页示例](../../../README.zh-CN.md#流麻)接入 SDK，或参考[预载与切换](../../embed/README.md#流麻)。素材文件名使用英文，跨域图片需要允许 CORS。

- `main_texture` 和 `main_texture_back` 分别为前后图，建议各 1200 × 1800 像素，最长边不超过 2048 像素。前图需要透明区域。
以下材质和数量范围适用于方砖。樱花与雨幕的图片比例和数量范围见上表对应的款式说明。

- `glitter_texture` 用透明底图，白色可完整保留亮片的变彩，其他颜色会为亮片着色。单个形状建议用正方形。图宽是图高的整数倍时，按正方形从左向右切分，例如[示例图集](../../../public/assets/demo/liquid-glitter/shapes.svg)为 1024 × 256 像素，共四格。每格四周留少量透明边。省略、加载失败或最长边超过 1024 像素时使用内置形状。
- `glitter_count` 为亮片数量（50 到 1000 的整数），`glitter_size` 为大小倍率（0.5 到 2），`glitter_lift` 为扬起力度倍率（0 到 2）。单片大小受夹层厚度限制，避免翻转时穿出画层。力度为 0 时，转动不再扬起亮片。省略或无效的字段分别使用默认值 400、1、1。
- `liquid_color` 接受 `#RRGGBB` 或 `#RRGGBBAA`。六位色的基准不透明度为 28%，八位色用最后两位指定不透明度。省略或格式无效时油液无色，仍保留表面高光。
- `liquid_speed` 设置油速倍率，接受 0.25 到 2 之间的数字。省略、非数字或越界时使用 1。调用 `viewer.setLiquidSpeed(0.5)` 可实时调节当前流麻的油速，无需重建场景。
- `settle_seconds` 设置 1× 油速下的基准沉降秒数，接受 1 到 60 之间的数字，省略或无效时使用 8。充分扬起后，距离底部较近的亮片会先落下，最后几片约在 `settle_seconds / liquid_speed` 秒后落底。

调用 `viewer.setGlitterOptions({ count: 600, size: 1.2, lift: 0.8 })` 时可以只传要修改的字段。数量和大小立即生效，扬起力度影响随后的转动。

## 方砖渲染与运动

外壳使用竖款方砖 `cube-002.glb`。折射抓屏组按内侧贴纸、亮片、油液、外侧贴纸的顺序绘制，然后绘制玻璃侧壁。

`glitter.ts` 使用薄实例批量绘制亮片，按每片的朝向与视角计算金属反射和全息色。亮片贴图异步就绪后替换内置形状。`oil.ts` 用折射光在夹层内行进的距离估算油色浓淡，并在内壁附近画出弯月面高光。转动时油面随之波动，松手后波动逐渐衰减。

`simulation.ts` 从转盘相邻帧的偏航角和俯仰角计算转速，手拖、`setRotation()` 和自动回正都能带动亮片。底边分为 32 个区域，按落下顺序累积堆高，转动时先卷起表层。沉定后停止粒子计算和矩阵上传。SDK 的 `settle_seconds` 通过 `item.settleSeconds` 传入 `createGlitterSimulation`。

## 移动端与 iPhone Safari

iOS 或主要输入为触摸的设备默认最多按 2 倍像素比绘制。SDK 显式传入的 `pixelRatio` 仍按引擎范围生效。方砖在移动端保留两盏灯、环境反射和设定的亮片数量，跳过实时阴影和 HDR 预滤波。画层会略亮。亮片全部沉定后，渲染上限降到每秒 15 帧，拖动或重新扬起时解除限制。

Safari 预创建原生 WebGL 上下文后，流麻把同一画布交给 Babylon 监听上下文恢复。樱花和雨幕重新上传各自的粒子和尺寸数据。方砖恢复时重新生成玻璃折射抓屏资源，重新上传立方体贴图和亮片矩阵，沉定的亮片无需再次拖动就能显示。

真机检查时，分别在竖屏和横屏切换四款。拖动后旋转屏幕，确认画面仍完整可见。等亮片沉定，切到后台再返回，检查底部堆积、贴图、侧面反光和再次拖动。使用嵌入示例时，再切换预设并检查透明截图。

运行 `node --import tsx --test "src/categories/liquid-glitter/**/*.test.mjs" src/embed/cardDetailItem.test.mjs` 检查字段映射、油色、波动、亮片边界、扬起幅度、沉降时间、休眠唤醒和上下文恢复时的矩阵上传。

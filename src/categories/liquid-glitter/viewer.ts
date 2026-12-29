import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RawCubeTexture } from "@babylonjs/core/Materials/Textures/rawCubeTexture";
import { getUnityRenderDevicePixelRatio, UNITY_SHADOWS, USE_IOS_WEBKIT_SAFE_MODE } from "../../config/unityScene";
import { collectImageSourceLimits, ITEM_MAIN_IMAGE_MAX_EDGE, loadSharedImageElement } from "../../platform/imageLimits";
import { UNITY_PRE_REFLECTION_PROBE_002_002 } from "../../rendering/reflectionProbe";
import { createCardBagViewer } from "../../runtime/cardBagViewer";
import { createAcrylicFamilyDummyCardBagMaterials } from "../acrylic/material/cardBagDummy";
import type { BlockAssets } from "../acrylic-block/catalog";
import { bindBlockGlass } from "../acrylic-block/material";
import { BLOCK_GLASS } from "../acrylic-block/presets";
import { BLOCK_LIGHTS, blockScene } from "../acrylic-block/scene";
import type { CategoryViewerOptions } from "../types";
import { GLITTER_BLOCK_ID, type LiquidGlitterItem } from "./catalog";
import { resolveLiquidSpeed } from "./settings";
import { addGlitter } from "./glitter";
import { addOil } from "./oil";

export async function createLiquidGlitterViewer(
  canvas: HTMLCanvasElement,
  item: LiquidGlitterItem,
  assets: BlockAssets,
  options: CategoryViewerOptions = {}
) {
  if (item.liquidStyle) {
    const { createLiumaViewer } = await import("./liuma");
    return createLiumaViewer(canvas, item, options);
  }
  const scene = blockScene(GLITTER_BLOCK_ID);
  const objectRootName = "glitter-rotater";
  const mobile = USE_IOS_WEBKIT_SAFE_MODE || window.matchMedia("(pointer: coarse)").matches;
  const renderDevicePixelRatio = options.renderDevicePixelRatio
    ?? (mobile ? Math.min(2, getUnityRenderDevicePixelRatio()) : undefined);
  scene.camera.fovDegrees = 17;
  scene.camera.rotationDegrees.x = 10.5;
  scene.autoRotate.initialYawDegrees = -20;
  let liquidSpeed = resolveLiquidSpeed(item.liquidSpeed);
  let setGlitterOptions: ReturnType<typeof addGlitter>["setGlitterOptions"] | undefined;
  const runtime = await createCardBagViewer({
    ...options,
    renderDevicePixelRatio,
    restoreNativeContext: mobile,
    canvas,
    item,
    modelUrl: item.modelUrl,
    debugPrefix: "liquid-glitter.",
    cameraName: "GlitterCamera",
    stageRootName: "glitter-stage",
    objectRootName,
    visualRootName: "glitter-visual",
    assetRootName: "glitter-asset",
    centerImportedAsset: false,
    scene,
    reflectionProbe: {
      textureUrl: assets.textures.reflectionProbeUrl,
      disableHdrPrefilter: mobile,
      definition: UNITY_PRE_REFLECTION_PROBE_002_002
    },
    lights: {
      directional: [
        { id: "key", name: "glitter-key", config: BLOCK_LIGHTS.directionalKey },
        { id: "violet", name: "glitter-violet", config: BLOCK_LIGHTS.directionalViolet }
      ],
      material: { directionalKeyId: "key", directionalVioletId: "violet" },
      shadow: {
        enabled: !mobile,
        keyLightId: "key",
        violetLightId: "violet",
        keySettings: { ...UNITY_SHADOWS.mainDirectional, unityStrength: 0.4, strength: 0.4 },
        violetSettings: { ...UNITY_SHADOWS.additionalDirectional, strength: 1 },
        transparentCasters: true,
        shouldCastMesh: (mesh) => mesh.getTotalVertices() > 0
      }
    },
    postProcessing: { bloomAlphaMask: false },
    imageTextureLimits: [
      ...collectImageSourceLimits([item.frontTextureUrl, item.backTextureUrl], ITEM_MAIN_IMAGE_MAX_EDGE),
      ...collectImageSourceLimits(assets)
    ],
    materials: createAcrylicFamilyDummyCardBagMaterials(assets),
    async afterTuneMeshes(context) {
      const wall = context.meshes.find((mesh) => mesh.name.endsWith("_Circle"));
      const front = context.meshes.find((mesh) => mesh.name.endsWith("_Face"));
      const back = context.meshes.find((mesh) => mesh.name.endsWith("_Back"));
      if (!wall || !front || !back) throw new Error("流麻模型缺少侧壁或画层");
      const root = context.scene.getTransformNodeByName(objectRootName);
      if (!root) throw new Error("流麻场景缺少转盘节点");

      // 前景图等比居中，在复制内侧贴纸前调整尺寸。
      const image = await loadSharedImageElement(item.frontTextureUrl);
      const halfSize = wall.getBoundingInfo().boundingBox.extendSize;
      const ratio = (image.naturalWidth * halfSize.y) / (image.naturalHeight * halfSize.x);
      front.scaling.x *= Math.min(1, ratio);
      front.scaling.y *= Math.min(1, 1 / ratio);

      const glass = bindBlockGlass(context, assets, { ...item, id: GLITTER_BLOCK_ID });
      if (mobile) {
        // Babylon 9.6 的原生立方体贴图没有自动进入上下文恢复队列。
        const cache = context.engine.getLoadedTexturesCache();
        for (const texture of context.scene.textures) {
          if (!(texture instanceof RawCubeTexture)) continue;
          const cube = texture.getInternalTexture();
          if (cube && !cache.includes(cube)) cache.push(cube);
        }
      }
      // 只降低流麻侧壁的金属度，避免斜看时整条玻璃边过曝，盖住油液和亮片。
      for (const { materialName } of BLOCK_GLASS) {
        const edge = context.scene.getMaterialByName(materialName);
        if (edge instanceof ShaderMaterial) edge.setFloat("specularPower", 0.02);
      }
      const linearOutput = context.postProcessing.linearOutputActive;
      const particles = addGlitter(wall, linearOutput, context.reflectionProbe, item);
      const { glitter, update: updateGlitter } = particles;
      setGlitterOptions = particles.setGlitterOptions;
      // 内侧贴纸保留原队列，外侧贴纸最后画，转到背面时由剔除方向切换。
      glitter.alphaIndex = front.alphaIndex + 1;
      const oil = addOil(wall, glitter.alphaIndex + 1, linearOutput, item.liquidColor);
      front.alphaIndex = back.alphaIndex = glitter.alphaIndex + 2;
      // 沉定时限帧，拖动时立即解除，亮片运动仍由转盘角度驱动。
      if (mobile) {
        const wake = () => { context.engine.maxFPS = undefined; };
        canvas.addEventListener("pointermove", wake, { passive: true });
        context.scene.onDisposeObservable.add(() => canvas.removeEventListener("pointermove", wake));
      }
      return {
        update(elapsed, cameraPosition) {
          glass.update(elapsed, cameraPosition);
          const { ripple, settled } = updateGlitter(elapsed, root.rotation.y, root.rotation.x, liquidSpeed);
          if (mobile) context.engine.maxFPS = settled ? 15 : undefined;
          oil.setFloat("ripple", ripple);
        }
      };
    }
  });
  runtime.setLiquidSpeed = (speed) => { liquidSpeed = resolveLiquidSpeed(speed); };
  runtime.setGlitterOptions = setGlitterOptions;
  return runtime;
}

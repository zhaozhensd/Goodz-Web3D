import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { UNITY_SHADOWS } from "../../config/unityScene";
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
import { addGlitter } from "./glitter";
import { addOil } from "./oil";

export function createLiquidGlitterViewer(
  canvas: HTMLCanvasElement,
  item: LiquidGlitterItem,
  assets: BlockAssets,
  options: CategoryViewerOptions = {}
) {
  const scene = blockScene(GLITTER_BLOCK_ID);
  const objectRootName = "glitter-rotater";
  scene.camera.fovDegrees = 17;
  scene.camera.rotationDegrees.x = 10.5;
  scene.autoRotate.initialYawDegrees = -20;
  return createCardBagViewer({
    ...options,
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
      definition: UNITY_PRE_REFLECTION_PROBE_002_002
    },
    lights: {
      directional: [
        { id: "key", name: "glitter-key", config: BLOCK_LIGHTS.directionalKey },
        { id: "violet", name: "glitter-violet", config: BLOCK_LIGHTS.directionalViolet }
      ],
      material: { directionalKeyId: "key", directionalVioletId: "violet" },
      shadow: {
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
      // 只降低流麻侧壁的金属度，避免斜看时整条玻璃边过曝，盖住油液和亮片。
      for (const { materialName } of BLOCK_GLASS) {
        const edge = context.scene.getMaterialByName(materialName);
        if (edge instanceof ShaderMaterial) edge.setFloat("specularPower", 0.02);
      }
      const linearOutput = context.postProcessing.linearOutputActive;
      const { glitter, update: updateGlitter } = addGlitter(wall, linearOutput, context.reflectionProbe, item.glitterTextureUrl);
      // 内侧贴纸保留原队列，外侧贴纸最后画，转到背面时由剔除方向切换。
      glitter.alphaIndex = front.alphaIndex + 1;
      const oil = addOil(wall, glitter.alphaIndex + 1, linearOutput, item.liquidColor);
      front.alphaIndex = back.alphaIndex = glitter.alphaIndex + 2;
      return {
        update(elapsed, cameraPosition) {
          glass.update(elapsed, cameraPosition);
          const agitation = updateGlitter(elapsed, root.rotation.y, root.rotation.x);
          oil.setFloat("ripple", agitation * Math.sin(elapsed * 9));
        }
      };
    }
  });
}

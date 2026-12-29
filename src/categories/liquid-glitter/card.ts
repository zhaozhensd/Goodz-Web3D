import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { ITEM_MAIN_IMAGE_MAX_EDGE, loadImageElementWithLimit } from "../../platform/imageLimits";
import { createRoundedBoxData } from "./roundedBox";
import type { LiquidGlitterItem } from "./catalog";
import { glitterShader, printShader, shellShader } from "./shaders";
import { GlitterSimulation } from "./sakura";

export async function loadPrint(scene: Scene, url: string) {
  const image = await loadImageElementWithLimit({ url, maxEdge: ITEM_MAIN_IMAGE_MAX_EDGE });
  if (scene.isDisposed) throw new Error("流麻场景已释放");
  return new Promise<Texture>((resolve, reject) => {
    const texture = new Texture(url, scene, {
      buffer: image, invertY: true, gammaSpace: false,
      onError: message => reject(new Error(message || `流麻贴图加载失败 ${url}`))
    });
    texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
    if (texture.isReady()) resolve(texture);
    else texture.onLoadObservable.addOnce(resolve);
  });
}

export async function createLiumaCard(scene: Scene, item: LiquidGlitterItem) {
  const simulation = new GlitterSimulation();
  const { state, seeds } = simulation;
  const [back, front] = await Promise.all([
    loadPrint(scene, item.backTextureUrl),
    loadPrint(scene, item.frontTextureUrl)
  ]);
  const root = new TransformNode("liuma", scene);
  for (const [name, texture, z] of [["sakura", back, 0.076], ["portrait", front, -0.076]] as const) {
    const size = texture === back ? { width: 2.06, height: 3.06 } : { width: 2, height: 3 };
    const layer = CreatePlane(name, size, scene);
    const mat = new ShaderMaterial(name, scene, printShader, {
      attributes: ["position", "uv"], uniforms: ["worldViewProjection"], samplers: ["printTex"],
      needAlphaBlending: texture === front
    });
    mat.setTexture("printTex", texture);
    mat.backFaceCulling = false;
    layer.material = mat;
    layer.parent = root;
    layer.position.z = z;
    // 背板写入深度，转到背面时遮挡流沙。正面镂空印刷在所有亮片之后混合。
    layer.alphaIndex = 2;
  }

  const flakes = CreatePlane("glitter", { size: 2 }, scene);
  flakes.parent = root;
  flakes.alphaIndex = 1;
  const glitter = new ShaderMaterial("glitter", scene, glitterShader, {
    attributes: ["position", "particle", "seed"],
    uniforms: ["worldView", "projection", "lightShift"],
    needAlphaBlending: true
  });
  // 用同一光带的轻微偏移模拟实拍手持晃动，沉积后的亮片本身保持静止。
  let lightTime = 0;
  scene.onBeforeRenderObservable.add(() => {
    lightTime += Math.min(scene.getEngine().getDeltaTime() * 0.001, 0.2);
    glitter.setFloat("lightShift", 0.019 * Math.sin(1.34 * lightTime) + 0.006 * Math.sin(4.12 * lightTime));
  });
  glitter.backFaceCulling = false;
  flakes.material = glitter;
  flakes.alwaysSelectAsActiveMesh = true;
  flakes.thinInstanceSetBuffer("particle", state, 4, false);
  flakes.thinInstanceSetBuffer("seed", seeds, 4, false);
  flakes.forcedInstanceCount = simulation.count;

  const shell = new Mesh("acrylic", scene);
  const data = createRoundedBoxData(2.09, 3.09, 0.196, 10, 0.058);
  const geometry = new VertexData();
  geometry.positions = data.positions;
  geometry.normals = data.normals;
  geometry.indices = data.indices;
  geometry.applyToMesh(shell);
  const glass = new ShaderMaterial("acrylic", scene, shellShader, {
    attributes: ["position", "normal"], uniforms: ["worldView", "projection"],
    samplers: ["printTex"], needAlphaBlending: true
  });
  glass.backFaceCulling = false;
  glass.setTexture("printTex", back);
  shell.material = glass;
  shell.parent = root;
  shell.alphaIndex = 3;
  return { root, layers: [{ simulation, flakes }] };
}

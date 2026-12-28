import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex";
import { loadImageElementWithLimit } from "../../platform/imageLimits";
import type { UnityReflectionProbeRuntime } from "../../rendering/reflectionProbe";
import { ACRYLIC_GRAB_RENDERING_GROUP } from "../acrylic/layers/layers";
import { ACRYLIC_COLOR_FRAGMENT_COMMON } from "../acrylic/shaders/colorCommon";
import { BLOCK_LIGHTS } from "../acrylic-block/scene";
import type { LiquidGlitterItem } from "./catalog";
import type { GlitterOptions } from "./settings";
import { createGlitterSimulation } from "./simulation";

const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec4 flake;
attribute float variant;
uniform vec3 cameraPosition;
uniform vec3 keyDirection;
uniform vec3 fillDirection;
uniform mat4 viewProjection;
varying vec2 vPoint;
varying vec3 vFoil;
varying vec3 vReflection;
varying vec3 vDetail;
#include<instancesDeclaration>
void main() {
  #include<instancesVertex>
  gl_Position = viewProjection * finalWorld * vec4(position, 1.0);
  vPoint = position.xy * 2.0;
  vec3 eye = normalize(cameraPosition - finalWorld[3].xyz);
  vec3 n = normalize(finalWorld[2].xyz);
  vec3 groove = normalize(finalWorld[0].xyz);
  vReflection = reflect(-eye, n);
  float grazing = pow(1.0 - min(abs(dot(n, eye)), 1.0), 4.0);
  float key = abs(dot(n, normalize(eye - keyDirection)));
  float fill = abs(dot(n, normalize(eye - fillDirection)));
  float glint = 7.0 * pow(key, 88.0) + 4.0 * pow(fill, 58.0);
  float phase = variant + 1.65 * dot(groove, eye - keyDirection);
  vec3 spectrum = 0.5 + 0.5 * cos(6.2831853 * (phase + vec3(0.0, 0.333, 0.667)));
  vec3 metal = mix(flake.rgb, vec3(1.0), 0.65 * grazing);
  vFoil = mix(metal, spectrum, 0.38 + 0.32 * pow(fill, 5.0));
  vDetail = vec3(flake.a, variant, glint);
}`;

const fragmentSource = `
precision highp float;
varying vec2 vPoint;
varying vec3 vFoil;
varying vec3 vReflection;
varying vec3 vDetail;
uniform float outputLinear;
#ifdef GLITTER_PROBE
uniform highp samplerCube environmentTex;
uniform float reflectionScale;
#endif
#ifdef GLITTER_ATLAS
uniform sampler2D atlas;
uniform float columns;
#endif
${ACRYLIC_COLOR_FRAGMENT_COMMON}
void main() {
  vec2 p = abs(vPoint);
  vec3 base = vFoil;
#ifdef GLITTER_ATLAS
  vec2 uv = vec2(vPoint.x, -vPoint.y) * 0.5 + 0.5;
  uv.x = (uv.x + floor(vDetail.y * columns)) / columns;
  vec4 texel = texture2D(atlas, uv);
  float alpha = texel.a;
  base *= srgbToLinear(texel.rgb);
#else
  float star = pow(p.x, 0.58) + pow(p.y, 0.58);
  float edge = mix(length(p), star, vDetail.x);
  float alpha = 1.0 - smoothstep(0.82, 1.0, edge);
#endif
  if (alpha < 0.04) discard;
  vec3 light = vec3(0.65);
#ifdef GLITTER_PROBE
  light += min(textureCube(environmentTex, vReflection).rgb * reflectionScale, vec3(3.0));
#endif
  float facet = 1.0 - 0.42 * vPoint.y + 0.22 * (p.x - p.y);
  vec3 color = base * light * facet + (base + 0.38) * vDetail.z;
  gl_FragColor = vec4(mix(linearToSrgb(color), color, outputLinear), alpha);
}`;

async function loadAtlas(material: ShaderMaterial, url: string) {
  const scene = material.getScene();
  try {
    const image = await loadImageElementWithLimit({ url, label: "亮片图集" });
    if (scene.isDisposed || !image.naturalWidth || !image.naturalHeight) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    const texture = new Texture("data:glitter-atlas", scene, {
      buffer: image, invertY: false, gammaSpace: false, deleteBuffer: true
    });
    texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
    texture.anisotropicFilteringLevel = 4;
    // 贴图就绪后才替换内置形状，慢请求和加载失败不影响整枚流麻。
    const apply = () => {
      if (scene.isDisposed) return;
      material.setTexture("atlas", texture);
      material.setFloat("columns", Number.isInteger(ratio) ? ratio : 1);
      material.setDefine("GLITTER_ATLAS", true);
    };
    if (texture.isReady()) apply();
    else texture.onLoadObservable.addOnce(apply);
  } catch {
    if (!scene.isDisposed) console.warn("亮片贴图不可用，已保留内置形状");
  }
}

export function addGlitter(
  wall: AbstractMesh,
  linearOutput: boolean,
  probe: UnityReflectionProbeRuntime,
  item: LiquidGlitterItem
) {
  const scene = wall.getScene();
  const glitter = CreatePlane("liquid-glitter", { size: 1 }, scene);
  glitter.parent = wall.parent;
  glitter.isPickable = false;
  glitter.renderingGroupId = ACRYLIC_GRAB_RENDERING_GROUP;
  const material = new ShaderMaterial("glitter-foil", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "flake", "variant"],
    uniforms: ["world", "viewProjection", "cameraPosition"],
    needAlphaBlending: true
  });
  material.backFaceCulling = false;
  material.forceDepthWrite = true;
  material.setFloat("outputLinear", Number(linearOutput));
  material.setVector3("keyDirection", BLOCK_LIGHTS.directionalKey.direction);
  material.setVector3("fillDirection", BLOCK_LIGHTS.directionalViolet.direction);
  if (probe.texture) {
    material.setDefine("GLITTER_PROBE", true);
    material.setTexture("environmentTex", probe.texture);
    material.setFloat("reflectionScale", probe.specularScale);
  }
  if (item.glitterTextureUrl) void loadAtlas(material, item.glitterTextureUrl);
  glitter.material = material;

  const box = wall.getBoundingInfo().boundingBox;
  const simulation = createGlitterSimulation(box.extendSize, item.settleSeconds, item.glitterOptions);
  glitter.doNotSyncBoundingInfo = true;
  glitter.thinInstanceSetBuffer("matrix", simulation.matrices, 16, false);
  glitter.thinInstanceSetBuffer("flake", simulation.colors, 4);
  const variants = Float32Array.from({ length: glitter.thinInstanceCount }, (_, i) => (i * 0.618034) % 1);
  glitter.thinInstanceSetBuffer("variant", variants, 1);
  glitter.thinInstanceCount = simulation.count;
  glitter.doNotSyncBoundingInfo = false;
  // 沉定后不再上传矩阵，上下文恢复时需要补传一次。
  const restored = scene.getEngine().onContextRestoredObservable;
  const observer = restored.add(() => glitter.thinInstanceBufferUpdated("matrix"));
  glitter.onDisposeObservable.add(() => restored.remove(observer));
  // 所有运动都在壳内，不必逐帧重算薄实例包围盒。
  glitter.getBoundingInfo().centerOn(box.center, box.extendSize);
  return {
    glitter,
    setGlitterOptions(options: GlitterOptions) {
      if (!simulation.setOptions(options)) return;
      glitter.thinInstanceCount = simulation.count;
      glitter.thinInstanceBufferUpdated("matrix");
    },
    update(elapsed: number, yaw: number, pitch: number, speed = 1) {
      if (simulation.update(elapsed, yaw, pitch, speed)) glitter.thinInstanceBufferUpdated("matrix");
      return simulation;
    }
  };
}

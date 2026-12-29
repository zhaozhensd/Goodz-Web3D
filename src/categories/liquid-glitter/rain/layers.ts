import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { samplePrint } from "../shaders";
import { RAIN_FACE_Z } from "./chamber";
import { RainSuspension } from "./simulation";
import { foilShader, localView } from "./foil";

const artwork = {
  vertexSource: `
precision highp float;
attribute vec3 position;
uniform mat4 worldView;
uniform float depth;
varying vec2 vUV;
${localView}
void main() {
  vUV = 0.5 + position.xy * 0.5 - viewOffset() * depth;
  gl_Position = vec4(position.xy, 0., 1.);
}`,
  fragmentSource: `${samplePrint}
varying vec2 vUV;
void main() {
#ifdef PORTRAIT
  // 伞面延伸至盘沿，只在衣摆处留出后层细闪的空间。
  vec4 art = readPrint(vUV);
  art.a *= 1. - smoothstep(.39, .475, length(vUV - .5)) * (1. - smoothstep(.42, .65, vUV.y));
  gl_FragColor = art;
#else
  gl_FragColor = vec4(readPrint(vUV).rgb * vec3(.51, .63, .68), 1.);
#endif
}`
};

/** 主相机直接绘制油腔，正面光栅额外抓取同一批实例在折射方向上的投影。 */
export function createRainLayers(scene: Scene, disc: TransformNode, garden: Texture, portrait: Texture) {
  const caps = scene.getEngine().getCaps();
  const target = new RenderTargetTexture("rain-print", 1024, scene, {
    type: caps.textureHalfFloatRender && caps.textureHalfFloatLinearFiltering
      ? Constants.TEXTURETYPE_HALF_FLOAT : Constants.TEXTURETYPE_UNSIGNED_BYTE,
    generateDepthBuffer: false, generateMipMaps: false, gammaSpace: false,
    samplingMode: Texture.BILINEAR_SAMPLINGMODE
  });
  target.wrapU = target.wrapV = Texture.CLAMP_ADDRESSMODE;
  target.useCameraPostProcesses = false;
  scene.customRenderTargets.push(target);

  function plane(name: string, order: number, mat: ShaderMaterial) {
    const layer = CreatePlane(name, { size: 2 }, scene);
    layer.parent = disc;
    layer.alphaIndex = order;
    layer.alwaysSelectAsActiveMesh = true;
    layer.material = mat;
    return layer;
  }
  function print(name: string, texture: Texture, order: number, depth: number) {
    const mat = new ShaderMaterial(name, scene, artwork, {
      attributes: ["position"], uniforms: ["worldView", "depth"], samplers: ["printTex"],
      defines: order ? ["#define PORTRAIT"] : [], needAlphaBlending: order !== 0
    });
    mat.backFaceCulling = false;
    mat.setTexture("printTex", texture).setFloat("depth", depth);
    const layer = plane(name, order, mat);
    layer.layerMask = 0;
    return layer;
  }
  function chamber(front: boolean) {
    const simulation = new RainSuspension(front);
    const name = front ? "rain-shards" : "rain-dust";
    function material(refraction: boolean) {
      const defines = front ? ["#define SHARD"] : [];
      if (refraction) defines.push("#define REFRACTION");
      const mat = new ShaderMaterial(refraction ? name + "-refracted" : name, scene, foilShader, {
        attributes: ["position", "particle", "seed"], uniforms: ["worldView", "projection", "centerZ", "lightShift"],
        defines, needAlphaBlending: true
      });
      mat.backFaceCulling = false;
      return mat.setFloat("centerZ", simulation.chamber.centerZ);
    }
    const direct = material(false), refracted = material(true);
    const flakes = plane(name, front ? -1 : -3, direct);
    target.setMaterialForRendering(flakes, refracted);
    flakes.thinInstanceSetBuffer("particle", simulation.state, 4, false);
    flakes.thinInstanceSetBuffer("seed", simulation.seeds, 4, false);
    flakes.forcedInstanceCount = simulation.count;
    return { simulation, flakes, materials: [direct, refracted] };
  }

  const rear = chamber(false), front = chamber(true);
  target.renderList = [print("garden", garden, 0, RAIN_FACE_Z), rear.flakes,
    print("portrait", portrait, -2, RAIN_FACE_Z * .5), front.flakes];
  return { target, layers: [rear, front] };
}

import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex";
import { ACRYLIC_GRAB_RENDERING_GROUP } from "../acrylic/layers/layers";
import { ACRYLIC_COLOR_FRAGMENT_COMMON } from "../acrylic/shaders/colorCommon";

const COUNT = 400;
const PALETTE = [[1, 0.58, 0.12], [1, 0.89, 0.55], [0.46, 0.94, 1], [1, 0.4, 0.32]];

export function createGlitterBuffers(halfSize: Vector3) {
  const matrices = new Float32Array(COUNT * 16);
  const colors = new Float32Array(COUNT * 4);
  // 固定初始分布，切换视角或重新加载时可以逐片对照遮挡。
  let seed = 42;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  for (let i = 0; i < COUNT; i++) {
    const star = random() < 0.22;
    const size = star ? 0.036 + 0.035 * random() : 0.009 + 0.02 * random();
    const radius = size * Math.SQRT1_2;
    const position = new Vector3(
      (random() * 2 - 1) * (halfSize.x - radius),
      (2 * random() ** 1.5 - 1) * (halfSize.y - radius),
      (random() * 2 - 1) * (halfSize.z - radius)
    );
    const tilt = Quaternion.RotationYawPitchRoll(random() * 2 - 1, random() * 2 - 1, random() * Math.PI);
    Matrix.Compose(new Vector3(size, size, size), tilt, position).copyToArray(matrices, i * 16);
    colors.set(PALETTE[Math.floor(random() * PALETTE.length)], i * 4);
    colors[i * 4 + 3] = Number(star);
  }
  return { matrices, colors };
}

const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec4 flake;
uniform mat4 viewProjection;
varying vec2 vPoint;
varying vec4 vFlake;
#include<instancesDeclaration>
void main() {
  #include<instancesVertex>
  gl_Position = viewProjection * finalWorld * vec4(position, 1.0);
  vPoint = position.xy * 2.0;
  vec3 normal = normalize(finalWorld[2].xyz);
  float sheen = abs(dot(normal, normalize(vec3(0.22, 0.38, 1.0))));
  vFlake = vec4(flake.rgb * (0.65 + 3.5 * pow(sheen, 12.0)), flake.a);
}`;

const fragmentSource = `
precision highp float;
varying vec2 vPoint;
varying vec4 vFlake;
uniform float outputLinear;
${ACRYLIC_COLOR_FRAGMENT_COMMON}
void main() {
  vec2 p = abs(vPoint);
  float star = pow(p.x, 0.58) + pow(p.y, 0.58);
  float edge = mix(length(p), star, vFlake.a);
  if (edge > 1.0) discard;
  vec3 color = vFlake.rgb * (1.2 - 0.45 * vPoint.y);
  gl_FragColor = vec4(mix(linearToSrgb(color), color, outputLinear), 1.0 - smoothstep(0.82, 1.0, edge));
}`;

export function addGlitter(wall: AbstractMesh, linearOutput: boolean) {
  const scene = wall.getScene();
  const glitter = CreatePlane("liquid-glitter", { size: 1 }, scene);
  glitter.parent = wall.parent;
  glitter.isPickable = false;
  glitter.renderingGroupId = ACRYLIC_GRAB_RENDERING_GROUP;
  const material = new ShaderMaterial("glitter-foil", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "flake"],
    uniforms: ["world", "viewProjection", "outputLinear"],
    needAlphaBlending: true
  });
  material.backFaceCulling = false;
  material.forceDepthWrite = true;
  material.setFloat("outputLinear", Number(linearOutput));
  glitter.material = material;

  const { matrices, colors } = createGlitterBuffers(wall.getBoundingInfo().boundingBox.extendSize);
  glitter.thinInstanceSetBuffer("matrix", matrices, 16);
  glitter.thinInstanceSetBuffer("flake", colors, 4);
  return glitter;
}

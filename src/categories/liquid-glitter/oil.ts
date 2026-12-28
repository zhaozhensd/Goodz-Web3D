import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { ACRYLIC_GRAB_RENDERING_GROUP } from "../acrylic/layers/layers";
import { ACRYLIC_COLOR_FRAGMENT_COMMON } from "../acrylic/shaders/colorCommon";

export function parseLiquidColor(value?: string) {
  if (!value || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) return new Color4(0, 0, 0, 0);
  const color = Color4.FromHexString(value).toLinearSpace(true);
  if (value.length === 7) color.a = 0.28;
  return color;
}

const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
uniform mat4 world;
uniform mat4 worldViewProjection;
uniform vec3 cameraPosition;
varying vec3 vEye;
varying vec3 vPosition;
varying vec3 vNormal;
void main() {
  gl_Position = worldViewProjection * vec4(position, 1.0);
  vec3 eye = cameraPosition - (world * vec4(position, 1.0)).xyz;
  vEye = eye * mat3(world);
  vPosition = position;
  vNormal = normal;
}`;

const fragmentSource = `
precision highp float;
varying vec3 vEye;
varying vec3 vPosition;
varying vec3 vNormal;
uniform vec3 halfSize;
uniform vec4 liquidColor;
uniform float ripple;
uniform float outputLinear;
${ACRYLIC_COLOR_FRAGMENT_COMMON}
void main() {
  vec3 eye = normalize(vEye);
  vec3 margin = max(halfSize - abs(vPosition), 0.0) + abs(vNormal);
  float edge = min(margin.x, min(margin.y, margin.z));
  float wave = ripple * sin(14.0 * vPosition.x + 6.0 * vPosition.y);
  vec3 bend = sign(vPosition) * exp(-90.0 * margin);
  vec3 normal = normalize(vNormal + bend * 0.65 + vec3(wave, -wave, 0.0) * 0.05);

  // 在局部坐标中求折射光线到对面或侧壁的距离，斜看时油色更深。
  float tint = 0.0;
  if (liquidColor.a > 0.0) {
    vec3 ray = refract(-eye, normal, 1.0 / 1.46);
    vec3 span = (halfSize - sign(ray) * vPosition) / max(abs(ray), vec3(0.00001));
    float depth = clamp(min(span.x, min(span.y, span.z)) / (2.0 * halfSize.z), 0.0, 4.0);
    tint = 1.0 - pow(max(1.0 - liquidColor.a, 0.0001), depth);
  }

  // 沿内壁形成弯月面，转动时高光随视角扫过油面。
  vec3 r = reflect(-eye, normal);
  float stripe = exp(-26.0 * abs(r.x + 0.35 * r.y - 0.4));
  float rim = exp(-310.0 * abs(edge - 0.009 - wave * 0.003));
  float shine = 0.06 * stripe + rim * (0.09 + 0.22 * abs(r.y)) + 0.04 * length(bend);
  float alpha = tint + (1.0 - tint) * shine;
  vec3 light = vec3(0.86, 0.96, 1.0);
  vec3 color = (liquidColor.rgb * tint * (1.0 - shine) + light * shine) / max(alpha, 0.0001);
  gl_FragColor = vec4(mix(linearToSrgb(color), color, outputLinear), alpha);
}`;

export function addOil(wall: AbstractMesh, alphaIndex: number, linearOutput: boolean, color?: string) {
  const scene = wall.getScene();
  const size = wall.getBoundingInfo().boundingBox.extendSize.clone();
  // 内缩至画层和亮片之间，避免与两面贴纸发生深度冲突。
  size.set(size.x - 0.002, size.y - 0.002, size.z - 0.002);
  const oil = CreateBox("liquid-interior", { width: 2 * size.x, height: 2 * size.y, depth: 2 * size.z }, scene);
  oil.parent = wall.parent;
  oil.isPickable = false;
  oil.renderingGroupId = ACRYLIC_GRAB_RENDERING_GROUP;
  oil.alphaIndex = alphaIndex;
  const material = new ShaderMaterial("glitter-oil", scene, { vertexSource, fragmentSource }, {
    attributes: ["position", "normal"],
    uniforms: ["world", "worldViewProjection", "cameraPosition"],
    needAlphaBlending: true
  });
  material.disableDepthWrite = true;
  material.setVector3("halfSize", size);
  material.setColor4("liquidColor", parseLiquidColor(color));
  material.setFloat("outputLinear", Number(linearOutput));
  oil.material = material;
  return material;
}

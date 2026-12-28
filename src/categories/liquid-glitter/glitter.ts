import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import "@babylonjs/core/Meshes/thinInstanceMesh";
import "@babylonjs/core/Shaders/ShadersInclude/instancesDeclaration";
import "@babylonjs/core/Shaders/ShadersInclude/instancesVertex";
import { ACRYLIC_GRAB_RENDERING_GROUP } from "../acrylic/layers/layers";
import { ACRYLIC_COLOR_FRAGMENT_COMMON } from "../acrylic/shaders/colorCommon";
import { createGlitterSimulation } from "./simulation";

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

  const box = wall.getBoundingInfo().boundingBox;
  const simulation = createGlitterSimulation(box.extendSize);
  glitter.thinInstanceSetBuffer("matrix", simulation.matrices, 16, false);
  glitter.thinInstanceSetBuffer("flake", simulation.colors, 4);
  // 所有运动都在壳内，不必逐帧重算薄实例包围盒。
  glitter.getBoundingInfo().centerOn(box.center, box.extendSize);
  return {
    glitter,
    update(elapsed: number, yaw: number, pitch: number) {
      if (simulation.update(elapsed, yaw, pitch)) glitter.thinInstanceBufferUpdated("matrix");
    }
  };
}

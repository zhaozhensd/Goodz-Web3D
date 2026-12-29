import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Vector2 } from "@babylonjs/core/Maths/math.vector";
import { CreateDisc } from "@babylonjs/core/Meshes/Builders/discBuilder";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { loadPrint } from "../card";
import type { LiquidGlitterItem } from "../catalog";
import { RAIN_FACE_Z } from "./chamber";
import { createRainLayers } from "./layers";
import { dropShader, glassShader, rimShader, screenShader } from "./optics";
import { createStand } from "./stand";
import { createRaindrops } from "./water";

export async function createRainCard(scene: Scene, item: LiquidGlitterItem) {
  const [garden, portrait] = await Promise.all([
    loadPrint(scene, item.backTextureUrl), loadPrint(scene, item.frontTextureUrl)
  ]);
  const root = new TransformNode("rain", scene);
  const disc = new TransformNode("rain-disc", scene);
  disc.parent = root;
  disc.position.y = .085;
  disc.scaling.setAll(1.43);

  const { target, layers } = createRainLayers(scene, disc, garden, portrait);
  const uniforms = ["worldView", "projection", "lightShift"];
  const lens = new ShaderMaterial("rain-lens", scene, screenShader, {
    attributes: ["position"], uniforms, samplers: ["composite", "printTex"]
  });
  lens.setTexture("composite", target).setTexture("printTex", garden);
  // 两张朝外面板写入深度，只有露出透明侧壁的部分能直接看见粒子。
  for (const front of [true, false]) {
    const screen = CreateDisc(front ? "rain-lens" : "rain-back", {
      tessellation: 192, radius: 1, sideOrientation: front ? Mesh.FRONTSIDE : Mesh.BACKSIDE
    }, scene);
    screen.parent = disc;
    screen.position.z = front ? -RAIN_FACE_Z : RAIN_FACE_Z;
    screen.material = lens;
  }

  const droplets = createRaindrops(scene);
  const water = new ShaderMaterial("rain-drops", scene, dropShader, {
    attributes: ["position", "normal"], uniforms, samplers: ["composite"]
  });
  water.setTexture("composite", target);
  droplets.parent = disc;
  droplets.position.z = -RAIN_FACE_Z - .0001;
  droplets.material = water;

  const glassOptions = { attributes: ["position", "normal"], uniforms, needAlphaBlending: true };
  const glass = new ShaderMaterial("rain-glass", scene, glassShader, glassOptions);
  const rim = new ShaderMaterial("rain-wall", scene, rimShader, glassOptions);
  // 水花只画朝向观察者的一面，避免背面的高光在珠头上交叉成网。
  const splash = new ShaderMaterial("rain-splashes", scene, glassShader, {
    ...glassOptions, uniforms: [...uniforms, "disc"], samplers: ["composite"], defines: ["#define SPLASH"]
  });
  glass.backFaceCulling = rim.backFaceCulling = false;
  const splashes = createStand(scene, disc, root, glass, rim, splash);
  splash.setTexture("composite", target);
  splash.setVector2("disc", new Vector2(disc.position.y - splashes.position.y, .5 / disc.scaling.x));

  // 后层细闪用固定光源，停稳后只随视角改变反光。
  const materials = [lens, water, glass, rim, splash];
  for (const layer of layers) if (layer.simulation.front) materials.push(...layer.materials);
  let time = 0;
  scene.onBeforeRenderObservable.add(() => {
    time += Math.min(.2, .001 * scene.getEngine().getDeltaTime());
    const shift = .039 * Math.sin(.95 * time) + .014 * Math.sin(2.6 * time);
    for (const mat of materials) mat.setFloat("lightShift", shift);
  });
  return { root, layers };
}

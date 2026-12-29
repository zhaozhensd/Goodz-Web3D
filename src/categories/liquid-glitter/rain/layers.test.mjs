import assert from "node:assert/strict";
import test from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { Scene } from "@babylonjs/core/scene.js";
import { createRainLayers } from "./layers.ts";

test("两层实体亮片对主相机可见，光栅折射复用其位置缓冲", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const print = new Texture(null, scene);
    const { layers, target } = createRainLayers(scene, new TransformNode("disc", scene), print, print);
    assert.deepEqual(layers.map(layer => layer.simulation.front), [false, true]);
    assert.deepEqual(target.renderList.map(mesh => mesh.name), ["garden", "rain-dust", "portrait", "rain-shards"]);
    for (const { flakes, simulation } of layers) {
      assert.notEqual(flakes.layerMask, 0);
      assert.equal(flakes.forcedInstanceCount, simulation.count);
      assert.equal(flakes.getVertexBuffer("particle").getData(), simulation.state);
      assert.equal(flakes.getVertexBuffer("seed").getData(), simulation.seeds);
      assert.ok(flakes.getVertexBuffer("seed").isUpdatable());
      assert.ok(target.renderList.includes(flakes));
      const material = flakes.getMaterialForRenderPass(target.renderPassId);
      assert.ok(material && material !== flakes.material);
    }
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

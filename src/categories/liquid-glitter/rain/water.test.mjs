import assert from "node:assert/strict";
import test from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine.js";
import { Vector3 } from "@babylonjs/core/Maths/math.vector.js";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { Scene } from "@babylonjs/core/scene.js";
import { createStand } from "./stand.ts";
import { createRaindrops } from "./water.ts";

// 两种网格都连续写入各个轮廓，新轮廓的首个三角形不复用之前的顶点。
function contours(mesh) {
  const indices = mesh.getIndices(), positions = mesh.getVerticesData("position");
  const starts = [];
  let last = -1;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    if (Math.min(a, b, c) > last) starts.push(last + 1);
    last = Math.max(last, a, b, c);
  }
  return starts.map((start, i) => {
    const length = (starts[i + 1] ?? mesh.getTotalVertices()) - start;
    return Array.from({ length }, (_, j) => Vector3.FromArray(positions, (start + j) * 3));
  });
}

test("底座水花直立，正面留出空白并保留三道主水痕", () => {
  const engine = new NullEngine();
  const scene = new Scene(engine);
  try {
    const disc = new TransformNode("disc", scene);
    const root = new TransformNode("root", scene);
    const jets = contours(createStand(scene, disc, root, null, null, null));
    assert.equal(jets.length, 7);
    for (const jet of jets) {
      const base = jet.filter(p => p.y === 0);
      const center = base.reduce((sum, p) => sum.addInPlace(p), Vector3.Zero()).scale(1 / base.length);
      const tip = jet.reduce((a, b) => a.y > b.y ? a : b);
      assert.ok(Math.hypot(tip.x - center.x, tip.z - center.z) < .05 * tip.y);
    }

    const drops = contours(createRaindrops(scene));
    assert.ok(drops.length >= 16 && drops.length <= 48);
    assert.equal(drops.filter(d => d.at(-1).y - d[0].y > .25).length, 3);
    assert.ok(drops.every(d => d.every(p => Math.hypot(p.x, p.y) < 1 && p.z <= 0)));
  } finally {
    scene.dispose();
    engine.dispose();
  }
});

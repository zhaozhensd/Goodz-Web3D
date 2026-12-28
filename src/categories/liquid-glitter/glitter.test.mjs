import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { LIQUID_GLITTER_CATEGORY } from "./catalog.ts";
import { createGlitterBuffers } from "./glitter.ts";

test("流麻初始亮片数量和颜色匹配，每片四角都在模型侧壁范围内", async () => {
  const { modelUrl } = LIQUID_GLITTER_CATEGORY.items[0];
  const glb = await readFile(new URL(`../../../public${modelUrl}`, import.meta.url));
  const model = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const edge = model.nodes.find((node) => node.name.endsWith("_Circle"));
  const { attributes } = model.meshes[edge.mesh].primitives[0];
  const { min, max } = model.accessors[attributes.POSITION];
  const halfSize = Vector3.FromArray(max).subtract(Vector3.FromArray(min)).scale(0.5);
  const { matrices, colors } = createGlitterBuffers(halfSize);
  const count = matrices.length / 16;
  assert.ok(Number.isInteger(count) && count >= 300 && count <= 500);
  assert.equal(colors.length, count * 4);

  for (let i = 0; i < count; i++) {
    assert.ok([0, 1].includes(colors[i * 4 + 3]));
    const matrix = Matrix.FromArray(matrices, i * 16);
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        const point = Vector3.TransformCoordinates(new Vector3(x, y, 0), matrix);
        assert.ok(point.asArray().every((v, axis) => v >= min[axis] && v <= max[axis]), `亮片 ${i} 越界：${point}`);
      }
    }
  }
});

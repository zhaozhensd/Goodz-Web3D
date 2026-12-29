import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Scene } from "@babylonjs/core/scene";
import { LIQUID_GLITTER_CATEGORY } from "./catalog.ts";
import { parseLiquidColor } from "./oil.ts";
import { createGlitterSimulation } from "./simulation.ts";

const block = LIQUID_GLITTER_CATEGORY.items.find((item) => item.id === "demo-liquid-glitter");
const { modelUrl } = block;
const glb = await readFile(new URL(`../../../public${modelUrl}`, import.meta.url));
const model = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
const edge = model.nodes.find((node) => node.name.endsWith("_Circle"));
const { attributes } = model.meshes[edge.mesh].primitives[0];
const { min, max } = model.accessors[attributes.POSITION];
const halfSize = Vector3.FromArray(max).subtract(Vector3.FromArray(min)).scale(0.5);

function activeMatrices({ matrices, count }) {
  return matrices.subarray(0, count * 16);
}

function checkBounds(matrices) {
  for (let i = 0; i < matrices.length / 16; i++) {
    const matrix = Matrix.FromArray(matrices, i * 16);
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        const point = Vector3.TransformCoordinates(new Vector3(x, y, 0), matrix);
        assert.ok(point.asArray().every((v, axis) => v >= min[axis] && v <= max[axis]), `亮片 ${i} 越界`);
      }
    }
  }
}

function heights(matrices) {
  return Array.from({ length: matrices.length / 16 }, (_, i) => matrices[i * 16 + 13] - min[1]);
}

test("油色在线性空间混合，六位色使用浅色默认值，八位色保留透明度", () => {
  for (const value of [undefined, "", "#fff", "#ff00gg", "#ffffff00"]) {
    assert.equal(parseLiquidColor(value).a, 0);
  }
  assert.equal(parseLiquidColor("#349fc7").a, 0.28);
  const gray = parseLiquidColor("#80808080");
  assert.ok(Math.abs(gray.r - 0.21586) < 0.00001);
  assert.equal(gray.a, 128 / 255);
});

test("油面随转动起伏，松手后衰减，沉定之后可以再次扰动", () => {
  const simulation = createGlitterSimulation(halfSize);
  simulation.update(0, 0, 0);
  assert.equal(simulation.agitation, 0);
  simulation.update(0.1, 1.5, 0);
  assert.equal(simulation.agitation, 1);
  simulation.update(0.6, 1.5, 0);
  assert.ok(simulation.agitation > 0 && simulation.agitation < 0.5);
  for (let i = 1; i <= 10; i++) simulation.update(i, 1.5, 0);
  assert.equal(simulation.agitation, 0);
  simulation.update(10.1, 1.5, 0.4);
  assert.ok(simulation.agitation > 0);
});

test("中途调速只改变后续运动，亮片与油面按同一倍率连续推进", () => {
  const variable = createGlitterSimulation(halfSize);
  const normal = createGlitterSimulation(halfSize);
  for (const simulation of [variable, normal]) {
    simulation.update(0, 0, 0);
    simulation.update(0.125, 0.75, 0);
  }
  let realTime = 0.125;
  let oilTime = 0.125;
  for (const speed of [0.5, 0.25, 2, 1]) {
    realTime += 0.25;
    oilTime += 0.25 * speed;
    variable.update(realTime, 0.75, 0, speed);
    normal.update(oilTime, 0.75, 0);
    assert.deepEqual(variable.matrices, normal.matrices);
    assert.equal(variable.ripple, normal.ripple);
    assert.notEqual(variable.ripple, 0);
  }
});

test("沉定后只在上下文恢复时补传亮片矩阵，转动可唤醒，销毁后不再响应", async (t) => {
  globalThis.window = { location: { search: "" }, removeEventListener() {} };
  t.after(() => { delete globalThis.window; });
  const { addGlitter } = await import("./glitter.ts");
  const engine = new NullEngine();
  t.after(() => engine.dispose());
  const scene = new Scene(engine);
  const wall = CreateBox("wall", { width: 1, height: 1.5, depth: 0.2 }, scene);
  const item = { ...block, settleSeconds: 4 };
  const { glitter, update, setGlitterOptions } = addGlitter(wall, true, { texture: null }, item);
  assert.equal(glitter.thinInstanceCount, 400);
  assert.equal(update(0, 0, 0).settled, false);
  for (let i = 1; i <= 5; i++) update(i, 0, 0);
  const uploads = t.mock.method(glitter, "thinInstanceBufferUpdated");
  assert.equal(update(5.1, 0, 0).settled, true);
  assert.equal(uploads.mock.callCount(), 0);
  engine.onContextRestoredObservable.notifyObservers(engine);
  assert.deepEqual(uploads.mock.calls.map((call) => call.arguments), [["matrix"]]);
  assert.equal(update(5.2, 0.7, 0).settled, false);
  assert.equal(uploads.mock.callCount(), 2);
  setGlitterOptions({ count: 1000 });
  assert.equal(glitter.thinInstanceCount, 1000);
  setGlitterOptions({ size: 1.5 });
  setGlitterOptions({ lift: 0 });
  assert.equal(glitter.thinInstanceCount, 1000);
  assert.equal(uploads.mock.callCount(), 4);
  glitter.dispose();
  engine.onContextRestoredObservable.notifyObservers(engine);
  assert.equal(uploads.mock.callCount(), 4);
});

test("流麻亮片数量和颜色匹配，连续转动和翻转时每片四角都在壳内", () => {
  const simulation = createGlitterSimulation(halfSize);
  const { count, colors, update } = simulation;
  const matrices = activeMatrices(simulation);
  assert.equal(count, 400);
  assert.equal(colors.length, simulation.matrices.length / 4);
  for (let i = 0; i < count; i++) assert.ok([0, 1].includes(colors[i * 4 + 3]));
  for (let frame = 0; frame <= 90; frame++) {
    update(frame / 30, frame * 0.35, 0.58 * Math.sin(frame * 0.3));
    if (frame % 5 === 0) checkBounds(matrices);
  }
  assert.ok(Math.min(...heights(matrices)) < halfSize.y);
});

test("预载等待不计入沉降，堆积后停止更新，俯仰能重新扬起亮片", () => {
  const simulation = createGlitterSimulation(halfSize, 4);
  const { update } = simulation;
  const matrices = activeMatrices(simulation);
  update(0, 0, 0);
  update(60, 0, 0);
  assert.ok(Math.max(...heights(matrices)) > 1.3);
  for (let i = 1; i <= 150; i++) update(60 + i / 30, 0, 0);
  const pile = heights(matrices);
  assert.ok(Math.max(...pile) < 0.3);
  assert.ok(Math.max(...pile) - Math.min(...pile) > 0.08);
  const atRest = matrices.slice();
  assert.equal(update(65.1, 0, 0), false);
  assert.equal(update(65.2, Math.PI * 2, 0), false);
  assert.deepEqual(matrices, atRest);
  assert.equal(update(65.3, 0, 0.5), true);
  update(65.6, 0, 0.5);
  assert.ok(Math.max(...heights(matrices)) > 0.5);
});

test("调节数量和大小保留活动亮片，反复增减后仍能堆积、休眠和唤醒", () => {
  const sim = createGlitterSimulation(halfSize, 4, { count: 250 });
  sim.update(0, 0, 0);
  sim.update(0.1, 1, 0);
  const before = activeMatrices(sim).slice();
  sim.setOptions({ count: 1000 });
  assert.equal(sim.count, 1000);
  assert.deepEqual(sim.matrices.subarray(0, before.length), before);
  sim.setOptions({ size: 0.5 });
  assert.equal(sim.matrices[0], before[0] * 0.5);
  assert.equal(sim.matrices[13], before[13]);
  let time = 0.1;
  for (const count of [1000, 50, 750, 100, 1000]) {
    sim.setOptions({ count, size: 2 });
    assert.equal(sim.count, count);
    checkBounds(activeMatrices(sim));
    for (let i = 0; i < 12; i++) sim.update(time += 0.5, 1, 0);
    assert.ok(sim.settled);
    checkBounds(activeMatrices(sim));
    assert.equal(sim.update(time += 0.1, 1, 0), false);
  }
  sim.setOptions({ lift: 2 });
  assert.ok(sim.update(time + 0.1, 2.5, 0.57));
  checkBounds(activeMatrices(sim));
});

test("原地调节扬起力度不会打乱堆积，零力度禁用扬起", () => {
  function turn(lift) {
    const sim = createGlitterSimulation(halfSize);
    for (let i = 0; i <= 10; i++) sim.update(i, 0, 0);
    const pile = activeMatrices(sim).slice();
    sim.setOptions({ lift });
    assert.deepEqual(activeMatrices(sim), pile);
    sim.update(10.1, 0.35, 0);
    sim.update(10.6, 0.35, 0);
    if (lift === 0) assert.deepEqual(activeMatrices(sim), pile);
    return heights(activeMatrices(sim)).filter((y) => y > 0.3).length;
  }
  const normal = turn(1);
  assert.equal(turn(0), 0);
  assert.ok(normal > 0 && turn(2) > normal);
});

test("相同角度快转扬得更多，不同帧率下松手约八秒沉定", () => {
  for (const fps of [30, 60, 120]) {
    function turn(duration) {
      const simulation = createGlitterSimulation(halfSize);
      const { update } = simulation;
      const matrices = activeMatrices(simulation);
      for (let i = 0; i <= 10; i++) update(i, 0, 0);
      const angle = 1.4;
      const frames = Math.round(fps * duration);
      for (let i = 1; i <= frames; i++) update(10 + i / fps, angle * i / frames, 0);
      const stop = 10 + frames / fps;
      update(stop + 0.5, angle, 0);
      const lifted = heights(matrices).filter((y) => y > 0.3).length;
      for (let i = fps / 2 + 1; i <= fps * 10; i++) {
        if (!update(stop + i / fps, angle, 0)) {
          checkBounds(matrices);
          assert.ok(Math.max(...heights(matrices)) < 0.35);
          return { lifted, seconds: i / fps };
        }
      }
      assert.fail("松手十秒后仍有亮片运动");
    }
    const slow = turn(1.5);
    const fast = turn(0.22);
    assert.ok(fast.lifted > slow.lifted + 150);
    assert.ok(fast.seconds > 7 && fast.seconds < 9.5);
  }
});

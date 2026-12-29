import assert from "node:assert/strict";
import test from "node:test";
import { GlitterSimulation } from "./sakura.ts";

function advance(sim, seconds, gy, agitation = 0) {
  for (let i = 0; i < seconds * 30; i++) sim.step(1 / 30, 0, gy, agitation);
}

function share(sim, predicate) {
  let count = 0;
  for (let i = 1; i < sim.count * 4; i += 4) if (predicate(sim.state[i])) count++;
  return count / sim.count;
}

test("正反倒置后持续沉降，约二十秒后九成以上亮片铺在下方 45% 卡高内", () => {
  const sim = new GlitterSimulation(2100);
  for (const gravity of [-1, 1]) {
    const low = (y) => y * gravity > 0;
    assert.ok(share(sim, low) < 0.05);
    advance(sim, 8, gravity);
    const midway = share(sim, low);
    assert.ok(midway > 0.35 && midway < 0.75);
    assert.ok(share(sim, (y) => y * gravity > 1.15) > 0.02);
    assert.ok(share(sim, (y) => y * gravity < -0.75) > 0.05);
    advance(sim, 12, gravity);
    assert.ok(share(sim, (y) => y * gravity > 0.148) > 0.9);
    assert.ok(share(sim, (y) => y * gravity > 0.148 && y * gravity < 0.5) > 0.15);
    assert.ok(share(sim, low) < 1);
  }
});

test("快片先触底、慢片拖尾，堆积后底边与上层之间没有空带", () => {
  const sim = new GlitterSimulation(2100);
  advance(sim, 3, -1);
  assert.ok(share(sim, (y) => y < -1.18) > 0.01);
  assert.ok(share(sim, (y) => y > 0.74) > 0.25);
  advance(sim, 5, -1);
  assert.ok(share(sim, (y) => y > 0.74) > 0.1);
  advance(sim, 16, -1);
  // 检查紧贴底边的三段，防止亮片挤到同一行并在上方留下缝隙。
  for (const edge of [-1.475, -1.425, -1.375]) {
    const ratio = share(sim, (y) => y >= edge && y < edge + 0.05);
    assert.ok(ratio > 0.02 && ratio < 0.065);
  }
});

test("沿原路翻回后亮片重新堆积，不回到第一轮的固定落点", () => {
  const count = 2100;
  const sim = new GlitterSimulation(count);
  advance(sim, 24, -1);
  const first = sim.state.slice(0, count * 4);
  for (const direction of [1, -1]) {
    for (let i = 1; i <= 44; i++) {
      const progress = direction === 1 ? i / 44 : 1 - i / 44;
      const angle = -Math.PI * 0.5 * (1 - Math.cos(Math.PI * progress));
      sim.step(1 / 30, -Math.sin(angle), -Math.cos(angle), 0);
    }
    advance(sim, 24, direction);
    assert.ok(share(sim, (y) => y * direction > 0.148) > 0.9);
  }
  let moved = 0;
  for (let i = 0; i < first.length; i += 4) {
    if (Math.abs(sim.state[i] - first[i]) > 0.05) moved++;
  }
  assert.ok(moved > count / 2);
});

test("摇动能带起沉积亮片，斜放和水平放置时不越界", () => {
  const sim = new GlitterSimulation(2100);
  advance(sim, 22, -1);
  advance(sim, 1, -1, 1);
  assert.ok(share(sim, (y) => y > 0) > 0.15);
  for (let i = 0; i < 90; i++) sim.step(1 / 30, 0.6, 0.8, 1);
  advance(sim, 1, 0);
  const p = sim.state.subarray(0, sim.count * 4);
  for (let i = 0; i < p.length; i += 4) {
    assert.ok(Math.abs(p[i]) <= 1 && Math.abs(p[i + 1]) <= 1.48);
    assert.ok(Math.abs(p[i + 2]) <= 1 && Number.isFinite(p[i + 3]));
  }
});

test("樱花滑条复用缓冲，休眠后调节数量、大小或倒置时唤醒", () => {
  const sim = new GlitterSimulation();
  const { state, seeds } = sim;
  assert.equal(sim.count, 10500);
  const radii = seeds.slice();
  sim.setOptions(50, 0.5);
  const inactive = state.slice(50 * 4);
  advance(sim, 40, -1);
  assert.ok(sim.settled);
  assert.deepEqual(state.subarray(50 * 4), inactive);
  const resting = state.slice(0, 50 * 4);
  advance(sim, 1, -1);
  assert.deepEqual(state.subarray(0, resting.length), resting);
  sim.setOptions(15000, 2);
  assert.equal(sim.count, 15000);
  assert.equal(sim.settled, false);
  assert.equal(sim.state, state);
  assert.equal(sim.seeds, seeds);
  assert.deepEqual(state.subarray(0, resting.length), resting);
  assert.equal(seeds.at(-1), radii.at(-1) * 2);
  sim.setOptions(15000, 1);
  assert.deepEqual(seeds, radii);
  sim.setOptions(50, 1);
  advance(sim, 40, -1);
  assert.ok(sim.settled);
  sim.step(1 / 30, 0, 1, 0);
  assert.equal(sim.settled, false);
});

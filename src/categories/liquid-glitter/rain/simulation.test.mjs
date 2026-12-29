import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_RAIN_FRONT_COUNT, MAX_RAIN_REAR_COUNT, rainLayerCount, resolveGlitterOptions, resolveLiquidSpeed
} from "../settings.ts";
import { HALF_CHAMBER, RAIN_FACE_Z, RainChamber } from "./chamber.ts";
import { RainSuspension } from "./simulation.ts";

function settle(sim, seconds, gy, gz = 0) {
  for (let i = 0; i < seconds * 30; i++) sim.step(1 / 30, 0, gy, 0, gz);
}

function above(sim, y) {
  let n = 0;
  for (let i = 1; i < sim.count * 4; i += 4) if (sim.state[i] > y) n++;
  return n / sim.count;
}

function freeFall(front, { count = 1, size = 1, speed = 1, fps = 30 } = {}) {
  const sim = new RainSuspension(front);
  sim.setOptions(count, size);
  // 只观察上半盘正中的第一片，把其余亮片放到下半盘，排除接触推挤。
  sim.state.set([0, .6, sim.chamber.centerZ, 0]);
  for (let i = 5; i < count * 4; i += 4) sim.state[i] = -Math.abs(sim.state[i]);
  let lateY;
  for (let i = 0; i < fps; i++) {
    if (i === 2 * fps / 3) lateY = sim.state[1];
    sim.step(1 / fps, 0, -1, 0, 0, speed);
  }
  assert.ok(sim.state[1] > .1 && sim.state[1] < .6);
  return { drop: .6 - sim.state[1], lateDrop: lateY - sim.state[1] };
}

test("两层油腔中提高油速可加快沉降，放大亮片可提高末段沉速，增加数量会阻滞下沉", () => {
  for (const front of [true, false]) {
    const normal = freeFall(front);
    const count = front ? MAX_RAIN_FRONT_COUNT : MAX_RAIN_REAR_COUNT;
    assert.ok(freeFall(front, { speed: .5 }).drop < normal.drop);
    assert.ok(freeFall(front, { speed: 1.5 }).drop > normal.drop);
    assert.ok(freeFall(front, { size: 1.5 }).lateDrop > freeFall(front, { size: .5 }).lateDrop);
    assert.ok(freeFall(front, { count }).drop < normal.drop);
  }
});

test("同一次快拨后，稠油跟随更快，稀油的余流更持久", () => {
  function impulse(front, speed, strength) {
    const sim = new RainSuspension(front);
    sim.setOptions(1, 1);
    sim.state.set([0, 0, sim.chamber.centerZ, 0]);
    // 去掉重力和碰撞，只在首帧注入冲量，观察起步与停手后的位移。
    sim.step(1 / 60, 0, 0, 0, 0, speed, strength);
    const advance = frames => {
      const x = sim.state[0];
      for (let i = 0; i < frames; i++) sim.step(1 / 60, 0, 0, 0, 0, speed);
      return Math.abs(sim.state[0] - x);
    };
    const early = advance(5);
    advance(14);
    return { early, tail: advance(10) };
  }
  for (const front of [true, false]) {
    const thick = impulse(front, .5, .12);
    const thin = impulse(front, 1.5, .12);
    assert.ok(thick.early > thin.early && thin.tail > thick.tail);
    assert.ok(impulse(front, .5, .24).early > thick.early);
    assert.deepEqual(impulse(front, .5, 0), { early: 0, tail: 0 });
  }
});

test("同腔初始半径不同的两片在相同深度和朝向下，大的一片下沉更快", () => {
  for (const front of [true, false]) {
    const sim = new RainSuspension(front);
    sim.setOptions(2, 1);
    const z = sim.chamber.centerZ;
    sim.state.set([-.25, .6, z, 0, .25, .6, z, 0]);
    // 复制其余随机属性，只保留两片各自的原始半径。
    sim.seeds.copyWithin(4, 0, 3);
    settle(sim, .5, -1);
    const [largeY, smallY] = sim.seeds[3] > sim.seeds[7] ? [1, 5] : [5, 1];
    assert.ok(sim.state[largeY] < sim.state[smallY]);
  }
});

test("两层在每秒 30 帧与 60 帧下经过同一秒的沉降距离接近", () => {
  for (const front of [true, false]) {
    const a = freeFall(front, { speed: 1.5, fps: 30 });
    const b = freeFall(front, { speed: 1.5, fps: 60 });
    assert.ok(Math.abs(a.drop - b.drop) < .005 * b.drop);
  }
});

test("调整和摇动任一油腔不会改变另一腔的运动轨迹", () => {
  for (const front of [true, false]) {
    const sim = new RainSuspension(front), control = new RainSuspension(front);
    const other = new RainSuspension(!front);
    sim.setOptions(8, 1);
    control.setOptions(8, 1);
    settle(control, .5, -1);
    for (let i = 0; i < 15; i++) {
      other.setOptions(i + 1, 1.5);
      other.step(1 / 30, 0, 1, 2, 0, 2);
      sim.step(1 / 30, 0, -1, 0);
    }
    assert.deepEqual(sim.state, control.state);
  }
});

test("前层碎箔先沉到弧底，后层细闪仍在飘落", () => {
  const front = new RainSuspension(true), rear = new RainSuspension(false);
  settle(front, 7, -1);
  settle(rear, 7, -1);
  assert.ok(above(rear, -.8) > above(front, -.8) + .15);
  assert.ok(above(rear, 0) > .15 && above(front, 0) < .15);
});

test("按展示倾角直接倒置，碎箔先落底，细闪随后铺成有厚度的弧形堆", () => {
  const front = new RainSuspension(true), rear = new RainSuspension(false);
  // 绕盘面法线翻转 180° 后，厚度方向的重力分量不变。
  const gy = Math.cos(.105), gz = -Math.sin(.105);
  for (const sim of [front, rear]) {
    settle(sim, 70, -gy, gz);
    settle(sim, 5, gy, gz);
  }
  assert.ok(above(front, 0) > .4 && above(rear, 0) < .2);
  settle(front, 5, gy, gz);
  settle(rear, 5, gy, gz);
  assert.ok(above(front, .8) > .4);
  assert.ok(above(rear, 0) > .4 && above(rear, .8) < .15);
  settle(rear, 10, gy, gz);
  assert.ok(above(rear, .8) > .4);
  settle(rear, 20, gy, gz);
  let inner = 0;
  for (let i = 0; i < rear.count * 4; i += 4) {
    const x = rear.state[i], y = rear.state[i + 1];
    if (y > .7 && Math.hypot(x, y) < .92) inner++;
  }
  assert.ok(above(rear, .7) > .95 && inner > rear.count * .1);
  settle(rear, 30, gy, gz);
  const rest = rear.state.slice();
  settle(rear, 1, gy, gz);
  assert.ok(rear.state.every((v, i) => v === rest[i]));
});

test("贴底细闪先停转，悬浮细闪继续翻滚，直接倒置后原堆重新翻滚", () => {
  const sim = new RainSuspension(false);
  settle(sim, 14, -1);
  const start = sim.state.slice();
  settle(sim, .2, -1);
  const mid = sim.state.slice();
  settle(sim, .5, 1);
  let bottom = 0, still = 0, awake = 0, suspended = 0, moving = 0;
  for (let i = 0; i < sim.count * 4; i += 4) {
    if (start[i + 1] < -.9) {
      bottom++;
      if (mid[i + 3] !== start[i + 3]) continue;
      still++;
      if (Math.abs(sim.state[i + 3] - mid[i + 3]) > .02) awake++;
    } else if (Math.abs(start[i + 1]) < .4) {
      suspended++;
      if (Math.abs(mid[i + 3] - start[i + 3]) > .01) moving++;
    }
  }
  assert.ok(still > bottom * .7);
  assert.ok(moving > suspended * .8);
  assert.ok(awake > still * .8);
});

test("法向重力使两层粒子沿厚度迁移，摇动后仍在各自的油腔内", () => {
  for (const front of [true, false]) {
    const sim = new RainSuspension(front);
    const center = sim.chamber.centerZ;
    assert.ok((front ? -center : center) > HALF_CHAMBER);
    assert.ok(Math.abs(center) + HALF_CHAMBER < RAIN_FACE_Z);
    for (const gz of [1, -1]) {
      for (let i = 0; i < 120; i++) sim.step(1 / 30, 0, 0, 0, gz);
      const z = sim.state.subarray(0, sim.count * 4).filter((_, i) => i % 4 === 2);
      const mean = z.reduce((a, b) => a + b) / z.length;
      assert.ok((mean - center) * gz > HALF_CHAMBER * .6);
    }
    const old = sim.state.slice();
    for (let i = 0; i < 30; i++) sim.step(1 / 30, 0, -.995, 1, -.1);
    let moved = 0;
    for (let i = 2; i < sim.count * 4; i += 4) {
      assert.ok(Math.abs(sim.state[i] - center) < HALF_CHAMBER);
      if (Math.abs(sim.state[i] - old[i]) > .01) moved++;
    }
    assert.ok(moved > sim.count / 2);
  }
});

test("同一投影位置的细闪只在三维距离过近时分离", () => {
  const chamber = new RainChamber(false, 2);
  const seeds = new Float32Array([0, 0, 0, .007, 0, 0, 0, .007]);
  const p = new Float32Array([0, 0, .03, 0, 0, 0, .06, 0]);
  const velocity = new Float32Array([0, -1, .5, 0, 0, -1, -.5, 0]);
  const start = p.slice();
  chamber.resolve(p, seeds, velocity);
  assert.deepEqual(p, start);
  p[6] = .034;
  chamber.resolve(p, seeds, velocity);
  assert.ok(p[6] - p[2] > .01);
  assert.equal(velocity[1], -1);
  assert.equal(velocity[5], -1);
  assert.ok(Math.abs(velocity[2] - velocity[6]) < 1e-6);
});

test("前腔默认的 50 片碎箔沉稳后，轻摇能使部分碎箔离开底部", () => {
  const sim = new RainSuspension(true);
  const speed = resolveLiquidSpeed(undefined, "front");
  const { lift } = resolveGlitterOptions({}, "rain");
  for (let i = 0; i < 60 * 30; i++) sim.step(1 / 30, 0, -1, 0, 0, speed);
  assert.ok(sim.settled);
  const before = above(sim, -.8);
  for (let i = 1; i <= 30; i++) sim.step(1 / 30, 0, -1, lift * Math.min(1, (1 - i / 30) * 3), 0, speed);
  assert.ok(above(sim, -.8) > before + .2);
  assert.equal(above(sim, 0), 0);
});

test("128 片碎箔沉稳后停止位移，改变重力可直接唤醒原来的堆积", () => {
  const sim = new RainSuspension(true);
  sim.setOptions(128, 1);
  settle(sim, 60, -1);
  const rest = sim.state.slice();
  settle(sim, 1, -1);
  assert.ok(sim.state.every((v, i) => v === rest[i]));
  assert.equal(above(sim, -.7), 0);
  assert.ok(above(sim, -.9) > .2);
  settle(sim, 2, 1);
  assert.ok(above(sim, -.7) > .2);
});

test("最大数量和尺寸下的碎箔倾斜沉积后仍可休眠，缩小尺寸可唤醒", () => {
  const sim = new RainSuspension(true);
  sim.setOptions(MAX_RAIN_FRONT_COUNT, 2);
  settle(sim, 70, -Math.cos(.6), -Math.sin(.6));
  assert.ok(sim.settled);
  sim.setOptions(sim.count, .5);
  assert.ok(!sim.settled);
});

test("摇动能带起两层沉积物，倒置后重新沉积且不穿出圆盘", () => {
  const front = new RainSuspension(true);
  front.setOptions(128, 1);
  for (const sim of [new RainSuspension(false), front]) {
    settle(sim, 20, -1);
    assert.ok(above(sim, 0) < .1);
    for (let i = 1; i <= 30; i++) sim.step(1 / 30, 0, -1, Math.min(1, (1 - i / 30) * 3));
    assert.ok(above(sim, 0) > .3);
    for (let i = 1; i <= 44; i++) {
      const a = -Math.PI * .5 * (1 - Math.cos(Math.PI * i / 44));
      sim.step(1 / 30, -Math.sin(a), -Math.cos(a), 0);
      for (let k = 0; k < sim.count * 4; k += 4) {
        assert.ok(Math.hypot(sim.state[k], sim.state[k + 1]) + sim.seeds[k + 3] <= .99);
        assert.ok(Math.abs(sim.state[k + 2] - sim.chamber.centerZ) < HALF_CHAMBER);
        assert.ok(Number.isFinite(sim.state[k + 3]));
      }
    }
    settle(sim, 20, 1);
    assert.ok(above(sim, .8) > .6);
  }
});

test("任一油腔调到零片后停止模拟，恢复数量时从原位置继续", () => {
  for (const front of [true, false]) {
    const sim = new RainSuspension(front);
    const control = new RainSuspension(front);
    sim.setOptions(0, 1);
    sim.step(1 / 30, 0, 1, 2);
    assert.ok(sim.settled);
    assert.equal(sim.count, 0);
    assert.deepEqual(sim.state, control.state);
    sim.setOptions(1, 1);
    assert.ok(!sim.settled);
    assert.deepEqual(sim.state, control.state);
    sim.step(1 / 30, 0, -1, 1);
    assert.notDeepEqual(sim.state.subarray(0, 4), control.state.subarray(0, 4));
    control.setOptions(1, 1);
    control.step(1 / 30, 0, -1, 1);
    assert.deepEqual(sim.state, control.state);
  }
});

test("两层调节数量后保留运动状态，反复缩放和摇动不穿出油腔", () => {
  for (const front of [true, false]) {
    const sim = new RainSuspension(front);
    const max = front ? MAX_RAIN_FRONT_COUNT : MAX_RAIN_REAR_COUNT;
    const min = rainLayerCount(50, front);
    assert.equal(sim.count, front ? 50 : 7200);
    assert.equal(sim.state.length, max * 4);
    assert.equal(sim.seeds.length, max * 4);
    sim.step(1 / 30, 0, -1, 1);
    const before = sim.state.slice();
    const seeds = sim.seeds.slice();
    sim.setOptions(min, 1);
    assert.equal(sim.count, min);
    assert.deepEqual(sim.state, before);
    settle(sim, 1, -1);
    assert.deepEqual(sim.state.subarray(min * 4), before.subarray(min * 4));
    for (const size of [2, .5, 1]) {
      sim.setOptions(max, size);
      assert.equal(sim.count, max);
      for (let frame = 0; frame < 4; frame++) {
        for (let i = 0; i < sim.count * 4; i += 4) {
          const radius = sim.seeds[i + 3];
          assert.equal(radius, seeds[i + 3] * size);
          assert.ok(Math.hypot(sim.state[i], sim.state[i + 1]) + radius <= .99);
          assert.ok(Math.abs(sim.state[i + 2] - sim.chamber.centerZ) + radius * .42 <= HALF_CHAMBER + 1e-7);
        }
        sim.step(1 / 30, 0, -.995, 2, -.1);
      }
    }
  }
});

import { Matrix, Quaternion, Vector3 } from "@babylonjs/core/Maths/math.vector";

const COUNT = 400;
const DRAG = 3;
const PALETTE = [[1, 0.58, 0.12], [1, 0.89, 0.55], [0.46, 0.94, 1], [1, 0.4, 0.32]];

export function createGlitterSimulation(halfSize: Vector3, settleSeconds = 8) {
  const matrices = new Float32Array(COUNT * 16);
  const colors = new Float32Array(COUNT * 4);
  const matrix = Matrix.Identity();
  const rotation = Quaternion.Identity();
  // 固定初始分布，方便对照不同帧率下的运动和遮挡。
  let seed = 42;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 0x100000000;
  }

  const flakes = Array.from({ length: COUNT }, (_, i) => {
    const star = random() < 0.22;
    const size = star ? 0.036 + 0.035 * random() : 0.009 + 0.02 * random();
    // 外接圆覆盖任意翻转姿态，额外留出矩阵写入 Float32 时的舍入余量。
    const radius = size * Math.SQRT1_2 + 1e-6;
    const limit = new Vector3(halfSize.x - radius, halfSize.y - radius, halfSize.z - radius);
    const position = new Vector3(
      (random() * 2 - 1) * limit.x,
      (2 * random() ** 1.5 - 1) * limit.y,
      (random() * 2 - 1) * limit.z
    );
    colors.set(PALETTE[Math.floor(random() * PALETTE.length)], i * 4);
    colors[i * 4 + 3] = Number(star);
    return {
      position, limit, scale: new Vector3(size, size, size),
      velocity: new Vector3(0, random() * 0.35 - 0.1, 0),
      fallSpeed: (2 * halfSize.y / settleSeconds) * (1 + 0.32 * random()),
      phase: random() * 2 * Math.PI,
      spin: (random() < 0.5 ? -1 : 1) * (0.7 + random() * 1.7),
      tilt: random() * 2 - 1,
      thickness: size * 0.25,
      resting: false
    };
  });

  function writeMatrix(i: number) {
    const { position, phase, tilt, scale } = flakes[i];
    Quaternion.RotationYawPitchRollToRef(phase, tilt + 0.4 * Math.sin(phase), phase * 0.65, rotation);
    Matrix.ComposeToRef(scale, rotation, position, matrix).copyToArray(matrices, i * 16);
  }
  for (let i = 0; i < COUNT; i++) writeMatrix(i);

  // 沿底边分区堆积，按落下的逆序卷起表层，轻拨只扰动少量亮片。
  const piles = Array.from({ length: 32 }, () => ({
    stack: [] as number[], height: 0, loosened: random()
  }));
  let moving = COUNT;
  let lastTime = -1;
  let lastYaw = 0;
  let lastPitch = 0;
  let agitation = 0;
  let liquidTime = 0;

  function step(dt: number, yawDelta: number, pitchDelta: number, strength: number, lastStep: boolean) {
    const angle = Math.hypot(yawDelta, pitchDelta);
    const impulse = Math.min(1.4, angle * (0.15 + 0.85 * strength));
    if (impulse > 0) {
      for (const pile of piles) {
        pile.loosened += impulse * 14;
        while (pile.loosened >= 1 && pile.stack.length) {
          const flake = flakes[pile.stack.pop()!];
          pile.height -= flake.thickness;
          pile.loosened--;
          flake.resting = false;
          flake.velocity.y = 0.2 + strength * 0.85;
          moving++;
        }
        pile.loosened %= 1;
      }
    }
    if (!moving) return false;

    const drag = Math.exp(-DRAG * dt);
    const travel = (1 - drag) / DRAG;
    for (let i = 0; i < COUNT; i++) {
      const flake = flakes[i];
      if (flake.resting) continue;
      const { position: p, velocity: v, limit, fallSpeed, phase } = flake;
      if (impulse > 0) {
        // 转动在下层卷起亮片，在上层形成回流，避免连续转动把亮片全压在顶边。
        const lift = 0.6 + 1.8 * flake.tilt + 2.2 * Math.cos(phase) - 2.6 * p.y / limit.y;
        v.y = Math.max(-3, Math.min(4.6, v.y + impulse * lift));
        v.x += impulse * (Math.sin(phase) - yawDelta / angle * p.z / limit.z);
        v.z += impulse * 0.35 * (yawDelta / angle * p.x / limit.x - pitchDelta / angle);
      }

      // 对线性油阻力积分，速度趋近各片的终端沉速。
      p.x += v.x * travel + 0.045 * Math.sin(phase) * dt;
      p.y += (v.y + fallSpeed) * travel - fallSpeed * dt;
      p.z += v.z * travel + 0.018 * Math.cos(phase) * dt;
      v.x *= drag;
      v.y = (v.y + fallSpeed) * drag - fallSpeed;
      v.z *= drag;
      if (Math.abs(p.x) > limit.x) v.x *= -0.4;
      if (Math.abs(p.z) > limit.z) v.z *= -0.4;
      if (p.y > limit.y) v.y = -0.35 * Math.abs(v.y);
      p.x = Math.max(-limit.x, Math.min(limit.x, p.x));
      p.z = Math.max(-limit.z, Math.min(limit.z, p.z));
      p.y = Math.min(limit.y, p.y);
      flake.phase += flake.spin * dt * (1 + Math.abs(v.y));

      const pile = piles[Math.floor((0.5 + p.x / (2 * halfSize.x)) * piles.length)];
      const floor = Math.min(limit.y, pile.height - limit.y);
      if (p.y <= floor && v.y <= 0) {
        p.y = floor;
        v.setAll(0);
        flake.resting = true;
        pile.stack.push(i);
        pile.height += flake.thickness;
        moving--;
      }
      if (lastStep || flake.resting) writeMatrix(i);
    }
    return true;
  }

  function update(elapsed: number, yaw: number, pitch: number, speed = 1) {
    const gap = elapsed - lastTime;
    if (gap <= 0) return false;
    const first = lastTime < 0;
    const delta = yaw - lastYaw;
    const yawDelta = Math.atan2(Math.sin(delta), Math.cos(delta));
    const pitchDelta = pitch - lastPitch;
    lastTime = elapsed;
    lastYaw = yaw;
    lastPitch = pitch;
    const angle = Math.hypot(yawDelta, pitchDelta);
    if (first || (!moving && angle < 1e-6)) return false;

    // 低帧率下拆成小步，预载或切后台后的长间隔只推进一帧。
    const frameTime = gap > 1 ? 1 / 60 : gap;
    // 转速按真实时间计算，油液只累加调速后的时间差，切换倍率时避免跳帧。
    const strength = Math.min(1, angle / (frameTime * 5));
    const dt = frameTime * speed;
    liquidTime += dt;
    agitation = Math.min(1, agitation * Math.exp(-2.2 * dt) + angle);
    const steps = Math.max(1, Math.round(dt * 60));
    let changed = false;
    for (let i = 0; i < steps; i++) {
      if (step(dt / steps, yawDelta / steps, pitchDelta / steps, strength, i === steps - 1)) changed = true;
    }
    return changed;
  }

  return {
    matrices, colors, update,
    get settled() { return moving === 0; },
    get agitation() { return moving ? agitation : 0; },
    get ripple() { return moving ? agitation * Math.sin(liquidTime * 9) : 0; }
  };
}

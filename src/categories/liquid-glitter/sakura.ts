import { clamp, createRng } from "./math";
import { MAX_SAKURA_COUNT, SAKURA_COUNT } from "./settings";

const HALF_WIDTH = 0.995;
const HALF_HEIGHT = 1.475;
const COLUMNS = 14;
const ROWS = 56;
const STRIDE = COLUMNS + 1;

function thickness(bed: Float32Array, k: number, t: number) {
  return bed[k] + (bed[k + STRIDE] - bed[k]) * t;
}

export class GlitterSimulation {
  /** 局部坐标 x、y、归一化深度 z 和亮片翻滚角（弧度），直接供实例缓冲使用。 */
  readonly state = new Float32Array(MAX_SAKURA_COUNT * 4);
  /** 朝向、镀膜、色相和半径。 */
  readonly seeds = new Float32Array(MAX_SAKURA_COUNT * 4);
  private readonly velocity = new Float32Array(MAX_SAKURA_COUNT * 2);
  private readonly speed = new Float32Array(MAX_SAKURA_COUNT);
  private readonly radius = new Float32Array(MAX_SAKURA_COUNT);
  private readonly bed = new Float32Array(STRIDE * (ROWS + 1));
  private size = 1;
  private quietTime = 0;
  private time = 0;
  private stir = 0;
  private prevX = 0;
  private prevY = -1;

  constructor(public count = SAKURA_COUNT) {
    const rng = createRng(3751);
    for (let i = 0; i < this.state.length; i += 4) {
      const x = (2 * rng() - 1) * HALF_WIDTH;
      const phase = rng();
      const size = rng();
      const wall = rng() < 0.018;
      // 初始为刚倒置的状态，少量附壁片在液体中缓慢滑落。
      this.state[i] = x;
      this.state[i + 1] = HALF_HEIGHT - rng() * (wall ? 2 * HALF_HEIGHT : 1.38 + 0.07 * Math.sin(5 * x));
      this.state[i + 2] = 1 - Math.abs(phase * 4 - 2);
      this.state[i + 3] = rng() * 2 * Math.PI;
      this.seeds[i] = rng();
      this.seeds[i + 1] = phase;
      this.seeds[i + 2] = rng();
      this.seeds[i + 3] = this.radius[i / 4] = 0.008 + 0.025 * size ** 2.15;
      this.speed[i / 4] = wall ? 0.008 : 0.113 + 0.045 * rng() + 0.014 * size;
    }
  }

  get settled() { return this.quietTime >= 0.5; }

  setOptions(count: number, size: number) {
    if (this.count === count && this.size === size) return;
    // 以原始半径缩放，反复调节不会累积舍入误差。
    for (let i = this.size === size ? this.count : 0; i < count; i++) {
      this.seeds[i * 4 + 3] = this.radius[i] * size;
    }
    this.count = count;
    this.size = size;
    this.quietTime = 0;
  }

  private measureBed(axis: number, across: number, up: number) {
    const p = this.state, bed = this.bed;
    bed.fill(0);
    // 将亮片分摊到相邻两列，再从下往上累加，估计各处下方的堆积厚度。
    for (let i = 0; i < this.count * 4; i += 4) {
      const u = Math.min(COLUMNS - 1e-5, COLUMNS * 0.5 + p[i + 1 - axis] * across);
      const row = Math.min(ROWS - 1, (ROWS * 0.5 + p[i + axis] * up) | 0);
      const col = u | 0;
      const k = (row + 1) * STRIDE + col;
      bed[k] += 1 - (u - col);
      bed[k + 1] += u - col;
    }
    // 稀疏时限制单片对堆高的贡献，避免少数亮片在半空反复弹跳。
    const weight = COLUMNS / Math.max(2048, this.count);
    for (let x = 0; x <= COLUMNS; x++) {
      const scale = weight * (x === 0 || x === COLUMNS ? 2 : 1);
      let fill = 0;
      for (let k = x + STRIDE; k < bed.length; k += STRIDE) {
        fill += bed[k] * scale;
        // 底部压实，接近堆面时更蓬松。
        bed[k] = fill * (0.410 + 0.057 * Math.min(1, fill));
      }
    }
  }

  step(dt: number, gx: number, gy: number, agitation: number): void {
    const turn = Math.hypot(gx - this.prevX, gy - this.prevY);
    if (turn > 1e-5 || agitation > 0) this.quietTime = 0;
    else if (this.settled) return;
    const p = this.state, v = this.velocity, bed = this.bed;
    const axis = Math.abs(gy) >= Math.abs(gx) ? 1 : 0;
    const gravity = axis ? gy : gx;
    const across = COLUMNS * 0.5 / (axis ? HALF_WIDTH : HALF_HEIGHT);
    const up = (gravity > 0 ? -1 : 1) * ROWS * 0.5 / (axis ? HALF_HEIGHT : HALF_WIDTH);
    this.measureBed(axis, across, up);
    const damping = 1 - Math.exp(-dt * (5.5 + agitation * 4));
    // 旋转和摇动会交换靠壁与居中的亮片，同一片下一轮的落速也会改变。
    const mix = 0.65 * turn + dt * agitation * 2;
    this.prevX = gx;
    this.prevY = gy;
    this.stir += mix;
    this.time += dt;
    let motion = 0;
    for (let i = 0, j = 0; i < this.count * 4; i += 4, j += 2) {
      const x = p[i], y = p[i + 1];
      const z = p[i + 2];
      const u = Math.min(COLUMNS - 1e-5, COLUMNS * 0.5 + p[i + 1 - axis] * across);
      const h = Math.min(ROWS - 1e-5, ROWS * 0.5 + p[i + axis] * up);
      const col = u | 0, row = h | 0;
      const k = row * STRIDE + col;
      const left = thickness(bed, k, h - row);
      const right = thickness(bed, k + 1, h - row);
      const height = h / ROWS;
      const gap = height - (left + (right - left) * (u - col));
      // 中间流得快，近壁片慢。接近堆面时根据剩余距离限制速度。
      const stream = 1 / (1 + 130 * z * z);
      const freeFall = this.speed[i / 4] * (1 + stream * 4.8) * (1.46 - 1.28 * height);
      const fall = clamp(gap * 6.0, -0.35, freeFall);
      const drift = fall * (0.23 * Math.sin(x * 4 + y * 2 - this.time)
        + 0.33 * Math.sin(z * 4 - y * 3 + this.time * 1.4 + this.seeds[i] * 5));
      // 相邻位置的坡度也要平滑过渡，避免亮片沿列边界聚成竖线。
      const farLeft = col === 0 ? left : thickness(bed, k - 1, h - row);
      const farRight = col === COLUMNS - 1 ? right : thickness(bed, k + 2, h - row);
      const slope = 0.5 * ((farLeft - right) * (1 - u + col) + (left - farRight) * (u - col));
      const spread = clamp(slope - clamp(slope, -0.012, 0.012), -0.15, 0.15) * Math.abs(gravity) * (1.2 - clamp(gap * 5));
      let vx = gx * fall - gy * drift + (axis ? spread : 0);
      let vy = gy * fall + gx * drift + (axis ? 0 : spread);
      if (agitation > 0) {
        vx += agitation * (1 - x * x) * 1.5 * Math.sin(y * 3 + z * 4 + this.time * 4);
        vy += agitation * (2.3 * Math.cos(x * 3 - z * 5 + this.time * 4) - gy);
      }
      if (mix > 0) {
        const phase = this.seeds[i + 1] * 4 + this.stir * (0.55 + this.seeds[i]);
        p[i + 2] = 1 - Math.abs(phase % 4 - 2);
      }
      v[j] += damping * (vx - v[j]);
      v[j + 1] += damping * (vy - v[j + 1]);
      // 保留半径并在接近壁面时减速，避免高速片全部卡在边界上。
      const xLimit = HALF_WIDTH - this.seeds[i + 3] * 0.6;
      const yLimit = HALF_HEIGHT - this.seeds[i + 3] * 0.6;
      p[i] = x + dt * clamp(v[j], (-xLimit - x) * 9, (xLimit - x) * 9);
      p[i + 1] = y + dt * clamp(v[j + 1], (-yLimit - y) * 9, (yLimit - y) * 9);
      const spin = this.seeds[i] - 0.5;
      const dx = p[i] - x, dy = p[i + 1] - y;
      motion += dx * dx + dy * dy;
      p[i + 3] += (dx * 6 + Math.abs(dy) * 10) * (Math.sign(spin) * 0.28 + spin * 2.1);
    }
    // 按实际位移判断，忽略堆内挤压和少量附壁片的缓慢滑移。
    this.quietTime = motion < this.count * (0.004 * dt) ** 2 ? this.quietTime + dt : 0;
  }
}

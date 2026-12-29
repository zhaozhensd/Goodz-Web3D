import { clamp } from "../math";

// 以盘面半径为单位，隔板位于 z = 0，正面朝负 Z。
export const RAIN_FACE_Z = .088;
export const HALF_CHAMBER = .034;

export class RainChamber {
  readonly centerZ: number;
  private readonly spacing: number;
  private readonly cell: number;
  private readonly width: number;
  private readonly bins: Int32Array;
  private readonly next: Int32Array;

  constructor(front: boolean, count: number) {
    this.centerZ = front ? -.043 : .043;
    // 细闪的等效接触半径包含片间油膜，避免整堆挤成一条薄线。
    this.spacing = front ? 0 : .003;
    this.cell = (front ? .08 : .018) + 2 * this.spacing;
    this.width = Math.floor(2 / this.cell) + 3;
    this.bins = new Int32Array(this.width ** 2 * (Math.floor(2 * HALF_CHAMBER / this.cell) + 3));
    this.next = new Int32Array(count);
  }

  /** 每个独立油腔用自己的空间网格，只与相邻格内已插入的粒子解算一次接触。 */
  resolve(p: Float32Array, seeds: Float32Array, velocity: Float32Array, count = p.length / 4, size = 1) {
    const { bins, next, cell, width, centerZ, spacing } = this;
    // 放大薄片时允许部分重叠，避免等效接触球体积随倍率的三次方膨胀。
    const contactScale = 1 / Math.max(1, size);
    const stride = width * width;
    bins.fill(-1);
    for (let i = 0; i < count * 4; i += 4) {
      const x = 1 + clamp(p[i] + 1, 0, 2) / cell;
      const y = 1 + clamp(p[i + 1] + 1, 0, 2) / cell;
      const z = 1 + clamp(p[i + 2] - centerZ + HALF_CHAMBER, 0, 2 * HALF_CHAMBER) / cell;
      const index = (x | 0) + (y | 0) * width + (z | 0) * stride;
      // 格宽覆盖最大接触直径，只查自身半径加半格能触及的区域。
      const reach = .5 + (seeds[i + 3] * contactScale + spacing) / cell;
      const left = (x - reach) | 0, right = (x + reach) | 0;
      const bottom = ((y - reach) | 0) * width, top = ((y + reach) | 0) * width;
      const end = ((z + reach) | 0) * stride;
      for (let slice = ((z - reach) | 0) * stride; slice <= end; slice += stride) {
        for (let row = slice + bottom; row <= slice + top; row += width) {
          for (let bin = row + left; bin <= row + right; bin++) {
            for (let k = bins[bin]; k >= 0; k = next[k >> 2]) {
              const dx = p[i] - p[k], dy = p[i + 1] - p[k + 1], dz = p[i + 2] - p[k + 2];
              const distance2 = dx * dx + dy * dy + dz * dz;
              // shortcut: 用等效球近似薄片接触，需要逐片精确咬合时再换为定向凸片。
              const span = (seeds[i + 3] + seeds[k + 3]) * contactScale + 2 * spacing;
              if (distance2 >= span * span || distance2 < 1e-12) continue;
              const push = .44 * (span / Math.sqrt(distance2) - 1);
              p[i] += dx * push;
              p[i + 1] += dy * push;
              p[i + 2] += dz * push;
              p[k] -= dx * push;
              p[k + 1] -= dy * push;
              p[k + 2] -= dz * push;
              velocity[i + 3]++;
              velocity[k + 3]++;
              // 消去接触法向的相向分量，保留整堆下落和沿片面滑动的速度。
              const approach = dx * (velocity[i] - velocity[k]) + dy * (velocity[i + 1] - velocity[k + 1])
                + dz * (velocity[i + 2] - velocity[k + 2]);
              if (approach >= 0) continue;
              const impulse = -.5 * approach / distance2;
              velocity[i] += dx * impulse;
              velocity[i + 1] += dy * impulse;
              velocity[i + 2] += dz * impulse;
              velocity[k] -= dx * impulse;
              velocity[k + 1] -= dy * impulse;
              velocity[k + 2] -= dz * impulse;
            }
          }
        }
      }
      next[i >> 2] = bins[index];
      bins[index] = i;
    }
  }
}

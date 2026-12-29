import { clamp, createRng } from "../math";
import { MAX_RAIN_FRONT_COUNT, MAX_RAIN_REAR_COUNT, RAIN_COUNT, rainLayerCount } from "../settings";
import { HALF_CHAMBER, RainChamber } from "./chamber";

export class RainSuspension {
  /** 圆盘局部坐标 x、y、z 和翻滚角，正面折射与侧视共用同一份实例数据。 */
  readonly state: Float32Array;
  readonly seeds: Float32Array;
  readonly chamber: RainChamber;
  count: number;
  private size = 1;
  private readonly radii: Float32Array;
  /** 三轴速度和上一步的接触数。 */
  private readonly velocity: Float32Array;
  private time = 0;
  private lastX = 0;
  private lastY = -1;
  private lastZ = 0;
  private quietTime = 0;
  private flow = 0;
  private swirl = 0;
  private surge = 0;

  constructor(readonly front: boolean) {
    this.count = rainLayerCount(RAIN_COUNT, front);
    const capacity = front ? MAX_RAIN_FRONT_COUNT : MAX_RAIN_REAR_COUNT;
    const random = createRng(front ? 4217 : 9351);
    this.chamber = new RainChamber(front, capacity);
    this.state = new Float32Array(capacity * 4);
    this.seeds = new Float32Array(capacity * 4);
    this.velocity = new Float32Array(capacity * 4);
    this.radii = new Float32Array(capacity);
    for (let i = 0; i < this.state.length; i += 4) {
      const size = random();
      const radius = front ? .009 + .031 * size ** 2 : .0019 + .0069 * size ** 4;
      const a = random() * Math.PI * 2;
      const u = Math.sqrt(random());
      this.state[i + 2] = this.chamber.centerZ + (random() * 2 - 1) * (HALF_CHAMBER - radius * .42);
      this.state[i + 3] = random() * Math.PI * 2;
      this.seeds[i] = random();
      this.seeds[i + 1] = random();
      this.seeds[i + 2] = random();
      this.radii[i / 4] = this.seeds[i + 3] = radius;
      const r = u * this.wallLimit(i);
      this.state[i] = Math.cos(a) * r;
      this.state[i + 1] = Math.sin(a) * r;
    }
  }

  get settled() {
    return this.count === 0 || this.quietTime >= .5;
  }

  setOptions(count: number, size: number) {
    if (count === this.count && size === this.size) return;
    const start = size === this.size ? this.count : 0;
    for (let i = start; i < count; i++) {
      this.seeds[i * 4 + 3] = this.radii[i] * size;
      this.confine(i * 4);
    }
    this.count = count;
    this.size = size;
    this.quietTime = 0;
  }

  private wallLimit(i: number) {
    return .989 - (this.front ? 1.6 : 1.15) * this.seeds[i + 3];
  }

  // 调整尺寸和解算接触后都要约束圆壁与隔板，保留切向滑动速度。
  private confine(i: number) {
    const p = this.state, v = this.velocity;
    const limit = this.wallLimit(i);
    const r2 = p[i] ** 2 + p[i + 1] ** 2;
    if (r2 > limit * limit) {
      const shrink = limit / Math.sqrt(r2);
      p[i] *= shrink;
      p[i + 1] *= shrink;
      const outward = Math.max(0, p[i] * v[i] + p[i + 1] * v[i + 1]) / (limit * limit);
      v[i] -= outward * p[i];
      v[i + 1] -= outward * p[i + 1];
    }
    const room = HALF_CHAMBER - this.seeds[i + 3] * .42;
    const offset = p[i + 2] - this.chamber.centerZ;
    if (Math.abs(offset) > room) {
      p[i + 2] = this.chamber.centerZ + clamp(offset, -room, room);
      v[i + 2] = 0;
    }
  }

  step(dt: number, gx: number, gy: number, shake: number, gz = 0, speed = 1, turnImpulse = 0) {
    if (this.count === 0) return;
    // 每一层各自休眠，翻面或摇动时连同原来的堆形一起唤醒。
    if (shake > 0 || turnImpulse > 0 || Math.abs(gx - this.lastX) + Math.abs(gy - this.lastY) + Math.abs(gz - this.lastZ) > 1e-5) {
      this.quietTime = 0;
    } else if (this.settled) return;
    const p = this.state, s = this.seeds, v = this.velocity;
    // 固定原有阻力和堆高的参考装量，避免调整默认数量时改变相同装量下的运动。
    const density = this.count / (this.front ? 128 : 7200);
    const drag = (1 + .2 * density) / (1.2 * speed);
    const damping = Math.sqrt(drag);
    // 摇动持续驱动油流，快拨给一次冲量；停手后由当前油腔独立衰减。
    const decay = Math.exp(-dt * 6 * damping);
    const driven = 1.1 * shake / damping;
    this.flow = Math.min(2, (this.flow + turnImpulse) * decay + driven * (1 - decay));
    if (this.flow < .0001 && !shake) this.flow = 0;
    const spin = this.lastX * gy - this.lastY * gx;
    // 翻转时液体滞后于盘体，转停后余流逐渐衰减。
    this.swirl = this.swirl * Math.exp(-dt * 3.2 * damping) + spin * .85;
    // 直接倒置时叉积为零，用重力反向程度带起旧堆，连续倒置也不叠加流速。
    const reversal = -(this.lastX * gx + this.lastY * gy + this.lastZ * gz);
    this.surge = Math.max(this.surge * Math.exp(-dt * .2 * damping), .1 * reversal);
    this.lastX = gx;
    this.lastY = gy;
    this.lastZ = gz;
    this.time += dt;
    // 倾斜时按盘内重力投影计算堆面，增加亮片或放大尺寸都会抬高堆面。
    const fill = Math.max(1, this.size) * Math.max(1, density);
    const bed = (.8 - .1 * fill) * Math.hypot(gx, gy);
    // 初始半径按随机数的二次方和四次方分布，取各自的均值归一化。
    const meanRadius = this.front ? .009 + .031 / 3 : .0019 + .0069 / 5;
    const responseTime = this.front ? 1 / 6 : 1 / 9;
    const sinkSpeed = this.front ? .28 : .135;
    for (let i = 0; i < this.count * 4; i += 4) {
      const x = p[i], y = p[i + 1], z = (p[i + 2] - this.chamber.centerZ) / HALF_CHAMBER;
      const roll = p[i + 3];
      // 薄片按实际半径估算相对阻力，大颗粒沉得快，跟随油流的响应更慢。
      const mobility = (.65 + .35 * s[i + 3] / meanRadius) / drag;
      const tau = responseTime * mobility;
      const sinking = (sinkSpeed * mobility * (.55 + .9 * s[i]) + this.surge) * (1 - .58 * z * z);
      // 只在重力指向的底部计算堆内阻力，倒置时旧堆可以立即散开。
      const load = Math.max(0, x * gx + y * gy - bed) * v[i + 3];
      v[i + 3] = 0;
      const fall = sinking * (.84 + .16 * Math.cos(roll * 2)) / (1 + 48 * load * load);
      const drift = fall * (.22 * Math.sin(roll) + .19 * Math.sin(5 * y + this.time + z));
      const swirl = this.swirl * (1 - .7 * z * z);
      let vx = gx * fall - gy * drift - y * swirl;
      let vy = gy * fall + gx * drift + x * swirl;
      // 夹层法向阻力较大，翻滚和摇动会让颗粒在内外壁间换位。
      let vz = fall * (gz * (.18 + .6 * Math.abs(gz)) + .075 * Math.sin(roll + 5 * y))
        + .055 * swirl * x;
      if (this.flow > 0) {
        vx += this.flow * (1.65 * Math.sin(4 * y + 3 * z + 5 * this.time) - gx);
        vy += this.flow * (1.8 * Math.cos(4 * x - 4 * z + 4 * this.time) - gy * 1.45);
        vz += this.flow * .38 * Math.sin(6 * x - 4 * y + 9 * this.time + roll);
      }
      // 步内视油流和重力为常量，解析积分线性阻力，避免帧率改变跟随速度。
      const follow = 1 - Math.exp(-dt / tau);
      const dvx = (vx - v[i]) * follow;
      const dvy = (vy - v[i + 1]) * follow;
      const dvz = (vz - v[i + 2]) * follow;
      v[i] += dvx;
      v[i + 1] += dvy;
      v[i + 2] += dvz;
      p[i] += dt * vx - tau * dvx;
      p[i + 1] += dt * vy - tau * dvy;
      p[i + 2] += dt * vz - tau * dvz;
    }
    this.chamber.resolve(p, s, v, this.count, this.size);
    let settled = true;
    let energy = 0;
    for (let i = 0; i < this.count * 4; i += 4) {
      this.confine(i);
      const speed2 = v[i] ** 2 + v[i + 1] ** 2 + v[i + 2] ** 2;
      energy += speed2;
      // 靠近堆面的最后几片还在自由下落时，不能被整层平均速度掩盖。
      if (p[i] * gx + p[i + 1] * gy < bed || (v[i + 3] === 0 && speed2 > .02 ** 2)) settled = false;
      // 细闪堆内微小的挤压位移不带动翻滚，重新流动时逐渐恢复。
      const velocity = Math.sqrt(speed2);
      const spinRate = this.front ? 18 : 28 * clamp((velocity - .009) / .015);
      p[i + 3] += dt * velocity * (s[i + 2] - .5) * spinRate;
    }
    const resting = settled && energy < this.count * (this.front ? .007 : .004) ** 2;
    this.quietTime = resting ? this.quietTime + dt : 0;
  }
}

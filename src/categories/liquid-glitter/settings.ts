export type GlitterOptions = {
  count?: number;
  size?: number;
  lift?: number;
};

export type RainSide = "front" | "rear";
export type RainChamberOptions = GlitterOptions & { speed?: number };
export type LiquidStyle = "sakura" | "rain";
export const MAX_GLITTER_COUNT = 1000;
export const SAKURA_COUNT = 10500;
export const MAX_SAKURA_COUNT = 15000;
const RAIN_FRONT_COUNT = 50;
export const RAIN_COUNT = RAIN_FRONT_COUNT + 7200;
export const MAX_RAIN_COUNT = 10000;
export const MAX_RAIN_FRONT_COUNT = 256;
export const MAX_RAIN_REAR_COUNT = 10000;

export function rainLayerCount(total: number, front: boolean) {
  if (total === 0) return 0;
  // 按整盘数量分配时，最低档也保留一片碎箔。分腔设置仍允许清零。
  const shards = Math.max(1, Math.round(total * RAIN_FRONT_COUNT / RAIN_COUNT));
  return front ? shards : total - shards;
}

function inRange(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && value >= min && value <= max ? value : fallback;
}

export function resolveLiquidSpeed(value: unknown, side?: RainSide) {
  return inRange(value, 0.25, 2, side === "front" ? 0.5 : side === "rear" ? 1.2 : 1);
}

export function resolveGlitterOptions({ count, size, lift }: GlitterOptions, style?: LiquidStyle) {
  const maximum = style === "sakura" ? MAX_SAKURA_COUNT : style === "rain" ? MAX_RAIN_COUNT : MAX_GLITTER_COUNT;
  const defaults = style === "sakura" ? SAKURA_COUNT : style === "rain" ? RAIN_COUNT : 400;
  return {
    count: Number.isInteger(count) ? inRange(count, 50, maximum, defaults) : defaults,
    size: inRange(size, 0.5, 2, 1),
    lift: inRange(lift, 0, 2, style === "rain" ? 0.2 : 1)
  };
}

export function resolveRainChamber(
  side: RainSide,
  changes: RainChamberOptions | undefined,
  fallback: Required<RainChamberOptions>
) {
  const max = side === "front" ? MAX_RAIN_FRONT_COUNT : MAX_RAIN_REAR_COUNT;
  return {
    count: Number.isInteger(changes?.count) ? inRange(changes?.count, 0, max, fallback.count) : fallback.count,
    speed: inRange(changes?.speed, 0.25, 2, fallback.speed),
    size: inRange(changes?.size, 0.5, 2, fallback.size),
    lift: inRange(changes?.lift, 0, 2, fallback.lift)
  };
}

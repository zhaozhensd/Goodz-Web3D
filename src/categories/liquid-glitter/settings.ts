export type GlitterOptions = {
  count?: number;
  size?: number;
  lift?: number;
};

export const MAX_GLITTER_COUNT = 1000;

export function resolveGlitterOptions({ count, size, lift }: GlitterOptions) {
  return {
    count: typeof count === "number" && Number.isInteger(count) && count >= 50 && count <= MAX_GLITTER_COUNT ? count : 400,
    size: typeof size === "number" && size >= 0.5 && size <= 2 ? size : 1,
    lift: typeof lift === "number" && lift >= 0 && lift <= 2 ? lift : 1
  };
}

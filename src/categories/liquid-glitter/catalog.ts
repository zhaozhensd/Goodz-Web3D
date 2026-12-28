import type { AcrylicItem } from "../acrylic/catalog";
import { BLOCK_CATEGORY, type BlockAssets } from "../acrylic-block/catalog";
import { assetUrl } from "../assetUrl";
import type { CatalogCategory } from "../types";
import type { GlitterOptions } from "./settings";

export const GLITTER_BLOCK_ID = "cube-002";
export const GLITTER_MODEL_URL = assetUrl(`assets/acrylic-block/${GLITTER_BLOCK_ID}.glb`);
export type LiquidGlitterItem = AcrylicItem & {
  glitterTextureUrl?: string;
  glitterOptions?: GlitterOptions;
  liquidColor?: string;
  settleSeconds?: number;
  liquidSpeed?: number;
};
export type LiquidGlitterCategory = CatalogCategory<LiquidGlitterItem, BlockAssets> & {
  id: "liquid_glitter";
};

export function resolveLiquidSpeed(value: unknown) {
  return typeof value === "number" && value >= 0.25 && value <= 2 ? value : 1;
}

const artwork = {
  liquidSpeed: 0.5,
  thumbnailUrl: assetUrl("assets/demo/acrylic/wts1-3/thumbnail.webp"),
  modelUrl: GLITTER_MODEL_URL,
  frontTextureUrl: assetUrl("assets/demo/acrylic/wts1-3/front.webp"),
  backTextureUrl: assetUrl("assets/demo/card/thbh1-56/front.webp")
};

export const LIQUID_GLITTER_CATEGORY: LiquidGlitterCategory = {
  id: "liquid_glitter",
  name: "流麻",
  sharedAssets: BLOCK_CATEGORY.sharedAssets,
  items: [
    {
      id: "demo-liquid-glitter",
      name: "九尾 · 星砂",
      code: "DEMO-LG01",
      ...artwork
    },
    {
      ...artwork,
      id: "demo-liquid-moon",
      name: "九尾 · 碧月",
      code: "DEMO-LG02",
      glitterTextureUrl: assetUrl("assets/demo/liquid-glitter/shapes.svg"),
      liquidColor: "#349FC745"
    }
  ]
};

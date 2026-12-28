import type { AcrylicItem } from "../acrylic/catalog";
import { BLOCK_CATEGORY, type BlockAssets } from "../acrylic-block/catalog";
import { assetUrl } from "../assetUrl";
import type { CatalogCategory } from "../types";

export const GLITTER_BLOCK_ID = "cube-002";
export type LiquidGlitterItem = AcrylicItem;
export type LiquidGlitterCategory = CatalogCategory<LiquidGlitterItem, BlockAssets> & {
  id: "liquid_glitter";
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
      thumbnailUrl: assetUrl("assets/demo/acrylic/wts1-3/thumbnail.webp"),
      modelUrl: assetUrl(`assets/acrylic-block/${GLITTER_BLOCK_ID}.glb`),
      frontTextureUrl: assetUrl("assets/demo/acrylic/wts1-3/front.webp"),
      backTextureUrl: assetUrl("assets/demo/card/thbh1-56/front.webp")
    }
  ]
};

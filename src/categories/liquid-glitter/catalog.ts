import type { AcrylicItem } from "../acrylic/catalog";
import { BLOCK_CATEGORY, type BlockAssets } from "../acrylic-block/catalog";
import { assetUrl } from "../assetUrl";
import type { CatalogCategory } from "../types";
import type { GlitterOptions, LiquidStyle, RainChamberOptions, RainSide } from "./settings";

export const GLITTER_BLOCK_ID = "cube-002";
export const GLITTER_MODEL_URL = assetUrl(`assets/acrylic-block/${GLITTER_BLOCK_ID}.glb`);
export type LiquidGlitterItem = Omit<AcrylicItem, "modelUrl"> & (
  | { liquidStyle: LiquidStyle }
  | { liquidStyle?: undefined; modelUrl: string }
) & {
  glitterTextureUrl?: string;
  glitterOptions?: GlitterOptions;
  rainChambers?: Partial<Record<RainSide, RainChamberOptions>>;
  liquidColor?: string;
  settleSeconds?: number;
  liquidSpeed?: number;
};
export type LiquidGlitterCategory = CatalogCategory<LiquidGlitterItem, BlockAssets> & {
  id: "liquid_glitter";
};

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
      id: "sakura",
      liquidStyle: "sakura",
      name: "樱花幻彩",
      code: "LIUMA-01",
      thumbnailUrl: assetUrl("assets/demo/liquid-glitter/thumbnail.webp"),
      frontTextureUrl: assetUrl("assets/demo/liquid-glitter/portrait.webp"),
      backTextureUrl: assetUrl("assets/demo/liquid-glitter/sakura.webp")
    },
    {
      id: "rain",
      liquidStyle: "rain",
      name: "雨幕流麻",
      code: "LIUMA-02",
      thumbnailUrl: assetUrl("assets/demo/liquid-glitter/rain-thumbnail.webp"),
      frontTextureUrl: assetUrl("assets/demo/liquid-glitter/rain-portrait.webp"),
      backTextureUrl: assetUrl("assets/demo/liquid-glitter/rain-garden.webp")
    },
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

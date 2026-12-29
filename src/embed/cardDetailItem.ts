import type { GoodzItem } from "../categories/catalog";
import { UNITY_FILM_FACE_003 } from "../categories/film/materials";
import { GLITTER_MODEL_URL, type LiquidGlitterItem } from "../categories/liquid-glitter/catalog";
import { resolveGlitterOptions, resolveLiquidSpeed } from "../categories/liquid-glitter/settings";
import {
  UGC_CARD_FRONT_CARD_LIT_MATERIALS,
  UGC_CARD_FRONT_MATERIALS
} from "../categories/ugc-card/materials";
import type { CardDetail, CardDetailResult, CardMaterialCollection } from "./cardDetailApi";

/** 谷子类型直接使用服务器返回的 type 字段（小写），不再做内部映射。 */
export type GoodzCategoryId =
  | "batchi"
  | "instant_film"
  | "acrylic"
  | "acrylic_stand"
  | "liquid_glitter"
  | "card"
  | "physical"
  | "ugc-badge"
  | "ugc-card";

const UGC_CARD_FRONT_MATERIAL_NAMES = new Set([
  ...UGC_CARD_FRONT_MATERIALS.map((material) => material.unityMaterialName),
  ...UGC_CARD_FRONT_CARD_LIT_MATERIALS.map((material) => material.unityMaterialName)
]);

export function mapCardTypeToCategoryId(
  card: CardDetail,
  materialCollection?: CardMaterialCollection | null
): GoodzCategoryId {
  const categoryId = card.type.toLowerCase() as GoodzCategoryId;
  // 服务端 type=card 但正面材质是 UGC 卡牌材质(Card_Lit / UGC 家族)时按 ugc-card 渲染。
  if (categoryId === "card") {
    const frontMaterial = materialCollection?.Front?.[0];
    if (frontMaterial && UGC_CARD_FRONT_MATERIAL_NAMES.has(frontMaterial)) {
      return "ugc-card";
    }
  }
  return categoryId;
}

function nonEmptyString(value: unknown) {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

export function buildItemFromCardDetail(
  categoryId: GoodzCategoryId,
  result: CardDetailResult
): GoodzItem {
  const { card, materials } = result;
  const base = {
    id: String(card.id),
    name: card.name,
    code: card.name,
    thumbnailUrl: card.base_img_ui
  };

  switch (categoryId) {
    case "acrylic":
      return {
        ...base,
        ...(card.thumbnail_region && { thumbnailRegion: card.thumbnail_region }),
        modelUrl: card.base_3d_web,
        frontTextureUrl: card.main_texture,
        backTextureUrl: card.main_texture_back ?? card.main_texture
      } as GoodzItem;

    case "liquid_glitter": {
      const frontTextureUrl = nonEmptyString(card.main_texture);
      const backTextureUrl = nonEmptyString(card.main_texture_back);
      const seconds = card.settle_seconds;
      const style = card.liquid_style ?? undefined;
      if (style !== undefined && style !== "sakura" && style !== "rain") {
        throw new Error("liquid_style must be sakura or rain");
      }
      if (!frontTextureUrl) throw new Error("liquid_glitter requires main_texture (front image URL)");
      if (!backTextureUrl) throw new Error("liquid_glitter requires main_texture_back (back image URL)");
      return {
        ...base,
        ...(style ? { liquidStyle: style } : { modelUrl: GLITTER_MODEL_URL }),
        ...(style === "rain" && {
          rainChambers: { front: card.rain_front ?? undefined, rear: card.rain_rear ?? undefined }
        }),
        frontTextureUrl,
        backTextureUrl,
        glitterTextureUrl: nonEmptyString(card.glitter_texture),
        glitterOptions: resolveGlitterOptions({
          count: card.glitter_count ?? undefined,
          size: card.glitter_size ?? undefined,
          lift: card.glitter_lift ?? undefined
        }, style),
        liquidColor: nonEmptyString(card.liquid_color),
        // 雨幕的默认油速要等确定前后腔后再取。
        liquidSpeed: style === "rain" ? card.liquid_speed ?? undefined : resolveLiquidSpeed(card.liquid_speed),
        settleSeconds: typeof seconds === "number" && seconds >= 1 && seconds <= 60 ? seconds : undefined
      } satisfies LiquidGlitterItem;
    }

    case "batchi":
      return {
        ...base,
        frontTextureUrl: card.main_texture,
        laserMaskTextureUrl: card.masking_ink_texture || undefined,
        hotStampingMaskTextureUrl: card.hot_stamping_texture || undefined,
        backAddTextureUrl: card.back_texture || undefined,
        materialCollection: materials ?? undefined
      } as GoodzItem;

    case "card":
      return {
        ...base,
        frontTextureUrl: card.main_texture,
        backTextureUrl: card.main_texture_back ?? "",
        materialCollection: materials ?? undefined,
        goodzMaterial: card.goodz_material || undefined,
        normalTextureUrl: card.normal_map_texture ?? "",
        laserMaskTextureUrl: card.masking_ink_texture ?? "",
        laserNormalTextureUrl: card.holographic_texture ?? "",
        glossOilMaskTextureUrl: card.gloss_varnish_texture ?? "",
        coatingMaskTextureUrl: card.coating_texture ?? "",
        refPatternNormalTextureUrl: card.refraction_pattern ?? "",
        refPatternMaskTextureUrl: card.refraction_pattern_mask ?? "",
        hotStampingMaskTextureUrl: card.hot_stamping_texture ?? "",
        backLaserMaskTextureUrl: card.masking_ink_texture_back ?? undefined,
        backGlossOilMaskTextureUrl: card.gloss_varnish_texture_back ?? undefined,
        backNormalTextureUrl: card.normal_map_texture_back ?? undefined
      } as GoodzItem;

    case "instant_film":
      return {
        ...base,
        frontConfig: materials?.Front?.[0] === "Mat_PolaroidFilmFace_003" ? UNITY_FILM_FACE_003 : undefined,
        frontTextureUrl: card.main_texture,
        hotStampingMaskTextureUrl: card.hot_stamping_texture || undefined,
        hotStampingNormalTextureUrl: card.normal_map_texture || undefined
      } as GoodzItem;

    case "acrylic_stand":
      return {
        ...base,
        ...(card.thumbnail_region && { thumbnailRegion: card.thumbnail_region }),
        modelUrl: card.base_3d_web,
        frontTextureUrl: card.main_texture
      } as GoodzItem;

    case "physical":
      return {
        ...base,
        displayType: "pack",
        frontTextureUrl: card.main_texture,
        backTextureUrl: card.main_texture_back ?? undefined,
        stickerTextureUrl: card.packStickerImg ?? card.main_texture_back ?? card.main_texture
      } as GoodzItem;

    case "ugc-badge":
      return {
        ...base,
        frontTextureUrl: card.main_texture,
        ...(card.main_texture_back ? { backTextureUrl: card.main_texture_back } : {}),
        ...(materials
          ? { materialCollection: materials }
          : {})
      } as GoodzItem;

    case "ugc-card":
      return {
        ...base,
        frontTextureUrl: card.main_texture,
        ...(card.normal_map_texture ? { normalTextureUrl: card.normal_map_texture } : {}),
        ...(card.masking_ink_texture ? { laserMaskTextureUrl: card.masking_ink_texture } : {}),
        ...(card.holographic_texture ? { laserNormalTextureUrl: card.holographic_texture } : {}),
        ...(card.gloss_varnish_texture ? { glossOilMaskTextureUrl: card.gloss_varnish_texture } : {}),
        ...(card.hot_stamping_texture ? { hotStampingMaskTextureUrl: card.hot_stamping_texture } : {}),
        ...(card.refraction_pattern ? { refPatternNormalTextureUrl: card.refraction_pattern } : {}),
        ...(card.refraction_pattern_mask ? { refPatternMaskTextureUrl: card.refraction_pattern_mask } : {}),
        ...(card.main_texture_back ? { backTextureUrl: card.main_texture_back } : {}),
        ...(card.masking_ink_texture_back ? { backLaserMaskTextureUrl: card.masking_ink_texture_back } : {}),
        ...(card.gloss_varnish_texture_back ? { backGlossOilMaskTextureUrl: card.gloss_varnish_texture_back } : {}),
        ...(card.normal_map_texture_back ? { backNormalTextureUrl: card.normal_map_texture_back } : {}),
        ...(materials
          ? { materialCollection: materials }
          : {})
      } as GoodzItem;

    default:
      throw new Error(`Unsupported category: ${categoryId satisfies never}`);
  }
}

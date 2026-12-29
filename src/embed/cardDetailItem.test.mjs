import assert from "node:assert/strict";
import test from "node:test";
import { access } from "node:fs/promises";
import { rainLayerCount, resolveLiquidSpeed, resolveRainChamber } from "../categories/liquid-glitter/settings.ts";
import { GLITTER_MODEL_URL, LIQUID_GLITTER_CATEGORY } from "../categories/liquid-glitter/catalog.ts";
import { buildItemFromCardDetail, mapCardTypeToCategoryId } from "./cardDetailItem.ts";

const card = {
  id: 42,
  name: "星砂",
  type: "liquid_glitter",
  base_img_ui: "thumb.webp",
  main_texture: "front.webp",
  main_texture_back: "back.webp"
};

test("流麻使用内置模型，保留商品编号、前后图和自定义亮片与液体颜色", () => {
  const category = mapCardTypeToCategoryId(card);
  assert.equal(category, "liquid_glitter");
  const item = buildItemFromCardDetail(category, {
    card: { ...card, glitter_texture: " shapes.svg ", liquid_color: " #349FC745 " }
  });
  assert.equal(item.id, "42");
  assert.equal(item.modelUrl, GLITTER_MODEL_URL);
  assert.equal(item.frontTextureUrl, card.main_texture);
  assert.equal(item.backTextureUrl, card.main_texture_back);
  assert.equal(item.glitterTextureUrl, "shapes.svg");
  assert.equal(item.liquidColor, "#349FC745");
});

test("樱花和雨幕使用分层印刷图，按款式校验粒子数，无需方砖模型", async () => {
  for (const [style, initial, max] of [["sakura", 10500, 15000], ["rain", 7250, 10000]]) {
    const demo = LIQUID_GLITTER_CATEGORY.items.find(item => item.id === style);
    assert.equal(demo.liquidStyle, style);
    for (const url of [demo.thumbnailUrl, demo.frontTextureUrl, demo.backTextureUrl]) {
      await access(new URL(`../../public${url}`, import.meta.url));
    }
    const build = glitter_count => buildItemFromCardDetail("liquid_glitter", {
      card: { ...card, liquid_style: style, glitter_count }
    });
    assert.equal(build().liquidStyle, style);
    assert.equal(build().modelUrl, undefined);
    assert.deepEqual(build().glitterOptions, { count: initial, size: 1, lift: style === "rain" ? 0.2 : 1 });
    assert.equal(build(max).glitterOptions.count, max);
    assert.equal(build(max + 1).glitterOptions.count, initial);
  }
  assert.equal(rainLayerCount(7250, true), 50);
  assert.equal(rainLayerCount(7250, false), 7200);
  assert.equal(rainLayerCount(50, true), 1);
  for (const total of [0, 50, 3017, 10000]) {
    assert.equal(rainLayerCount(total, true) + rainLayerCount(total, false), total);
  }
  assert.throws(() => buildItemFromCardDetail("liquid_glitter", { card: { ...card, liquid_style: "unknown" } }), /liquid_style/);
});

test("雨幕未指定有效油速时按腔使用默认值，显式全局油速仍适用于两腔", () => {
  const speeds = item => ["front", "rear"].map(side => resolveLiquidSpeed(item.liquidSpeed, side));
  const build = liquid_speed => buildItemFromCardDetail("liquid_glitter", {
    card: { ...card, liquid_style: "rain", liquid_speed }
  });
  assert.deepEqual(speeds(LIQUID_GLITTER_CATEGORY.items.find(item => item.id === "rain")), [0.5, 1.2]);
  for (const value of [undefined, null, "1", 0, 3]) {
    assert.deepEqual(speeds(build(value)), [0.5, 1.2]);
  }
  assert.deepEqual(speeds(build(1)), [1, 1]);
});

test("雨幕按腔覆盖油速、数量、尺寸和力度，非法值只回退对应字段", () => {
  const source = {
    ...card, liquid_style: "rain", liquid_speed: .5, glitter_count: 6000, glitter_lift: 1.2, glitter_size: .75,
    rain_front: { speed: .25, count: 0, size: 2, lift: 0 },
    rain_rear: { speed: 2, count: 10000, size: 1.5 }
  };
  const item = buildItemFromCardDetail("liquid_glitter", { card: source });
  const initial = side => resolveRainChamber(side, item.rainChambers[side], {
    ...item.glitterOptions, speed: resolveLiquidSpeed(item.liquidSpeed, side),
    count: rainLayerCount(item.glitterOptions.count, side === "front")
  });
  const front = initial("front"), rear = initial("rear");
  assert.deepEqual(front, source.rain_front);
  assert.deepEqual(rear, { ...source.rain_rear, lift: 1.2 });
  assert.deepEqual(resolveRainChamber("front", { count: 256 }, front), { ...front, count: 256 });
  assert.deepEqual(resolveRainChamber("rear", { lift: 0.2 }, rear), { ...rear, lift: 0.2 });
  assert.deepEqual(resolveRainChamber("front", { count: 257, speed: "1", lift: -1, size: 3 }, front), front);
  for (const count of [1.5, 10001, -1, null]) {
    assert.deepEqual(resolveRainChamber("rear", { count }, rear), rear);
  }
  assert.equal(buildItemFromCardDetail("liquid_glitter", {
    card: { ...source, liquid_style: "sakura" }
  }).rainChambers, undefined);
});

test("流麻支持自定义沉降秒数，非法值保留默认沉速", () => {
  function seconds(value) {
    return buildItemFromCardDetail("liquid_glitter", { card: { ...card, settle_seconds: value } }).settleSeconds;
  }
  for (const value of [1, 4.5, 60]) assert.equal(seconds(value), value);
  for (const value of [undefined, null, "4", 0, -1, 61, Infinity, NaN]) assert.equal(seconds(value), undefined);
});

test("流麻油速可独立调整，省略或无效时使用原速", () => {
  function speed(value) {
    return buildItemFromCardDetail("liquid_glitter", { card: { ...card, liquid_speed: value } }).liquidSpeed;
  }
  for (const value of [0.25, 0.5, 1, 2]) assert.equal(speed(value), value);
  for (const value of [undefined, null, "0.5", 0, 0.24, 2.01, Infinity, NaN]) assert.equal(speed(value), 1);
});

test("流麻的亮片数量、大小、扬起力度独立校验，允许零力度", () => {
  function options(glitter_count, glitter_size, glitter_lift) {
    return buildItemFromCardDetail("liquid_glitter", {
      card: { ...card, glitter_count, glitter_size, glitter_lift }
    }).glitterOptions;
  }
  const defaults = { count: 400, size: 1, lift: 1 };
  assert.deepEqual(options(), defaults);
  assert.deepEqual(options(50, 0.5, 0), { count: 50, size: 0.5, lift: 0 });
  assert.deepEqual(options(1000, 2, 2), { count: 1000, size: 2, lift: 2 });
  assert.deepEqual(options(600.5, 1.5, 0.8), { count: 400, size: 1.5, lift: 0.8 });
  assert.deepEqual(options(49, 0.4, -1), defaults);
  assert.deepEqual(options(1001, 2.1, 2.1), defaults);
  assert.deepEqual(options("50", "1.5", "0"), defaults);
});

test("流麻忽略空白和非字符串选项，缺少任一主图时指出字段名", () => {
  for (const value of [undefined, null, "  ", 0]) {
    const item = buildItemFromCardDetail("liquid_glitter", {
      card: { ...card, glitter_texture: value, liquid_color: value }
    });
    assert.equal(item.glitterTextureUrl, undefined);
    assert.equal(item.liquidColor, undefined);
    for (const field of ["main_texture", "main_texture_back"]) {
      assert.throws(
        () => buildItemFromCardDetail("liquid_glitter", { card: { ...card, [field]: value } }),
        new RegExp(`\\b${field}\\b`)
      );
    }
  }
});

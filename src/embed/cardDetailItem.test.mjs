import assert from "node:assert/strict";
import test from "node:test";
import { LIQUID_GLITTER_CATEGORY } from "../categories/liquid-glitter/catalog.ts";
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
  assert.equal(item.modelUrl, LIQUID_GLITTER_CATEGORY.items[0].modelUrl);
  assert.equal(item.frontTextureUrl, card.main_texture);
  assert.equal(item.backTextureUrl, card.main_texture_back);
  assert.equal(item.glitterTextureUrl, "shapes.svg");
  assert.equal(item.liquidColor, "#349FC745");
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

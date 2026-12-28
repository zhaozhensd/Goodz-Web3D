import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { installBabylonRgbdTextureGuard } from "./babylonRgbdTextureGuard.ts";

// 与 tsx 加载的保护代码使用同一个 Babylon 模块实例。
const load = createRequire(import.meta.url);
const { NullEngine } = load("@babylonjs/core/Engines/nullEngine.js");
const { GetEnvironmentBRDFTexture } = load("@babylonjs/core/Misc/brdfTextureTools.js");
const { RGBDTextureTools } = load("@babylonjs/core/Misc/rgbdTextureTools.js");
const { Scene } = load("@babylonjs/core/scene.js");

test("Babylon 内置查找表保留 RGBD 编码，重复恢复不会重复登记", (t) => {
  installBabylonRgbdTextureGuard();
  const engine = new NullEngine();
  t.after(() => engine.dispose());
  const scene = new Scene(engine);
  const texture = GetEnvironmentBRDFTexture(scene);
  assert.ok(texture.isRGBD);
  const internal = texture.getInternalTexture();
  assert.ok(engine.getLoadedTexturesCache().includes(internal));
  RGBDTextureTools.ExpandRGBDTexture(texture);
  assert.equal(engine.getLoadedTexturesCache().filter((item) => item === internal).length, 1);
});

import type { Texture } from "@babylonjs/core/Materials/Textures/texture.js";
import { Effect } from "@babylonjs/core/Materials/effect.js";
import { RGBDTextureTools } from "@babylonjs/core/Misc/rgbdTextureTools.js";

const BABYLON_BRDF_TEXTURE_PREFIXES = [
  "EnvironmentBRDFTexture",
  "EnvironmentFuzzBRDFTexture",
  "OpenPBREnvironmentBRDFTexture"
] as const;

let installed = false;

function isBabylonBrdfTexture(texture: Texture) {
  // CreateFromBase64String 会把 data: 前缀加到贴图名上。
  const name = texture.name.replace(/^data:/, "");
  return BABYLON_BRDF_TEXTURE_PREFIXES.some((prefix) => name.startsWith(prefix));
}

function isDisposedRgbdPostProcessError(error: unknown) {
  return (
    error instanceof TypeError &&
    error.message.includes("postProcessManager") &&
    error.stack?.includes("rgbdTextureTools")
  );
}

export function installBabylonRgbdTextureGuard() {
  if (installed) {
    return;
  }

  installed = true;
  const expandRgbdTexture = RGBDTextureTools.ExpandRGBDTexture.bind(RGBDTextureTools);
  const executeWhenCompiled = Effect.prototype.executeWhenCompiled;

  RGBDTextureTools.ExpandRGBDTexture = (texture: Texture) => {
    const scene = texture.getScene();
    if (!scene || scene.isDisposed || texture.getInternalTexture() === null) {
      return;
    }

    // 内置查找表保留 RGBD 编码，跳过异步解码时也要让引擎能在上下文恢复后重建它。
    if (isBabylonBrdfTexture(texture)) {
      const internal = texture.getInternalTexture();
      const cache = scene.getEngine().getLoadedTexturesCache();
      if (internal && !cache.includes(internal)) cache.push(internal);
      return;
    }

    expandRgbdTexture(texture);
  };

  Effect.prototype.executeWhenCompiled = function (this: Effect, func: (effect: Effect) => void) {
    executeWhenCompiled.call(this, (effect) => {
      try {
        func(effect);
      } catch (error) {
        if (isDisposedRgbdPostProcessError(error)) {
          return;
        }

        throw error;
      }
    });
  };
}

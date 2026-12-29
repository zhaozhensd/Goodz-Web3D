import { UniversalCamera } from "@babylonjs/core/Cameras/universalCamera";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { USE_IOS_WEBKIT_SAFE_MODE } from "../../config/unityScene";
import { applyUnityLinearResolve } from "../../rendering/postProcessing";
import { createCardBagEngine } from "../../runtime/cardBagEngine";
import { createTurntableGestureController } from "../../runtime/interaction/turntableGesture";
import { createCardBagViewerLifecycle } from "../../runtime/lifecycle/cardBagViewerLifecycle";
import { assertViewerCanvasConnected, disposeBabylonRuntimeResources } from "../../runtime/lifecycle/viewerResourceLifecycle";
import type { ViewerRuntime } from "../../runtime/viewerTypes";
import type { CategoryViewerOptions } from "../types";
import type { LiquidGlitterItem } from "./catalog";
import { createLiumaCard } from "./card";
import {
  rainLayerCount, resolveGlitterOptions, resolveLiquidSpeed, resolveRainChamber, type RainSide
} from "./settings";
import "./controls.css";

export async function createLiumaViewer(
  canvas: HTMLCanvasElement,
  item: LiquidGlitterItem,
  options: CategoryViewerOptions = {}
): Promise<ViewerRuntime> {
  const minRatio = USE_IOS_WEBKIT_SAFE_MODE ? 1 : 1.5;
  const renderDevicePixelRatio = options.renderDevicePixelRatio ?? Math.min(2, Math.max(minRatio, window.devicePixelRatio));
  const engine = await createCardBagEngine({
    canvas, item, renderDevicePixelRatio, signal: options.signal, loadingTimeline: options.loadingTimeline,
    debugPrefix: "liuma.", engineAntialias: true, postProcessingEnabled: true, restoreNativeContext: true
  });
  const scene = new Scene(engine);
  let gestureForCleanup: ReturnType<typeof createTurntableGestureController> | undefined;
  try {
    const gallery = canvas.classList.contains("viewer-canvas");
    const rain = item.liquidStyle === "rain";
    (window as Window & { __scene?: Scene }).__scene = scene;
    scene.clearColor = gallery || options.transparentBackground ? new Color4(0, 0, 0, 0)
      : rain ? new Color4(.005, .012, .018, 1) : new Color4(.018, .013, .024, 1);
    scene.skipPointerMovePicking = true;
    const camera = new UniversalCamera("liuma-camera", new Vector3(0, 0, -7), scene);
    camera.fov = Math.PI / 6;
    camera.minZ = 0.1;
    camera.maxZ = 50;
    applyUnityLinearResolve(scene, camera, engine);

    const { root, layers: meshes } = rain
      ? await (await import("./rain/card")).createRainCard(scene, item)
      : await createLiumaCard(scene, item);
    assertViewerCanvasConnected(canvas, options.signal);
    if (gallery) {
      canvas.classList.add("liuma-stage");
      if (rain) canvas.classList.add("liuma-rain");
      scene.onDisposeObservable.addOnce(() => canvas.classList.remove("liuma-stage", "liuma-rain"));
    }
    const pivot = new TransformNode("liuma-turntable", scene);
    root.parent = pivot;
    const gesture = createTurntableGestureController({
      canvas, objectRoot: pivot, localEulerDegrees: Vector3.Zero(), initialYawDegrees: 0
    });
    gestureForCleanup = gesture;
    const defaults = resolveGlitterOptions(item.glitterOptions ?? {}, item.liquidStyle);
    const layers = meshes.map(({ simulation, flakes }) => {
      const side: RainSide | undefined = "front" in simulation ? (simulation.front ? "front" : "rear") : undefined;
      const speed = resolveLiquidSpeed(item.liquidSpeed, side);
      const settings = side ? resolveRainChamber(side, item.rainChambers?.[side], {
        ...defaults, speed, count: rainLayerCount(defaults.count, side === "front")
      }) : { ...defaults, speed };

      function sync() {
        const { count, size } = settings;
        simulation.setOptions(count, size);
        // Babylon 的强制实例数为零时仍会绘制原网格，须同时关闭直接和折射绘制。
        flakes.setEnabled(count > 0);
        flakes.forcedInstanceCount = count;
        if (!count) return;
        flakes.thinInstancePartialBufferUpdate("seed", count, 0);
        flakes.thinInstancePartialBufferUpdate("particle", count, 0);
      }
      sync();
      engine.onContextRestoredObservable.add(sync);
      return { simulation, flakes, side, settings, sync };
    });

    let roll = 0;
    let turnElapsed = 1;
    let inverted = false;
    let shakeLeft = 0;
    const region = { current: options.displayRegion };
    const frameCard = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const area = region.current;
      const width = Math.max(1, area?.width ?? w - 32);
      const height = Math.max(1, area?.width ?? h - (gallery ? Math.min(158, h * 0.35) : 28));
      // 转过对角线后保持取景，避免横向时镜头来回推拉。
      const angle = Math.acos(Math.min(1, Math.abs(Math.cos(roll))));
      const span = (a: number, b: number) =>
        Math.hypot(a, b) * Math.cos(Math.max(0, Math.atan2(b, a) - angle));
      const unitsPerPixel = rain
        ? Math.max(3.18 / width, 3.6 / height)
        : Math.max(span(2.09, 3.09) / width, span(3.09, 2.09) / height) * 1.05;
      const distance = h * unitsPerPixel / (2 * Math.tan(camera.fov / 2));
      camera.position.set(
        (w / 2 - (area?.center.x ?? w / 2)) * unitsPerPixel,
        ((area?.center.y ?? h / 2) - h / 2) * unitsPerPixel - (rain ? .107 * Math.cos(roll) : 0),
        -distance - 0.1
      );
    };

    const invertLiquidGlitter = () => {
      if (turnElapsed < 1) return;
      inverted = !inverted;
      if (rain) {
        roll = inverted ? -Math.PI : 0;
        frameCard();
      } else {
        turnElapsed = 0;
      }
    };
    let yaw = 0, pitch = 0, stir = 0;

    const renderFrame = () => {
      const dt = Math.min(engine.getDeltaTime() * 0.001, 0.2);
      gesture.applyRotation();
      // 以转台实际角位移带动液体，手势和 SDK 旋转使用同样的力度。
      const delta = pivot.rotation.y - yaw;
      const angle = Math.hypot(Math.atan2(Math.sin(delta), Math.cos(delta)), pivot.rotation.x - pitch);
      yaw = pivot.rotation.y;
      pitch = pivot.rotation.x;
      const turn = Math.min(1, angle * 1.4);
      if (!rain) {
        stir = Math.min(1, stir * Math.exp(-5 * dt) + turn);
        if (stir < .001) stir = 0;
      }
      if (turnElapsed < 1) {
        turnElapsed = Math.min(1, turnElapsed + dt / 1.45);
        // 往返倒置时沿原路翻回，避免液体每次都被带向同一侧。
        const progress = inverted ? turnElapsed : 1 - turnElapsed;
        roll = -Math.PI * 0.5 * (1 - Math.cos(Math.PI * progress));
        frameCard();
      }
      shakeLeft = Math.max(0, shakeLeft - dt);
      const wave = Math.sin(shakeLeft * Math.PI * 6) * shakeLeft;
      root.rotation.set(wave * 0.14 - (rain ? 0.105 : 0), wave * 0.24, roll + wave * 0.075);
      root.position.set(wave * 0.052, wave * 0.08, 0);
      // 世界重力转到圆盘局部坐标，雨幕夹层还需要法向分量。
      const m = root.computeWorldMatrix(true).m;
      const motion = Math.min(1, shakeLeft * 3 + stir);
      for (const { simulation, flakes, settings } of layers) {
        if (!settings.count) continue;
        // 雨幕按真实时间推进，油速只改变各腔的阻力与余流。
        const elapsed = rain ? dt : dt * settings.speed;
        const steps = Math.ceil(elapsed * 30);
        const agitation = motion * settings.lift;
        const resting = simulation.settled;
        for (let i = 0; i < steps; i++) {
          // 转台角位移是这一帧的总量，拆步时仅注入一次。
          simulation.step(elapsed / steps, -m[1], -m[5], agitation, -m[9], settings.speed, i === 0 ? turn * settings.lift : 0);
        }
        if (!resting || !simulation.settled) flakes.thinInstancePartialBufferUpdate("particle", simulation.count, 0);
      }
      scene.render();
    };

    frameCard();
    renderFrame();
    engine.runRenderLoop(renderFrame);
    // 剪影材质不含亮片的实例变换，只用真实外壳确定轮廓。
    const loadedMeshes = scene.meshes.filter(mesh => mesh.layerMask !== 0 && !layers.some(l => l.flakes === mesh));
    const runtime: ViewerRuntime = createCardBagViewerLifecycle({
      canvas, engine, scene, gesture, renderFrame, loadedMeshes,
      renderDevicePixelRatio,
      displayRegionRef: region, scheduleMobileFraming: frameCard, cancelMobileFraming: () => {},
      debugEventName: (event) => `liuma.${event}`
    });
    runtime.invertLiquidGlitter = invertLiquidGlitter;
    runtime.shakeLiquidGlitter = () => { shakeLeft = 1; };
    runtime.setLiquidSpeed = value => {
      for (const { side, settings } of layers) settings.speed = resolveLiquidSpeed(value, side);
    };
    runtime.setGlitterOptions = changes => {
      const values = resolveGlitterOptions(changes, item.liquidStyle);
      for (const { side, settings, sync } of layers) {
        const { count, size } = settings;
        if (changes.count !== undefined) settings.count = side ? rainLayerCount(values.count, side === "front") : values.count;
        if (changes.size !== undefined) settings.size = values.size;
        if (changes.lift !== undefined) settings.lift = values.lift;
        if (settings.count !== count || settings.size !== size) sync();
      }
    };
    if (rain) runtime.setRainChamber = (side, changes) => {
      const layer = layers.find(entry => entry.side === side);
      if (!layer) return;
      const { settings, sync } = layer;
      const { count, size } = settings;
      Object.assign(settings, resolveRainChamber(side, changes, settings));
      if (settings.count !== count || settings.size !== size) sync();
    };
    return runtime;
  } catch (error) {
    disposeBabylonRuntimeResources({ engine, scene, gesture: gestureForCleanup });
    throw error;
  }
}

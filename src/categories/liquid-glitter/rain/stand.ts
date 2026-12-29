import type { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { createRoundedBoxData } from "../roundedBox";
import { RAIN_FACE_Z } from "./chamber";

type Profile = [radius: number, height: number][];

export function createStand(
  scene: Scene, disc: TransformNode, root: TransformNode,
  glass: ShaderMaterial, wall: ShaderMaterial, splash: ShaderMaterial
) {
  const positions: number[] = [], indices: number[] = [];
  // 截面绕竖轴旋转，合并相同材质的几何体。
  function turn(profile: Profile, segments: number, x = 0, z = 0) {
    for (let j = 0; j < profile.length; j++) {
      const [r, y] = profile[j];
      const start = positions.length / 3;
      for (let i = 0; i < segments; i++) {
        const a = i * 2 * Math.PI / segments;
        positions.push(x + r * Math.cos(a), y, z + r * Math.sin(a));
        if (j === 0) continue;
        const k = start + i, next = start + (i + 1) % segments;
        indices.push(k - segments, next - segments, k, next - segments, next, k);
      }
    }
  }
  function build(name: string, parent: TransformNode, material = glass) {
    const mesh = new Mesh(name, scene);
    const data = new VertexData();
    data.positions = new Float32Array(positions);
    data.indices = indices.slice();
    data.normals = [];
    VertexData.ComputeNormals(data.positions, data.indices, data.normals);
    data.applyToMesh(mesh);
    mesh.material = material;
    mesh.parent = parent;
    positions.length = indices.length = 0;
    return mesh;
  }

  const h = RAIN_FACE_Z;
  turn([[.996, -h], [1., -h - .005], [1.012, -h - .005], [1.021, -h], [1.027, -h + .011],
    [1.027, -h + .02], [1.027, h - .02], [1.027, h - .011], [1.021, h], [1.012, h + .005],
    [1., h + .005], [.996, h], [.996, -h]], 192);
  const rim = build("rain-rim", disc, wall);
  rim.rotation.x = Math.PI / 2;
  rim.alphaIndex = 1;

  turn([[0, -.105], [1.044, -.105], [1.08, -.105], [1.097, -.09], [1.1, -.074],
    [1.1, -.021], [1.093, -.007], [1.08, 0], [1.04, 0], [0, 0]], 144);
  // 同一圈水波可以穿过几处落点，保留波纹之间的透明台面。
  for (const [x, z, r] of [
    [-.64, -.49, .184], [-.64, -.49, .27], [-.05, -.73, .226],
    [.57, -.365, .207], [.57, -.365, .362]
  ]) {
    turn([[r - .014, 0], [r - .006, .005], [r, .006], [r + .011, 0]], 80, x, z);
  }
  const base = build("rain-base", root);
  base.position.y = -1.375;
  base.alphaIndex = 2;

  // 透明插脚伸进圆座，支撑盘底两侧。
  const slot = createRoundedBoxData(1.08, .19, h * 2 * disc.scaling.z + .038, 4, .014);
  positions.push(...slot.positions);
  indices.push(...slot.indices);
  const foot = build("rain-foot", root);
  foot.position.y = base.position.y + .022;
  foot.alphaIndex = 1;

  // 长水花在细颈上托起圆头，矮水花更接近水珠，轴线都垂直于座面。
  for (const [x, z, height, width] of [
    [-.94, -.25, .47, .067], [-.68, -.59, .36, .083], [-.29, -.43, .22, .08],
    [-.05, -.8, .406, .096], [.385, -.7, .207, .077], [.63, -.31, .335, .077], [.945, -.22, .212, .075]
  ]) {
    const profile: Profile = height > .3
      ? [[1.52, 0], [.84, .04], [.43, .12], [.35, .2], [.44, .32], [.74, .51],
        [.96, .67], [1, .76], [.95, .84], [.76, .925], [.42, .98], [0, 1]]
      : [[.89, 0], [.51, .07], [.64, .16], [.88, .31], [1, .53], [.94, .72],
        [.79, .85], [.52, .95], [.28, .986], [0, 1]];
    turn(profile.map(([r, y]) => [width * r, height * y]), 32, x, z);
  }
  const splashes = build("rain-splashes", root, splash);
  splashes.position.y = base.position.y;
  splashes.alphaIndex = 3;
  return splashes;
}

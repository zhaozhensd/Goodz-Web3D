import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";

/** 用一张合并网格塑出胶滴的鼓面和收细的拖尾，侧视时仍有轮廓。 */
export function createRaindrops(scene: Scene) {
  const positions: number[] = [], indices: number[] = [];
  function bead(x: number, y: number, radius: number, tail = 0, drift = 0) {
    const width = radius > .03 ? 22 : 12;
    const height = tail > .14 ? 32 : 14;
    const stretch = Math.min(1, tail / (3 * radius));
    const neck = 1 - .58 * stretch;
    for (let j = 0; j <= height; j++) {
      // 保留下方珠头和上方小圆帽，在两者之间逐渐收窄成一条浅水道。
      const t = .5 - .5 * Math.cos(j / height * Math.PI);
      const dy = (2 * radius + tail) * t - radius;
      const cap = Math.max(0, -dy / radius, 1 - (radius + tail - dy) / (neck * radius));
      const stem = 1 - Math.exp(-.94 * Math.max(0, dy / radius) ** 2);
      const widthScale = 1 - stem * (1 - neck) * (1 + .115 * Math.sin(13 * t + 9 * x));
      const w = radius * Math.sqrt(Math.max(0, 1 - cap * cap)) * widthScale;
      const cx = x + drift * t + radius * .1 * stretch * Math.sin(11 * t + x * 9);
      const cy = y + dy;
      for (let i = 0; i <= width; i++) {
        const angle = (i / width - .5) * Math.PI;
        const k = positions.length / 3;
        positions.push(cx + w * Math.sin(angle), cy, -w * (.72 - .29 * stem * stretch) * Math.cos(angle));
        if (i < width && j < height) {
          const next = k + width + 1;
          indices.push(k, k + 1, next, k + 1, next + 1, next);
        }
      }
    }
  }

  // 主水痕分布在伞柄外侧、衣襟和发梢旁，珠头位置以圆盘半径为单位。
  bead(-.616, -.335, .045, .246, -.038);
  bead(.308, -.554, .04, .311, .022);
  bead(.69, -.146, .055, .266, .042);
  bead(-.76, -.425, .025, .176, -.012);
  bead(.49, -.42, .022, .124, .016);
  bead(.61, -.49, .014, .158, .021);

  // 几组短痕和散珠之间保留大块空白。
  for (const [x, y, radius, tail] of [
    [-.68, .44, .021, .084], [-.52, .615, .018, .054], [-.56, .708, .013],
    [-.379, .705, .016, .103], [-.24, .823, .009], [-.166, .662, .011],
    [.027, .686, .022, .048], [.072, .633, .01], [.26, .79, .031, .102],
    [.27, .716, .012], [.425, .695, .022, .056], [.585, .632, .014],
    [.765, .385, .023, .106], [.793, .324, .012], [.89, .24, .017],
    [.84, -.05, .015], [.808, -.22, .019, .046], [.829, -.265, .009],
    [-.874, .015, .022], [-.813, -.179, .014], [-.623, -.617, .013],
    [-.544, -.648, .022, .068], [-.53, -.735, .014], [-.14, -.659, .026, .049],
    [-.157, -.744, .013], [.008, -.565, .012], [.236, -.72, .016], [.42, -.627, .012]
  ]) bead(x, y, radius, tail);
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.normals = [];
  VertexData.ComputeNormals(positions, indices, data.normals);
  const mesh = new Mesh("rain-water", scene);
  data.applyToMesh(mesh);
  return mesh;
}

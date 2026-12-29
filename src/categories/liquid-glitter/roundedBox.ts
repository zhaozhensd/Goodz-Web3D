export function createRoundedBoxData(
  width: number,
  height: number,
  depth: number,
  segments: number,
  radius: number
) {
  const s = Math.max(4, Math.floor(segments) * 2 + 1); // 奇数分段，确保倒角两侧的法线连续。
  const gridCount = s + 1;
  const f = 0.5 / s;
  const r = Math.min(radius, width * 0.5 - 1e-4, height * 0.5 - 1e-4, depth * 0.5 - 1e-4);
  const core = [width * 0.5 - r, height * 0.5 - r, depth * 0.5 - r];

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const faces = [
    { axis: 0, sign: 1, uAxis: 1, vAxis: 2 },
    { axis: 0, sign: -1, uAxis: 2, vAxis: 1 },
    { axis: 1, sign: 1, uAxis: 0, vAxis: 2 },
    { axis: 1, sign: -1, uAxis: 0, vAxis: 2 },
    { axis: 2, sign: 1, uAxis: 0, vAxis: 1 },
    { axis: 2, sign: -1, uAxis: 0, vAxis: 1 }
  ];

  const cu = [0, 0, 0];
  for (const face of faces) {
    const base = positions.length / 3;
    for (let j = 0; j < gridCount; j++) {
      const tv = j / s;
      for (let i = 0; i < gridCount; i++) {
        const tu = i / s;
        cu[face.axis] = 0.5 * face.sign;
        cu[face.uAxis] = tu - 0.5;
        cu[face.vAxis] = tv - 0.5;

        const lx0 = cu[0] - Math.sign(cu[0]) * f;
        const ly0 = cu[1] - Math.sign(cu[1]) * f;
        const lz0 = cu[2] - Math.sign(cu[2]) * f;
        const len = Math.hypot(lx0, ly0, lz0) || 1;
        const lx = lx0 / len, ly = ly0 / len, lz = lz0 / len;

        const px = core[0] * Math.sign(cu[0]) + lx * r;
        const py = core[1] * Math.sign(cu[1]) + ly * r;
        const pz = core[2] * Math.sign(cu[2]) + lz * r;
        positions.push(px, py, pz);
        normals.push(lx, ly, lz);
      }
    }

    for (let j = 0; j < s; j++) {
      for (let i = 0; i < s; i++) {
        const a = base + j * gridCount + i;
        const b = a + 1;
        const c = a + gridCount;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices
  };
}

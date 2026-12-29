import { HALF_CHAMBER, RAIN_FACE_Z } from "./chamber";

// 盘面折射率约 1.49，光栅采样和画芯投影沿同一条折射方向。
export const localView = `
vec2 viewOffset() {
  vec3 eye = -normalize(worldView[3].xyz);
  vec2 slope = vec2(dot(eye, normalize(worldView[0].xyz)), dot(eye, normalize(worldView[1].xyz)));
  return slope * inversesqrt(2.22 - dot(slope, slope));
}`;

export const foilShader = {
  vertexSource: `
precision highp float;
attribute vec3 position;
attribute vec4 particle;
attribute vec4 seed;
uniform mat4 worldView;
uniform mat4 projection;
uniform float centerZ;
uniform float lightShift;
varying vec2 vPlane;
varying vec4 vTint;
varying vec3 vGlint;
${localView}
void main() {
  float angle = seed.x * 6.283185 + particle.w * 0.32;
#ifdef SHARD
  vec2 shape = vec2(1., 0.47 + 0.43 * seed.z);
#else
  vec2 shape = vec2(1.);
#endif
  // 贴近隔板时自然放平，片角也不能穿出油腔。
  float clearance = ${HALF_CHAMBER} - abs(particle.z - centerZ);
  float tilt = clamp(clearance / (1.36 * seed.w * shape.y), 0., 1.);
  float roll = sin(sin(particle.w) * (0.46 + 1.05 * seed.y)) * tilt;
  vec3 tangent = vec3(cos(angle), sin(angle), 0.);
  vec3 bitangent = vec3(vec2(-tangent.y, tangent.x) * sqrt(1. - roll * roll), roll);
  vPlane = position.xy * 1.36;
  vec3 p = particle.xyz + (tangent * vPlane.x * shape.x + bitangent * vPlane.y * shape.y) * seed.w;
  vec3 n = normalize(mat3(worldView) * cross(bitangent, tangent));
  vec3 v = -normalize((worldView * vec4(particle.xyz, 1.)).xyz);
  vec3 r = reflect(-v, n);
  float key = dot(r, vec3(0.86, 0.5, 0.1)) + 0.36 + lightShift;
  float fill = dot(r, vec3(-0.42, 0.88, 0.15)) - 0.23 - lightShift * 0.7;
  float d = min(abs(key), abs(fill) * 1.25);
  float flash = exp(-d * d * 350.) * smoothstep(-0.3, 0.3, -r.z);
  vec3 film = 0.5 + 0.5 * cos(6.283185 * (seed.z + dot(r, vec3(.63, .27, .81)) + vec3(0., .67, .33)));
  vGlint = vec3(flash, seed.x, seed.z);
#ifdef SHARD
  vTint = vec4(0.18 + 0.29 * film, 0.24 + 0.24 * seed.y);
#else
  vTint = vec4(vec3(.64,.70,.72) + 0.24 * film, 0.36 + 0.38 * seed.y);
#endif
#ifdef REFRACTION
  gl_Position = vec4(p.xy + viewOffset() * (p.z + ${RAIN_FACE_Z}), p.z, 1.);
#else
  gl_Position = projection * worldView * vec4(p, 1.);
#endif
}`,
  fragmentSource: `
precision highp float;
varying vec2 vPlane;
varying vec4 vTint;
varying vec3 vGlint;
void main() {
  vec2 p = vPlane;
  const float radius = .92;
  float flash = vGlint.x;
#ifdef SHARD
  // 切去不同角，片面分成明暗两块，翻滚时能看到很薄的侧边。
  float d = max(max(p.x + p.y * (0.72 - vGlint.y), -p.x - p.y * .36),
                max(p.y - p.x * .26, -p.y + p.x * .42));
  d = max(d, dot(p, vec2(-.67, .79)) + .52 * vGlint.z);
  d = max(d, dot(p, vec2(.79, -.5)) + .39 * vGlint.y);
  float facet = smoothstep(-.02, .02, p.x * .72 - p.y + vGlint.y - .5);
  float edge = smoothstep(.67, 1., d);
  vec3 color = vTint.rgb * (.09 + facet * 1.36) + edge * vec3(.28, .36, .39);
  color += flash * (.76 + facet + edge) * (vec3(.49) + vTint.rgb * 1.62);
  float alpha = vTint.a + edge * .19 + flash * .58;
#else
  float d = max(abs(p.x), dot(abs(p), vec2(.5, .866)));
  // 片面投影比一个像素还窄时，按覆盖率削弱亮点，避免整颗忽明忽暗。
  vec2 footprint = fwidth(vPlane);
  float coverage = (2. * radius) / max(2. * radius, max(footprint.x, footprint.y));
  flash *= coverage;
  vec3 color = vTint.rgb * (0.61 + 0.32 * vGlint.y) + flash * vec3(3.1, 3.3, 3.4);
  float alpha = (vTint.a + .65 * flash) * coverage;
#endif
#ifndef REFRACTION
  // 侧面透过的环境光让大碎箔呈珠光色，细闪保留银蓝冷光。
#ifdef SHARD
  color += .53 * vTint.rgb + vec3(.13, .07, .035);
  alpha += .26;
#else
  color *= vec3(.57, .86, 1.08);
#endif
#endif
  float aa = min(.63, fwidth(d) * .55);
  gl_FragColor = vec4(color, min(alpha, 1.) * (1. - smoothstep(radius - aa, radius + aa, d)));
}`
};

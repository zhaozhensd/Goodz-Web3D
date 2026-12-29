// 贴图存储为 sRGB，所有层在线性空间混合，最后由共享后处理编码。
export const samplePrint = `
precision highp float;
uniform sampler2D printTex;
vec4 readPrint(vec2 uv) {
  vec4 t = texture2D(printTex, uv);
  vec3 rgb = mix(t.rgb / 12.92, pow((t.rgb + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), t.rgb));
  return vec4(rgb, t.a);
}
`;

export const printShader = {
  vertexSource: `
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 worldViewProjection;
varying vec2 vUV;
void main() {
  vUV = uv;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}`,
  fragmentSource: `${samplePrint}
varying vec2 vUV;
void main() {
  vec2 corner = abs(vUV - 0.5) * vec2(2.0, 3.0) - vec2(0.955, 1.455);
  if (length(max(corner, 0.0)) > 0.045) discard;
  gl_FragColor = readPrint(vUV);
}`
};

export const glitterShader = {
  vertexSource: `
precision highp float;
attribute vec3 position;
attribute vec4 particle;
attribute vec4 seed;
uniform mat4 worldView;
uniform mat4 projection;
uniform float lightShift;
varying vec2 vPlane;
varying vec4 vTint;
varying vec3 vFilm;
varying vec2 vLight;
void main() {
  // 使用同一对局部切线计算六角片的投影和镀膜法线。
  float angle = seed.x * 6.283185 + particle.w * 0.31;
  float tilt = sin(particle.w + seed.z * 6.283185) * (0.55 + 0.89 * fract(seed.z * 13.0));
  vec3 axis = vec3(cos(angle), sin(angle), 0.0);
  vec3 across = vec3(-axis.y * cos(tilt), axis.x * cos(tilt), sin(tilt));
  // 放大时为六角片翻转留足纵深，避免穿出印刷层。
  float depth = min(0.040, 0.0759 - 1.086 * seed.w);
  vec3 center = vec3(particle.xy * vec2(0.97, 0.976), particle.z * depth);
  vPlane = position.xy * 1.85;
  vec3 point = center + (axis * vPlane.x + across * vPlane.y) * seed.w;
  gl_Position = projection * worldView * vec4(point, 1.0);

  vec3 v = normalize(-(worldView * vec4(center, 1.0)).xyz);
  vec3 n = normalize(mat3(worldView) * cross(across, axis));
  vec3 r = reflect(-v, n);
  // 两道斜射光带分别形成白金强闪与宽一些的彩色反射。
  float key = dot(r, vec3(0.85, 0.48, 0.21)) - 0.24 + lightShift;
  float fill = dot(r, vec3(-0.40, 0.91, 0.10)) + 0.48 - lightShift * 0.72;
  float shine = min(abs(key), abs(fill) * 1.4);
  float lit = smoothstep(-0.12, 0.52, -r.z);
  vLight = lit * exp(-vec2(880.0, 39.0) * shine * shine);
  float phase = seed.y * 3.0 + dot(r, vec3(0.44, 0.27, 0.88)) + 1.4 * abs(dot(n, v));
  vFilm = 0.5 + 0.5 * cos(6.283185 * (phase + vec3(0.0, 0.667, 0.333)));
  // 蓝紫色实片和珠光透明片交错，能从堆积层里透出背板颜色。
  float pearl = smoothstep(0.15, 0.57, seed.z);
  vec3 foil = mix(vec3(0.002, 0.49, 0.57), vec3(0.115, 0.044, 0.49), fract(seed.x * 7.0));
  vec3 base = mix(foil, vec3(0.56, 0.61, 0.57), pearl);
  vec3 color = base * (0.35 + 0.43 * vFilm) + (0.014 + 0.32 * vLight.y) * vFilm * vFilm;
  vTint = vec4(color, mix(0.71, 0.32, pearl) + 0.07 * seed.x);
}`,
  fragmentSource: `
precision highp float;
varying vec2 vPlane;
varying vec4 vTint;
varying vec3 vFilm;
varying vec2 vLight;
void main() {
  vec2 p = abs(vPlane);
  float d = max(p.x, dot(p, vec2(0.5, 0.8660254)));
  float w = min(0.9, fwidth(d) * 0.68);
  float cut = 1.0 - smoothstep(0.94 - w, 0.94 + w, d);
  // 镭射条纹穿过单片，边缘的彩光比中心亮，强闪保留白色亮芯。
  float line = dot(vPlane, vec2(0.75, 1.0));
  float facet = exp(-22.0 * line * line);
  float rim = smoothstep(0.48, 0.95, d);
  vec3 spectrum = mix(vFilm, vFilm.zxy, smoothstep(-0.25, 0.55, line));
  vec3 tint = vTint.rgb * (0.89 + 0.21 * line) + spectrum * spectrum * (0.035 + 0.29 * rim + 0.17 * facet);
  // 窄亮芯旁的彩色细闪随反射角扫过箔面。
  vec2 offset = vPlane - 1.9 * (vFilm.rb - 0.5);
  float fine = exp(-18.0 * dot(offset, offset)) * vLight.y;
  vec3 gold = vec3(1.0, 0.78, 0.008);
  vec3 flash = gold * (0.31 + 0.65 * vFilm.r) + spectrum * spectrum * vec3(1.08, 1.24, 0.76);
  float spot = exp(-4.9 * dot(p, p));
  float halo = exp(-1.6 * dot(p, p));
  vec3 specular = flash * (0.28 + 1.16 * facet + 0.85 * spot) + vec3(1.86 * spot * facet * vLight.x);
  vec3 glint = mix(gold, vec3(0.012, 1.0, 0.48), vFilm.b * vFilm.b);
  float alpha = cut * vTint.a + vLight.x * (0.41 * cut + 0.36 * halo) + 0.91 * fine;
  vec3 light = 2.85 * fine * glint + vLight.x * specular;
  gl_FragColor = vec4(tint * (1.0 - max(fine, vLight.x * 0.58)) + light, min(1.0, alpha));
}`
};

export const shellShader = {
  vertexSource: `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
uniform mat4 worldView;
uniform mat4 projection;
varying vec3 vNormal;
varying vec3 vEye;
varying vec3 vLocal;
void main() {
  vec4 pos = worldView * vec4(position, 1.0);
  vLocal = position;
  vNormal = mat3(worldView) * normal;
  vEye = -pos.xyz;
  gl_Position = projection * pos;
}`,
  fragmentSource: `${samplePrint}
varying vec3 vNormal;
varying vec3 vEye;
varying vec3 vLocal;
void main() {
  vec3 v = normalize(vEye);
  vec3 n = normalize(vNormal);
  float nv = dot(n, v);
  if (nv <= 0.0) discard;
  vec3 r = reflect(-v, n);
  float rim = pow(1.0 - nv, 3.0);
  float band = dot(r, vec3(0.82, 0.57, 0.0));
  float light = exp(-115.0 * pow(abs(band + 0.44), 2.0)) + exp(-490.0 * pow(abs(band - 0.71), 2.0));
  // 倒角处取背板偏移样本，保留透明的内腔和两道窄的封边反光。
  vec2 uv = vLocal.xy / vec2(2.0, 3.0) + 0.5;
  vec2 delta = vec2(1.045,1.545) - abs(vLocal.xy);
  float edge = min(delta.x, delta.y);
  float seam = 1.0 - smoothstep(0.002, 0.009, abs(edge - 0.066));
  float bevel = 1.0 - smoothstep(0.050, 0.077, edge);
  vec3 tint = readPrint(uv + refract(-v, n, 0.67).xy * 0.09).rgb;
  vec3 glass = mix(vec3(1.0), tint * 0.68 + 0.11, bevel);
  float shine = light * (0.17 + 0.83 * bevel) + 0.44 * rim + seam * 0.32;
  gl_FragColor = vec4(glass + shine, clamp(0.008 + 0.86 * bevel + shine, 0.0, 1.0));
}`
};

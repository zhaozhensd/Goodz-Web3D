import { samplePrint } from "../shaders";
import { RAIN_FACE_Z } from "./chamber";

const studio = `
uniform float lightShift;
vec3 reflection(vec3 r) {
  float band = dot(r, vec3(.87, .46, -.14)) + lightShift;
  float key = abs(band + .38);
  float strip = abs(dot(r, vec3(-.29, .94, .14)) - .52 - lightShift * .65);
  float soft = exp(-18. * key * key);
  float white = exp(-730. * key * key) + exp(-860. * strip * strip);
  return vec3(.58, .86, 1.) * soft * .34 + vec3(1., 1., .96) * white;
}`;

export const screenShader = {
  vertexSource: `
precision highp float;
attribute vec3 position;
uniform mat4 worldView;
uniform mat4 projection;
varying vec2 vUV;
varying vec3 vEye;
varying vec3 vNormal;
void main() {
  vec4 pos = worldView * vec4(position, 1.);
  vUV = position.xy * .5 + .5;
  vNormal = -normalize(worldView[2].xyz);
  vEye = -pos.xyz;
  gl_Position = projection * pos;
}`,
  fragmentSource: `${samplePrint}
uniform sampler2D composite;
uniform mat4 worldView;
varying vec2 vUV;
varying vec3 vEye;
varying vec3 vNormal;
${studio}
float wave(float f) {
  return sin(f) * (1. - smoothstep(1.8, 3.8, fwidth(f)));
}
void main() {
  vec2 uv = vUV;
  vec3 eye = normalize(vEye);
  vec3 r = reflect(-eye, vNormal);
  float facing = dot(vNormal, eye);
  float rim = pow(max(0., 1. - abs(facing)), 3.);
  if (facing < 0.) {
    vec3 back = readPrint(uv).rgb;
    gl_FragColor = vec4(back + reflection(r) * (.08 + .3 * rim), 1.);
    return;
  }

  // 透光区顺着发髻到下颌的轮廓，握伞的手也避开强折射。
  vec2 head = uv - vec2(.497, .525);
  head.x += .23 * head.y;
  vec2 grip = uv - vec2(.316, .167);
  float border = min(length(head / vec2(.199, .249)), length(grip / vec2(.084, .141)));
  border += .04 * sin(42. * uv.y + 4. * sin(17. * uv.x)) + .026 * sin(91. * uv.x);
  float wet = smoothstep(.82, 1.06, border);
  // 伞骨和交领仍有浅雨纹，肩线外恢复完整折射。
  float collar = length((uv - vec2(.512, .256)) / vec2(.225, .152));
  float canopy = smoothstep(.475, .658, uv.y) * (1. - smoothstep(.51, .83, uv.x));
  wet *= 1. - max(.74 * canopy, .87 * (1. - smoothstep(.46, 1.38, collar)));

  // 近水平的柱面微透镜沿竖向折射，槽距小于两个像素时只保留平均透射。
  vec2 axis = normalize(vec2(.023, 1.));
  float row = dot(uv, axis) * 276.;
  float detail = 1. - smoothstep(.24, .5, fwidth(row));
  vec3 across = normalize(mat3(worldView) * vec3(axis, 0.));
  float angle = dot(eye, across);
  float phase = 6.2831853 * row;
  vec3 normal = normalize(vNormal + across * (.74 * sin(phase) * detail));
  vec3 ray = refract(-eye, normal, .67);
  // 画芯已投影到平板上，扣除平面折射，只叠加微透镜带来的偏移。
  float bend = dot(ray, across) + .67 * angle;
  float sheen = cos(phase - 3. * angle) * detail;
  float light = smoothstep(-.24, .12, angle);

  // 相邻雨痕有不同的光程，细闪和衣领在同一列上拉成长短不等的光带。
  float x = uv.x - .012 * uv.y + .0018 * sin(9. * uv.y + 13. * uv.x);
  float streak = wave(214. * x + 3.2 * sin(44. * x + 3. * uv.y)) * .56 + wave(425. * x + 2. * sin(131. * x)) * .44;
  float thread = wave(791. * x + 3. * sin(105. * x)) + .45 * wave(1280. * x + 2. * sin(73. * x));
  float shift = .012 * streak + .004 * thread + ${RAIN_FACE_Z} * .75 * bend;
  vec2 center = uv + (axis * shift + vec2(.0014 * thread, 0.)) * wet;
  vec2 span = axis * (.0035 + .003 * abs(streak) + .002 * (1. - detail)) * wet;
  vec3 sample0 = texture2D(composite, center).rgb;
  vec3 color = sample0 * .232;
  vec3 peak = sample0;
  for (int i = 1; i <= 4; i++) {
    vec2 stepUV = float(i) * span;
    float weight = i == 1 ? .158 : (i == 2 ? .112 : (i == 3 ? .071 : .043));
    vec3 a = texture2D(composite, center + stepUV).rgb;
    vec3 b = texture2D(composite, center - stepUV).rgb;
    color += (a + b) * weight;
    peak = max(peak, max(a, b));
  }
  // 线性空间保留亮片的亮芯，细槽只改变局部透射与掠射高光。
  color += wet * max(peak - max(vec3(1.), color), 0.) * .1;
  color *= 1. + wet * (.103 + .2 * light) * sheen;
  color += wet * vec3(.77, .9, 1.) * (.004 + (.007 + .012 * light) * max(0., sheen));
  color += reflection(r) * (.05 + rim * .36) + rim * vec3(.12, .19, .21);
  gl_FragColor = vec4(color, 1.);
}`
};

const glassVertex = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
uniform mat4 worldView;
uniform mat4 projection;
varying vec3 vEye;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;
void main() {
  vFlat = abs(normal.y);
  vLocal = position;
  vec4 p = worldView * vec4(position, 1.);
  vEye = -p.xyz;
  vNormal = mat3(worldView) * normal;
  gl_Position = projection * p;
}`;

// 侧壁内外表面都透光，只在倒角和中间隔板边缘保留窄亮边。
export const rimShader = {
  vertexSource: glassVertex,
  fragmentSource: `
precision highp float;
varying vec3 vEye;
varying vec3 vNormal;
varying vec3 vLocal;
${studio}
void main() {
  vec3 v = normalize(vEye), n = normalize(vNormal);
  vec3 r = reflect(-v, n);
  float z = abs(vLocal.y);
  float bevel = smoothstep(${RAIN_FACE_Z} - .013, ${RAIN_FACE_Z} + .002, z);
  float seam = 1. - smoothstep(.001, .006, z);
  float edge = pow(1. - min(1., abs(dot(n, v))), 3.);
  vec3 spec = reflection(r) + .42 * reflection(vec3(-r.y, r.x, -r.z));
  float glint = .68 * bevel + .34 * seam + .28 * edge;
  vec3 tint = mix(vec3(.024, .057, .073), vec3(.065, .12, .145), smoothstep(-.4, .85, r.y));
  vec3 color = tint + vec3(.72, .93, 1.) * glint + spec * (.55 + .75 * bevel);
  gl_FragColor = vec4(color, min(.96, .082 + glint + spec.g * (.21 + .49 * bevel)));
}`
};

export const glassShader = {
  vertexSource: glassVertex,
  fragmentSource: `
precision highp float;
varying vec3 vEye;
varying vec3 vNormal;
varying vec3 vLocal;
varying float vFlat;
#ifdef SPLASH
uniform mat4 worldView;
uniform sampler2D composite;
uniform vec2 disc;
#endif
${studio}
void main() {
  vec3 v = normalize(vEye), n = normalize(vNormal);
  float facing = abs(dot(n, v));
  vec3 r = reflect(-v, n);
  float edge = pow(1. - facing, 2.6);
#ifdef SPLASH
  // 将水花表面的折射线投到盘面，只有实际穿过圆盘的部分才会映出画芯。
  vec3 ray = refract(-v, n, .67) * mat3(worldView);
  vec2 hit = vLocal.xy + ray.xy * (-vLocal.z / max(ray.z, .01));
  vec2 uv = (hit - vec2(0., disc.x)) * disc.y;
  float cover = (1. - smoothstep(.484, .5, length(uv))) * smoothstep(.01, .08, ray.z);
  float window = 1. - smoothstep(.055, .24, abs(r.x + .5 + lightShift));
  float gloss = pow(max(0., dot(r, normalize(vec3(-.42, .72, -.6)))), 63.);
  vec3 sky = mix(vec3(.006, .015, .02), vec3(.09, .135, .15), smoothstep(-.3, .38, r.y));
  vec3 color = mix(sky, texture2D(composite, uv + .5).rgb, cover * .83);
  vec3 spec = reflection(r) * .52;
  color += spec + vec3(.72, .92, 1.) * (.25 * window + .59 * edge) + vec3(1.75 * gloss);
  float alpha = .39 + .34 * cover + .27 * window + .5 * edge + gloss + spec.g;
  gl_FragColor = vec4(color, min(.97, alpha));
#else
  float stripe = sin(20. * r.x + 6. * r.y);
  float top = smoothstep(-.22, .65, r.y);
  vec3 env = mix(vec3(.013, .028, .04), vec3(.22,.34,.39), top);
  vec3 spec = reflection(r) + reflection(vec3(-r.y, r.x, -r.z)) * .52;
  float line = smoothstep(.77, .98, stripe) * (.09 + edge * .43);
  vec3 color = env + spec * 1.23 + vec3(.68,.9,1.) * (edge * .61 + line);
  float alpha = .21 + edge * .63 + spec.g * .7 + line;
  // 台面仅留下掠射反光和细窄的边缘折光，让透明水花从暗部透出。
  float planar = smoothstep(.91, .999, vFlat);
  float caustic = pow(abs(sin(vLocal.x * 5. + vLocal.z * 2.7 + r.x * 6.)), 24.);
  float bevel = smoothstep(1.04, 1.082, length(vLocal.xz));
  vec3 topColor = vec3(.015, .032, .04) + .06 * spec + vec3(.59,.86,1.) * (.23 * caustic + bevel * .6);
  color = mix(color, topColor, planar);
  alpha = mix(alpha, .26 + .12 * caustic + bevel * .37, planar);
  gl_FragColor = vec4(color, clamp(alpha, .0, .98));
#endif
}`
};

// 凸起的胶滴直接透视画芯。相对平面的光线偏移产生放大、翻边和边缘焦散。
export const dropShader = {
  vertexSource: glassVertex,
  fragmentSource: `
precision highp float;
uniform sampler2D composite;
uniform mat4 worldView;
varying vec3 vEye;
varying vec3 vNormal;
varying vec3 vLocal;
${studio}
void main() {
  vec3 v = normalize(vEye);
  vec3 n = normalize(vNormal);
  vec3 plane = -normalize(worldView[2].xyz);
  vec3 ray = refract(-v, n, .675) - refract(-v, plane, .675);
  vec2 delta = vec2(dot(ray, normalize(worldView[0].xyz)), dot(ray, normalize(worldView[1].xyz)));
  float depth = max(0., -vLocal.z);
  vec2 uv = .5 + vLocal.xy * .5;
  vec3 color = texture2D(composite, uv + delta * (.051 + depth * .7)).rgb;
  vec3 r = reflect(-v, n);
  float fresnel = pow(1. - clamp(dot(n, v), 0., 1.), 3.);
  float caustic = smoothstep(.23, .81, -n.y) * smoothstep(.1, .55, -n.z);
  float gloss = pow(max(0., dot(r, normalize(vec3(-.55, .81, -.5)))), 82.);
  float dark = smoothstep(.15,.74,n.x + .5 * n.y);
  color = color * (.93 - .55 * fresnel - .37 * dark + .27 * caustic) + vec3(.14,.21,.24) * caustic;
  color += reflection(r) * (.47 + .3 * fresnel) + vec3(gloss * 1.88 + .12 * fresnel);
  gl_FragColor = vec4(color, 1.);
}`
};

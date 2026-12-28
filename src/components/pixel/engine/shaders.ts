import { Color, Matrix4, Vector3, Vector4, type Texture } from 'three';
import { ATLAS } from './atlas';

export const MAX_LAMPS = 8;
export const SHADOW_SIZE = 1024;

export function createUniforms() {
  const many = <T>(make: () => T) => Array.from({ length: MAX_LAMPS }, make);
  return {
    uTime: { value: 0 },
    uAtlas: { value: null as Texture | null },
    uGround: { value: null as Texture | null },
    uGroundBox: { value: new Vector4(0, 0, 1, 1) },
    uNoise: { value: null as Texture | null },
    uShadow: { value: null as Texture | null },
    uShadowM: { value: new Matrix4() },
    /** 1 while the shadow map is drawn. */
    uShadowPass: { value: 0 },
    /** 1 while the mirror image for water is drawn. */
    uMirror: { value: 0 },
    uSea: { value: -0.35 },
    uSun: { value: new Vector3(0, 1, 0) },
    uSunC: { value: new Color() },
    uSky: { value: new Color() },
    uEarth: { value: new Color() },
    uFog: { value: new Color() },
    uHaze: { value: 0 },
    uFocus: { value: 40 },
    /** 0 by day, 1 when lamps and windows shine. */
    uNight: { value: 0 },
    uSat: { value: 1 },
    uRight: { value: new Vector3(1, 0, 0) },
    uToward: { value: new Vector3(0, 0, 1) },
    uStretch: { value: 1.2 },
    uLampN: { value: 0 },
    uLampP: { value: many(() => new Vector4(0, -99, 0, 1)) },
    uLampC: { value: many(() => new Vector3()) },
  };
}
export type Uniforms = ReturnType<typeof createUniforms>;

const COMMON = /* glsl */ `
precision highp float;
uniform float uTime, uShadowPass, uMirror, uSea, uHaze, uFocus, uNight, uSat, uStretch;
uniform vec3 uSun, uSunC, uSky, uEarth, uFog, uRight, uToward;
uniform mat4 uShadowM;
uniform sampler2D uAtlas, uShadow, uNoise;
uniform int uLampN;
uniform vec4 uLampP[${MAX_LAMPS}];
uniform vec3 uLampC[${MAX_LAMPS}];
vec3 lampLight(vec3 p, vec3 n, float wrap) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    if (i >= uLampN) break;
    vec3 d = uLampP[i].xyz - p;
    float reach = uLampP[i].w, q = dot(d, d) / (reach * reach);
    if (q >= 1.) continue;
    float fall = (1. - q) * (1. - q) / (1. + q * 5.);
    sum += uLampC[i] * fall * mix(max(0., dot(n, normalize(d))), 1., wrap);
  }
  return sum;
}
`;

const VERTEX = COMMON;

const FRAGMENT =
  COMMON +
  /* glsl */ `
/* Nearest texels with smooth borders of one screen pixel: no crawling while the camera moves */
vec2 texel(vec2 p) {
  vec2 edge = floor(p + .5);
  return edge + clamp((p - edge) / max(fwidth(p), vec2(1e-4)), -.5, .5);
}
float sunlight(vec3 p) {
  vec3 s = (uShadowM * vec4(p, 1.)).xyz * .5 + .5;
  if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1. || s.z > 1.) return 1.;
  float z = s.z - .0016, e = 1.1 / ${SHADOW_SIZE}., lit = 0.;
  lit += step(z, texture2D(uShadow, s.xy + vec2(e, e * .4)).r);
  lit += step(z, texture2D(uShadow, s.xy + vec2(-e * .4, e)).r);
  lit += step(z, texture2D(uShadow, s.xy + vec2(-e, -e * .4)).r);
  lit += step(z, texture2D(uShadow, s.xy + vec2(e * .4, -e)).r);
  return lit * .25;
}
vec3 around(vec3 n) { return mix(uEarth, uSky, n.y * .5 + .5); }
vec3 linear(vec3 c) { return c * c * (c * .305 + .695); }
/* Fog, tone curve and saturation. Alpha carries how much a point glows. */
vec4 finish(vec3 c, float glow, vec3 p) {
  float away = distance(cameraPosition, p) - uFocus;
  float fog = 1. - exp(-uHaze * max(0., away + 3.));
  c = mix(c, uFog, fog);
  float bright = max(c.r, max(c.g, c.b));
  glow = clamp(glow * (1. - fog) + smoothstep(1.1, 3., bright) * .5, 0., 1.);
  c *= .78;
  c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.);
  c = max(vec3(0.), mix(vec3(dot(c, vec3(.3, .59, .11))), c, uSat));
  return vec4(pow(c, vec3(1. / 2.2)), glow);
}
`;

export const solidVertex =
  VERTEX +
  /* glsl */ `
attribute vec4 aRect;
varying vec3 vWorld, vNormal2;
varying vec2 vTexel;
varying vec4 vRect;
varying float vAbove;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vAbove = w.y - uSea;
  if (uMirror > .5) w.y = 2. * uSea - w.y;
  vWorld = w.xyz; vNormal2 = normalize(mat3(modelMatrix) * normal); vTexel = uv; vRect = aRect;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const solidFragment =
  FRAGMENT +
  /* glsl */ `
uniform vec3 uTint;
varying vec3 vWorld, vNormal2;
varying vec2 vTexel;
varying vec4 vRect;
varying float vAbove;
void main() {
  if (uMirror > .5 && vAbove < 0.) discard;
  if (uShadowPass > .5) { gl_FragColor = vec4(1.); return; }
  vec4 t = texture2D(uAtlas, (vRect.xy + mod(texel(vTexel), vRect.zw)) / ${ATLAS}.);
  if (t.a < .45) discard;
  vec3 n = normalize(vNormal2), c = linear(t.rgb) * uTint;
  float shine = smoothstep(.95, .99, t.a);
  float facing = max(0., dot(n, uSun));
  vec3 light = around(n) + uSunC * facing * (facing > 0. ? sunlight(vWorld + n * .05) : 0.) + lampLight(vWorld, n, .25);
  c = mix(c * light, c * (.35 + uNight * .95), shine * (.25 + .75 * uNight));
  gl_FragColor = finish(c, shine * uNight * .85, vWorld);
}`;

export const groundVertex =
  VERTEX +
  /* glsl */ `
varying vec3 vWorld;
void main() { vWorld = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`;

export const groundFragment =
  FRAGMENT +
  /* glsl */ `
uniform sampler2D uGround;
uniform vec4 uGroundBox;
uniform vec2 uGroundSize;
varying vec3 vWorld;
void main() {
  if (uMirror > .5) discard;
  vec2 uv = (vWorld.xz - uGroundBox.xy) / uGroundBox.zw;
  vec4 t = texture2D(uGround, texel(uv * uGroundSize) / uGroundSize);
  if (t.a < .75) discard;
  if (uShadowPass > .5) { gl_FragColor = vec4(1.); return; }
  vec3 n = vec3(0., 1., 0.);
  float cloud = mix(1., .72 + .28 * smoothstep(.35, .6, texture2D(uNoise, vWorld.xz * .021 + uTime * .0035).r), 1. - uNight);
  vec3 light = around(n) + uSunC * uSun.y * sunlight(vWorld) * cloud + lampLight(vWorld, n, .35);
  gl_FragColor = finish(linear(t.rgb) * light, 0., vWorld);
}`;

/** Upright pictures that always face the camera. */
export const spriteVertex =
  VERTEX +
  /* glsl */ `
attribute vec3 iPos;
attribute vec4 iRect;   /* x, y, w, h in the atlas; negative w mirrors */
attribute vec4 iPlay;   /* frames, frames per second, phase, sway */
attribute vec4 iMark;   /* outline colour and strength */
attribute vec3 iShade;  /* brightness, scale, turn */
varying vec2 vTexel;
varying vec4 vRect, vMark;
varying vec3 vWorld, vLamp, vShade;
varying vec2 vFrom;
varying float vAbove, vFoot;
void main() {
  float w = abs(iRect.z), h = iRect.w;
  vec2 corner = position.xy;
  float frame = iPlay.x > 1. ? mod(floor(uTime * iPlay.y + iPlay.z), iPlay.x) : 0.;
  vRect = vec4(iRect.x + frame * w, iRect.y, w, h);
  vTexel = vec2(iRect.z < 0. ? 1. - corner.x : corner.x, 1. - corner.y) * vec2(w, h);
  vec2 size = vec2(w, h) / 16. * iShade.y;
  vec2 at = vec2(corner.x - .5, corner.y) * size;
  if (iShade.z != 0.) { float s = sin(iShade.z), c = cos(iShade.z); vec2 q = at - vec2(0., size.y * .5); at = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(0., size.y * .5); }
  float wind = sin(uTime * 1.1 + iPos.x * .7 + iPos.z * .4) + .5 * sin(uTime * 2.3 + iPos.x * 1.9);
  at.x += floor(wind * iPlay.w * corner.y * corner.y * 16. + .5) / 16.;
  /* The lower texel row is the outline, it sits in the ground */
  at.y -= .06 * iShade.y;
  vec3 p = iPos + uRight * at.x + vec3(0., at.y * uStretch, 0.);
  vWorld = p;
  vFoot = iPos.y + .05;
  vAbove = p.y - uSea;
  vec3 mid = iPos + vec3(0., min(size.y * .45, 1.), 0.);
  vLamp = vec3(0.); vFrom = vec2(0.);
  float behind = 0., total = 0.;
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    if (i >= uLampN) break;
    vec3 d = uLampP[i].xyz - mid; float reach = uLampP[i].w, q = dot(d, d) / (reach * reach);
    if (q >= 1.) continue;
    float fall = (1. - q) * (1. - q) / (1. + q * 5.), power = fall * max(uLampC[i].r, uLampC[i].g);
    vec3 dir = normalize(d + vec3(0., 0., .001));
    float front = dot(dir, uToward);
    vLamp += uLampC[i] * fall * (.62 + .38 * front);
    vFrom += vec2(dot(dir, uRight), dir.y * .4) * power; behind += max(0., -front) * power; total += power;
  }
  if (total > 0.) vFrom /= total;
  vMark = iMark; vShade = vec3(iShade.x, total, total > 0. ? behind / total : 0.);
  if (uMirror > .5) p.y = 2. * uSea - p.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;

export const spriteFragment =
  FRAGMENT +
  /* glsl */ `
varying vec2 vTexel;
varying vec4 vRect, vMark;
varying vec3 vWorld, vLamp, vShade;
varying vec2 vFrom;
varying float vAbove, vFoot;
vec4 pick(vec2 p) { return texture2D(uAtlas, (vRect.xy + clamp(p, vec2(.5), vRect.zw - .5)) / ${ATLAS}.); }
void main() {
  if (uMirror > .5 && vAbove < 0.) discard;
  vec2 p = texel(vTexel);
  vec4 t = pick(p);
  vec2 q = floor(vTexel) + .5;
  if (t.a < .45) {
    if (vMark.a > 0. && uShadowPass < .5) {
      float near = max(max(pick(q + vec2(1., 0.)).a, pick(q - vec2(1., 0.)).a), max(pick(q + vec2(0., 1.)).a, pick(q - vec2(0., 1.)).a));
      vec2 inner = step(vec2(.5), q) * step(q, vRect.zw - .5);
      if (near > .45 && inner.x * inner.y > 0.) { gl_FragColor = vec4(vMark.rgb, .55 * vMark.a); return; }
    }
    discard;
  }
  if (uShadowPass > .5) { gl_FragColor = vec4(1.); return; }
  float shine = smoothstep(.95, .99, t.a);
  vec3 c = linear(t.rgb);
  vec2 side = (q / vRect.zw - .5) * vec2(2., -2.);
  vec3 toSun = vec3(uSun.x, 0., uSun.z);
  float sun = sunlight(vec3(vWorld.x, max(vWorld.y, vFoot), vWorld.z) + uSun * .75);
  vec3 light = around(vec3(0., .35, 0.)) + uSunC * sun * (.62 + .3 * dot(side, vec2(dot(toSun, uRight), uSun.y)));
  light += vLamp * max(.12, 1. + dot(side, vFrom) * .85) * (1. - vShade.z * .45);
  c *= light * vShade.x;
  if (vShade.y > .02) {
    /* Warm edge on the side of the lamp */
    vec2 dir = normalize(vFrom + vec2(0., vShade.z * .8 + .05));
    float rim = 1. - step(.45, pick(q + vec2(dir.x, -dir.y) * 2.2).a);
    c += vLamp * rim * (.10 + .25 * vShade.z);
  }
  c = mix(c, linear(t.rgb) * (.75 + uNight * .75), shine * max(.55, uNight));
  c = mix(c, c * 1.12 + vMark.rgb * .05, vMark.a);
  gl_FragColor = finish(c, shine * (.25 + .6 * uNight), vWorld);
}`;

/** Flat dark or coloured patches on the ground: soft contact shadows, rings, targets. */
export const patchVertex =
  VERTEX +
  /* glsl */ `
attribute vec3 iPos;
attribute vec4 iShape;  /* half width, half depth, turn, kind */
attribute vec4 iColor;
varying vec2 vAt;
varying vec4 vColor;
varying vec4 vShape;
varying vec3 vWorld;
void main() {
  vec2 at = (position.xy - .5) * 2. * (iShape.xy + .1);
  float s = sin(iShape.z), c = cos(iShape.z);
  vAt = at; vColor = iColor; vShape = iShape;
  vWorld = iPos + vec3(at.x * c - at.y * s, 0., at.x * s + at.y * c);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}`;

export const patchFragment =
  FRAGMENT +
  /* glsl */ `
varying vec2 vAt;
varying vec4 vColor, vShape;
varying vec3 vWorld;
void main() {
  vec2 g = (floor(vAt * 16.) + .5) / 16.;
  float d = length(g / vShape.xy), a;
  if (vShape.w < .5) { a = d < .55 ? 1. : d < .8 ? .66 : d < 1. ? .3 : 0.; }
  else if (vShape.w < 1.5) { float r = (1. - d) * min(vShape.x, vShape.y); a = r > 0. && r < .13 ? 1. : 0.; a *= step(.28, fract(atan(g.y, g.x) * 1.9099 + uTime * .25)); }
  else if (vShape.w < 2.5) a = d < 1. ? 1. : 0.;
  else { vec2 r = abs(g) / vShape.xy; a = max(r.x, r.y) < 1. ? 1. : 0.; }
  if (a * vColor.a < .01) discard;
  vec3 c = vShape.w > 1.5 ? vColor.rgb * mix(vec3(1.), vec3(.5, .55, .82), uNight) : vColor.rgb;
  gl_FragColor = vec4(c, a * vColor.a);
}`;

/** Halos, fireflies and sparks, added on top. */
export const glowVertex =
  VERTEX +
  /* glsl */ `
attribute vec3 iPos;
attribute vec4 iColor;  /* colour, kind: 0 halo, 1 firefly, 2 spark, 3 halo that ignores the time of day */
attribute vec3 iSize;   /* radius, phase, power */
varying vec2 vAt;
varying vec3 vColor;
varying float vKind;
void main() {
  vec3 p = iPos; float r = iSize.x, k = iSize.z, t = uTime, f = iSize.y;
  if (iColor.a < .5) k *= uNight * (.93 + .07 * sin(t * 9. + f) * sin(t * 5.3 + f));
  else if (iColor.a < 1.5) {
    p += vec3(sin(t * .31 + f) * 1.1 + sin(t * .83 + f * 3.) * .4, sin(t * .57 + f * 2.) * .35, cos(t * .27 + f * 1.7) * .9);
    k *= uNight * smoothstep(-.2, .7, sin(t * 1.3 + f * 5.));
  } else if (iColor.a < 2.5) {
    float life = fract(t * .33 + f); p += vec3(sin(life * 7. + f * 9.) * .35 * life + (fract(f * 7.) - .5) * .5, life * 2.9, 0.);
    k *= (1. - life) * smoothstep(0., .1, life); r *= 1. - life * .5;
  } else k *= .93 + .07 * sin(t * 11. + f) * sin(t * 6.1);
  vAt = position.xy * 2. - 1.; vColor = iColor.rgb * k; vKind = iColor.a;
  vec4 view = viewMatrix * vec4(p, 1.);
  view.xy += vAt * r;
  gl_Position = projectionMatrix * view;
  if (k < .004 || uMirror > .5) gl_Position = vec4(2., 2., 2., 1.);
}`;

export const glowFragment = /* glsl */ `
precision highp float;
varying vec2 vAt;
varying vec3 vColor;
varying float vKind;
void main() {
  float d = length(vAt), a;
  if (vKind > .5 && vKind < 2.5) { vec2 g = abs(vAt); a = max(g.x, g.y) < .2 ? 1. : max(0., 1. - d) * max(0., 1. - d) * .5; }
  else { a = max(0., 1. - d); a *= a; }
  gl_FragColor = vec4(vColor * a, 1.);
}`;

/** Thin sheets of drifting fog close to the ground. */
export const mistVertex =
  VERTEX +
  /* glsl */ `
varying vec3 vWorld;
void main() { vWorld = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`;

export const mistFragment =
  FRAGMENT +
  /* glsl */ `
uniform float uMist;
uniform vec4 uClear;
varying vec3 vWorld;
void main() {
  vec2 g = floor(vWorld.xz * 8.) / 8.;
  float n = texture2D(uNoise, g * vec2(.017, .03) + vec2(uTime * .0045, uTime * .0012) + vWorld.y * .37).r * .62 + texture2D(uNoise, g * vec2(.05, .09) - vec2(uTime * .006, 0.) + vWorld.y).r * .38;
  float a = floor(smoothstep(.46, .80, n) * 6. + .5) / 6.;
  vec2 c = (vWorld.xz - uClear.xy) / uClear.zw;
  a *= uMist * smoothstep(.75, 1.25, length(c));
  if (a < .01) discard;
  vec3 light = uFog * 1.35 + uSky * .35 + uSunC * .10 + lampLight(vWorld, vec3(0., 1., 0.), 1.) * .30;
  gl_FragColor = vec4(finish(light, 0., vWorld).rgb, a);
}`;

export const waterFragment =
  FRAGMENT +
  /* glsl */ `
uniform sampler2D uGround, uMirrorTex;
uniform vec4 uGroundBox;
uniform vec2 uScreen;
varying vec3 vWorld;
void main() {
  if (uMirror > .5) discard;
  if (uShadowPass > .5) { gl_FragColor = vec4(1.); return; }
  vec2 g = (floor(vWorld.xz * 16.) + .5) / 16., uv = (g - uGroundBox.xy) / uGroundBox.zw;
  float shore = 0.;
  if (uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.) { float a = texture2D(uGround, uv).a; shore = a > .5 ? 1. : a / .47; }
  float t = floor(uTime * 8.) / 8.;
  float a1 = texture2D(uNoise, g * vec2(.045, .09) + vec2(t * .008, t * .004)).r, a2 = texture2D(uNoise, g * vec2(.11, .21) - vec2(t * .012, 0.)).r;
  vec3 deep = mix(vec3(.012, .10, .22), vec3(.02, .22, .33), 1. - uNight), light = mix(vec3(.05, .24, .42), vec3(.13, .52, .56), 1. - uNight);
  vec3 c = mix(deep, light, clamp(shore * .9 + (a1 > .56 ? .22 : 0.), 0., 1.));
  c *= (uSky + uSunC * .42) * 1.7;
  vec2 wob = vec2((a2 - .5) * .035, (a1 - .5) * .02);
  vec3 r = texture2D(uMirrorTex, gl_FragCoord.xy / uScreen + wob).rgb;
  c = mix(c, linear(r) * 1.25, .34);
  float foam = step(.88 + .1 * a2 + .03 * sin(t * 1.2 + a1 * 9.), shore) + step(.725, a2) * step(.55, a1) * .55 * (1. - shore);
  c = mix(c, (uSky + uSunC * .8) * .95 + .02, clamp(foam, 0., 1.) * .8);
  vec3 look = reflect(normalize(vWorld - cameraPosition), normalize(vec3((a2 - .5) * .5, 1., (a1 - .5) * .3)));
  for (int i = 0; i < ${MAX_LAMPS}; i++) {
    if (i >= uLampN) break;
    vec3 d = uLampP[i].xyz - vWorld; float s = dot(d, look); if (s < 0.) continue;
    vec3 e = (d - look * s) * vec3(1.5, .45, .45); c += uLampC[i] * exp(-dot(e, e) * 2.4) * .55 * max(0., 1. - s / 12.);
  }
  gl_FragColor = finish(c, 0., vWorld);
}`;

export const skyVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy; gl_Position = vec4(position.xy * 2. - 1., 1., 1.); }`;

export const skyFragment =
  FRAGMENT +
  /* glsl */ `
uniform mat4 uBack;
uniform vec3 uSkyTop, uSkyLow;
uniform vec2 uScreen;
uniform float uCell;
varying vec2 vUv;
float rnd(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  if (uMirror > .5 || uShadowPass > .5) discard;
  vec2 cell = floor(gl_FragCoord.xy / uCell), uv = (cell + .5) * uCell / uScreen;
  vec4 far = uBack * vec4(uv * 2. - 1., 1., 1.);
  vec3 v = normalize(far.xyz / far.w - cameraPosition);
  float up = clamp(v.y * 2.6 + .12, 0., 1.);
  float dith = (mod(cell.x, 2.) * .5 + mod(cell.x + cell.y, 2.) * .25) / 9.;
  up = floor((up + dith) * 9.) / 9.;
  vec3 c = mix(uSkyLow, uSkyTop, up);
  c += vec3(.8, .85, 1.) * step(.9965, rnd(cell)) * uNight * smoothstep(.02, .2, v.y) * (.5 + .5 * sin(uTime * 1.5 + rnd(cell + 3.) * 40.));
  vec2 m = vec2(atan(v.x, -v.z) + .32, v.y - .17) * 40.;
  float moon = step(length(m), 1.9), bite = step(length(m - vec2(.85, .5)), 1.6);
  c = mix(c, vec3(.96, .92, .78), moon * (1. - bite) * uNight);
  gl_FragColor = vec4(c, moon * (1. - bite) * uNight * .6);
}`;

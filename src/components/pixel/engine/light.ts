import {
  DepthTexture,
  Matrix4,
  NearestFilter,
  OrthographicCamera,
  type Scene,
  UnsignedIntType,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { lerp, smooth } from '../art/pixels';
import { MAX_LAMPS, SHADOW_SIZE, type Uniforms } from './shaders';

type C = readonly [number, number, number];
interface Key {
  at: number;
  sun: C;
  sky: C;
  earth: C;
  fog: C;
  dir: C;
  haze: number;
  mist: number;
  night: number;
  sat: number;
  /** Colours of the visible sky, already as screen colours. */
  top: C;
  low: C;
}

/** Linear light for night (0), late dusk, sunset, and day (1). */
const KEYS: readonly Key[] = [
  {
    at: 0,
    sun: [0.17, 0.3, 0.62],
    sky: [0.085, 0.165, 0.37],
    earth: [0.04, 0.06, 0.15],
    fog: [0.03, 0.065, 0.19],
    dir: [-0.5, 0.72, -0.34],
    haze: 0.018,
    mist: 0.3,
    night: 1,
    sat: 0.94,
    top: [0.055, 0.055, 0.15],
    low: [0.15, 0.19, 0.4],
  },
  {
    at: 0.3,
    sun: [0.42, 0.2, 0.3],
    sky: [0.15, 0.17, 0.44],
    earth: [0.09, 0.07, 0.18],
    fog: [0.2, 0.13, 0.31],
    dir: [-0.72, 0.42, 0.2],
    haze: 0.016,
    mist: 0.28,
    night: 0.9,
    sat: 0.98,
    top: [0.13, 0.11, 0.28],
    low: [0.55, 0.33, 0.46],
  },
  {
    at: 0.55,
    sun: [2.5, 1.12, 0.42],
    sky: [0.3, 0.29, 0.5],
    earth: [0.23, 0.16, 0.18],
    fog: [0.82, 0.45, 0.34],
    dir: [-0.78, 0.5, 0.36],
    haze: 0.009,
    mist: 0.24,
    night: 0.45,
    sat: 1.12,
    top: [0.4, 0.36, 0.58],
    low: [0.98, 0.66, 0.44],
  },
  {
    at: 1,
    sun: [1.95, 1.66, 1.2],
    sky: [0.42, 0.52, 0.68],
    earth: [0.29, 0.3, 0.22],
    fog: [0.55, 0.7, 0.8],
    dir: [-0.55, 0.78, 0.36],
    haze: 0.004,
    mist: 0.1,
    night: 0,
    sat: 1.16,
    top: [0.36, 0.62, 0.82],
    low: [0.82, 0.92, 0.9],
  },
];

export interface Lamp {
  x: number;
  y: number;
  z: number;
  radius: number;
  /** Linear colour, may be brighter than 1. */
  color: C;
  /** Burns by day too, like a fire. */
  always?: boolean;
  off?: boolean;
}

export class Light {
  readonly lamps: Lamp[] = [];
  mist = 0;
  top: C = [0, 0, 0];
  low: C = [0, 0, 0];
  shadowsDirty = true;
  private readonly camera = new OrthographicCamera(-14, 14, 14, -14, 1, 80);
  private readonly target: WebGLRenderTarget;
  private readonly bias = new Matrix4();
  private readonly center = new Vector3();
  private lastDir = new Vector3();

  constructor(private readonly u: Uniforms) {
    const depth = new DepthTexture(SHADOW_SIZE, SHADOW_SIZE, UnsignedIntType);
    this.target = new WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, {
      depthTexture: depth,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      generateMipmaps: false,
    });
    u.uShadow.value = depth;
  }

  /** 0 night, 1 day. */
  set(daylight: number): void {
    const u = this.u;
    let i = 0;
    while (i < KEYS.length - 2 && daylight > KEYS[i + 1]!.at) i++;
    const a = KEYS[i]!;
    const b = KEYS[i + 1]!;
    const t = smooth(a.at, b.at, daylight);
    const mix = (
      k: 'sun' | 'sky' | 'earth' | 'fog' | 'dir' | 'top' | 'low',
    ): [number, number, number] => [
      lerp(a[k][0], b[k][0], t),
      lerp(a[k][1], b[k][1], t),
      lerp(a[k][2], b[k][2], t),
    ];
    u.uSunC.value.setRGB(...mix('sun'));
    u.uSky.value.setRGB(...mix('sky'));
    u.uEarth.value.setRGB(...mix('earth'));
    u.uFog.value.setRGB(...mix('fog'));
    u.uSun.value.set(...mix('dir')).normalize();
    u.uHaze.value = lerp(a.haze, b.haze, t);
    u.uNight.value = lerp(a.night, b.night, t);
    u.uSat.value = lerp(a.sat, b.sat, t);
    this.mist = lerp(a.mist, b.mist, t);
    this.top = mix('top');
    this.low = mix('low');
    if (this.lastDir.distanceTo(u.uSun.value) > 0.004) this.shadowsDirty = true;
  }

  /** The nearest lamps reach the shaders. */
  update(focus: Vector3): void {
    const u = this.u;
    const near = this.lamps
      .filter((l) => !l.off)
      .sort(
        (a, b) =>
          (a.x - focus.x) ** 2 + (a.z - focus.z) ** 2 - (b.x - focus.x) ** 2 - (b.z - focus.z) ** 2,
      )
      .slice(0, MAX_LAMPS);
    u.uLampN.value = near.length;
    near.forEach((l, i) => {
      const time = u.uTime.value;
      const flicker = l.always
        ? 0.93 + 0.07 * Math.sin(time * 11 + l.x) * Math.sin(time * 6.1)
        : 0.97 + 0.03 * Math.sin(time * 5 + l.x * 3);
      const k =
        flicker * (l.always ? lerp(0.1, 1, Math.min(1, u.uNight.value * 1.2)) : u.uNight.value);
      u.uLampP.value[i]!.set(l.x, l.y, l.z, l.radius);
      u.uLampC.value[i]!.set(l.color[0] * k, l.color[1] * k, l.color[2] * k);
    });
  }

  /** Draws the shadow map when something moved. `half` is half the covered width in units. */
  shadows(gl: WebGLRenderer, scene: Scene, focus: Vector3, half: number): void {
    if (!this.shadowsDirty) return;
    this.shadowsDirty = false;
    const { u, camera } = this;
    const sun = u.uSun.value;
    this.lastDir.copy(sun);
    camera.left = camera.bottom = -half;
    camera.right = camera.top = half;
    this.center.copy(focus);
    camera.position.copy(this.center).addScaledVector(sun, 40);
    camera.lookAt(this.center);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    u.uShadowM.value.copy(
      this.bias.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const right = u.uRight.value.clone();
    const stretch = u.uStretch.value;
    u.uRight.value.set(sun.z, 0, -sun.x).normalize();
    if (u.uRight.value.dot(right) < 0) u.uRight.value.negate();
    u.uStretch.value = 1;
    u.uShadowPass.value = 1;
    u.uShadow.value = null;
    gl.setRenderTarget(this.target);
    gl.clear();
    gl.render(scene, camera);
    u.uShadow.value = this.target.depthTexture;
    u.uShadowPass.value = 0;
    u.uStretch.value = stretch;
    u.uRight.value.copy(right);
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
  }
}

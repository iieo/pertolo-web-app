import {
  AddEquation,
  Color,
  CustomBlending,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  type ShaderMaterialParameters,
  SrcAlphaFactor,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  ZeroFactor,
} from 'three';
import { GroundPainter, type GroundSpec } from '../art/ground';
import { noise } from '../art/pixels';
import type { Inset, ScreenPoint, StagePointer, StageStats } from '../types';
import { type Art, Atlas } from './atlas';
import { Batch } from './batch';
import { type Lamp, Light } from './light';
import { type Mover, type MoverPose, Movers } from './movers';
import { Post } from './post';
import { Quality } from './quality';
import * as glsl from './shaders';
import { Solids } from './solids';

export interface Sprite {
  x: number;
  y: number;
  z: number;
  art: Art;
  flip?: boolean;
  /** Frames per second, if the art has frames. */
  fps?: number;
  phase?: number;
  /** How far the top moves in the wind, in units. */
  sway?: number;
  /** Linear outline colour and strength 0..1. */
  mark?: readonly [number, number, number, number];
  brightness?: number;
  scale?: number;
  /** Turns around the middle, in radians. */
  turn?: number;
  hidden?: boolean;
}

export interface Patch {
  x: number;
  y?: number;
  z: number;
  /** Half width and half depth. */
  rx: number;
  rz: number;
  turn?: number;
  kind?: 'shadow' | 'ring' | 'disc' | 'square';
  /** Screen colour 0..1 and strength. */
  color: readonly [number, number, number, number];
  hidden?: boolean;
}

export interface Glow {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: readonly [number, number, number];
  kind?: 'halo' | 'firefly' | 'spark' | 'fire';
  power?: number;
  phase?: number;
  hidden?: boolean;
}

export interface Framing {
  target?: readonly [number, number, number];
  /** Area on the ground that has to be visible, and how tall the things on it are. */
  width: number;
  depth: number;
  height?: number;
  /** Radians. 0 looks along the ground, PI / 2 straight down. */
  pitch?: number;
  yaw?: number;
  /** CSS pixels per unit. Replaces the size that follows from width, depth and height. */
  unit?: number;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  still: boolean;
  daylight: number;
  onPick?: (id: string) => void;
  onPointer?: (p: StagePointer) => void;
  onStats?: (s: StageStats) => void;
}

interface Pickable {
  x: number;
  y: number;
  z: number;
  height: number;
  width: number;
}

/** Seconds: a moment in which the fire looks good. */
const STILL_TIME = 12;
/** Pictures a second under a frame limit while the light changes or something new has to be shown. */
const FPS_CHANGE = 30;
const FOV = 14;
const MAX_PIXELS = 1.05e6;
const PATCH_KIND = { shadow: 0, ring: 1, disc: 2, square: 3 } as const;
const GLOW_KIND = { halo: 0, firefly: 1, spark: 2, fire: 3 } as const;

/** Keeps the alpha channel, it holds the glow. */
const BLEND: ShaderMaterialParameters = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: SrcAlphaFactor,
  blendDst: OneMinusSrcAlphaFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
};

/** The three.js side of the kit: one canvas, one camera, lamps, fog, and batches for everything. */
export class Stage {
  readonly art = new Atlas();
  /** Everything that belongs to the current layout. `clear` empties it. */
  readonly world = new Group();
  readonly sprites: Sprite[];
  readonly patches: Patch[];
  readonly glows: Glow[];
  readonly lamps: Lamp[];
  /** Area without fog: x, z, radius x, radius z. */
  readonly clearing = new Vector4(0, 0, 0.01, 0.01);
  /** Units around the target that throw shadows. */
  shadowReach = 15;
  mistiness = 1;

  private readonly gl: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly u = glsl.createUniforms();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 200);
  private readonly light: Light;
  private readonly post: Post;
  private readonly quality: Quality;
  private readonly spriteBatch: Batch<Sprite>;
  private readonly patchBatch: Batch<Patch>;
  private readonly glowBatch: Batch<Glow>;
  private readonly movers: Movers;
  private readonly solid: ShaderMaterial;
  private readonly groundUniforms = { uGroundSize: { value: new Vector2(1, 1) } };
  private readonly skyUniforms = {
    uBack: { value: new Matrix4() },
    uSkyTop: { value: new Vector3() },
    uSkyLow: { value: new Vector3() },
    uCell: { value: 3 },
  };
  private readonly mistUniforms = { uMist: { value: 0 }, uClear: { value: this.clearing } };
  private readonly screen = { uScreen: { value: new Vector2(1, 1) } };
  private readonly ground: Mesh;
  private readonly sky: Mesh;
  private readonly mist = new Group();
  private water: Mesh | null = null;
  private mirror: WebGLRenderTarget | null = null;
  private readonly clearColor = new Color();
  private readonly focus = new Vector3();
  private framing: Framing = { width: 10, depth: 8 };
  private inset: Required<Inset> = { top: 0, right: 0, bottom: 0, left: 0 };
  private css = { w: 1, h: 1 };
  private readonly picks = new Map<string, Pickable>();
  private readonly tickers = new Set<(time: number, dt: number) => void>();
  private daylight: number;
  private wanted: number;
  private raf = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Pictures a second, Infinity for as many as the device can. */
  private limit = Infinity;
  private covered = false;
  private dirty = true;
  private last = 0;
  private time = 3;
  private running = false;
  private motionless: boolean;
  private disposed = false;
  private paintRun = 0;
  private stats = { frames: 0, since: 0, cpu: 0, calls: 0, triangles: 0 };

  constructor(private readonly options: StageOptions) {
    const { canvas } = options;
    this.motionless = options.still;
    this.gl = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
    });
    this.gl.autoClear = true;
    this.gl.info.autoReset = false;
    this.gl.setPixelRatio(1);
    this.quality = new Quality((navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 0);
    const u = this.u;
    u.uAtlas.value = this.art.texture;
    u.uNoise.value = noiseTexture();
    this.light = new Light(u);
    this.lamps = this.light.lamps;
    this.post = new Post(this.gl);

    const make = (
      vertexShader: string,
      fragmentShader: string,
      more: ShaderMaterialParameters = {},
    ) =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        ...more,
        uniforms: { ...u, ...(more.uniforms ?? {}) },
      });

    this.solid = make(glsl.solidVertex, glsl.solidFragment, {
      side: DoubleSide,
      uniforms: { uTint: { value: new Vector3(1, 1, 1) } },
    });
    this.movers = new Movers(this.solid);
    this.spriteBatch = new Batch<Sprite>(
      make(glsl.spriteVertex, glsl.spriteFragment, { side: DoubleSide }),
      [
        ['iPos', 3],
        ['iRect', 4],
        ['iPlay', 4],
        ['iMark', 4],
        ['iShade', 3],
      ],
      (s, [pos, rect, play, mark, shade], i) => {
        if (s.hidden) return false;
        pos!.set([s.x, s.y, s.z], i * 3);
        rect!.set([s.art.x, s.art.y, s.flip ? -s.art.w : s.art.w, s.art.h], i * 4);
        play!.set([s.art.frames, s.fps ?? 0, s.phase ?? 0, s.sway ?? 0], i * 4);
        mark!.set(s.mark ?? [0, 0, 0, 0], i * 4);
        shade!.set([s.brightness ?? 1, s.scale ?? 1, s.turn ?? 0], i * 3);
        return true;
      },
    );
    this.patchBatch = new Batch<Patch>(
      make(glsl.patchVertex, glsl.patchFragment, {
        ...BLEND,
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      }),
      [
        ['iPos', 3],
        ['iShape', 4],
        ['iColor', 4],
      ],
      (p, [pos, shape, color], i) => {
        if (p.hidden) return false;
        pos!.set([p.x, p.y ?? 0.02, p.z], i * 3);
        shape!.set([p.rx, p.rz, p.turn ?? 0, PATCH_KIND[p.kind ?? 'shadow']], i * 4);
        color!.set(p.color, i * 4);
        return true;
      },
    );
    this.glowBatch = new Batch<Glow>(
      make(glsl.glowVertex, glsl.glowFragment, {
        ...BLEND,
        blendSrc: OneFactor,
        blendDst: OneFactor,
      }),
      [
        ['iPos', 3],
        ['iColor', 4],
        ['iSize', 3],
      ],
      (g, [pos, color, size], i) => {
        if (g.hidden) return false;
        pos!.set([g.x, g.y, g.z], i * 3);
        color!.set([...g.color, GLOW_KIND[g.kind ?? 'halo']], i * 4);
        size!.set([g.radius, g.phase ?? 0, g.power ?? 1], i * 3);
        return true;
      },
    );
    this.sprites = this.spriteBatch.items;
    this.patches = this.patchBatch.items;
    this.glows = this.glowBatch.items;

    this.ground = new Mesh(
      new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      make(glsl.groundVertex, glsl.groundFragment, { uniforms: this.groundUniforms }),
    );
    this.ground.visible = false;
    this.sky = new Mesh(
      new PlaneGeometry(1, 1).translate(0.5, 0.5, 0),
      make(glsl.skyVertex, glsl.skyFragment, {
        depthWrite: false,
        uniforms: { ...this.skyUniforms, ...this.screen },
      }),
    );
    const mist = make(glsl.mistVertex, glsl.mistFragment, {
      ...BLEND,
      side: DoubleSide,
      uniforms: this.mistUniforms,
    });
    for (const y of [0.45, 1.5]) {
      const sheet = new Mesh(new PlaneGeometry(90, 90).rotateX(-Math.PI / 2), mist);
      sheet.position.y = y;
      this.mist.add(sheet);
    }
    const order = [
      this.sky,
      this.world,
      this.movers.mesh,
      this.ground,
      this.spriteBatch.mesh,
      this.patchBatch.mesh,
      this.mist,
      this.glowBatch.mesh,
    ];
    order.forEach((o, i) => {
      o.renderOrder = i;
      o.traverse((c) => {
        c.frustumCulled = false;
        c.renderOrder = i;
      });
      this.scene.add(o);
    });

    this.daylight = this.wanted = options.daylight;
    this.light.set(this.daylight);
    if (options.onPick || options.onPointer) {
      canvas.addEventListener('pointerdown', this.onPointer);
      canvas.addEventListener('pointermove', this.onPointer);
      canvas.addEventListener('pointerup', this.onPointer);
      canvas.addEventListener('pointercancel', this.onPointer);
    }
  }

  // Building

  /** Removes everything that was built. The atlas stays. */
  clear(): void {
    this.world.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.world.clear();
    this.movers.clear();
    this.spriteBatch.clear();
    this.patchBatch.clear();
    this.glowBatch.clear();
    this.lamps.length = 0;
    this.picks.clear();
    this.art.tidy();
    this.changed(true);
  }

  /** Builds one mesh from quads, for everything that stands still. */
  solids(paint: (s: Solids) => void): Mesh {
    const s = new Solids();
    paint(s);
    const mesh = new Mesh(s.build(), this.solid);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    this.world.add(mesh);
    this.changed(true);
    return mesh;
  }

  /**
   * The same for a thing that moves as a whole. All of them together are one draw call. Place
   * it with `move`.
   */
  mover(paint: (s: Solids) => void): Mover {
    const s = new Solids();
    paint(s);
    this.changed(true);
    return this.movers.add(s.build());
  }

  move(mover: Mover, pose: MoverPose, visible = true): void {
    this.movers.move(mover, pose, visible);
  }

  removeMover(mover: Mover): void {
    this.movers.remove(mover);
    this.changed(true);
  }

  remove(mesh: Mesh): void {
    this.world.remove(mesh);
    mesh.geometry.dispose();
    this.changed(true);
  }

  /** Call it after sprites, patches, glows or meshes were changed. */
  changed(shadows = false): void {
    this.spriteBatch.dirty = this.patchBatch.dirty = this.glowBatch.dirty = true;
    if (shadows) this.light.shadowsDirty = true;
    this.redraw();
  }

  /** Paints the ground in small slices, so that the page stays responsive. */
  async paintGround(spec: GroundSpec): Promise<boolean> {
    const run = ++this.paintRun;
    const painter = new GroundPainter(spec);
    while (!painter.work(7)) {
      await new Promise((r) => setTimeout(r));
      if (this.disposed || run !== this.paintRun) return false;
    }
    const texture = new DataTexture(painter.data, painter.w, painter.h, RGBAFormat);
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    this.u.uGround.value?.dispose();
    this.u.uGround.value = texture;
    const cx = spec.centerX ?? 0;
    const cz = spec.centerZ ?? 0;
    this.u.uGroundBox.value.set(cx - spec.width / 2, cz - spec.depth / 2, spec.width, spec.depth);
    this.groundUniforms.uGroundSize.value.set(painter.w, painter.h);
    this.ground.position.set(cx, 0, cz);
    this.ground.scale.set(spec.width, 1, spec.depth);
    this.ground.updateMatrixWorld();
    this.ground.visible = true;
    this.quality.rest();
    this.changed(true);
    return true;
  }

  /** Water shows wherever the ground was painted as water, and beyond the ground. */
  setWater(on: boolean): void {
    if (on && !this.water) {
      const uniforms = { ...this.u, ...this.screen, uMirrorTex: { value: null } };
      this.water = new Mesh(
        new PlaneGeometry(140, 140).rotateX(-Math.PI / 2),
        new ShaderMaterial({
          vertexShader: glsl.groundVertex,
          fragmentShader: glsl.waterFragment,
          uniforms,
        }),
      );
      this.water.position.y = this.u.uSea.value;
      this.water.renderOrder = 2;
      this.water.frustumCulled = false;
      this.scene.add(this.water);
      this.mirror = new WebGLRenderTarget(4, 4, {
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        generateMipmaps: false,
      });
      this.resize(this.css.w, this.css.h, true);
    }
    if (this.water) this.water.visible = on;
    this.redraw();
  }

  pickable(id: string, at: Pickable | null): void {
    if (at) this.picks.set(id, at);
    else this.picks.delete(id);
  }

  onFrame(tick: (time: number, dt: number) => void): () => void {
    this.tickers.add(tick);
    return () => this.tickers.delete(tick);
  }

  // Camera and light

  frame(framing: Framing): void {
    this.framing = framing;
    this.placeCamera();
  }

  setInset(inset: Inset): void {
    this.inset = { top: 0, right: 0, bottom: 0, left: 0, ...inset };
    this.placeCamera();
  }

  get size(): { w: number; h: number } {
    return this.css;
  }

  /** Size of the uncovered area in CSS pixels. */
  get free(): { w: number; h: number } {
    const { css, inset } = this;
    return {
      w: Math.max(60, css.w - inset.left - inset.right),
      h: Math.max(60, css.h - inset.top - inset.bottom),
    };
  }

  /** 0 night to 1 day. Changes softly unless the user asked for less motion. */
  setDaylight(value: number, now = false): void {
    this.wanted = Math.min(1, Math.max(0, value));
    if (now || this.still) {
      this.daylight = this.wanted;
      this.light.set(this.daylight);
    }
    this.redraw();
  }

  /** Things jump to their place, nothing sways and every picture shows the same moment. */
  get still(): boolean {
    return this.motionless || this.limit === 0;
  }

  /**
   * Draws at most `fps` pictures a second, to save the battery. With 0 the picture stands still as
   * with `setStill`. A change of the light stays smooth unless it stands still.
   */
  setFrameLimit(fps: number): void {
    if (fps === this.limit) return;
    const before = this.still;
    this.limit = fps;
    if (this.still !== before) this.settle();
    else this.schedule();
  }

  /** Stops drawing while something lies on top. */
  setCovered(covered: boolean): void {
    if (covered === this.covered) return;
    this.covered = covered;
    this.halt();
    this.redraw();
  }

  /** The scene needs an `update` afterwards, so that things on their way arrive. */
  setStill(still: boolean): void {
    if (still === this.motionless) return;
    const before = this.still;
    this.motionless = still;
    if (this.still !== before) this.settle();
  }

  private settle(): void {
    this.last = 0;
    this.quality.rest();
    // The shadows of a still picture must not come from the moment before
    this.light.shadowsDirty = true;
    this.setDaylight(this.wanted);
  }

  /** 0 by day, 1 when lamps burn. */
  get night(): number {
    return this.u.uNight.value;
  }

  private placeCamera(): void {
    this.aim(1);
    const { framing: f, inset, css, free } = this;
    if (f.unit) return;
    // Perspective makes the near side wider than the plan, so the real corners decide
    let over = 0.01;
    for (const sx of [-0.5, 0.5]) {
      for (const sz of [-0.5, 0.5]) {
        const [tx, ty, tz] = f.target ?? [0, 0, 0];
        const p = this.project(tx + sx * f.width, ty, tz + sz * f.depth);
        over = Math.max(
          over,
          Math.abs(p.x - inset.left - free.w / 2) / (free.w / 2),
          Math.abs(p.y - inset.top - free.h / 2) / (free.h / 2),
        );
      }
    }
    if (over > 0.99 && css.w > 1) this.aim(0.99 / over);
  }

  private aim(scale: number): void {
    const { framing: f, inset, css, camera, u } = this;
    const pitch = f.pitch ?? 0.68;
    const yaw = f.yaw ?? 0;
    const tall = f.height ?? 2;
    const free = this.free;
    const [tx, ty, tz] = f.target ?? [0, 0, 0];
    const wide = Math.abs(Math.cos(yaw)) * f.width + Math.abs(Math.sin(yaw)) * f.depth;
    const deep = Math.abs(Math.sin(yaw)) * f.width + Math.abs(Math.cos(yaw)) * f.depth;
    const unit =
      f.unit ??
      Math.min(
        free.w / (wide * 1.03),
        free.h / ((deep * Math.sin(pitch) + tall * Math.cos(pitch)) * 1.03),
      ) * scale;
    const half = (FOV * Math.PI) / 360;
    const distance = css.h / unit / 2 / Math.tan(half);
    this.focus.set(tx, ty + tall / 2, tz);
    camera.position.set(
      tx + Math.sin(yaw) * Math.cos(pitch) * distance,
      this.focus.y + Math.sin(pitch) * distance,
      tz + Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    camera.up.set(
      -Math.sin(yaw) * Math.sin(pitch),
      Math.cos(pitch),
      -Math.cos(yaw) * Math.sin(pitch),
    );
    camera.lookAt(this.focus);
    camera.aspect = css.w / css.h;
    camera.near = Math.max(1, distance * 0.35);
    camera.far = distance * 2 + 60;
    camera.setViewOffset(
      css.w,
      css.h,
      css.w / 2 - (inset.left + free.w / 2),
      css.h / 2 - (inset.top + free.h / 2),
      css.w,
      css.h,
    );
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    u.uFocus.value = distance;
    u.uRight.value.set(Math.cos(yaw), 0, -Math.sin(yaw));
    u.uToward.value.set(Math.sin(yaw), 0, Math.cos(yaw));
    u.uStretch.value = Math.min(2.5, 1 / Math.cos(pitch));
    this.skyUniforms.uBack.value
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .invert();
    this.post.look.uBand.value.set(
      (inset.bottom / css.h) * 0.8,
      1 - (inset.top / css.h) * 0.75 - 0.1,
    );
    this.light.shadowsDirty = true;
    this.redraw();
  }

  resize(w: number, h: number, force = false): void {
    if (!force && w === this.css.w && h === this.css.h) return;
    this.css = { w: Math.max(1, w), h: Math.max(1, h) };
    const { quality, css } = this;
    const ratio =
      Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (css.w * css.h))) *
      quality.scale;
    const iw = Math.max(8, Math.round(css.w * ratio));
    const ih = Math.max(8, Math.round(css.h * ratio));
    this.gl.setSize(iw, ih, false);
    this.post.resize(iw, ih, quality.level < 2 ? 4 : 0);
    this.screen.uScreen.value.set(iw, ih);
    this.skyUniforms.uCell.value = Math.max(2, Math.round(3 * ratio));
    if (this.mirror && this.water) {
      this.mirror.setSize(Math.max(4, iw >> 2), Math.max(4, ih >> 2));
      (this.water.material as ShaderMaterial).uniforms.uMirrorTex!.value = this.mirror.texture;
    }
    this.placeCamera();
  }

  /** Units to CSS pixels, from the upper left of the canvas. */
  project(x: number, y: number, z: number): ScreenPoint {
    const v = new Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.css.w, y: (0.5 - v.y * 0.5) * this.css.h };
  }

  /** CSS pixels to the point on the ground below them. */
  unproject(px: number, py: number, y = 0): { x: number; z: number } {
    const v = new Vector3((px / this.css.w) * 2 - 1, 1 - (py / this.css.h) * 2, 0.5).unproject(
      this.camera,
    );
    const dir = v.sub(this.camera.position);
    const t = (y - this.camera.position.y) / dir.y;
    return { x: this.camera.position.x + dir.x * t, z: this.camera.position.z + dir.z * t };
  }

  /** The same for a point inside the free area. */
  under(px: number, py: number): { x: number; z: number } {
    return this.unproject(this.inset.left + px, this.inset.top + py);
  }

  private pick(px: number, py: number): string | null {
    let best: string | null = null;
    let score = 1;
    const stretch = this.u.uStretch.value;
    for (const [id, p] of this.picks) {
      const foot = this.project(p.x, p.y, p.z);
      const head = this.project(p.x, p.y + p.height * stretch, p.z);
      const half = Math.max(22, ((foot.y - head.y) / p.height) * p.width * 0.5);
      const mid = (foot.y + head.y) / 2;
      const tall = Math.max(22, (foot.y - head.y) / 2);
      const d = Math.max(Math.abs(px - foot.x) / half, Math.abs(py - mid) / tall);
      if (d < score) {
        score = d;
        best = id;
      }
    }
    return best;
  }

  private readonly onPointer = (e: PointerEvent): void => {
    const box = this.options.canvas.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    const phase =
      e.type === 'pointerdown'
        ? 'down'
        : e.type === 'pointermove'
          ? 'move'
          : e.type === 'pointerup'
            ? 'up'
            : 'cancel';
    if (phase === 'move' && !this.options.onPointer) return;
    const id = phase === 'move' ? null : this.pick(px, py);
    if (phase === 'down') this.options.canvas.setPointerCapture?.(e.pointerId);
    if (phase === 'up' && id) this.options.onPick?.(id);
    this.options.onPointer?.({ phase, pointerId: e.pointerId, ...this.unproject(px, py), id });
  };

  // Running

  setRunning(on: boolean): void {
    if (on === this.running || this.disposed) return;
    this.running = on;
    this.halt();
    if (on) this.redraw();
  }

  private halt(): void {
    this.quality.rest();
    this.last = 0;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Compiles the shaders beside the main thread where the browser can do that. */
  async warmUp(): Promise<void> {
    this.movers.flush();
    this.spriteBatch.flush();
    this.patchBatch.flush();
    this.glowBatch.flush();
    this.gl.setRenderTarget(this.post.scene);
    await Promise.race([
      this.gl.compileAsync(this.scene, this.camera),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  }

  /** Asks for a new picture. Without motion the stage only draws after this. */
  redraw(): void {
    this.dirty = true;
    this.schedule();
  }

  private schedule(): void {
    clearTimeout(this.timer);
    if (!this.running || this.covered || this.raf || (this.still && !this.dirty)) return;
    const soon = this.dirty || this.daylight !== this.wanted;
    const fps = soon ? Math.max(FPS_CHANGE, this.limit) : this.limit;
    // The browser adds about half a refresh until it draws
    const wait =
      this.last && this.limit !== Infinity ? this.last + 1000 / fps - 8 - performance.now() : 0;
    const ask = () => (this.raf = requestAnimationFrame(this.loop));
    if (wait > 0) this.timer = setTimeout(ask, wait);
    else ask();
  }

  private readonly loop = (now: number): void => {
    this.raf = 0;
    if (!this.running) return;
    const still = this.still;
    const limited = this.limit !== Infinity;
    if (!still && !limited) this.raf = requestAnimationFrame(this.loop);
    const gap = this.last ? now - this.last : 16;
    // 120 Hz screens get every second frame, weak devices a steady 30
    if (!still && !limited && this.last && gap < (this.quality.half ? 30 : 13)) return;
    const measured = this.last && !still && !limited;
    if (measured && this.quality.measure(gap)) this.resize(this.css.w, this.css.h, true);
    this.last = now;
    this.dirty = false;
    const dt = Math.min(0.1, gap / 1000);
    if (!still) this.time += dt;
    const start = performance.now();
    this.draw(dt);
    this.count(now, performance.now() - start);
    if (limited) this.schedule();
  };

  private draw(dt: number): void {
    const { u, light, gl } = this;
    // The same moment on every device and after every change
    const time = this.still ? STILL_TIME : this.time;
    u.uTime.value = time;
    if (this.daylight !== this.wanted) {
      const d = this.wanted - this.daylight;
      this.daylight += Math.sign(d) * Math.min(Math.abs(d), dt / 2.6);
      light.set(this.daylight);
    }
    for (const tick of this.tickers) tick(time, dt);
    light.update(this.focus);
    this.skyUniforms.uSkyTop.value.set(...light.top);
    this.skyUniforms.uSkyLow.value.set(...light.low);
    this.mistUniforms.uMist.value = light.mist * this.mistiness;
    this.mist.visible = this.mistUniforms.uMist.value > 0.01;
    this.movers.flush();
    this.spriteBatch.flush();
    this.patchBatch.flush();
    this.glowBatch.flush();
    gl.info.reset();

    const wet = this.water?.visible ?? false;
    const extras = [this.sky, this.patchBatch.mesh, this.glowBatch.mesh, this.mist] as const;
    if (light.shadowsDirty) {
      const shown = extras.map((o) => o.visible);
      extras.forEach((o) => (o.visible = false));
      if (this.water) this.water.visible = false;
      light.shadows(gl, this.scene, this.focus, this.shadowReach);
      extras.forEach((o, i) => (o.visible = shown[i]!));
      if (this.water) this.water.visible = wet;
    }
    if (this.water?.visible && this.mirror) {
      const { r, g, b } = u.uFog.value;
      gl.setClearColor(this.clearColor.setRGB(Math.sqrt(r), Math.sqrt(g), Math.sqrt(b)), 0);
      u.uMirror.value = 1;
      const shown = extras.map((o) => o.visible);
      extras.forEach((o) => (o.visible = false));
      this.water.visible = false;
      gl.setRenderTarget(this.mirror);
      gl.render(this.scene, this.camera);
      this.water.visible = true;
      extras.forEach((o, i) => (o.visible = shown[i]!));
      u.uMirror.value = 0;
    }
    gl.setRenderTarget(this.post.scene);
    gl.render(this.scene, this.camera);
    this.post.look.uGlow.value = 0.75 + 0.45 * u.uNight.value;
    this.post.look.uVeil.value = 0.2 + 0.18 * u.uNight.value;
    this.post.render();
    this.stats.calls = gl.info.render.calls;
    this.stats.triangles = gl.info.render.triangles;
  }

  private count(now: number, cpu: number): void {
    const s = this.stats;
    if (!s.since) s.since = now;
    s.frames++;
    s.cpu += cpu;
    if (now - s.since < 1000) return;
    this.options.onStats?.({
      fps: (s.frames * 1000) / (now - s.since),
      cpuMs: s.cpu / s.frames,
      drawCalls: s.calls,
      triangles: s.triangles,
      width: this.screen.uScreen.value.x,
      height: this.screen.uScreen.value.y,
      level: this.quality.level,
    });
    s.frames = s.cpu = 0;
    s.since = now;
  }

  dispose(): void {
    if (this.disposed) return;
    this.setRunning(false);
    this.disposed = true;
    const { canvas } = this.options;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const)
      canvas.removeEventListener(type, this.onPointer);
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      (o.material as ShaderMaterial).dispose();
    });
    this.solid.dispose();
    this.tickers.clear();
    this.art.dispose();
    this.u.uGround.value?.dispose();
    this.u.uNoise.value?.dispose();
    this.mirror?.dispose();
    this.light.dispose();
    this.post.dispose();
    this.gl.dispose();
    // Browsers allow only a few contexts. This one is free right away instead of at the next clean-up
    this.gl.forceContextLoss();
  }
}

function noiseTexture(): DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      // Blending four shifted copies makes the edges fit
      const tile = (scale: number, seed: number) => {
        const u = x / n;
        const v = y / n;
        const at = (dx: number, dy: number) =>
          noise((x - dx * n) / scale + 100, (y - dy * n) / scale + 100, seed);
        return (
          (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v
        );
      };
      const value = Math.min(
        1,
        Math.max(0, (tile(9, 1) * 0.65 + tile(4, 2) * 0.35 - 0.5) * 1.5 + 0.5),
      );
      data.fill(Math.round(value * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
    }
  }
  const texture = new DataTexture(data, n, n, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

import { R } from '@/components/pixel/art/palette';
import { hash, noise, type Pixels, SHINE, step } from '@/components/pixel/art/pixels';

import { FIELD } from './art';
import { COLS, ROWS } from './data';
import { cellOfNode, colOf, fireCell, lightOf, NODES, nodeX, nodeY, rowOf } from './field';
import { sightOf } from './night';
import type { Run } from './types';
import { forest, ground, moving, spriteOf, type Thing } from './view';

/** The plan for phones without WebGL: the same things on the same fields, seen from above. */
export class FlatPainter {
  private readonly sheets = new Map<string, { lit: HTMLCanvasElement; frames: number }>();
  private floor: HTMLCanvasElement | null = null;
  private floorKey = '';

  constructor(private readonly context: CanvasRenderingContext2D) {}

  private sheet(name: string, dim: boolean) {
    const key = dim ? `${name}-dim` : name;
    let found = this.sheets.get(key);
    if (!found) {
      const s = spriteOf(name);
      const p = s.paint();
      if (dim) for (let i = 0; i < p.data.length; i++) if (i % 4 !== 3) p.data[i]! *= 0.45;
      found = { lit: toCanvas(p), frames: s.frames };
      this.sheets.set(key, found);
    }
    return found;
  }

  /** `left`, `top`: position of the board in texels. */
  paint(run: Run, flip: boolean, left: number, top: number, time: number): void {
    const c = this.context;
    const { width, height } = c.canvas;
    const w = flip ? ROWS : COLS;
    const h = flip ? COLS : ROWS;
    const at = (x: number, y: number) =>
      flip
        ? { x: left + (y + 0.5) * FIELD, y: top + (x + 0.5) * FIELD }
        : { x: left + (x + 0.5) * FIELD, y: top + (y + 0.5) * FIELD };
    c.imageSmoothingEnabled = false;
    const key = `${run.seed}-${flip}-${width}-${height}-${left}-${top}`;
    if (key !== this.floorKey) {
      this.floorKey = key;
      this.floor = paintFloor(run, width, height, left, top, at);
    }
    c.globalAlpha = 1;
    c.drawImage(this.floor!, 0, 0);

    const { night } = run;
    const light = night ? sightOf(run).light : lightOf(run);
    if (night) {
      c.fillStyle = 'rgba(16, 14, 48, 0.62)';
      c.fillRect(0, 0, width, height);
    }
    for (let n = 0; n < NODES; n++) {
      if (light.burn[n]! <= 0) continue;
      const p = at(nodeX(n), nodeY(n));
      c.fillStyle = night ? 'rgba(255, 190, 84, 0.42)' : 'rgba(255, 214, 120, 0.26)';
      c.fillRect(p.x - FIELD / 2, p.y - FIELD / 2, FIELD, FIELD);
    }

    const list: (Thing & { px: number; py: number })[] = [];
    const add = (t: Thing) => {
      const p = at(t.x, t.y);
      list.push({ ...t, px: p.x, py: p.y });
    };
    for (const t of ground(run)) add(t);
    run.houses.forEach((o, i) => {
      const p = at(colOf(o.at), rowOf(o.at));
      const lights = o.hp <= 0 ? 0 : Math.ceil((o.hp / o.max) * 3);
      list.push({ ...STILL, art: `house:${i}:${lights}`, px: p.x, py: p.y + FIELD * 0.42 });
    });
    const fire = at(colOf(fireCell(run.tiles)), rowOf(fireCell(run.tiles)));
    list.push({ ...STILL, art: 'fire:0.7', fps: 9, px: fire.x, py: fire.y + 12 });
    for (const t of moving(run, flip)) add(t);
    for (const t of forest(w, h, run.seed % 1000))
      list.push({
        ...STILL,
        art: t.art,
        flip: t.flip,
        px: left + (t.x + 0.5) * FIELD,
        py: top + (t.y + 0.5) * FIELD,
        bright: night ? 0.45 : 1,
      });
    list.sort((a, b) => a.py - b.py);
    for (const t of list) {
      const { lit, frames } = this.sheet(t.art, t.bright < 0.5);
      const fw = lit.width / frames;
      const frame = Math.floor(time * t.fps + t.phase) % frames;
      if (t.shade > 0) {
        c.fillStyle = 'rgba(12, 6, 24, 0.4)';
        c.beginPath();
        c.ellipse(t.px, t.py, t.shade * FIELD, t.shade * FIELD * 0.45, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.save();
      c.translate(Math.round(t.px), Math.round(t.py - t.lift * FIELD));
      if (t.flip) c.scale(-1, 1);
      if (t.turn) c.rotate(t.turn);
      const dw = Math.round(fw * t.scale);
      const dh = Math.round(lit.height * t.scale);
      c.drawImage(lit, frame * fw, 0, fw, lit.height, -(dw >> 1), -dh + 2, dw, dh);
      c.restore();
    }
  }
}

const STILL: Thing = {
  art: '',
  x: 0,
  y: 0,
  lift: 0,
  flip: false,
  fps: 0,
  phase: 0,
  scale: 1,
  turn: 0,
  mark: 'none',
  bright: 1,
  shade: 0,
};

export function toCanvas(p: Pixels): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = p.w;
  canvas.height = p.h;
  const context = canvas.getContext('2d');
  const image = context?.createImageData(p.w, p.h);
  if (!context || !image) return canvas;
  image.data.set(p.data);
  for (let i = 3; i < image.data.length; i += 4) if (image.data[i]) image.data[i] = SHINE;
  context.putImageData(image, 0, 0);
  return canvas;
}

function paintFloor(
  run: Run,
  width: number,
  height: number,
  left: number,
  top: number,
  at: (x: number, y: number) => { x: number; y: number },
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const image = context?.createImageData(width, height);
  if (!context || !image) return canvas;
  const wet: { x: number; y: number }[] = [];
  const pale: { x: number; y: number }[] = [];
  const bare = [at(colOf(fireCell(run.tiles)), rowOf(fireCell(run.tiles)))];
  for (let n = 0; n < NODES; n++) {
    const cell = cellOfNode(n);
    if (cell < 0) continue;
    const tile = run.tiles[cell];
    if (tile === 'w') wet.push(at(colOf(cell), rowOf(cell)));
    if (tile === 'm') pale.push(at(colOf(cell), rowOf(cell)));
    if (tile === 'H') bare.push(at(colOf(cell), rowOf(cell)));
  }
  const near = (list: { x: number; y: number }[], x: number, y: number, r: number) =>
    list.some((p) => Math.hypot(p.x - x, p.y - y) < r);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const wave = noise(x / 13, y / 8, 4) * 5;
      const tone = 1.4 + noise(x / 40, y / 26, 7) * 1.6 + (hash(x, y >> 2, 3) > 0.7 ? 0.8 : 0);
      let c = step(R.grass, tone);
      if (near(bare, x, y, 30 + wave)) c = step(R.dirt, tone + 0.8);
      if (near(wet, x, y, 27)) c = step(R.water, 2.2 + noise(x / 9, y / 3, 2) * 2);
      else if (near(wet, x, y, 31)) c = step(R.sand, tone + 0.6);
      const mist = near(pale, x, y, 24 + wave) ? 0.4 : 0;
      // A faint grid, because without it nobody can tell where a field ends.
      const u = (((x - left) % FIELD) + FIELD) % FIELD;
      const v = (((y - top) % FIELD) + FIELD) % FIELD;
      const inside =
        x >= left &&
        y >= top &&
        x < left + (at(COLS - 1, 0).x === at(0, 0).x ? ROWS : COLS) * FIELD;
      const line = inside && (u < 1 || v < 1) ? 0.88 : 1;
      const i = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) image.data[i + k] = (c[k as 0] * (1 - mist) + 214 * mist) * line;
      image.data[i + 3] = 255;
    }
  context.putImageData(image, 0, 0);
  return canvas;
}

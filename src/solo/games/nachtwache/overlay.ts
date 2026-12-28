import { paintPaw } from './art';
import { BUILDINGS, COLS, HELPER_HP, ROWS, TRAP, WOLVES } from './data';
import {
  buildingAt,
  cellAt,
  colOf,
  gateNode,
  isSolid,
  lightOf,
  nodeX,
  nodeY,
  rowOf,
  waysFor,
} from './field';
import { toCanvas } from './flat';
import { helperRange, isBoss, towerRange } from './night';
import type { Run } from './types';
import { gatePoint, type Plane, type Point } from './view';

export interface Marks {
  /** Chosen field, -1 for none. */
  chosen: number;
  /** Field the lesson asks for, -1 for none. */
  wanted: number;
  /** Day, with the ways of the coming night. */
  building: boolean;
}

const NIGHT = '#1a1226';
const HONEY = '#f7c65c';
const RED = '#ff5a48';
let paw: HTMLCanvasElement | null = null;

/** Everything people have to read, above both pictures: ways, courage, warnings. */
export function drawMarks(
  c: CanvasRenderingContext2D,
  run: Run,
  plane: Plane,
  marks: Marks,
  time: number,
  calm: boolean,
): void {
  const ratio = c.canvas.width / Math.max(1, c.canvas.clientWidth);
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.clearRect(0, 0, c.canvas.clientWidth, c.canvas.clientHeight);
  const pulse = calm ? 1 : 0.5 + 0.5 * Math.sin(time * 6);
  const shape = (points: Point[]) => {
    c.beginPath();
    points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
  };
  const cell = (at: number, pad = 0.04) => {
    const x = colOf(at);
    const y = rowOf(at);
    const r = 0.5 - pad;
    shape([
      plane.screen(x - r, y - r),
      plane.screen(x + r, y - r),
      plane.screen(x + r, y + r),
      plane.screen(x - r, y + r),
    ]);
  };
  const circle = (x: number, y: number, radius: number) =>
    shape(
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        return plane.screen(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      }),
    );
  const stroke = (color: string, width: number, dash: number[] = []) => {
    c.setLineDash(dash);
    c.lineWidth = width + 2.5;
    c.strokeStyle = NIGHT;
    c.stroke();
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
    c.setLineDash([]);
  };
  const bar = (x: number, y: number, w: number, part: number, color: string, tall = 4) => {
    const left = Math.round(x - w / 2);
    const top = Math.round(y);
    c.fillStyle = NIGHT;
    c.fillRect(left - 1.5, top - 1.5, w + 3, tall + 3);
    c.fillStyle = '#5a4a63';
    c.fillRect(left, top, w, tall);
    c.fillStyle = color;
    c.fillRect(left, top, Math.max(part > 0 ? 2 : 0, w * part), tall);
  };
  const { night } = run;
  // The morning and the end belong to the parchment.
  if (!night && !marks.building) return;

  if (!night) {
    for (let y = 0; y <= ROWS; y++)
      for (let x = 0; x <= COLS; x++) {
        const p = plane.screen(x - 0.5, y - 0.5);
        c.fillStyle = 'rgba(26, 18, 38, 0.55)';
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
        c.fillStyle = 'rgba(255, 244, 214, 0.85)';
        c.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    ways(c, run, plane);
  }

  const size = plane.size(3, 4);
  paw ??= toCanvas(paintPaw());
  run.plan.gates.forEach((gate, i) => {
    const count = run.plan.waves.reduce(
      (sum, w, k) =>
        sum + (night && k < night.wave ? 0 : w.units.filter((u) => u.gate === i).length),
      0,
    );
    const next = night && run.plan.waves[night.wave];
    const near = night
      ? night.coming.some((u) => u.gate === i) ||
        (next && next.at - night.clock < 4 && next.units.some((u) => u.gate === i))
      : count > 0;
    if (!near) return;
    const g = gatePoint(gate, 0.74);
    const p = plane.screen(g.x, g.y);
    const s = Math.max(24, size * 0.62) * (night && !calm ? 0.9 + pulse * 0.25 : 1);
    c.imageSmoothingEnabled = false;
    c.fillStyle = night ? RED : NIGHT;
    c.beginPath();
    c.arc(p.x, p.y, s * 0.68, 0, Math.PI * 2);
    c.fill();
    c.drawImage(paw!, p.x - s / 2, p.y - s / 2, s, s);
    if (!night) {
      c.font = '700 15px ui-monospace, monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineWidth = 4;
      c.strokeStyle = NIGHT;
      c.strokeText(String(count), p.x + s * 0.62, p.y + s * 0.5);
      c.fillStyle = '#fff4d6';
      c.fillText(String(count), p.x + s * 0.62, p.y + s * 0.5);
    }
  });

  for (const h of run.houses) {
    if (h.hp >= h.max || h.hp <= 0) continue;
    const p = plane.screen(colOf(h.at), rowOf(h.at) - (plane.flip ? 0 : 0.75));
    const y = plane.flip ? p.y - size * 0.75 : p.y;
    bar(p.x, y, size * 0.8, h.hp / h.max, h.hp < h.max / 3 ? RED : HONEY, 5);
  }

  if (marks.wanted >= 0) {
    cell(marks.wanted, 0.02);
    c.fillStyle = `rgba(247, 198, 92, ${0.25 + pulse * 0.3})`;
    c.fill();
    stroke(HONEY, 3.5);
  }
  if (marks.chosen >= 0) {
    const x = colOf(marks.chosen);
    const y = rowOf(marks.chosen);
    const b = buildingAt(run, marks.chosen);
    const helper = run.helpers.find((h) => h.at === marks.chosen);
    const reach =
      b?.kind === 'tower' ? towerRange(run, b.level) : helper ? helperRange(run, helper) : 0;
    if (reach > 0) {
      circle(x, y, reach);
      stroke('#fff4d6', 2, [5, 5]);
    }
    cell(marks.chosen);
    stroke('#fff4d6', 3);
  }
  if (!night) return;

  for (const b of run.buildings) {
    const full = BUILDINGS[b.kind].hp[b.level - 1]!;
    const x = colOf(b.at);
    const y = rowOf(b.at);
    const p = plane.screen(x + (plane.flip ? 0.4 : 0), y + (plane.flip ? 0 : 0.4));
    if (isSolid(b) && b.hp < full) bar(p.x, p.y, size * 0.6, b.hp / full, '#8fd0f0', 3);
    if (b.kind === 'trap' && b.uses < TRAP.uses[b.level - 1]! && b.uses === 0) {
      cell(b.at, 0.12);
      stroke('#8fd0f0', 2, [4, 4]);
    }
  }
  for (const h of run.helpers) {
    const p = plane.screen(colOf(h.at), rowOf(h.at) + 0.42);
    if (h.hp > 0 && h.hp < HELPER_HP) bar(p.x, p.y, size * 0.5, h.hp / HELPER_HP, '#9fdc7c', 3);
  }

  for (const w of night.wolves) {
    if (w.state === 'gone' || w.state === 'flee') continue;
    const big = isBoss(w.kind);
    const p = plane.screen(w.x, w.y);
    const up = size * (w.under ? 0.4 : w.kind === 'werewolf' ? 1.35 : big ? 1.1 : 0.72);
    if (w.state === 'wind') {
      if (w.kind === 'giant') {
        circle(w.x, w.y, 1.6);
        c.fillStyle = `rgba(255, 60, 40, ${0.08 + pulse * 0.14})`;
        c.fill();
        stroke(RED, 2.5);
      }
      if (w.kind === 'mist') {
        circle(w.x, w.y, 3);
        stroke('#9fe4ff', 2.5, [7, 6]);
      }
      if (w.kind === 'werewolf' && w.goal >= 0) {
        const goal = cellAt(nodeX(w.goal), nodeY(w.goal));
        if (goal >= 0) {
          cell(goal, -0.1);
          c.fillStyle = `rgba(255, 60, 40, ${0.25 + pulse * 0.25})`;
          c.fill();
          stroke(RED, 3);
          const q = plane.screen(nodeX(w.goal), nodeY(w.goal));
          c.beginPath();
          c.moveTo(p.x, p.y);
          c.quadraticCurveTo((p.x + q.x) / 2, Math.min(p.y, q.y) - size, q.x, q.y);
          stroke(RED, 2, [6, 6]);
        }
      }
      // The ring closes until he strikes.
      const all = WOLVES[w.kind].wind;
      const left = w.tricks % 2 === 1 ? w.trick : w.wait;
      const part = Math.min(1, Math.max(0, 1 - left / all));
      const y = p.y - up - (big ? 18 : 11);
      const r = big ? 13 : 8.5;
      c.beginPath();
      c.arc(p.x, y, r, 0, Math.PI * 2);
      c.fillStyle = NIGHT;
      c.fill();
      c.beginPath();
      c.arc(p.x, y, r - 1.5, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2);
      c.lineWidth = 3;
      c.strokeStyle = RED;
      c.stroke();
      c.fillStyle = '#ffe9e2';
      const u = big ? 1.5 : 1;
      c.fillRect(p.x - 1.5 * u, y - 5 * u, 3 * u, 6 * u);
      c.fillRect(p.x - 1.5 * u, y + 2.5 * u, 3 * u, 2.5 * u);
    }
    if (w.hp < w.max || big)
      bar(
        p.x,
        p.y - up,
        big ? size * 1.3 : size * 0.5,
        w.hp / w.max,
        big ? RED : '#ff9d7a',
        big ? 6 : 3,
      );
  }
  for (const t of night.torches) {
    if (t.flight <= 0) continue;
    circle(t.x, t.y, 0.5);
    stroke(HONEY, 2, [4, 4]);
  }
  for (const f of night.fx) {
    const p = plane.screen(f.x, f.y);
    if (f.kind === 'bell' && f.age < 0.9 && !calm) {
      circle(f.x, f.y, 0.5 + f.age * 7);
      c.globalAlpha = 1 - f.age / 0.9;
      stroke(HONEY, 3);
      c.globalAlpha = 1;
    }
    if ((f.kind === 'howl' || f.kind === 'bark') && f.age < 0.7) {
      circle(f.x, f.y, 0.4 + (calm ? 0.8 : f.age * (f.kind === 'howl' ? 5 : 2)));
      c.globalAlpha = 1 - f.age / 0.7;
      stroke(f.kind === 'howl' ? '#bfe2ff' : HONEY, 2);
      c.globalAlpha = 1;
    }
    if (f.kind === 'bite' && f.age < 0.35) {
      c.strokeStyle = '#fff4d6';
      c.lineWidth = 3;
      for (const d of [-5, 1, 7]) {
        c.beginPath();
        c.moveTo(p.x + d - 4, p.y - size * 0.45);
        c.lineTo(p.x + d + 3, p.y - size * 0.1);
        c.stroke();
      }
    }
  }
}

/** Dots from every paw to the house a plain wolf would run to. */
function ways(c: CanvasRenderingContext2D, run: Run, plane: Plane): void {
  const { next } = waysFor(run, lightOf(run), 'grey');
  for (const [i, gate] of run.plan.gates.entries()) {
    if (!run.plan.waves.some((w) => w.units.some((u) => u.gate === i))) continue;
    let node = gateNode(gate.side, gate.at);
    for (let i = 0; i < 30 && node >= 0; i++) {
      const to = next[node]!;
      if (to < 0) break;
      for (const part of i === 0 ? [0.5, 0.8] : [0.2, 0.5, 0.8]) {
        const p = plane.screen(
          nodeX(node) + (nodeX(to) - nodeX(node)) * part,
          nodeY(node) + (nodeY(to) - nodeY(node)) * part,
        );
        c.fillStyle = 'rgba(26, 18, 38, 0.7)';
        c.fillRect(p.x - 3.5, p.y - 3.5, 7, 7);
        c.fillStyle = RED;
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
      const at = cellAt(nodeX(to), nodeY(to));
      if (at >= 0 && run.houses.some((h) => h.at === at)) break;
      node = to;
    }
  }
}

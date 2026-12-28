import { SEAT_COLORS, SEAT_DARK } from '../../kit/seats';
import type { Seat } from '../../types';
import { bedAt, NUMBERS, RADIUS, type Target, wedgeAt } from './beds';
import { C } from './colors';

/** The picture has 240 by 240 pixels, one of them is two millimetres wide. */
export const SIZE = 240;
export const MM = 2;
const HALF = SIZE / 2;

const DIGITS = [
  '01110 10001 10011 10101 11001 10001 01110',
  '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00110 01000 10000 11111',
  '01110 10001 00001 00110 00001 10001 01110',
  '00010 00110 01010 10010 11111 00010 00010',
  '11111 10000 11110 00001 00001 10001 01110',
  '00110 01000 10000 11110 10001 10001 01110',
  '11111 00001 00010 00100 01000 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110',
  '01110 10001 10001 01111 00001 00010 01100',
].map((digit) => digit.split(' '));

/** Stable noise, so the grain never flickers. */
function grain(x: number, y: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function drawNumber(ctx: CanvasRenderingContext2D, value: number, cx: number, cy: number) {
  const text = String(value);
  const width = text.length * 6 - 1;
  [...text].forEach((char, i) => {
    DIGITS[Number(char)]!.forEach((row, y) => {
      for (let x = 0; x < 5; x++) {
        if (row[x] !== '1') continue;
        ctx.fillRect(Math.round(cx - width / 2) + i * 6 + x, Math.round(cy - 3.5) + y, 1, 1);
      }
    });
  });
}

function wallAt(x: number, y: number): string {
  const plank = Math.floor(y / 24);
  const row = y % 24;
  if (row === 23) return C.gap;
  const joint = Math.floor(grain(plank, 7) * 200) + 20;
  if (x === joint) return C.gap;
  const streak = grain(Math.floor(x / 9), y * 3 + 11);
  // The lantern hangs above the board
  const far = Math.hypot(x - HALF, (y - 40) * 0.9) / 150;
  const tone = 3.1 - far * 2.2 - (streak > 0.72 ? 0.9 : 0) + (row === 0 ? 0.7 : 0);
  const dither = (x + y) % 2 ? 0.25 : -0.25;
  return C.wall[Math.max(0, Math.min(3, Math.round(tone + dither)))]!;
}

function boardAt(x: number, y: number): string {
  const mx = (x + 0.5 - HALF) * MM;
  const my = (y + 0.5 - HALF) * MM;
  const r = Math.hypot(mx, my);
  if (r > RADIUS.edge + 4) return wallAt(x, y);
  if (r > RADIUS.edge) return C.ink;
  const lit = my < 0 && grain(x, y) > 0.35 ? 1 : 0;
  if (r > RADIUS.edge - 5) return my + mx < 0 ? C.wire : C.steel[1];
  if (r > RADIUS.doubleOut) return C.cork[grain(x, y) > 0.86 ? 2 : lit]!;
  const bed = bedAt(mx, my);
  if (bed === 'D25') return C.red[lit]!;
  if (bed === 'S25') return C.green[lit]!;
  const even = wedgeAt(mx, my) % 2 === 0;
  if (bed[0] === 'S') return (even ? C.dark : C.light)[lit]!;
  return (even ? C.red : C.green)[lit]!;
}

/** Everything that never changes. Painted once. */
export function paintBoard(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      ctx.fillStyle = boardAt(x, y);
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, SIZE - 2, SIZE - 2);
  // Wires between the wedges and around the bull
  ctx.fillStyle = C.wire;
  for (let i = 0; i < 20; i++) {
    const angle = ((i + 0.5) * Math.PI) / 10;
    for (let r = RADIUS.outerBull; r <= RADIUS.doubleOut + 3; r += 1) {
      ctx.fillRect(
        Math.floor(HALF + (Math.sin(angle) * r) / MM),
        Math.floor(HALF - (Math.cos(angle) * r) / MM),
        1,
        1,
      );
    }
  }
  ctx.fillStyle = C.number;
  NUMBERS.forEach((number, i) => {
    const angle = (i * Math.PI) / 10;
    drawNumber(
      ctx,
      number,
      HALF + (Math.sin(angle) * 196) / MM + 0.5,
      HALF - (Math.cos(angle) * 196) / MM + 0.5,
    );
  });
  return canvas;
}

/** A sheet that marks one bed. Drawn over the board. */
export function paintMark(target: Target): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const inside = (x: number, y: number) => {
    const mx = (x + 0.5 - HALF) * MM;
    const my = (y + 0.5 - HALF) * MM;
    if (bedAt(mx, my) !== target) return false;
    // A plain number means the large outer field
    return target[0] !== 'S' || target === 'S25' || Math.hypot(mx, my) > RADIUS.tripleOut;
  };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const here = inside(x, y);
      const edge = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => inside(x + dx!, y + dy!) !== here);
      if (here) ctx.fillStyle = (x + y) % 2 || edge ? C.mark : '#e8a93c';
      else if (edge) ctx.fillStyle = C.ink;
      else continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

/** Position on the picture for a point in millimetres. */
export const toPixel = (mm: number) => Math.round(HALF + mm / MM);

/**
 * A dart in the board, seen a little from below. `lift` 0 sits in the board, 1 has just left the
 * hand. The two people also have different shapes at the end of the dart.
 */
export function drawDart(
  ctx: CanvasRenderingContext2D,
  seat: Seat,
  tipX: number,
  tipY: number,
  lift: number,
) {
  const scale = 1.4 + lift * 2.4;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(tipX + x * scale),
      Math.round(tipY + y * scale),
      Math.max(1, Math.round(w * scale)),
      Math.max(1, Math.round(h * scale)),
    );
  };
  // Outline first, then the parts from the tip to the flight
  for (let i = 1; i <= 11; i++) px(i * 0.6 - 1, i - 1, 3, 3, C.ink);
  px(4, 9, 9, 9, C.ink);
  if (lift < 0.05) px(-1, -1, 3, 3, C.ink);
  px(0, 0, 1, 1, C.steel[0]);
  for (let i = 1; i <= 3; i++) px(i * 0.6, i, 1, 1, C.steel[1]);
  for (let i = 4; i <= 7; i++) px(i * 0.6, i, 1, 1, i % 2 ? C.brass : '#f0ca66');
  for (let i = 8; i <= 10; i++) px(i * 0.6, i, 1, 1, C.steel[2]);
  const color = SEAT_COLORS[seat];
  const dark = SEAT_DARK[seat];
  if (seat === 0) {
    px(5, 11, 7, 5, color);
    px(6, 10, 5, 7, color);
    px(8, 10, 1, 7, dark);
  } else {
    px(8, 10, 1, 7, color);
    px(7, 11, 3, 5, color);
    px(6, 12, 5, 3, color);
    px(5, 13, 7, 1, color);
    px(8, 10, 1, 7, dark);
  }
}

export function drawCrosshair(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const cross = (color: string, w: number) => {
    ctx.fillStyle = color;
    const o = Math.floor(w / 2);
    ctx.fillRect(x - 11, y - o, 8, w);
    ctx.fillRect(x + 4, y - o, 8, w);
    ctx.fillRect(x - o, y - 11, w, 8);
    ctx.fillRect(x - o, y + 4, w, 8);
  };
  cross(C.aimBack, 3);
  cross(C.aim, 1);
  ctx.fillStyle = C.aimBack;
  ctx.fillRect(x - 2, y - 2, 5, 5);
  ctx.fillStyle = C.aim;
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillStyle = C.red[0];
  ctx.fillRect(x, y, 1, 1);
}

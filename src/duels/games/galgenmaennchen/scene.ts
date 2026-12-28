import { type PixelArt, PixelGrid } from '../../kit/pixel-art';
import { SCENE as C } from './colors';

const WIDTH = 96;
const HEIGHT = 44;
const SEA = 25;
const HULL_WIDTH = 44;

const DUCK = [
  '....KKKKK.....',
  '...KNNNNNK....',
  '..KNNNNNNNKK..',
  '...KYYYYYK....',
  '..KYLYYKYKK...',
  '..KYYYYYYBBK..',
  '..KYYYYYBBBK..',
  '...KYYYYYKK...',
  'KK.KDYYYYK....',
  'KYKYYYYYYYK...',
  'KYYYYDYYYLYK..',
  '.KYYYYDDYYYK..',
  '..KDYYYYYDK...',
  '...KKKKKKK....',
];

const DUCK_COLORS = {
  K: C.outline,
  Y: C.duck,
  L: C.duckLight,
  D: C.duckDark,
  B: C.beak,
  N: C.cap,
};

function drawSky(grid: PixelGrid) {
  const bands: [number, string][] = [
    [0, C.skyTop],
    [8, C.sky],
    [15, C.skyLow],
    [20, C.glow],
    [23, C.glowLow],
  ];
  for (let y = 0; y < SEA; y++) {
    const index = bands.findLastIndex(([from]) => y >= from);
    const [, color] = bands[index]!;
    const next = bands[index + 1];
    for (let x = 0; x < WIDTH; x++) {
      const dither = next && y === next[0] - 1 && (x + y) % 2 === 0;
      const loose = next && y === next[0] - 2 && x % 4 === (y % 2) * 2;
      grid.set(x, y, dither || loose ? next[1] : color);
    }
  }
  for (const [x, y] of [
    [5, 3],
    [14, 7],
    [23, 2],
    [33, 5],
    [47, 2],
    [58, 8],
    [66, 3],
    [90, 10],
    [94, 3],
  ] as const) {
    grid.set(x, y, C.star);
  }
  grid.oval(77, 3, 9, 9, C.moon);
  grid.rect(80, 5, 2, 2, C.moonShade);
  grid.rect(82, 8, 2, 1, C.moonShade);
  grid.sprite(
    ['......##......', '...#######....', '..##########..', '##############'],
    { '#': C.cliff },
    0,
    SEA - 4,
  );
  grid.rect(6, SEA - 3, 1, 1, C.lantern);
}

/** Hull seen from the side, 44 wide, with raised ends. `top` is the row of its rim in the middle. */
function drawBoat(grid: PixelGrid, x: number, top: number, holes: number) {
  const middle = (HULL_WIDTH - 1) / 2;
  for (let col = 0; col < HULL_WIDTH; col++) {
    const d = Math.abs(col - middle) / middle;
    const rim = top - Math.round(4 * d * d * d);
    const bottom = top + Math.round(12 * (1 - d * d * d * d));
    const colors = [C.outline, C.woodLight, C.wood, C.outline, C.trim, C.trim];
    for (let y = rim; y <= bottom; y++) {
      const row = y - rim;
      const paint = row < colors.length ? colors[row]! : row === 6 ? C.hullLight : C.hull;
      grid.set(x + col, y, y > bottom - 3 && row >= 6 ? C.hullDark : paint);
    }
    grid.set(x + col, bottom + 1, C.outline);
  }
  for (let y = top - 4; y <= top + 1; y++) {
    if (grid.get(x, y)) grid.set(x, y, C.outline);
    if (grid.get(x + HULL_WIDTH - 1, y)) grid.set(x + HULL_WIDTH - 1, y, C.outline);
  }
  [10, 31, 20, 15, 26].slice(0, holes).forEach((at) => {
    grid.rect(x + at, top + 4, 3, 3, C.outline);
    grid.rect(x + at + 1, top + 5, 1, 5, C.foam);
  });
}

function drawLantern(grid: PixelGrid, x: number, top: number) {
  for (let y = top - 19; y < top - 5; y++) {
    for (let col = x - 4; col < x + 12; col++) {
      const far = Math.abs(y - (top - 12)) + Math.abs(col - x - 4);
      if (far < 8 && (y + col) % 2 === 0 && (far < 6 || col % 4 === 0)) {
        grid.set(col, y, C.duckDark);
      }
    }
  }
  grid.rect(x, top - 16, 1, 16, C.woodLight);
  grid.rect(x, top - 16, 5, 1, C.woodLight);
  grid.rect(x + 2, top - 15, 5, 6, C.outline);
  grid.rect(x + 3, top - 14, 3, 4, C.lantern);
  grid.rect(x + 4, top - 13, 1, 2, C.star);
}

/** Water in front of everything that lies below its surface. */
function drawSea(grid: PixelGrid) {
  for (let y = SEA; y < HEIGHT; y++) {
    const depth = y - SEA;
    for (let x = 0; x < WIDTH; x++) {
      const color = depth < 6 ? C.sea : depth < 12 ? C.seaDark : C.seaDeep;
      const edge = (depth === 5 || depth === 11) && (x + y) % 2 === 0;
      grid.set(x, y, edge ? (depth === 5 ? C.seaDark : C.seaDeep) : color);
    }
  }
  for (const [x, y, w] of [
    [3, 2, 9],
    [20, 4, 6],
    [38, 8, 10],
    [60, 3, 8],
    [76, 6, 12],
    [12, 10, 7],
    [54, 13, 9],
    [84, 12, 6],
    [30, 15, 6],
  ] as const) {
    grid.rect(x, SEA + y, w, 1, C.seaLight);
  }
  for (let y = 1; y < 12; y += 2) grid.rect(79 - (y % 3), SEA + y, 5 + (y % 4), 1, C.glowLow);
}

/** `mistakes` out of `lives`. With the last one the boat is gone and the duck swims. */
export function drawScene(mistakes: number, lives: number): PixelArt {
  const grid = new PixelGrid(WIDTH, HEIGHT);
  drawSky(grid);
  const x = 24;
  const share = Math.min(1, mistakes / lives);
  if (share >= 1) {
    drawSea(grid);
    grid.sprite(DUCK.slice(0, 12), DUCK_COLORS, 42, SEA - 9);
    grid.rect(38, SEA + 3, 22, 1, C.foam);
    grid.rect(34, SEA + 5, 8, 1, C.foam);
    grid.rect(56, SEA + 5, 9, 1, C.foam);
    for (const [bx, by] of [
      [20, 7],
      [23, 4],
      [70, 8],
      [27, 9],
    ] as const) {
      grid.rect(bx, SEA + by, 2, 2, C.foam);
    }
    return grid.toArt();
  }
  const top = SEA - 8 + Math.round(share * 9);
  const full = new PixelGrid(WIDTH, HEIGHT);
  drawSea(full);
  drawLantern(grid, x + 33, top);
  grid.sprite(DUCK, DUCK_COLORS, x + 13, top - 11);
  drawBoat(grid, x, top, Math.ceil(share * 5));
  const shade = new PixelGrid(WIDTH, HEIGHT);
  for (let y = SEA; y < HEIGHT; y++) {
    for (let col = 0; col < WIDTH; col++) {
      const under = grid.get(col, y);
      shade.set(
        col,
        y,
        under && (y - SEA < 2 || (col + y) % 3 === 0) ? C.seaDark : full.get(col, y),
      );
    }
  }
  for (let y = SEA; y < HEIGHT; y++) {
    for (let col = 0; col < WIDTH; col++) grid.set(col, y, shade.get(col, y));
  }
  for (let col = x - 3; col < x + HULL_WIDTH + 3; col++) {
    if (col % 7 < 5) grid.set(col, SEA, C.foam);
  }
  return grid.toArt();
}

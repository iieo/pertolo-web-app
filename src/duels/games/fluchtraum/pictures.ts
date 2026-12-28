import { INK, R } from '@/components/pixel/art/palette';
import { hash, Pixels, type Ramp, type RGB, step } from '@/components/pixel/art/pixels';

/** Size of every thing in the room. The light comes from the upper left. */
export const PICTURE = { w: 32, h: 26 } as const;

const LIT = step(R.honey, 4);

function box(p: Pixels, x: number, y: number, w: number, h: number, r: Ramp, at = 3) {
  p.rect(x, y, w, h, step(r, at));
  p.rect(x, y, w, 1, step(r, at + 1));
  p.rect(x, y, 1, h, step(r, at + 1));
  p.rect(x, y + h - 1, w, 1, step(r, at - 1));
  p.rect(x + w - 1, y, 1, h, step(r, at - 1));
}
function disc(p: Pixels, cx: number, cy: number, radius: number, r: Ramp, at = 3) {
  p.ellipse(cx, cy, radius, radius, (nx, ny) => step(r, at - (nx + ny) * 1.1));
}
function sheet(p: Pixels, x: number, y: number, w: number, h: number, seed: number) {
  box(p, x, y, w, h, R.paper, 4);
  for (let row = y + 3; row < y + h - 2; row += 3) {
    const length = Math.round((w - 6) * (0.6 + hash(row, seed) * 0.4));
    p.rect(x + 3, row, length, 1, step(R.plum, 2));
  }
}
function cog(p: Pixels, cx: number, cy: number, radius: number, r: Ramp) {
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    p.rect(cx + Math.cos(angle) * radius - 1, cy + Math.sin(angle) * radius - 1, 3, 3, step(r, 3));
  }
  disc(p, cx, cy, radius, r);
  disc(p, cx, cy, radius * 0.35, R.iron, 1);
}
function face(p: Pixels, cx: number, cy: number, radius: number, hands: readonly number[]) {
  disc(p, cx, cy, radius, R.brass, 3);
  disc(p, cx, cy, radius - 2, R.paper, 4);
  p.line(cx, cy, cx + hands[0]!, cy + hands[1]!, INK);
  p.line(cx, cy, cx + hands[2]!, cy + hands[3]!, INK);
}
function digit(p: Pixels, x: number, y: number, on: string, lit: RGB, off: RGB) {
  const part = (id: string, px: number, py: number, w: number, h: number) =>
    p.rect(x + px, y + py, w, h, on.includes(id) ? lit : off);
  part('a', 1, 0, 3, 1);
  part('f', 0, 1, 1, 3);
  part('b', 4, 1, 1, 3);
  part('g', 1, 4, 3, 1);
  part('e', 0, 5, 1, 3);
  part('c', 4, 5, 1, 3);
  part('d', 1, 8, 3, 1);
}
function bell(p: Pixels, cx: number, y: number, size: number) {
  p.ellipse(cx, y + size, size * 0.7, size, (nx, ny) =>
    ny > 0.4 ? null : step(R.brass, 3.4 - nx * 1.3),
  );
  p.rect(cx - size, y + size * 1.35, size * 2 + 1, 2, step(R.brass, 4));
  p.rect(cx, y + size * 1.35 + 2, 1, 1, step(R.brass, 2));
}
function suitcase(p: Pixels, x: number, y: number, w: number, h: number, r: Ramp) {
  p.rect(x + w / 2 - 2, y - 2, 5, 1, step(R.bark, 2));
  p.rect(x + w / 2 - 2, y - 1, 1, 1, step(R.bark, 2));
  p.rect(x + w / 2 + 2, y - 1, 1, 1, step(R.bark, 2));
  box(p, x, y, w, h, r);
  p.rect(x + 2, y, 1, h, step(R.bark, 4));
  p.rect(x + w - 3, y, 1, h, step(R.bark, 4));
}

const PAINTERS = {
  paper: (p) => {
    sheet(p, 8, 3, 16, 20, 1);
    disc(p, 16, 3, 1.5, R.berry);
  },
  papers: (p) => {
    sheet(p, 4, 6, 13, 16, 2);
    sheet(p, 15, 3, 13, 16, 3);
  },
  list: (p) => {
    box(p, 6, 1, 20, 24, R.timber, 2);
    sheet(p, 8, 4, 16, 19, 4);
    p.rect(13, 0, 6, 4, step(R.iron, 4));
  },
  book: (p) => {
    box(p, 3, 6, 26, 16, R.berry, 2);
    box(p, 5, 4, 11, 16, R.paper, 4);
    box(p, 16, 4, 11, 16, R.paper, 4);
    for (let i = 0; i < 4; i++) {
      p.rect(7, 7 + i * 3, 7, 1, step(R.plum, 2));
      p.rect(18, 7 + i * 3, 7, 1, step([R.berry, R.sky, R.honey, R.oak][i]!, 3));
    }
  },
  map: (p) => {
    box(p, 3, 4, 26, 19, R.sand, 3);
    p.ellipse(11, 11, 5, 4, step(R.grass, 3));
    p.ellipse(22, 16, 4, 3, step(R.grass, 3));
    for (let i = 0; i < 6; i++) p.set(12 + i * 1.6, 12 + i * 0.7, step(R.berry, 2));
    p.line(12, 4, 12, 22, step(R.sand, 2));
    p.line(20, 4, 20, 22, step(R.sand, 2));
  },
  window: (p) => {
    p.ellipse(16, 14, 11, 13, (nx, ny, x, y) => {
      if (y > 23) return null;
      if ((x - 16) % 6 === 0 || y % 6 === 2) return step(R.iron, 1);
      return step(
        [R.berry, R.sky, R.honey, R.oak, R.plum][
          Math.floor(hash(Math.floor((x - 16) / 6), Math.floor((y - 2) / 6), 3) * 5)
        ]!,
        3.5 - ny,
      );
    });
  },
  shutter: (p) => {
    box(p, 4, 2, 24, 22, R.iron, 2);
    for (let y = 5; y < 22; y += 4) p.rect(6, y, 20, 1, step(R.iron, 4));
    for (let i = 0; i < 4; i++) {
      p.rect(6 + i * 5, 9, 4, 5, step([R.berry, R.sky, R.honey, R.paper][i]!, 3));
    }
    p.rect(15, 18, 3, 4, step(R.brass, 4));
  },
  shelf: (p) => {
    box(p, 3, 1, 26, 24, R.timber, 2);
    for (const y of [3, 14]) p.rect(5, y, 22, 9, step(R.timber, 0));
    disc(p, 9, 8, 3, R.brass);
    p.rect(15, 5, 3, 7, step(R.paper, 4));
    p.rect(21, 7, 4, 5, step(R.berry, 3));
    p.rect(7, 17, 4, 6, step(R.sky, 3));
    disc(p, 16, 20, 3, R.oak);
    p.rect(22, 16, 2, 7, step(R.honey, 4));
  },
  cogs: (p) => {
    cog(p, 11, 15, 7, R.brass);
    cog(p, 23, 8, 5, R.stone);
  },
  telescope: (p) => {
    p.line(5, 15, 22, 6, step(R.brass, 2), 6);
    p.line(5, 15, 22, 6, step(R.brass, 4), 2);
    p.line(20, 5, 26, 2, step(R.iron, 3), 7);
    for (const x of [8, 15, 22]) p.line(15, 14, x, 25, step(R.timber, 2), 2);
  },
  ship: (p) => {
    p.rect(1, 20, 30, 5, step(R.water, 2));
    for (let x = 1; x < 31; x++) if ((x >> 1) % 3) p.set(x, 20, step(R.water, 4));
    for (let y = 0; y < 5; y++) p.rect(5 + y, 16 + y, 22 - y * 2, 1, step(R.timber, 3 - y * 0.4));
    p.rect(15, 2, 1, 14, step(R.bark, 3));
    for (let y = 0; y < 11; y++) p.rect(17, 4 + y, 2 + y * 0.7, 1, step(R.paper, 4));
    for (let y = 0; y < 9; y++) p.rect(14 - y * 0.8, 5 + y, 1 + y * 0.8, 1, step(R.paper, 3));
    p.rect(8, 13, 2, 2, LIT);
  },
  beacon: (p) => {
    p.rect(9, 21, 14, 4, step(R.stone, 2));
    p.rect(10, 6, 12, 15, step(R.brass, 2));
    p.ellipse(16, 13, 5, 7, (nx) => step(R.honey, 5 - Math.abs(nx) * 1.6));
    for (let y = 0; y < 5; y++) p.rect(16 - y - 2, 1 + y, y * 2 + 5, 1, step(R.berry, 2));
  },
  chest: (p) => {
    box(p, 4, 6, 24, 8, R.timber, 3);
    box(p, 4, 13, 24, 11, R.timber, 2);
    for (const x of [7, 23]) p.rect(x, 6, 2, 18, step(R.iron, 3));
    p.rect(14, 12, 5, 6, step(R.brass, 4));
    p.rect(16, 14, 1, 2, INK);
  },
  valves: (p) => {
    p.rect(1, 19, 30, 4, step(R.iron, 3));
    p.rect(1, 19, 30, 1, step(R.iron, 5));
    for (const [x, r] of [
      [7, R.berry],
      [16, R.sky],
      [25, R.honey],
    ] as const) {
      p.rect(x, 12, 1, 7, step(R.iron, 4));
      disc(p, x, 9, 4, r);
      disc(p, x, 9, 1.5, R.iron, 1);
    }
  },
  gauges: (p) => {
    face(p, 9, 9, 7, [3, -3, 0, 0]);
    face(p, 23, 15, 7, [-4, 0, 0, 0]);
    p.rect(8, 17, 2, 8, step(R.brass, 2));
    p.rect(22, 23, 2, 3, step(R.brass, 2));
  },
  dots: (p) => {
    box(p, 4, 2, 24, 22, R.paper, 4);
    for (let row = 0; row < 5; row++) {
      p.rect(7, 5 + row * 4, 2, 2, step(R.berry, 2));
      for (let i = 0; i < 3; i++) {
        p.rect(12 + i * 5, 5 + row * 4, hash(row, i, 4) > 0.5 ? 4 : 2, 2, step(R.plum, 1));
      }
    }
  },
  till: (p) => {
    box(p, 7, 3, 18, 9, R.brass, 3);
    p.rect(10, 5, 12, 4, step(R.pine, 0));
    p.rect(12, 6, 2, 2, step(R.birch, 4));
    p.rect(17, 6, 2, 2, step(R.birch, 4));
    box(p, 4, 12, 24, 6, R.brass, 2);
    for (let i = 0; i < 6; i++) p.rect(7 + i * 3, 14, 2, 2, step(R.paper, 4));
    box(p, 3, 18, 26, 7, R.timber, 2);
    p.rect(14, 21, 4, 1, step(R.brass, 4));
  },
  cabinet: (p) => {
    box(p, 5, 1, 22, 24, R.timber, 3);
    for (let i = 0; i < 12; i++) {
      p.rect(8 + (i % 3) * 6, 4 + Math.floor(i / 3) * 5, 4, 3, step(R.bark, i % 2 ? 1 : 2));
    }
    p.rect(24, 12, 1, 3, step(R.brass, 5));
  },
  tower: (p) => {
    box(p, 5, 4, 22, 21, R.stone, 2);
    for (let y = 0; y < 4; y++) p.rect(8 + 2 * (3 - y), y, 16 - 4 * (3 - y), 1, step(R.tileRed, 3));
    face(p, 16, 14, 8, [0, -5, 4, 2]);
  },
  clocks: (p) => {
    face(p, 8, 8, 6, [2, -3, 0, 0]);
    face(p, 24, 7, 5, [0, 3, 0, 0]);
    face(p, 16, 19, 6, [-3, 0, 0, -4]);
  },
  roll: (p) => {
    p.rect(4, 6, 24, 14, step(R.paper, 4));
    for (let i = 0; i < 5; i++) {
      p.rect(9 + i * 3, 8 + Math.floor(hash(i, 2, 6) * 5) * 2, 2, 2, INK);
    }
    box(p, 2, 4, 4, 18, R.brass, 3);
    box(p, 26, 4, 4, 18, R.brass, 3);
  },
  calendar: (p) => {
    box(p, 5, 2, 22, 22, R.paper, 4);
    p.rect(5, 2, 22, 5, step(R.berry, 3));
    for (let i = 0; i < 20; i++) {
      const color = i === 8 ? R.honey : R.plum;
      p.rect(8 + (i % 5) * 4, 10 + Math.floor(i / 5) * 3, 2, 2, step(color, 2));
    }
  },
  mirror: (p) => {
    p.ellipse(16, 13, 10, 12, step(R.brass, 3));
    p.ellipse(16, 13, 8, 10, (nx, ny) =>
      step(R.ice, 2.5 - ny + (Math.abs(nx + ny * 0.5) < 0.15 ? 2 : 0)),
    );
  },
  bells: (p) => {
    p.rect(2, 2, 28, 2, step(R.timber, 3));
    bell(p, 7, 5, 4);
    bell(p, 16, 5, 6);
    bell(p, 25, 5, 3);
  },
  desk: (p) => {
    sheet(p, 9, 3, 12, 9, 7);
    box(p, 2, 11, 28, 4, R.timber, 3);
    box(p, 4, 15, 9, 10, R.timber, 2);
    box(p, 19, 15, 9, 10, R.timber, 2);
    p.rect(7, 19, 3, 1, step(R.brass, 4));
    p.rect(22, 19, 3, 1, step(R.brass, 4));
  },
  lamps: (p) => {
    box(p, 5, 2, 22, 22, R.timber, 2);
    for (let i = 0; i < 9; i++) {
      disc(p, 10 + (i % 3) * 6, 7 + Math.floor(i / 3) * 6, 2, i % 4 === 1 ? R.honey : R.iron, 3);
    }
  },
  ticket: (p) => {
    box(p, 3, 7, 26, 13, R.honey, 4);
    for (let y = 8; y < 19; y += 2) p.set(21, y, step(R.rust, 1));
    p.rect(6, 10, 11, 1, step(R.rust, 1));
    p.rect(6, 13, 8, 1, step(R.rust, 1));
    p.rect(6, 16, 11, 1, step(R.rust, 1));
    p.rect(24, 10, 3, 7, step(R.berry, 2));
  },
  levers: (p) => {
    box(p, 2, 17, 28, 7, R.iron, 2);
    for (let i = 0; i < 4; i++) {
      const lean = [-2, 3, 0, 2][i]!;
      p.line(7 + i * 6, 17, 7 + i * 6 + lean, 7, step(R.stone, 4));
      disc(p, 7 + i * 6 + lean, 5, 2, R.berry);
    }
  },
  screen: (p) => {
    box(p, 3, 2, 26, 18, R.iron, 3);
    p.rect(6, 5, 20, 12, step(R.pine, 0));
    for (let i = 0; i < 3; i++) p.rect(8, 7 + i * 3, 9 + i * 3, 1, step(R.birch, 4));
    p.rect(12, 20, 8, 4, step(R.iron, 2));
  },
  radio: (p) => {
    p.line(24, 8, 29, 0, step(R.stone, 4));
    box(p, 4, 8, 24, 16, R.timber, 2);
    disc(p, 11, 16, 5, R.bark, 1);
    for (let y = 12; y < 21; y += 2) p.rect(8, y, 7, 1, step(R.brass, 2));
    p.rect(18, 11, 8, 4, LIT);
    disc(p, 20, 20, 1.5, R.brass);
    disc(p, 25, 20, 1.5, R.brass);
  },
  display: (p) => {
    box(p, 2, 6, 28, 15, R.iron, 2);
    const [on, off] = [step(R.berry, 4), step(R.berry, 0)];
    ['afd', 'bc', 'ag', 'gcd'].forEach((s, i) => digit(p, 5 + i * 6, 9, s, on, off));
  },
  glass: (p) => {
    box(p, 3, 2, 26, 22, R.timber, 2);
    p.rect(5, 4, 22, 18, step(R.sky, 1));
    ['cg', 'aeg', 'fcd', 'afb'].forEach((s, i) =>
      digit(p, 6 + i * 5, 8, s, step(R.ice, 4), step(R.sky, 1)),
    );
  },
  brake: (p) => {
    box(p, 6, 3, 20, 21, R.berry, 2);
    p.rect(9, 6, 14, 5, step(R.paper, 4));
    p.rect(11, 8, 10, 1, step(R.berry, 1));
    p.rect(10, 15, 12, 4, step(R.berry, 4));
    p.rect(10, 13, 2, 3, step(R.iron, 4));
    p.rect(20, 13, 2, 3, step(R.iron, 4));
  },
  suitcases: (p) => {
    suitcase(p, 3, 14, 15, 11, R.rust);
    suitcase(p, 18, 16, 12, 9, R.sky);
    suitcase(p, 8, 4, 14, 8, R.oak);
  },
  keypad: (p) => {
    box(p, 6, 1, 20, 24, R.iron, 2);
    for (let i = 0; i < 12; i++) {
      p.rect(9 + (i % 3) * 5, 4 + Math.floor(i / 3) * 5, 4, 3, step(R.paper, i % 5 ? 3 : 5));
    }
  },
  wagons: (p) => {
    p.rect(0, 21, 32, 1, step(R.iron, 4));
    [R.berry, R.sky, R.honey].forEach((r, i) => {
      box(p, 1 + i * 10, 9, 9, 9, r);
      p.rect(3 + i * 10, 11, 5, 3, step(R.ice, 3));
      disc(p, 3 + i * 10, 19, 1.5, R.iron, 2);
      disc(p, 8 + i * 10, 19, 1.5, R.iron, 2);
    });
  },
} satisfies Record<string, (p: Pixels) => void>;
type PictureId = keyof typeof PAINTERS;

const THINGS: Record<string, PictureId> = {
  window: 'window',
  shutter: 'shutter',
  shelf: 'shelf',
  drive: 'cogs',
  telescope: 'telescope',
  valveRules: 'paper',
  ship: 'ship',
  lamp: 'beacon',
  chest: 'chest',
  chart: 'map',
  valves: 'valves',
  flagbook: 'book',
  poem: 'papers',
  gauges: 'gauges',
  alphabet: 'dots',
  ships: 'list',
  slips: 'papers',
  register: 'till',
  cabinet: 'cabinet',
  tower: 'tower',
  gearPlan: 'paper',
  roll: 'roll',
  calendar: 'calendar',
  mirror: 'mirror',
  clocks: 'clocks',
  gears: 'cogs',
  bells: 'bells',
  desk: 'desk',
  panel: 'lamps',
  letters: 'papers',
  ticket: 'ticket',
  points: 'levers',
  passengers: 'screen',
  telegram: 'radio',
  display: 'display',
  shunting: 'book',
  brake: 'brake',
  windows: 'mirror',
  timetable: 'list',
  cases: 'suitcases',
  buttons: 'keypad',
  routeMap: 'map',
  glass: 'glass',
  wagons: 'wagons',
  numbers: 'paper',
};

export function paintThing(id: string): Pixels {
  const p = new Pixels(PICTURE.w, PICTURE.h);
  PAINTERS[THINGS[id] ?? 'paper'](p);
  return p.outline(INK);
}

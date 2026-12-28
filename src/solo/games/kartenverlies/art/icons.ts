import { INK, type RampName } from '@/components/pixel/art/palette';
import { Pixels, SHINE } from '@/components/pixel/art/pixels';
import { RELICS } from '../data/relics';
import { CARDS } from '../data/cards';
import { Brush, shade } from './brush';

export const ICON = 20;
type Draw = (p: Brush) => void;

const sword =
  (name: RampName, x = 0, y = 0): Draw =>
  (p) => {
    p.stroke([5 + x, 14 + y, 15 + x, 4 + y], name, 4, 2).stroke(
      [6 + x, 15 + y, 16 + x, 5 + y],
      name,
      2,
      1,
    );
    p.stroke([3 + x, 11 + y, 8 + x, 16 + y], 'brass', 3, 2).stroke(
      [3 + x, 16 + y, 4 + x, 15 + y],
      'bark',
      3,
      2,
    );
  };
const dagger =
  (x: number, flip = false): Draw =>
  (p) => {
    const s = flip ? -1 : 1;
    p.taper(x, 2, 11, 0, 2, 'ice', 2, 5);
    p.rect(x - 3, 12, 7, 2, shade('brass', 3));
    p.rect(x - 1 + (s < 0 ? 0 : 0), 14, 2, 4, shade('bark', 3));
  };
const shield =
  (name: RampName, mark: RampName): Draw =>
  (p) => {
    p.taper(10, 3, 10, 7, 7, name).taper(10, 11, 18, 7, 0, name);
    p.rect(9, 4, 3, 13, shade(mark, 4));
    p.rect(4, 7, 13, 2, shade(mark, 4));
  };
const lantern =
  (name: RampName, lit = true): Draw =>
  (p) => {
    p.stroke([7, 4, 8, 2, 12, 2, 13, 4], name, 4, 1);
    p.block(5, 5, 11, 2, name, 3).block(4, 16, 13, 3, name, 3);
    p.block(5, 7, 2, 9, name, 2).block(14, 7, 2, 9, name, 2);
    p.rect(7, 7, 7, 9, shade(lit ? 'honey' : 'iron', lit ? 3 : 1), lit ? SHINE : undefined);
    if (lit) p.flame(10, 15, 3);
  };
const candle =
  (x: number, top: number): Draw =>
  (p) => {
    p.block(x - 1, top, 4, 19 - top, 'cream', 4);
    p.flame(x + 1, top - 1, 2);
  };
const ring = (p: Brush, r: number, name: RampName, tone: number, cx = 10, cy = 10) => {
  for (let a = 0; a < 64; a++)
    p.set(
      cx + Math.cos((a / 32) * Math.PI) * r,
      cy + Math.sin((a / 32) * Math.PI) * r,
      shade(name, tone),
    );
};
const sun =
  (core: RampName, rays: RampName): Draw =>
  (p) => {
    for (let a = 0; a < 8; a++) {
      const x = Math.cos((a * Math.PI) / 4);
      const y = Math.sin((a * Math.PI) / 4);
      p.stroke([10 + x * 7, 10 + y * 7, 10 + x * 9, 10 + y * 9], rays, 4, 1);
    }
    p.ball(10, 10, 5, 5, core, 2, 5);
  };
const moon =
  (name: RampName): Draw =>
  (p) => {
    p.ball(10, 10, 8, 8, name, 2, 5);
    p.ellipse(14, 8, 6, 6, (_x, _y, x, y) => {
      p.set(x, y, INK, 0);
      return null;
    });
  };
const hammer =
  (name: RampName, big = 0): Draw =>
  (p) => {
    p.stroke([4, 18, 12, 8], 'timber', 3, 2);
    p.block(7 - big, 2, 11 + big, 7 + big, name, 3);
  };
const stones =
  (list: readonly (readonly [number, number, number])[], name: RampName = 'stone'): Draw =>
  (p) => {
    for (const [x, y, r] of list) p.ball(x, y, r, r * 0.85, name, 1, 5);
  };
const wall =
  (rows: number, name: RampName = 'stone'): Draw =>
  (p) => {
    for (let r = 0; r < rows; r++) {
      for (let i = -1; i < 3; i++) {
        const x = 2 + i * 7 + (r % 2 ? 3 : 0);
        const from = Math.max(2, x);
        const to = Math.min(18, x + 6);
        if (to > from + 1) p.block(from, 15 - r * 4, to - from, 3, name, 2 + ((i + r) % 2 ? 1 : 0));
      }
    }
  };
const drop =
  (name: RampName, cx = 10, cy = 12, r = 5): Draw =>
  (p) => {
    p.taper(cx, cy - r * 2, cy - 1, 0, r - 1, name, 2, 5);
    p.ball(cx, cy, r, r, name, 2, 5);
    p.rect(cx - 2, cy, 1, 2, shade('paper', 5));
  };
const bottle =
  (glass: RampName, inside: RampName): Draw =>
  (p) => {
    p.block(8, 2, 5, 3, 'timber', 3).rect(8, 5, 5, 3, shade(glass, 4));
    p.ball(10, 13, 6, 6, glass, 2, 5);
    p.ellipse(10, 14, 5, 4, shade(inside, 3));
    p.rect(7, 10, 1, 3, shade('paper', 5));
  };
const jar =
  (inside: RampName, lit: boolean): Draw =>
  (p) => {
    p.block(6, 2, 9, 3, 'timber', 3);
    p.rect(4, 5, 13, 13, shade('sky', 2));
    p.rect(5, 5, 1, 12, shade('ice', 4));
    for (const [x, y] of [
      [8, 8],
      [12, 11],
      [8, 14],
      [14, 7],
      [13, 15],
    ] as const)
      if (lit) p.glow(x, y, 2, 2, inside, 5);
      else p.rect(x - 1, y + 1, 3, 2, shade(inside, 3));
  };
const cloak =
  (name: RampName): Draw =>
  (p) => {
    p.taper(10, 6, 18, 3, 8, name, 1, 4).ball(10, 6, 5, 5, name, 1, 4);
    p.ball(10, 7, 3, 3, 'iron', 0, 0);
  };
const boots =
  (name: RampName): Draw =>
  (p) => {
    for (const x of [2, 11])
      p.block(x, 4, 5, 11, name, 3).block(x, 13, 8, 4, name, 3).rect(x, 17, 8, 1, INK);
  };
const book =
  (name: RampName): Draw =>
  (p) => {
    p.block(3, 3, 14, 15, name, 3)
      .rect(15, 5, 2, 12, shade('paper', 4))
      .rect(6, 6, 6, 2, shade('honey', 4));
  };
const scroll: Draw = (p) => {
  p.block(3, 4, 14, 12, 'dirt', 4);
  p.stroke([5, 13, 8, 9, 11, 11, 14, 6], 'berry', 3, 1);
  p.stroke([13, 5, 15, 7], 'berry', 2, 1).stroke([15, 5, 13, 7], 'berry', 2, 1);
};
const maskIcon =
  (name: RampName): Draw =>
  (p) => {
    p.ball(10, 10, 7, 8, name, 2, 5);
    p.rect(5, 8, 4, 2, INK);
    p.rect(12, 8, 4, 2, INK);
    p.stroke([7, 14, 10, 15, 13, 13], 'iron', 0, 1);
  };
const coin =
  (name: RampName): Draw =>
  (p) => {
    p.ball(10, 10, 8, 8, name, 3, 5);
    ring(p, 6, name, 2);
    p.rect(9, 6, 2, 8, shade(name, 2));
  };
const bell = (p: Brush) => {
  p.ball(10, 8, 5, 5, 'brass', 3, 5)
    .taper(10, 8, 15, 5, 8, 'brass', 2, 5)
    .ball(10, 17, 2, 2, 'iron', 2, 4);
};
const feather =
  (name: RampName): Draw =>
  (p) => {
    p.ball(12, 7, 4, 6, name, 2, 5)
      .ball(9, 11, 3, 4, name, 2, 5)
      .stroke([15, 2, 4, 18], 'bark', 3, 1);
  };
const crown =
  (name: RampName, gem: RampName): Draw =>
  (p) => {
    for (const x of [4, 10, 16]) p.taper(x, 4, 12, 0, 3, name, 2, 5);
    p.block(2, 12, 17, 5, name, 3);
    for (const x of [5, 10, 15]) p.glow(x, 14, 2, 2, gem, 4);
  };
const heart =
  (name: RampName): Draw =>
  (p) => {
    p.ball(6, 7, 5, 5, name, 2, 5).ball(14, 7, 5, 5, name, 2, 5).taper(10, 9, 18, 8, 0, name, 2, 4);
  };
const eye =
  (iris: RampName, open = true): Draw =>
  (p) => {
    if (open)
      p.ball(10, 10, 9, 6, 'paper', 3, 5).ball(10, 10, 4, 5, iris, 2, 5).rect(9, 8, 2, 4, INK);
    else {
      for (let i = -8; i <= 8; i++)
        p.rect(10 + i, 9 + Math.round(3 - (i * i) / 20), 1, 2, shade(iris, 4));
      for (const x of [4, 8, 12, 16]) p.stroke([x, 13, x + (x < 10 ? -1 : 1), 16], iris, 4, 1);
    }
  };
const chest: Draw = (p) => {
  p.ball(10, 8, 8, 5, 'timber', 2, 4).block(2, 9, 17, 9, 'timber', 3).rect(2, 9, 17, 1, INK);
  p.block(8, 8, 5, 5, 'brass', 4);
};
const key =
  (name: RampName): Draw =>
  (p) => {
    p.ball(6, 6, 4, 4, name, 3, 5)
      .stroke([8, 8, 16, 16], name, 3, 2)
      .stroke([13, 16, 15, 14], name, 3, 2)
      .rect(5, 5, 2, 2, INK, 0);
  };
const spikes =
  (name: RampName, n = 3): Draw =>
  (p) => {
    for (let i = 0; i < n; i++) p.taper(4 + i * 6, 2 + (i % 2) * 3, 15, 0, 3, name, 2, 5);
    p.block(1, 15, 18, 3, 'stone', 2);
  };
const swirl =
  (name: RampName): Draw =>
  (p) => {
    for (let a = 0; a < 90; a++) {
      const t = a / 90;
      p.rect(
        10 + Math.cos(t * 13) * t * 8,
        10 + Math.sin(t * 13) * t * 7,
        2,
        2,
        shade(name, 5 - (1 - t) * 3),
      );
    }
  };
const cloud =
  (name: RampName): Draw =>
  (p) => {
    p.ball(6, 12, 5, 5, name, 2, 5).ball(14, 12, 5, 5, name, 1, 4).ball(10, 8, 6, 5, name, 2, 5);
  };
const arrow =
  (dir: 1 | -1, name: RampName): Draw =>
  (p) => {
    p.taper(10, dir > 0 ? 2 : 10, dir > 0 ? 9 : 17, dir > 0 ? 0 : 7, dir > 0 ? 7 : 0, name, 2, 5);
    p.rect(7, dir > 0 ? 10 : 2, 7, 8, shade(name, 3));
  };
const fist =
  (name: RampName): Draw =>
  (p) => {
    p.ball(10, 9, 7, 6, name, 2, 5).rect(6, 14, 9, 5, shade('tileBlue', 3));
    for (const x of [6, 9, 12]) p.rect(x, 5, 1, 5, shade(name, 1));
  };
const helmet =
  (name: RampName): Draw =>
  (p) => {
    p.ball(10, 10, 8, 7, name, 2, 5)
      .rect(1, 12, 19, 3, shade(name, 2))
      .glow(8, 5, 5, 5, 'honey', 5);
  };
const flameIcon =
  (size = 7): Draw =>
  (p) =>
    void p.flame(10, 18, size);
const both =
  (...list: readonly Draw[]): Draw =>
  (p) =>
    list.forEach((d) => d(p));
const scatter =
  (n: number, name: RampName, glow = false): Draw =>
  (p) => {
    for (let i = 0; i < n; i++) {
      const x = 2 + ((i * 7) % 15);
      const y = 1 + ((i * 5) % 14);
      if (glow) p.glow(x, y, 2, 3, name, 4).glow(x + 2, y - 1, 1, 1, name, 5);
      else p.rect(x, y, 2, 3, shade(name, 4));
    }
  };
const slash =
  (name: RampName, n = 1): Draw =>
  (p) => {
    for (let i = 0; i < n; i++)
      p.stroke([3 + i * 4, 17 - i, 9 + i * 4, 9, 13 + i * 3, 2 + i], name, 5 - (i % 2), 2);
  };

/** Cards, keepsakes, signs, plans and rooms. */
const ICONS: Record<string, Draw> = {
  // Cards
  strike: sword('ice'),
  cover: shield('tileBlue', 'brass'),
  wick: candle(8, 9),
  spark: both(slash('rust'), scatter(4, 'honey', true)),
  emberRain: scatter(9, 'rust', true),
  flare: both(sun('rust', 'honey'), (p) => p.flame(10, 14, 4)),
  singe: flameIcon(7),
  warmGlow: both(shield('honey', 'rust')),
  beam: (p) => {
    for (let i = 0; i < 15; i++)
      p.rect(4 + i, 9 - i / 2, 1, 3 + i, shade('honey', i % 5 === 4 ? 3 : 5), SHINE);
    p.ball(3, 10, 3, 4, 'brass', 2, 4);
  },
  oilSplash: both(drop('timber', 7, 13, 4), drop('timber', 14, 8, 3)),
  lampOil: bottle('ice', 'honey'),
  candles: both(candle(3, 11), candle(9, 8), candle(15, 12)),
  torchSweep: both(slash('honey', 2), (p) => p.flame(14, 9, 3)),
  beacon: (p) => p.taper(10, 8, 18, 4, 6, 'stone', 1, 5).flame(10, 8, 4),
  jet: (p) => p.block(6, 14, 9, 5, 'iron', 3).flame(10, 14, 6),
  stoke: (p) =>
    p
      .flame(10, 15, 6)
      .stroke([2, 18, 17, 14], 'timber', 3, 2)
      .stroke([3, 14, 18, 18], 'timber', 2, 2),
  hearth: (p) => {
    p.block(2, 3, 17, 16, 'stone', 3).rect(5, 8, 11, 11, INK);
    p.flame(10, 18, 4);
  },
  trail: both((p) => p.flame(5, 17, 3).flame(11, 13, 3).flame(16, 8, 2)),
  ashCloak: cloak('stone'),
  fireflies: jar('honey', true),
  firestorm: both(swirl('rust'), (p) => p.flame(10, 15, 4)),
  littleSun: sun('honey', 'honey'),
  burnOut: both(cloud('fur'), (p) => p.flame(10, 17, 4)),
  daybreak: (p) => {
    p.ball(10, 12, 6, 6, 'honey', 3, 5);
    for (const x of [1, 9, 18]) p.glow(x, x === 9 ? 1 : 6, 2, 3, 'honey', 4);
    p.rect(0, 13, 20, 6, shade('tileBlue', 2));
    p.rect(0, 13, 20, 1, shade('rust', 4));
  },
  cornerstone: (p) => p.block(3, 6, 15, 12, 'stone', 3).block(7, 10, 7, 4, 'brass', 3),
  sledge: hammer('iron'),
  brick: (p) =>
    p
      .block(6, 5, 12, 7, 'tileRed', 3)
      .stroke([1, 15, 5, 13], 'cream', 3, 1)
      .stroke([1, 9, 4, 8], 'cream', 3, 1),
  ram: both(shield('iron', 'brass'), (p) =>
    p.stroke([15, 3, 18, 1], 'honey', 5, 1).stroke([16, 9, 19, 9], 'honey', 5, 1),
  ),
  mortar: (p) => p.taper(12, 3, 11, 0, 5, 'iron', 2, 5).stroke([10, 12, 5, 17], 'timber', 3, 3),
  rubble: stones([
    [6, 14, 5],
    [14, 14, 5],
    [10, 7, 5],
  ]),
  brace: (p) =>
    p
      .stroke([3, 18, 15, 4], 'timber', 4, 3)
      .block(13, 1, 4, 18, 'stone', 3)
      .block(2, 16, 12, 3, 'timber', 2),
  knock: both(fist('plaster'), (p) =>
    p.stroke([1, 3, 3, 5], 'honey', 5, 1).stroke([18, 3, 16, 5], 'honey', 5, 1),
  ),
  ashlar: wall(4),
  chisel: (p) => p.stroke([4, 16, 12, 8], 'ice', 3, 3).stroke([12, 8, 17, 3], 'timber', 3, 4),
  buttress: (p) => p.block(3, 3, 5, 16, 'stone', 3).taper(8, 6, 18, 2, 10, 'stone', 1, 4),
  tremor: (p) =>
    p.block(1, 11, 18, 7, 'dirt', 2).stroke([10, 1, 7, 6, 12, 9, 8, 18], 'honey', 5, 2),
  caveIn: both(
    stones([
      [5, 5, 4],
      [13, 8, 5],
      [6, 14, 4],
    ]),
    (p) => p.rect(0, 18, 20, 2, shade('dirt', 2)),
  ),
  ironThorns: spikes('iron'),
  minersLamp: helmet('honey'),
  sweat: both(drop('water', 7, 12, 4), drop('water', 14, 9, 3)),
  grit: fist('rust'),
  wallbreaker: both(wall(3), (p) => p.stroke([3, 2, 9, 9, 6, 13], 'honey', 5, 2)),
  bastion: (p) => {
    p.block(4, 6, 13, 13, 'stone', 3);
    for (const x of [3, 9, 15]) p.block(x, 2, 4, 5, 'stone', 3);
    p.rect(9, 12, 4, 7, INK);
  },
  cathedral: (p) =>
    p
      .taper(10, 0, 9, 0, 6, 'tileBlue', 1, 4)
      .block(4, 9, 13, 10, 'stone', 3)
      .glow(9, 11, 3, 5, 'honey', 4),
  lastWall: both(wall(4, 'tileRed'), (p) => p.glow(9, 1, 3, 2, 'honey', 5)),
  giantHammer: hammer('brass', 3),
  shutter: eye('sky', false),
  darkBlade: sword('plum'),
  dagger: dagger(10),
  twinStab: both(dagger(6), dagger(14, true)),
  duck: arrow(-1, 'sky'),
  feint: maskIcon('cream'),
  smoke: cloud('fur'),
  pickpocket: both(coin('brass')),
  scurry: boots('bark'),
  pincer: (p) =>
    p
      .stroke([2, 3, 8, 9], 'ice', 4, 3)
      .stroke([16, 3, 11, 9], 'ice', 4, 3)
      .stroke([2, 17, 8, 11], 'ice', 3, 3)
      .stroke([16, 17, 11, 11], 'ice', 3, 3),
  shadowStep: both(boots('plum')),
  flurry: swirl('ice'),
  ambush: (p) => {
    p.rect(0, 3, 20, 14, shade('fur', 0));
    p.eyes(10, 9, 2, 3);
  },
  coolHead: (p) =>
    p.ball(10, 10, 8, 8, 'ice', 2, 5).eyes(10, 9, 2, 2, 'water').rect(7, 14, 7, 1, INK),
  nightCloak: cloak('plum'),
  rhythm: (p) =>
    p
      .taper(10, 3, 18, 2, 7, 'timber', 2, 4)
      .stroke([10, 16, 15, 3], 'brass', 5, 1)
      .ball(13, 8, 2, 2, 'brass', 3, 5),
  candleThief: both(candle(12, 8), (p) => p.stroke([1, 17, 8, 13], 'plum', 3, 4)),
  newMoon: moon('plum'),
  thousandCuts: slash('ice', 4),
  vanish: (p) => {
    ring(p, 8, 'plum', 4);
    ring(p, 5, 'plum', 3);
    ring(p, 2, 'plum', 5);
  },
  masterstroke: both(sword('honey'), (p) => p.glow(2, 3, 1, 5, 'paper').glow(0, 5, 5, 1, 'paper')),
  torch: (p) => p.stroke([9, 18, 10, 9], 'timber', 3, 3).flame(10, 10, 4),
  stoneThrow: stones([[11, 9, 7]]),
  rope: (p) => {
    for (const r of [8, 6, 4]) ring(p, r, 'dirt', r === 6 ? 2 : 4);
    p.stroke([15, 15, 18, 19], 'dirt', 4, 2);
  },
  bandage: (p) => p.block(3, 5, 14, 10, 'paper', 4).rect(9, 7, 2, 6, shade('berry', 3)),
  warCry: (p) => {
    for (let i = 0; i < 12; i++) p.rect(3 + i, 10 - i / 2, 1, 2 + i, shade('brass', i > 9 ? 5 : 3));
    p.rect(1, 9, 3, 4, shade('bark', 3));
    p.stroke([17, 5, 19, 3], 'paper', 5, 1)
      .stroke([17, 10, 19, 10], 'paper', 5, 1)
      .stroke([17, 15, 19, 17], 'paper', 5, 1);
  },
  secondWind: (p) =>
    p
      .stroke([1, 6, 12, 6, 15, 4, 13, 2], 'ice', 4, 2)
      .stroke([1, 11, 16, 11, 18, 14, 15, 16], 'ice', 5, 2)
      .stroke([3, 16, 9, 16], 'ice', 3, 2),
  net: (p) => {
    for (let i = 0; i < 5; i++)
      p.stroke([1 + i * 4, 2, 1 + i * 4, 18], 'dirt', 4, 1).stroke(
        [1, 2 + i * 4, 18, 2 + i * 4],
        'dirt',
        3,
        1,
      );
  },
  oldMap: scroll,
  mirrorShard: (p) =>
    p
      .taper(9, 2, 10, 1, 7, 'ice', 2, 5)
      .taper(10, 11, 18, 6, 0, 'ice', 1, 4)
      .stroke([6, 12, 11, 6], 'paper', 5, 1),
  hush: feather('cream'),
  braveHeart: heart('berry'),
  lastOil: bottle('brass', 'rust'),
  allIn: (p) => p.block(3, 5, 13, 13, 'paper', 4).rect(6, 8, 2, 2, INK),
  echoCave: (p) => {
    ring(p, 9, 'sky', 2);
    ring(p, 6, 'sky', 4);
    p.ball(10, 10, 3, 3, 'ice', 3, 5);
  },
  soot: both(cloud('iron')),
  splinter: (p) => p.stroke([3, 17, 15, 3], 'timber', 4, 2).stroke([8, 17, 17, 9], 'timber', 2, 2),
  doubt: (p) =>
    p
      .stroke([6, 6, 8, 3, 12, 3, 14, 6, 13, 9, 10, 11, 10, 13], 'plum', 5, 2)
      .rect(10, 16, 2, 2, shade('plum', 5)),
  load: (p) => p.ball(10, 12, 8, 7, 'dirt', 1, 4).rect(7, 4, 7, 3, shade('dirt', 2)),
  grudge: (p) => p.ball(10, 9, 7, 7, 'paper', 2, 5).rect(7, 14, 7, 4, shade('paper', 3)),
  // Keepsakes
  grandLantern: lantern('brass'),
  trowel: (p) => p.taper(12, 3, 11, 0, 5, 'iron', 2, 5).stroke([10, 12, 5, 17], 'berry', 3, 3),
  moonCoin: both(coin('ice')),
  whetstone: (p) => p.block(2, 8, 17, 8, 'stone', 3).stroke([4, 6, 15, 6], 'paper', 5, 1),
  snailShell: both((p) => p.ball(10, 10, 8, 8, 'timber', 2, 5), swirl('bark')),
  oldBoots: boots('timber'),
  matches: (p) => {
    for (const x of [4, 9, 14]) p.rect(x, 7, 2, 11, shade('dirt', 4));
    for (const x of [4, 9, 14]) p.ball(x + 0.5, 5, 2, 2, 'berry', 3, 5);
  },
  mothPowder: (p) => p.ball(10, 12, 7, 6, 'plum', 2, 5).rect(7, 4, 7, 3, shade('honey', 3)),
  purse: (p) =>
    p
      .ball(10, 12, 8, 7, 'bark', 1, 4)
      .block(7, 3, 7, 3, 'bark', 4)
      .ball(10, 12, 3, 3, 'brass', 3, 5),
  hedgehog: both(fist('bark'), spikes('paper', 3)),
  herbs: (p) =>
    p
      .ball(6, 6, 4, 4, 'pine', 2, 5)
      .ball(13, 5, 4, 4, 'birch', 2, 5)
      .ball(10, 9, 4, 4, 'grass', 2, 5)
      .stroke([10, 10, 10, 18], 'pine', 2, 2)
      .rect(7, 13, 7, 2, shade('berry', 4)),
  smokedGlass: (p) => {
    ring(p, 7, 'brass', 4, 9, 8);
    p.ball(9, 8, 6, 6, 'fur', 1, 4).stroke([14, 13, 18, 18], 'brass', 3, 2);
  },
  chalk: (p) => p.stroke([4, 15, 13, 5], 'paper', 5, 5),
  knucklebone: (p) =>
    p
      .stroke([5, 14, 13, 6], 'cream', 4, 3)
      .ball(4, 13, 3, 3, 'cream', 3, 5)
      .ball(7, 16, 3, 3, 'cream', 3, 5)
      .ball(13, 4, 3, 3, 'cream', 3, 5)
      .ball(16, 7, 3, 3, 'cream', 3, 5),
  mossCushion: (p) => p.ball(10, 12, 9, 6, 'grass', 1, 4).ball(10, 10, 5, 3, 'grass', 3, 5),
  metronome: (p) => p.stroke([3, 17, 15, 5], 'timber', 4, 2).ball(15, 5, 3, 3, 'berry', 2, 5),
  blackCandle: (p) => p.block(7, 8, 6, 11, 'iron', 2).flame(10, 8, 3),
  brightGlass: (p) => {
    p.ball(10, 10, 8, 9, 'honey', 3, 5).rect(9, 1, 2, 18, shade('iron', 1));
    p.rect(2, 9, 17, 2, shade('iron', 1));
    p.glow(4, 5, 4, 3, 'berry', 4).glow(13, 12, 3, 4, 'sky', 4);
  },
  ashJar: jar('stone', false),
  bellows: (p) =>
    p
      .ball(8, 8, 6, 6, 'bark', 2, 4)
      .stroke([12, 12, 18, 18], 'iron', 4, 3)
      .stroke([2, 2, 5, 5], 'timber', 4, 2),
  scarf: (p) =>
    p
      .ball(10, 7, 8, 4, 'berry', 2, 5)
      .ball(10, 6, 4, 2, 'iron', 0, 0)
      .block(11, 9, 5, 9, 'berry', 3),
  thirdBell: bell,
  travelBook: book('tileBlue'),
  needle: (p) =>
    p
      .ball(10, 10, 8, 8, 'brass', 2, 5)
      .ball(10, 10, 6, 6, 'paper', 3, 5)
      .stroke([7, 13, 13, 6], 'berry', 3, 2),
  haggle: (p) =>
    p
      .block(4, 2, 12, 16, 'paper', 4)
      .stroke([6, 6, 13, 6], 'fur', 2, 1)
      .stroke([6, 9, 13, 9], 'fur', 2, 1)
      .ball(12, 14, 2, 2, 'berry', 3, 5),
  rustyNail: (p) => p.rect(6, 2, 9, 3, shade('rust', 3)),
  deepOil: bottle('plum', 'honey'),
  heartwood: heart('timber'),
  oldCrown: crown('brass', 'berry'),
  mirrorLantern: lantern('ice'),
  spareHeart: both(heart('brass'), (p) => p.ball(10, 9, 3, 3, 'iron', 1, 4)),
  quicksilver: (p) => p.ball(10, 10, 8, 8, 'ice', 1, 5).rect(6, 6, 3, 2, shade('paper', 5)),
  featherQuill: feather('timber'),
  emberCrown: crown('rust', 'honey'),
  stoneSkin: both(fist('stone')),
  greedyChest: chest,
  emptyMask: maskIcon('stone'),
  blackSun: sun('iron', 'plum'),
  seventhKey: key('brass'),
  wishCoin: coin('rust'),
  toadTear: drop('birch'),
  villageBread: (p) =>
    p
      .ball(10, 11, 9, 6, 'timber', 2, 5)
      .stroke([6, 8, 8, 12], 'cream', 4, 1)
      .stroke([10, 7, 12, 12], 'cream', 4, 1),
  // Signs
  light: lantern('brass'),
  might: fist('berry'),
  footing: boots('stone'),
  masonry: wall(4),
  thorns: spikes('iron'),
  veil: cloak('sky'),
  firm: (p) =>
    p.block(3, 3, 15, 4, 'stone', 4).block(6, 7, 9, 9, 'stone', 3).block(3, 15, 15, 4, 'stone', 3),
  echo: (p) => {
    ring(p, 8, 'sky', 4);
    ring(p, 4, 'sky', 5);
  },
  mend: (p) =>
    p
      .stroke([10, 18, 10, 9], 'pine', 3, 2)
      .ball(6, 8, 4, 3, 'grass', 2, 5)
      .ball(14, 6, 4, 3, 'grass', 2, 5),
  rage: arrow(1, 'berry'),
  burn: flameIcon(6),
  crack: (p) =>
    p.block(3, 3, 15, 15, 'stone', 3).stroke([11, 3, 8, 8, 13, 11, 9, 18], 'iron', 0, 2),
  weary: arrow(-1, 'plum'),
  brittle: (p) =>
    p.taper(10, 3, 18, 7, 1, 'ice', 2, 4).stroke([10, 3, 8, 9, 12, 12, 10, 18], 'iron', 0, 1),
  dazzle: both(eye('honey'), slash('honey')),
  guard: shield('tileBlue', 'ice'),
  breath: (p) =>
    p
      .stroke([1, 7, 13, 7, 16, 4, 13, 2], 'ice', 5, 2)
      .stroke([1, 12, 16, 12, 18, 15, 15, 17], 'ice', 4, 2),
  unrest: (p) => {
    p.ball(5, 8, 5, 4, 'cream', 2, 5)
      .ball(15, 8, 5, 4, 'cream', 2, 5)
      .ball(10, 10, 2, 6, 'honey', 2, 5);
  },
  gold: coin('brass'),
  life: heart('berry'),
  cards: (p) => p.block(3, 5, 10, 13, 'tileBlue', 2).block(7, 2, 10, 13, 'paper', 4),
  // Plans
  hit: sword('ice'),
  help: arrow(1, 'berry'),
  curse: (p) => p.ball(10, 9, 8, 7, 'plum', 2, 5).rect(6, 7, 3, 3, INK),
  dim: both(cloud('iron')),
  add: (p) => p.block(4, 3, 12, 15, 'iron', 2).ball(10, 10, 3, 4, 'plum', 3, 5),
  summon: bell,
  heal: heart('grass'),
  wait: (p) =>
    p
      .taper(10, 3, 9, 6, 1, 'honey', 2, 5)
      .taper(10, 10, 17, 1, 6, 'honey', 2, 5)
      .rect(3, 2, 15, 2, shade('timber', 3)),
  // Rooms
  fight: both(sword('ice'), (p) =>
    p.stroke([4, 4, 14, 14], 'ice', 3, 2).stroke([12, 16, 16, 12], 'brass', 3, 2),
  ),
  elite: (p) => {
    p.taper(4, 1, 6, 0, 2, 'paper', 3, 5).taper(16, 1, 6, 0, 2, 'paper', 3, 5);
    p.ball(10, 11, 8, 7, 'berry', 2, 5);
    p.eyes(10, 10, 2, 3).rect(6, 15, 9, 1, INK);
  },
  event: (p) =>
    p
      .stroke([5, 7, 7, 3, 12, 3, 14, 6, 13, 9, 10, 11, 10, 13], 'honey', 5, 3)
      .rect(9, 16, 3, 3, shade('honey', 5)),
  camp: (p) =>
    p
      .flame(10, 15, 5)
      .stroke([2, 18, 17, 14], 'timber', 3, 2)
      .stroke([3, 14, 18, 18], 'timber', 2, 2),
  trader: coin('brass'),
  boss: crown('brass', 'berry'),
  book: book('berry'),
};
// Details that `rect` alone cannot chain.
const DETAILS: Record<string, Draw> = {
  allIn: (p) =>
    [
      [6, 8],
      [11, 8],
      [6, 13],
      [11, 13],
    ].forEach(([x, y]) => p.rect(x!, y!, 2, 2, INK)),
  grudge: (p) => {
    p.rect(6, 8, 3, 3, INK);
    p.rect(12, 8, 3, 3, INK);
    p.rect(9, 15, 1, 3, INK);
    p.rect(11, 15, 1, 3, INK);
  },
  curse: (p) => {
    p.rect(12, 7, 3, 3, INK);
    p.rect(7, 13, 7, 2, INK);
  },
  bandage: (p) => p.rect(7, 9, 6, 2, shade('berry', 3)),
  rustyNail: (p) => p.taper(10, 5, 18, 2, 0, 'rust', 1, 4),
  soot: (p) => p.eyes(10, 10, 2, 2, 'paper'),
};

export type IconName = string;
export function paintIcon(name: IconName): Pixels {
  const p = new Brush(ICON + 2, ICON + 2);
  const inner = new Brush(ICON, ICON);
  ICONS[name]?.(inner);
  DETAILS[name]?.(inner);
  p.blit(inner, 1, 1);
  return p.ink();
}
export const hasIcon = (name: string) => Object.hasOwn(ICONS, name);
export const ALL_ICONS = Object.keys(ICONS);
export const missingIcons = () =>
  [...Object.keys(CARDS), ...Object.keys(RELICS)].filter((id) => !hasIcon(id));

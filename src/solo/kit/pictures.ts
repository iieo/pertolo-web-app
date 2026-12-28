import { INK, R, type RampName } from '@/components/pixel/art/palette';
import { Pixels, type RGB } from '@/components/pixel/art/pixels';

import type { SoloSlug } from '../catalog';

/** Small painted sign for every game, 24 by 24 texels, in the same manner as the ones of the duels. */
export const PICTURE_SIZE = 24;

const c = (name: RampName, tone: number): RGB => R[name][tone as 0];

/** Rows of text as texels, one letter per colour. */
function stamp(
  p: Pixels,
  x: number,
  y: number,
  rows: readonly string[],
  colors: Record<string, RGB>,
) {
  rows.forEach((row, j) =>
    [...row].forEach((letter, i) => {
      const color = colors[letter];
      if (color) p.set(x + i, y + j, color);
    }),
  );
}

function night(p: Pixels, low: RGB, sea = 24) {
  p.rect(1, 1, 22, 22, c('sky', 0));
  p.rect(1, 12, 22, sea - 13, low);
  for (const [x, y] of [
    [4, 4],
    [18, 3],
    [13, 6],
    [21, 9],
  ] as const)
    p.set(x, y, c('cream', 4));
}

const PAINTERS: Record<SoloSlug, (p: Pixels) => void> = {
  leuchtturm: (p) => {
    night(p, c('sky', 0));
    for (let x = 12; x < 23; x++) {
      const half = Math.round((x - 11) * 0.32) + 1;
      p.rect(x, 7 - half, 1, half * 2, c('honey', x < 17 ? 4 : 3));
    }
    p.rect(1, 18, 22, 5, c('water', 1));
    for (const [x, y] of [
      [3, 20],
      [13, 21],
      [17, 19],
    ] as const)
      p.rect(x, y, 4, 1, c('water', 3));
    p.rect(3, 17, 12, 3, c('stone', 2));
    p.rect(4, 16, 10, 1, c('stone', 3));
    for (let y = 9; y < 17; y++)
      p.rect(6, y, 6, 1, c(y % 4 < 2 ? 'berry' : 'cream', y % 4 < 2 ? 2 : 4));
    p.rect(5, 9, 8, 1, c('iron', 1));
    p.rect(7, 5, 4, 4, c('honey', 5));
    p.rect(6, 4, 6, 1, c('berry', 1));
    p.rect(7, 3, 4, 1, c('berry', 2));
  },
  nachtwache: (p) => {
    night(p, c('grass', 0));
    p.ellipse(18, 6, 3, 3, c('cream', 4));
    stamp(
      p,
      2,
      9,
      [
        '.g...g.......',
        'ggg.ggg......',
        'gggggggg.....',
        'gyggyggggg...',
        'gggggggggggg.',
        '.nggggggggggg',
        '..gg..ggggggg',
        '......gg...gg',
      ],
      { g: c('fur', 2), y: c('honey', 4), n: INK },
    );
    for (let x = 2; x < 22; x += 5) {
      p.rect(x, 16, 3, 7, c('timber', 3));
      p.rect(x, 16, 1, 7, c('timber', 4));
      p.set(x + 1, 15, c('timber', 4));
    }
    p.rect(1, 18, 22, 2, c('timber', 2));
  },
  tiefseetaucher: (p) => {
    p.rect(1, 1, 22, 22, c('water', 1));
    p.rect(1, 1, 22, 5, c('water', 2));
    p.rect(1, 18, 22, 5, c('water', 0));
    p.ellipse(11, 10, 7, 7, (nx, ny) => c('brass', nx + ny < -0.5 ? 4 : nx + ny > 0.7 ? 2 : 3));
    p.ellipse(11, 10, 4, 4, c('iron', 0));
    p.ellipse(11, 10, 3, 3, c('sky', 3));
    p.rect(9, 8, 2, 1, c('sky', 5));
    p.rect(6, 17, 11, 3, c('brass', 2));
    p.rect(6, 17, 11, 1, c('brass', 4));
    for (const [x, y] of [
      [20, 4],
      [18, 8],
      [21, 11],
    ] as const)
      p.rect(x, y, 2, 2, c('water', 4));
  },
  dachlaeufer: (p) => {
    night(p, c('plum', 1));
    for (let y = 0; y < 7; y++) {
      p.rect(1, 16 + y, 10 - (y < 2 ? 2 - y : 0), 1, c('tileRed', y % 2 ? 2 : 3));
      p.rect(
        15 + (y < 2 ? 2 - y : 0),
        17 + y,
        8 - (y < 2 ? 2 - y : 0),
        1,
        c('tileBlue', y % 2 ? 1 : 2),
      );
    }
    stamp(
      p,
      9,
      4,
      [
        '...hh...',
        '...ss...',
        '..rrrr.s',
        '.srrrrs.',
        's.rrr...',
        '..bbbb..',
        '.bb..bb.',
        'bb....b.',
      ],
      { h: c('bark', 1), s: c('dirt', 4), r: c('berry', 3), b: c('sky', 2) },
    );
  },
  kartenverlies: (p) => {
    p.rect(1, 1, 22, 22, c('plum', 0));
    for (const [x, y, tone] of [
      [3, 6, 'timber'],
      [11, 3, 'cream'],
    ] as const) {
      p.rect(x - 1, y - 1, 11, 17, INK);
      p.rect(x, y, 9, 15, c(tone, tone === 'cream' ? 5 : 2));
    }
    p.rect(4, 7, 7, 13, c('timber', 3));
    stamp(p, 12, 6, ['..i..', '..i..', '..i..', '..i..', '.bbb.', '..t..', '..t..'], {
      i: c('stone', 2),
      b: c('brass', 3),
      t: c('timber', 1),
    });
    p.rect(12, 15, 7, 1, c('cream', 2));
  },
  schmuggler: (p) => {
    night(p, c('water', 0));
    for (let y = 2; y < 14; y++)
      p.rect(20 - y, y, Math.max(1, Math.floor(y * 0.7)), 1, c('honey', 2));
    p.rect(18, 1, 4, 3, c('honey', 5));
    for (let i = 0; i < 4; i++) p.rect(2 + i, 16 + i, 18 - i * 2, 1, c('timber', i === 0 ? 4 : 1));
    p.rect(5, 12, 5, 4, c('timber', 3));
    p.rect(5, 12, 5, 1, c('timber', 4));
    p.rect(11, 13, 4, 3, c('timber', 2));
    p.rect(1, 20, 22, 3, c('water', 1));
    for (let x = 3; x < 21; x += 6) p.rect(x, 20, 3, 1, c('water', 3));
  },
  inselgaertner: (p) => {
    p.rect(1, 1, 22, 22, c('water', 2));
    p.ellipse(12, 15, 10, 7, c('sand', 3));
    p.ellipse(12, 14, 8, 5, c('grass', 3));
    p.rect(11, 7, 2, 8, c('bark', 2));
    p.ellipse(12, 6, 5, 4, (nx, ny) => c('oak', nx + ny < -0.3 ? 5 : nx + ny > 0.6 ? 2 : 3));
    for (const [x, y, name] of [
      [6, 13, 'berry'],
      [17, 14, 'honey'],
      [8, 16, 'honey'],
      [15, 17, 'berry'],
    ] as const) {
      p.rect(x, y, 2, 2, c(name, 4));
      p.set(x, y + 2, c('grass', 1));
    }
  },
  dorffall: (p) => {
    p.rect(2, 2, 16, 20, INK);
    p.rect(3, 3, 14, 18, c('cream', 4));
    for (const y of [6, 9, 12]) p.rect(5, y, y === 12 ? 6 : 10, 1, c('cream', 1));
    p.rect(5, 16, 4, 1, c('berry', 2));
    p.ellipse(15, 14, 6, 6, INK);
    p.ellipse(15, 14, 5, 5, c('brass', 3));
    p.ellipse(15, 14, 3.5, 3.5, c('sky', 4));
    p.rect(13, 12, 2, 1, c('sky', 5));
    p.line(19, 18, 21, 20, c('timber', 2), 2);
  },
  tagesraetsel: (p) => {
    p.rect(2, 3, 20, 20, INK);
    p.rect(3, 4, 18, 18, c('cream', 5));
    p.rect(3, 4, 18, 4, c('berry', 2));
    for (const x of [6, 16]) p.rect(x, 1, 2, 5, c('iron', 3));
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        p.rect(
          5 + i * 4,
          10 + j * 4,
          3,
          3,
          i === 1 && j < 2 ? c('grass', 2) : (i + j) % 3 === 0 ? c('honey', 3) : c('cream', 2),
        );
  },
  angelsee: (p) => {
    night(p, c('water', 1));
    p.rect(1, 11, 22, 2, c('pine', 1));
    p.line(2, 21, 15, 4, c('timber', 3), 1);
    for (let y = 5; y < 15; y++) p.set(16, y, c('cream', 3));
    p.rect(15, 14, 3, 2, c('berry', 3));
    p.rect(15, 16, 3, 1, c('cream', 5));
    stamp(p, 9, 18, ['.oooo..o', 'oeooooo.', '.oooo..o'], { o: c('rust', 3), e: INK });
    p.rect(12, 17, 8, 1, c('water', 3));
  },
};

export function paintPicture(slug: SoloSlug): Pixels {
  const inner = new Pixels(PICTURE_SIZE, PICTURE_SIZE);
  PAINTERS[slug](inner);
  const p = new Pixels(PICTURE_SIZE + 2, PICTURE_SIZE + 2);
  p.blit(inner, 1, 1);
  return p.outline(INK);
}

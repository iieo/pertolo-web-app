import { INK, R, type RampName } from '@/components/pixel/art/palette';
import { Pixels, type RGB } from '@/components/pixel/art/pixels';

import type { DuelSlug } from '../catalog';

/** Small painted sign for every game, 24 by 24 texels. */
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

function coin(p: Pixels, x: number, y: number, color: RampName, r = 2.4) {
  p.ellipse(x, y, r + 0.3, r + 0.3, (nx, ny) =>
    c(color, nx + ny < -0.4 ? 4 : nx + ny > 0.7 ? 2 : 3),
  );
}

function box(p: Pixels, x: number, y: number, w: number, h: number, color: RampName, tone = 3) {
  p.rect(x, y, w, h, c(color, tone));
  p.rect(x, y, w, 1, c(color, Math.min(5, tone + 1)));
  p.rect(x, y + h - 1, w, 1, c(color, Math.max(0, tone - 1)));
}

function card(p: Pixels, x: number, y: number, w = 10, h = 14) {
  p.rect(x - 1, y - 1, w + 2, h + 2, INK);
  p.rect(x, y, w, h, c('cream', 5));
  p.rect(x, y + h - 1, w, 1, c('cream', 3));
}

function die(
  p: Pixels,
  x: number,
  y: number,
  size: number,
  pips: readonly (readonly [number, number])[],
) {
  p.rect(x - 1, y, size + 2, size, INK);
  p.rect(x, y - 1, size, size + 2, INK);
  p.rect(x, y, size, size, c('cream', 5));
  p.rect(x, y + size - 2, size, 2, c('cream', 3));
  for (const [i, j] of pips) p.rect(x + i, y + j, 2, 2, INK);
}

const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const RED = { r: c('berry', 2), w: c('berry', 4) };

const PAINTERS: Record<DuelSlug, (p: Pixels) => void> = {
  'schiffe-versenken': (p) => {
    p.rect(11, 2, 1, 13, c('timber', 1));
    p.rect(5, 4, 6, 8, c('cream', 4));
    p.rect(5, 7, 6, 2, c('berry', 2));
    p.rect(13, 6, 5, 6, c('cream', 4));
    p.rect(12, 2, 4, 2, c('berry', 3));
    for (let i = 0; i < 5; i++) p.rect(2 + i, 14 + i, 20 - i * 2, 1, c('timber', i === 0 ? 4 : 2));
    p.rect(1, 19, 22, 3, c('water', 3));
    for (let i = 2; i < 22; i += 5) p.rect(i, 19, 3, 1, c('water', 5));
  },
  'vier-gewinnt': (p) => {
    box(p, 2, 3, 20, 18, 'timber', 2);
    p.rect(1, 21, 4, 2, c('timber', 1));
    p.rect(19, 21, 4, 2, c('timber', 1));
    const rows = ['...h', '..hs', '.hsh', 'hssh'];
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        const [x, y] = [5 + i * 4, 5 + j * 4];
        p.rect(x - 1, y, 3, 3, v === '.' ? c('timber', 0) : c(v === 'h' ? 'honey' : 'sky', 3));
        if (v !== '.') p.rect(x - 1, y, 2, 1, c(v === 'h' ? 'honey' : 'sky', 5));
      }),
    );
  },
  kaesekaestchen: (p) => {
    p.rect(2, 2, 20, 20, c('cream', 4));
    p.rect(5, 5, 7, 7, c('honey', 3));
    p.rect(12, 12, 7, 7, c('sky', 3));
    for (const v of [4, 11]) {
      p.rect(4, v, 8, 1, c('honey', 1));
      p.rect(v, 4, 1, 8, c('honey', 1));
    }
    p.rect(11, 18, 8, 1, c('sky', 1));
    p.rect(18, 11, 1, 8, c('sky', 1));
    p.rect(12, 11, 7, 1, c('sky', 1));
    for (const x of [4, 11, 18]) for (const y of [4, 11, 18]) p.rect(x, y, 2, 2, INK);
  },
  'ultimate-tic-tac-toe': (p) => {
    p.rect(2, 2, 20, 20, c('plum', 1));
    for (const v of [8, 15]) {
      p.rect(v, 2, 1, 20, c('cream', 4));
      p.rect(2, v, 20, 1, c('cream', 4));
    }
    const cross = ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'];
    const ring = ['.ooo.', 'o...o', 'o...o', 'o...o', '.ooo.'];
    stamp(p, 3, 3, cross, { x: c('honey', 4) });
    stamp(p, 10, 10, cross, { x: c('honey', 4) });
    stamp(p, 17, 17, cross, { x: c('honey', 4) });
    stamp(p, 17, 3, ring, { o: c('sky', 4) });
    stamp(p, 3, 10, ring, { o: c('sky', 4) });
  },
  muehle: (p) => {
    p.rect(1, 1, 22, 22, c('timber', 4));
    for (const [a, size] of [
      [3, 18],
      [7, 10],
    ] as const) {
      p.rect(a, a, size, 1, c('timber', 0));
      p.rect(a, a + size - 1, size, 1, c('timber', 0));
      p.rect(a, a, 1, size, c('timber', 0));
      p.rect(a + size - 1, a, 1, size, c('timber', 0));
    }
    p.rect(12, 3, 1, 5, c('timber', 0));
    p.rect(12, 16, 1, 5, c('timber', 0));
    for (const x of [4, 12, 19]) coin(p, x, 4, 'honey');
    coin(p, 8, 16, 'sky');
    coin(p, 16, 12, 'sky');
  },
  dame: (p) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        p.rect(2 + i * 5, 2 + j * 5, 5, 5, c('timber', (i + j) % 2 ? 1 : 4));
    coin(p, 9, 14, 'honey', 5.5);
    stamp(p, 6, 12, ['h.h.h.h', 'hhhhhhh', 'hhhhhhh'], { h: c('honey', 0) });
    coin(p, 18, 5, 'sky', 3);
  },
  schach: (p) => {
    stamp(
      p,
      5,
      2,
      [
        '......a.......',
        '.....aab......',
        '...aaaaabb....',
        '..aaaaaabbb...',
        '.aaiaaaabbbb..',
        '.aaaaaaabbbb..',
        'aaaaaaaabbbb..',
        'aaaaaaaabbbbb.',
        '.aa..aaabbbbb.',
        '....aaaabbbbb.',
        '...aaaaabbbb..',
        '..aaaaabbbbb..',
        '..aaaaabbbbb..',
        '...aaaabbbb...',
        '...aaaabbbb...',
        '..iiiiiiiiii..',
        '.aaaaaaabbbbb.',
        'aaaaaaaabbbbbb',
        'aaaaaaaabbbbbb',
      ],
      { a: c('cream', 5), b: c('cream', 3), i: INK },
    );
  },
  reversi: (p) => {
    box(p, 1, 1, 22, 22, 'grass', 2);
    p.rect(12, 1, 1, 22, c('grass', 0));
    p.rect(1, 12, 22, 1, c('grass', 0));
    coin(p, 6, 6, 'honey', 4);
    coin(p, 17, 6, 'sky', 4);
    coin(p, 6, 17, 'sky', 4);
    coin(p, 17, 17, 'honey', 4);
  },
  mauerlauf: (p) => {
    for (let j = 0; j < 4; j++) {
      p.rect(9, 4 + j * 4, 14, 4, c('stone', 1));
      for (let i = 0; i < 3; i++)
        p.rect(9 + i * 5 - (j % 2) * 2, 4 + j * 4, 4, 3, c('stone', 3 + (i % 2)));
    }
    p.rect(3, 9, 5, 10, c('honey', 3));
    p.rect(2, 13, 7, 7, c('honey', 3));
    p.rect(3, 9, 2, 10, c('honey', 4));
    coin(p, 5, 6, 'honey', 3);
  },
  gomoku: (p) => {
    p.rect(1, 1, 22, 22, c('timber', 4));
    for (const v of [3, 7, 11, 15, 19]) {
      p.rect(v, 1, 1, 22, c('timber', 2));
      p.rect(1, v, 22, 1, c('timber', 2));
    }
    for (const v of [3, 7, 11, 15, 19]) coin(p, v, v, 'honey', 2);
    for (const [x, y] of [
      [15, 3],
      [15, 7],
      [7, 15],
      [3, 11],
    ] as const)
      coin(p, x, y, 'sky', 2);
  },
  hex: (p) => {
    const cell = ['...a...', '.aaaaa.', 'aaaaaaa', 'aaaaaaa', 'aaaaaaa', '.aaaaa.', '...a...'];
    const at = (x: number, y: number, color: RampName, tone = 3) =>
      stamp(p, x, y, cell, { a: c(color, tone) });
    at(1, 1, 'honey');
    at(9, 1, 'cream', 2);
    at(17, 1, 'sky');
    at(5, 8, 'honey');
    at(13, 8, 'honey');
    at(1, 15, 'cream', 2);
    at(9, 15, 'sky');
    at(17, 15, 'honey');
  },
  mancala: (p) => {
    box(p, 0, 5, 24, 14, 'timber', 3);
    for (const x of [6, 12, 18]) for (const y of [9, 15]) p.ellipse(x, y, 2.6, 2.4, c('timber', 0));
    p.rect(1, 8, 2, 8, c('timber', 0));
    p.rect(21, 8, 2, 8, c('timber', 0));
    p.rect(5, 9, 2, 1, c('honey', 4));
    p.rect(12, 8, 1, 2, c('sky', 4));
    p.rect(17, 15, 2, 1, c('berry', 3));
    p.rect(11, 15, 1, 1, c('honey', 4));
    p.rect(21, 11, 2, 3, c('honey', 4));
  },
  pentago: (p) => {
    for (const x of [1, 13]) for (const y of [1, 13]) box(p, x, y, 10, 10, 'berry', 2);
    for (const [x, y, color] of [
      [4, 4, 'honey'],
      [8, 8, 'honey'],
      [16, 16, 'honey'],
      [20, 20, 'honey'],
      [20, 4, 'sky'],
      [16, 8, 'sky'],
      [4, 20, 'sky'],
    ] as const)
      coin(p, x, y, color, 2);
  },
  isola: (p) => {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        if (![5, 6, 10, 3].includes(j * 4 + i)) box(p, 1 + i * 6, 1 + j * 6, 5, 5, 'ice', 3);
        else p.rect(1 + i * 6, 1 + j * 6, 5, 5, c('water', 1));
    coin(p, 3, 3, 'honey', 3);
    coin(p, 21, 21, 'sky', 3);
  },
  inselreich: (p) => {
    p.rect(0, 2, 24, 20, c('water', 2));
    p.ellipse(9, 14, 8, 6, c('sand', 4));
    p.ellipse(9, 13, 6, 4, c('grass', 3));
    p.ellipse(19, 7, 4, 3, c('sand', 4));
    p.ellipse(19, 6, 2, 1.5, c('grass', 3));
    p.rect(9, 4, 1, 10, INK);
    p.rect(10, 4, 6, 4, c('berry', 3));
    p.rect(17, 18, 4, 1, c('water', 5));
    p.rect(2, 5, 4, 1, c('water', 5));
  },
  kniffel: (p) => {
    die(p, 2, 2, 11, [
      [1, 1],
      [8, 1],
      [4, 4],
      [1, 7],
      [8, 7],
    ]);
    die(p, 11, 11, 11, [
      [1, 1],
      [8, 1],
      [1, 4],
      [8, 4],
      [1, 7],
      [8, 7],
    ]);
  },
  maexchen: (p) => {
    for (let j = 0; j < 13; j++)
      p.rect(4 + (j < 7 ? 1 : 0), 2 + j, 13 - (j < 7 ? 2 : 0), 1, c('berry', j % 6 === 1 ? 1 : 2));
    p.rect(3, 14, 15, 2, c('berry', 3));
    p.rect(6, 3, 2, 11, c('berry', 3));
    die(p, 13, 14, 8, [
      [1, 1],
      [5, 4],
    ]);
  },
  backgammon: (p) => {
    box(p, 0, 1, 24, 22, 'timber', 1);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 9; j++) {
        const w = 5 - Math.round(j / 2);
        const x = 2 + i * 5 + Math.floor((5 - w) / 2);
        p.rect(x, 2 + j, w, 1, c(i % 2 ? 'berry' : 'cream', 3));
        p.rect(x, 21 - j, w, 1, c(i % 2 ? 'cream' : 'berry', 3));
      }
    coin(p, 4, 4, 'honey', 2.4);
    coin(p, 4, 8, 'honey', 2.4);
    coin(p, 19, 19, 'sky', 2.4);
    coin(p, 19, 15, 'sky', 2.4);
  },
  'mau-mau': (p) => {
    card(p, 2, 3);
    stamp(p, 4, 5, ['..k..', '.kkk.', 'kkkkk', '..k..', '.kkk.'], { k: INK });
    card(p, 11, 7);
    stamp(p, 12, 11, HEART, RED);
  },
  schwimmen: (p) => {
    p.ellipse(12, 11, 10, 9, (nx, ny) =>
      nx * nx + ny * ny < 0.2
        ? null
        : c(Math.abs(nx) > Math.abs(ny) ? 'berry' : 'cream', nx + ny < 0 ? 4 : 3),
    );
    p.rect(0, 18, 24, 5, c('water', 3));
    for (let i = 1; i < 24; i += 6) p.rect(i, 18, 3, 1, c('water', 5));
  },
  kartenduell: (p) => {
    card(p, 5, 2, 14, 19);
    p.rect(7, 4, 10, 10, c('water', 2));
    p.ellipse(12, 9, 3.4, 2.4, c('honey', 3));
    p.rect(8, 8, 1, 3, c('honey', 2));
    p.set(14, 8, INK);
    p.rect(7, 16, 10, 1, c('cream', 1));
    p.rect(7, 18, 7, 1, c('cream', 1));
  },
  'memory-duell': (p) => {
    p.rect(1, 3, 11, 13, INK);
    box(p, 2, 4, 9, 11, 'plum', 3);
    stamp(p, 4, 7, ['.aaa.', 'a...a', '...a.', '..a..', '.....', '..a..'], { a: c('honey', 5) });
    card(p, 12, 8, 10, 12);
    stamp(p, 13, 11, ['o.....o', 'oo...oo', 'ooooooo', 'oiooiio', 'ooooooo', '.ooioo.'], {
      o: c('rust', 3),
      i: INK,
    });
  },
  wortduell: (p) => {
    box(p, 0, 2, 11, 9, 'grass', 2);
    box(p, 12, 2, 12, 9, 'honey', 3);
    box(p, 0, 12, 11, 10, 'stone', 1);
    box(p, 12, 12, 12, 10, 'grass', 2);
    const letters = { a: c('cream', 5), i: INK };
    stamp(p, 3, 4, ['.aaa.', 'a...a', 'aaaaa', 'a...a', 'a...a'], letters);
    stamp(p, 15, 4, ['iiii.', 'i...i', 'iiii.', 'i...i', 'iiii.'], letters);
    stamp(p, 3, 14, ['.aaaa', 'a....', 'a....', 'a....', '.aaaa'], letters);
    stamp(p, 15, 14, ['aaaa.', 'a...a', 'a...a', 'a...a', 'aaaa.'], letters);
  },
  galgenmaennchen: (p) => {
    p.rect(2, 20, 13, 2, c('timber', 3));
    p.rect(4, 2, 2, 18, c('timber', 3));
    p.rect(4, 2, 13, 2, c('timber', 4));
    p.line(6, 8, 10, 4, c('timber', 2));
    p.rect(16, 4, 1, 3, c('cream', 3));
    coin(p, 16, 9, 'cream', 2.6);
    p.rect(16, 11, 1, 5, c('cream', 4));
    p.rect(13, 12, 7, 1, c('cream', 4));
    p.line(16, 16, 14, 19, c('cream', 4));
    p.line(16, 16, 18, 19, c('cream', 4));
  },
  mastermind: (p) => {
    box(p, 1, 1, 22, 22, 'timber', 1);
    const rows: RampName[][] = [
      ['berry', 'honey', 'sky'],
      ['grass', 'honey', 'plum'],
      ['grass', 'berry', 'honey'],
    ];
    rows.forEach((row, j) => {
      row.forEach((color, i) => coin(p, 5 + i * 5, 5 + j * 7, color, 2.4));
      p.rect(19, 3 + j * 7, 2, 2, c('cream', 5));
      p.rect(19, 6 + j * 7, 2, 2, j > 0 ? c('cream', 5) : c('timber', 0));
    });
  },
  'stadt-land-fluss': (p) => {
    p.rect(2, 1, 17, 22, c('cream', 5));
    p.rect(2, 1, 17, 4, c('berry', 2));
    p.rect(7, 5, 1, 18, c('sky', 3));
    p.rect(13, 5, 1, 18, c('sky', 3));
    for (const y of [9, 13, 17]) p.rect(2, y, 17, 1, c('cream', 2));
    p.rect(3, 7, 3, 1, INK);
    p.rect(9, 7, 3, 1, INK);
    p.rect(3, 11, 3, 1, INK);
    for (let i = 0; i < 9; i++) p.rect(13 + i, 20 - i, 2, 3, c('honey', 3));
    p.rect(12, 21, 2, 2, INK);
  },
  quizduell: (p) => {
    p.rect(2, 2, 20, 15, c('sky', 3));
    p.rect(2, 2, 20, 1, c('sky', 5));
    p.rect(5, 17, 5, 2, c('sky', 3));
    p.rect(5, 19, 2, 2, c('sky', 3));
    stamp(
      p,
      9,
      4,
      ['.aaaa.', 'aa..aa', '....aa', '...aa.', '..aa..', '..aa..', '......', '..aa..', '..aa..'],
      { a: INK },
    );
  },
  'wer-bin-ich': (p) => {
    p.rect(3, 1, 18, 22, c('timber', 2));
    p.rect(5, 3, 14, 18, c('sky', 4));
    p.rect(7, 16, 10, 5, c('grass', 2));
    p.ellipse(12, 11, 5, 5.5, [239, 184, 147]);
    p.rect(7, 5, 10, 4, c('bark', 1));
    p.rect(7, 8, 2, 4, c('bark', 1));
    p.rect(10, 11, 1, 2, INK);
    p.rect(14, 11, 1, 2, INK);
    p.rect(11, 15, 3, 1, c('berry', 2));
  },
  schaetzduell: (p) => {
    p.rect(5, 1, 14, 3, c('timber', 3));
    p.rect(4, 5, 16, 17, c('ice', 2));
    p.rect(3, 7, 18, 13, c('ice', 2));
    p.rect(5, 6, 2, 13, c('ice', 5));
    for (const [x, y, color] of [
      [9, 18, 'berry'],
      [14, 19, 'honey'],
      [18, 17, 'grass'],
      [12, 14, 'honey'],
      [17, 12, 'berry'],
      [9, 11, 'plum'],
      [13, 9, 'grass'],
    ] as const)
      coin(p, x, y, color, 2);
  },
  'zwei-wahrheiten': (p) => {
    for (const [y, color] of [
      [1, 'grass'],
      [9, 'berry'],
      [17, 'grass'],
    ] as const) {
      p.rect(1, y, 22, 6, c('cream', 5));
      p.rect(2, y + 1, 4, 4, c(color, 2));
      p.rect(8, y + 1, 13, 1, c('cream', 1));
      p.rect(8, y + 3, 9, 1, c('cream', 1));
    }
  },
  montagsmaler: (p) => {
    p.rect(1, 4, 18, 18, c('cream', 5));
    p.line(4, 17, 8, 11, c('sky', 2), 2);
    p.line(8, 11, 12, 17, c('sky', 2), 2);
    coin(p, 6, 8, 'honey', 2);
    for (let i = 0; i < 10; i++) p.rect(12 + i, 12 - i, 3, 3, c('timber', 4));
    p.rect(10, 13, 4, 3, c('berry', 2));
  },
  'kennst-du-mich': (p) => {
    p.ellipse(7, 8, 6, 6, c('berry', 2));
    p.ellipse(17, 8, 6, 6, c('berry', 2));
    for (let j = 0; j < 11; j++) p.rect(2 + j, 11 + j, 21 - j * 2, 1, c('berry', 2));
    p.rect(4, 5, 3, 2, c('berry', 5));
    p.rect(3, 7, 2, 3, c('berry', 5));
  },
  minigolf: (p) => {
    p.ellipse(12, 18, 11, 5, c('grass', 3));
    p.ellipse(15, 18, 3, 1.4, INK);
    p.rect(15, 2, 1, 16, c('cream', 5));
    for (let j = 0; j < 6; j++)
      p.rect(
        8 + (j < 3 ? 4 - j * 2 : j * 2 - 6),
        2 + j,
        15 - 8 - (j < 3 ? 4 - j * 2 : j * 2 - 6),
        1,
        c('berry', 3),
      );
    coin(p, 6, 18, 'cream', 2.2);
  },
  billard: (p) => {
    p.ellipse(11, 13, 9, 9, (nx, ny) => (nx + ny < -0.9 ? c('iron', 3) : c('iron', 1)));
    p.ellipse(11, 12, 4.4, 4.4, c('cream', 5));
    stamp(p, 10, 10, ['iii', 'i.i', 'iii', 'i.i', 'iii'], { i: INK });
    for (let i = 0; i < 6; i++) p.rect(18 + i, 5 - i, 2, 2, c('timber', 4));
  },
  curling: (p) => {
    p.ellipse(12, 12, 11, 11, c('sky', 2));
    p.ellipse(12, 12, 8, 8, c('ice', 5));
    p.ellipse(12, 12, 5, 5, c('berry', 2));
    p.ellipse(15, 15, 5, 4, c('stone', 2));
    p.ellipse(15, 14, 5, 3.4, c('stone', 4));
    p.rect(13, 11, 6, 2, c('honey', 3));
  },
  bowling: (p) => {
    p.ellipse(8, 7, 2.6, 3, c('cream', 5));
    p.rect(7, 9, 3, 3, c('berry', 2));
    p.ellipse(8, 16, 4.4, 6, c('cream', 5));
    p.ellipse(17, 16, 6, 6, (nx, ny) => c('plum', nx + ny < -0.7 ? 4 : 2));
    p.set(16, 13, INK);
    p.set(19, 13, INK);
    p.set(18, 15, INK);
  },
  artillerie: (p) => {
    p.rect(0, 2, 24, 20, c('water', 1));
    p.ellipse(11, 14, 9, 5, c('honey', 3));
    p.rect(8, 6, 6, 4, c('honey', 2));
    p.rect(12, 3, 1, 3, c('honey', 2));
    p.rect(12, 3, 3, 1, c('honey', 2));
    for (const x of [6, 11, 16]) p.rect(x, 13, 2, 2, c('ice', 4));
    p.rect(20, 11, 2, 6, c('honey', 1));
    p.rect(3, 4, 2, 2, c('water', 4));
    p.rect(19, 5, 1, 1, c('water', 4));
  },
  darts: (p) => {
    p.ellipse(11, 13, 10, 10, INK);
    p.ellipse(11, 13, 8.4, 8.4, c('cream', 4));
    p.ellipse(11, 13, 6, 6, c('grass', 1));
    p.ellipse(11, 13, 3.6, 3.6, c('cream', 4));
    p.ellipse(11, 13, 1.6, 1.6, c('berry', 2));
    p.line(11, 12, 18, 5, c('iron', 5), 1);
    p.rect(18, 2, 4, 4, c('sky', 3));
  },
  elfmeter: (p) => {
    for (let x = 3; x < 22; x += 3) p.rect(x, 4, 1, 14, c('stone', 2));
    for (let y = 6; y < 18; y += 3) p.rect(2, y, 20, 1, c('stone', 2));
    p.rect(1, 2, 22, 2, c('cream', 5));
    p.rect(1, 2, 2, 18, c('cream', 5));
    p.rect(21, 2, 2, 18, c('cream', 5));
    p.rect(0, 20, 24, 3, c('grass', 3));
    coin(p, 12, 17, 'cream', 4);
    p.rect(11, 16, 3, 3, INK);
  },
  turmbau: (p) => {
    box(p, 4, 18, 15, 5, 'timber', 3);
    box(p, 6, 13, 13, 5, 'berry', 2);
    box(p, 3, 8, 13, 5, 'honey', 3);
    box(p, 6, 3, 10, 5, 'sky', 3);
  },
  reaktionsduell: (p) => {
    for (let j = 0; j < 10; j++) p.rect(11 - Math.round(j * 0.7), 1 + j, 7, 1, c('honey', 4));
    p.rect(5, 10, 14, 3, c('honey', 4));
    for (let j = 0; j < 10; j++)
      p.rect(
        12 - Math.round(j * 0.5),
        13 + j,
        Math.max(1, 6 - Math.round(j * 0.6)),
        1,
        c('honey', 3),
      );
  },
  'air-hockey': (p) => {
    box(p, 3, 0, 18, 24, 'ice', 4);
    p.rect(3, 11, 18, 1, c('berry', 2));
    p.rect(9, 0, 6, 2, INK);
    p.rect(9, 22, 6, 2, INK);
    coin(p, 9, 6, 'sky', 3.4);
    coin(p, 14, 18, 'honey', 3.4);
    coin(p, 15, 11, 'iron', 2.2);
  },
  seeschlacht: (p) => {
    p.ellipse(10, 14, 9, 6, c('sky', 2));
    p.ellipse(10, 17, 7, 3, c('ice', 4));
    p.rect(17, 8, 3, 5, c('sky', 2));
    p.rect(16, 5, 3, 4, c('sky', 2));
    p.rect(20, 6, 3, 4, c('sky', 2));
    p.rect(5, 12, 2, 2, INK);
    p.rect(9, 3, 1, 5, c('ice', 4));
    p.rect(7, 2, 2, 2, c('ice', 4));
    p.rect(10, 2, 2, 2, c('ice', 4));
  },
  bombe: (p) => {
    p.ellipse(10, 15, 8, 8, (nx, ny) => c('iron', nx + ny < -0.8 ? 4 : nx + ny > 0.8 ? 0 : 1));
    p.rect(12, 5, 5, 4, c('iron', 3));
    p.line(16, 5, 19, 3, c('timber', 4), 1);
    p.rect(19, 1, 3, 3, c('honey', 4));
    p.rect(20, 0, 1, 5, c('honey', 5));
    p.rect(18, 2, 5, 1, c('honey', 5));
  },
  fluchtraum: (p) => {
    p.rect(3, 1, 18, 22, c('stone', 2));
    p.rect(6, 4, 12, 19, c('timber', 3));
    p.rect(9, 4, 1, 19, c('timber', 1));
    p.rect(14, 4, 1, 19, c('timber', 1));
    p.rect(6, 7, 12, 2, c('iron', 2));
    p.rect(6, 18, 12, 2, c('iron', 2));
    p.rect(14, 12, 3, 4, c('honey', 4));
    p.rect(15, 13, 1, 2, INK);
  },
};

export function paintPicture(slug: DuelSlug): Pixels {
  const p = new Pixels(PICTURE_SIZE + 2, PICTURE_SIZE + 2);
  const inner = new Pixels(PICTURE_SIZE, PICTURE_SIZE);
  PAINTERS[slug](inner);
  p.blit(inner, 1, 1);
  return p.outline(INK);
}

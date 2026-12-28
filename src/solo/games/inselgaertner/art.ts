import { INK } from '@/components/pixel/art/palette';
import { Pixels, type RGB } from '@/components/pixel/art/pixels';

import type { Kind } from './engine';
import type { Goal } from './save';

const COLOURS: Record<string, string> = {
  k: '#2a1b1c',
  g: '#5d9448',
  G: '#3a6636',
  l: '#8dbb58',
  w: '#8a5a3a',
  W: '#5f3b28',
  r: '#c0483f',
  R: '#8d2f35',
  y: '#f0b541',
  Y: '#c07f2a',
  c: '#fff4d9',
  C: '#d9c49a',
  b: '#4f8fc0',
  B: '#2f5f8c',
  p: '#d878a0',
  P: '#8f63b0',
  s: '#a9a3a0',
  S: '#6f6a70',
  o: '#d98a3c',
  O: '#a35f2a',
};

/** Twelve by twelve dots. */
export const KIND_ICONS: Record<Kind, string> = {
  tree: '....kkkk....|..kkllggkk..|.kllggggGGk.|.klggglggGk.|kllggggggGGk|kgglggGgGGGk|kggggGggGGGk|.kgGGGGGGGk.|..kkkWwkkk..|....kWwk....|....kWwk....|....kkkk....',
  flowers:
    '............|..kk....kk..|.kppk..kyyk.|kpypkk.kyyyk|.kppkcckkyk.|..kkccyckgk.|..gkkccckg..|..g.gkk.g...|kkgkgkgkgkk.|kGgGgGgGgGk.|kGGGGGGGGGk.|.kkkkkkkkk..',
  hive: '............|....kkkk....|...kyyyyk...|..kYYYYYYk..|..kyyyyyyk..|.kYYYYYYYYk.|.kyyykkyyyk.|.kYYYkkYYYk.|.kyyyyyyyyk.|..kkkkkkkk..|..kw....wk..|..kk....kk..',
  house:
    '.....kk.....|....krrkkk..|...krrrrkSk.|..krrRrrrkk.|.krrRrrRrrk.|krrRrrRrrRrk|kkkkkkkkkkkk|.kccccccCCk.|.kcyyckkCCk.|.kcyyckWkCk.|.kccccWWkCk.|.kkkkkkkkkk.',
  pond: '............|............|...kkkkkk...|.kkbbbbbbkk.|kbbcbbbbbbbk|kbbbbbggbbBk|kbbbbbgpgbBk|kbcbbbbgbBBk|kBbbbbbbBBBk|.kkBBBBBBkk.|...kkkkkk...|............',
  field:
    '..k..k..k...|.kyk.yk.yk..|.kyykyykyyk.|.kYykYykYyk.|.kyYkyYkyYk.|..ykyyk.yk..|..Yk.Yk.Yk..|..Yk.Yk.Yk..|kkYkkYkkYkk.|kWWWWWWWWWk.|kwwwwwwwwwk.|.kkkkkkkkk..',
  mill: 'kk........kk|kck..kk..kck|.kckkrrkkck.|..kckrrkck..|...kckkck...|...kckkck...|..kckcckck..|.kckccccCck.|kckkccccCkck|kk.kcWWCCkkk|...kcWWCCk..|...kkkkkkk..',
  lantern:
    '.....kk.....|...kkkkkk...|..kSSSSSSk..|...kyyyyk...|...kycyyk...|...kccyyk...|...kyyyyk...|...kkkkkk...|.....kk.....|.....kk.....|....kSSk....|...kkkkkk...',
};
export const GROUND_ICONS = {
  rock: '............|............|....kkkk....|...kssssk...|..kscssSSk..|.ksssssSSSk.|.kssSssSSSk.|kssssSsSSSSk|kssSsssSSSSk|kSSSSSSSSSSk|.kkkkkkkkkk.|............',
  spring:
    '............|.....bb.....|...bbccbb...|..b.cbbc.b..|..b..bb..b..|.kkkkbbkkkk.|ksskbbbbkssk|kskbbcbbbksk|ksSkbbbbkSsk|ksSSkkkkSSsk|.kSSSSSSSSk.|..kkkkkkkk..',
};
export const GUEST_ICONS: Record<Goal, string> = {
  forest:
    '............|..k......k..|..kkkkkkkk..|..kwwwwwwk..|..kcckkcck..|..kckyykck..|..kwwyywwk..|.kwWwccwWwk.|.kwWcwwcWwk.|..kwccccwk..|..kkkkkkkk..|...y.yy.y...',
  home: '............|.k...k......|.kk.kk......|.kooook....k|.kkokok...ko|.koooo k..ko|..kcck kk.ko|..koooooookk|..kooOooOok.|..kooooooook|..kok.kok...|..kk..kk....'.replace(
    / /g,
    'k',
  ),
  honey:
    '............|.kk....kk...|kwwkkkkwwk..|kwwwwwwwwk..|.kwkwwkwk...|.kwwccwwk...|.kwckkcwk...|..kwccwkkk..|.kwwwwwwwwk.|.kwWwwwwWwk.|.kwwkkkkwwk.|.kkk....kkk.',
  lamp: '............|............|....k.k.k...|...kWkWkWk..|..kWwWwWwWk.|.kWwWwWwWwWk|kkcwWwWwWwWk|kcccwwWwWwWk|kkccccwwwwk.|.kkccccccck.|..kk.kk.kk..|............',
  wishes:
    '..k..k......|.kskksk.....|.kpkkpk.....|.kskksk.....|.ksssskk....|kskssksskk..|kssssssssskk|.kcsssssssck|..kssssssSck|..ksskssSSk.|..kcckkcckk.|..kkk..kkk..',
  week: '............|...kkkk.....|..kGGGGk....|..kGkGGk....|yyyGGGGk....|.yykccck...k|...kwwwkkkkk|..kwwssssssk|..kwsssSSSsk|..ksssSSSsk.|...kkkkkkk..|....y..y....',
};

export const dots = (icon: string): { x: number; y: number; fill: string }[] =>
  icon
    .split('|')
    .flatMap((row, y) =>
      [...row].flatMap((dot, x) => (COLOURS[dot] ? [{ x, y, fill: COLOURS[dot]! }] : [])),
    );

/** The same picture for the 3D scene. */
export function paintIcon(icon: string): Pixels {
  const p = new Pixels(14, 14);
  for (const { x, y, fill } of dots(icon)) {
    const n = parseInt(fill.slice(1), 16);
    const color: RGB = [n >> 16, (n >> 8) & 255, n & 255];
    p.set(x + 1, y + 2, fill === COLOURS.k ? INK : color);
  }
  return p;
}

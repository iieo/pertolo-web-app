import { INK, SIGN_COLORS } from './colors';
import type { Sign } from './signs';

/** b light, a middle, c dark. The outline is added around it. */
const ART: Record<Sign, string> = {
  star: '.....b..... .....b..... ....bba.... ....baa.... bbbbbaaaaac .bbbbaaaac. ..bbaaaac.. ..bbaaaac.. .bbaacaacc. .bac...acc. bc.......cc',
  heart:
    '..bb...aa.. .bbbb.aaaa. bbbbbaaaaac bbbaaaaaaac bbaaaaaaaac .baaaaaaac. ..baaaaac.. ...baaac... ....bac.... .....c.....',
  moon: '...bbbb.... ..bbba..... .bbba...... .bbaa...... bbba....... bbaa....... bbaaa.....b .baaaa...aa .baaaaaaaac ..aaaaaaac. ...ccccc...',
  leaf: '........bbb .....bbbbba ...bbbcabaa ..bbaacaaac .bbaacaaac. .baacaaaac. bbacaaaac.. bacaaaac... .caaccc.... .c......... c..........',
  drop: '.....b..... .....b..... ....bba.... ....baa.... ...bbaaa... ...baaaa... ..bbaaaaa.. ..baaaaac.. ..baaaaac.. ..baaaacc.. ...aaacc... ....ccc....',
  flame:
    '.....a..... .....aa.... ....aaa.a.. ...aaaa.aa. ..aaabaaaa. ..aabbaaac. .aaabbbaac. .aabbbbaac. .aabbbbbac. ..abbbbac.. ...abbac... ....ccc....',
};

const SIZE = 14;

/** One path per tone on a whole-number grid. */
function paths(sign: Sign) {
  const rows = ART[sign].split(' ');
  const top = Math.floor((SIZE - rows.length) / 2);
  const tone = (x: number, y: number) => rows[y - top]?.[x - 1] ?? '.';
  const parts: Record<string, string> = { b: '', a: '', c: '', ink: '' };
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const here = tone(x, y);
      const square = `M${x} ${y}h1v1h-1z`;
      if (here !== '.') parts[here] += square;
      else if (
        [tone(x + 1, y), tone(x - 1, y), tone(x, y + 1), tone(x, y - 1)].some((v) => v !== '.')
      )
        parts.ink += square;
    }
  }
  return parts;
}

const PATHS = Object.fromEntries(
  (Object.keys(ART) as Sign[]).map((sign) => [sign, paths(sign)]),
) as Record<Sign, Record<string, string>>;

export function SignArt({ sign, className }: { sign: Sign; className?: string }) {
  const { tones } = SIGN_COLORS[sign];
  const d = PATHS[sign];
  return (
    <svg
      aria-hidden
      viewBox={`-0.5 -0.5 ${SIZE} ${SIZE}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <path d={d.ink} fill={INK} />
      <path d={d.b} fill={tones[0]} />
      <path d={d.a} fill={tones[1]} />
      <path d={d.c} fill={tones[2]} />
    </svg>
  );
}

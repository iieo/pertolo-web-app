import { pixelPath } from '../../kit/pixel-path';
import type { Locale } from '../../types';
import { cardDef, CARD_IDS, type CardId } from './cards';
import { COLORS } from './colors';
import { boardTexts } from './i18n';
import { PALETTE, SPRITES } from './sprites';

const PATHS = Object.fromEntries(
  CARD_IDS.map((id) => {
    const rows = SPRITES[id];
    const signs = [...new Set(rows.join(''))].filter((sign) => sign !== '.');
    const y = 16 - rows.length;
    return [id, signs.map((sign) => ({ sign, d: pixelPath(rows, sign, 1, 0, y) }))];
  }),
) as Record<CardId, { sign: string; d: string }[]>;

/** The picture of a card. Without `back` it stands free. */
export function CardArt({
  card,
  back = false,
  className,
}: {
  card: CardId;
  back?: boolean;
  className?: string;
}) {
  const trick = cardDef(card).kind === 'trick';
  return (
    <svg
      aria-hidden
      viewBox={back ? '-1 -1 18 18' : '0 0 16 16'}
      shapeRendering="crispEdges"
      className={className}
    >
      {back && (
        <>
          <path d="M-1-1h18v18h-18z" fill={trick ? COLORS.trickArt : COLORS.art} />
          <path
            d="M-1 11h18v6h-18zM1 9h4v2H1zM9 8h5v3H9z"
            fill={trick ? COLORS.trickArtDark : COLORS.artDark}
          />
        </>
      )}
      {PATHS[card].map(({ sign, d }) => (
        <path key={sign} d={d} fill={PALETTE[sign]} />
      ))}
    </svg>
  );
}

const ICONS = {
  pearl: {
    rows: [
      '..oooo..',
      '.owwwbo.',
      'owwwwbbo',
      'owwwbbBo',
      'owbbbbBo',
      'obbbbBBo',
      '.obBBBo.',
      '..oooo..',
    ],
    colors: { o: COLORS.outline, w: '#ffffff', b: '#cfd9ea', B: '#93a3c4' },
  },
  spent: {
    rows: [
      '..oooo..',
      '.o....o.',
      'o......o',
      'o......o',
      'o......o',
      'o......o',
      '.o....o.',
      '..oooo..',
    ],
    colors: { o: '#7486a8' },
  },
  attack: {
    rows: [
      '.....ooo',
      '....orro',
      '...orro.',
      'oo.oro..',
      'oyoro...',
      '.oyo....',
      'oyoyo...',
      'oo..oo..',
    ],
    colors: { o: COLORS.outline, r: '#e5533d', y: COLORS.brass },
  },
  health: {
    rows: [
      '..oooo..',
      '..oggo..',
      'ooggggoo',
      'oggggggo',
      'oggggggo',
      'ooggggoo',
      '..oggo..',
      '..oooo..',
    ],
    colors: { o: COLORS.outline, g: '#6cc067' },
  },
  reef: {
    rows: [
      '.oo..oo.',
      'oppoopo.',
      'oppooppo',
      'opppoppo',
      '.oppppo.',
      '..oppo..',
      '.okkkko.',
      'oooooooo',
    ],
    colors: { o: COLORS.outline, p: '#f0929b', k: '#a5a8c0' },
  },
} as const;

/** Small signs. Attack is a sword, health a cross, so the shape tells them apart too. */
export function Icon({ name, size = 16 }: { name: keyof typeof ICONS; size?: number }) {
  const { rows, colors } = ICONS[name];
  return (
    <svg
      aria-hidden
      viewBox="0 0 8 8"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="shrink-0"
    >
      {Object.entries(colors).map(([sign, fill]) => (
        <path key={sign} d={pixelPath(rows, sign)} fill={fill} />
      ))}
    </svg>
  );
}

/** Cost, attack and health in one line. */
export function Stats({ card, locale }: { card: CardId; locale: Locale }) {
  const t = boardTexts[locale];
  const def = cardDef(card);
  return (
    <span className="flex flex-wrap items-center gap-x-3 text-base leading-none font-bold tabular-nums">
      <span role="img" aria-label={t.cost(def.cost)} className="flex items-center gap-1">
        <Icon name="pearl" /> {def.cost}
      </span>
      {def.kind === 'animal' ? (
        <>
          <span role="img" aria-label={t.attack(def.attack)} className="flex items-center gap-1">
            <Icon name="attack" /> {def.attack}
          </span>
          <span role="img" aria-label={t.health(def.health)} className="flex items-center gap-1">
            <Icon name="health" /> {def.health}
          </span>
        </>
      ) : (
        <span className="font-medium">{t.trick}</span>
      )}
    </span>
  );
}

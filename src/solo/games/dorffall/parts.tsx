'use client';

import { PixelPerson } from '@/components/pixel/PixelPerson';
import { sheetClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { type Person, type Place, PLACES } from './cast';
import type { Dossier } from './dossier';
import { gameTexts } from './i18n';
import { holds } from './engine';

const INK = '#2a1b1c';
const COLOURS: Record<string, string> = {
  k: INK,
  w: '#8a5a3a',
  W: '#5f3b28',
  r: '#c0483f',
  R: '#8d2f35',
  y: '#f0b541',
  Y: '#c07f2a',
  c: '#fff4d9',
  g: '#5d9448',
  G: '#3a6636',
  b: '#4f8fc0',
  B: '#2f5f8c',
  s: '#a9a3a0',
  S: '#6f6a70',
  p: '#a267b0',
  o: '#e0772f',
};

/** Twelve by twelve dots, in the order of PLACES. */
const ICONS: readonly string[] = [
  '..k......k..|.kck....kck.|..kck..kck..|...kckkck...|....krrk....|...krwwrk...|...kckkck...|..kck..kck..|.kck.ww.kck.|..kwwwwwwk..|..kwwWWwwk..|..kkkkkkkk..',
  '............|..kkkkkkk...|.kcccccccck.|.kccccccck..|.kyyyyyykkk.|.kyyyyyyk.k.|.kyYyyYyk.k.|.kyYyyYyk.k.|.kyYyyYykkk.|.kyyyyyyk...|..kkkkkkk...|............',
  '...kkkkkk...|..krrrrrrk..|.krrrrrrrrk.|.kkwkkkkwkk.|...w..k.w...|...w..k.w...|...w.kskw...|..kkkkkkkk..|.kssSssSssk.|.kSssSssSsk.|.kssSssSssk.|..kkkkkkkk..',
  '............|.....kk.....|....kppk....|...kpppk....|..kkkkkkkk..|.kbbbbbbbbk.|kbggbbbcbbbk|kbgggbbbbbbk|kbbggbbccbbk|.kbbbbbbbbk.|..kkkkkkkk..|............',
  '............|............|kkkkkkkkkk..|kssssssssskk|.kSssssssssk|..kSSSssskk.|....kSsk....|....kSsk....|...kSSssk...|..kSSSsssk..|..kkkkkkkk..|............',
  '............|.kkkkkkkkkk.|krrccrrccrrk|krrccrrccrrk|krrccrrccrrk|.kkkkkkkkkk.|..w......w..|..wogoygow..|.kkkkkkkkkk.|.kwwwwwwwwk.|.kWkkkkkkWk.|.kk......kk.',
  '....kkk.....|...krrrkk...|..krrRrrrk..|..krRrRrrk..|..krrRrrrk..|...krrrrk...|....kkkk....|.kkk.kg.kk..|.kggkkgkggk.|..kggkgggk..|...kkkgkk...|.....kk.....',
  '.....kk.....|....krrk....|...krrrrk...|..krrrrrrk..|.krrrccrrrk.|.kRrrccrrRk.|.kRrrrrrrRk.|.kRccccccRk.|.kRcWccWcRk.|.kRccWWccRk.|.kRcWccWcRk.|.kkkkkkkkkk.',
  '............|.kkkkkkkkkk.|kwwwwwwwwwwk|kwGGGGGGGGwk|kwGcGGGcGGwk|kwGGcGcGGGwk|kwGGGcGGGGwk|kwGGGGGccGwk|kwwwwwwwwwwk|.kkkkkkkkkk.|..kw....wk..|..kk....kk..',
  '.....kk.....|....kyyk....|.....kk.....|....kBBk....|...kBBBBk...|..kkkkkkkk..|..kcccccck..|..kccyyccck.|..kcckkcck..|..kcckkcck..|..kcckkcck..|..kkkkkkkk..',
];

export function PlaceIcon({ place, size = 24 }: { place: Place; size?: number }) {
  const rows = ICONS[PLACES.indexOf(place)]!.split('|');
  return (
    <svg
      viewBox="0 0 12 12"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
      className="shrink-0"
    >
      {rows.flatMap((row, y) =>
        [...row.slice(0, 12)].map((dot, x) =>
          dot === '.' ? null : (
            <rect key={`${x} ${y}`} x={x} y={y} width={1} height={1} fill={COLOURS[dot]} />
          ),
        ),
      )}
    </svg>
  );
}

export function Portrait({ person, scale = 1 }: { person: Person; scale?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-end justify-center overflow-hidden bg-[#3a2a3f]"
      style={{ width: 44 * scale, height: 44 * scale }}
    >
      <span style={{ marginBottom: -16 * scale }}>
        <PixelPerson seed={person.figure} scale={1.35 * scale} />
      </span>
    </span>
  );
}

/** Quotes for the explanation of a contradiction, with the name in front. */
export function Quotes({
  dossier,
  claims,
  locale,
}: {
  dossier: Dossier;
  claims: readonly number[];
  locale: Locale;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {claims.map((i) => {
        const { by } = dossier.claims[i]!;
        return (
          <li key={i} className="border-l-4 border-(--px-wood) pl-3 text-lg leading-snug">
            <strong>{by === null ? gameTexts[locale].clue : dossier.suspects[by]!.name}</strong>
            <br />
            {dossier.words[i]}
          </li>
        );
      })}
    </ul>
  );
}

/** Why it cannot have been this person. */
export function Refutal({
  dossier,
  suspect,
  against,
  broken,
  locale,
}: {
  dossier: Dossier;
  suspect: number;
  against: readonly number[];
  broken: number | null;
  locale: Locale;
}) {
  const t = gameTexts[locale];
  return (
    <div className="flex flex-col gap-3 text-lg leading-snug">
      <p>
        {t.suppose(
          dossier.suspects[suspect]!.name,
          dossier.atHour(dossier.hour),
          dossier.spots[dossier.place]!.at[locale],
        )}
      </p>
      <Quotes dossier={dossier} claims={against} locale={locale} />
      {broken !== null && <p>{t.broken(dossier.atHour(broken))}</p>}
    </div>
  );
}

/** Confession, the lies and the real evening, for the end of a case. */
export function Truth({ dossier, locale }: { dossier: Dossier; locale: Locale }) {
  const t = gameTexts[locale];
  const { culprit, evening, suspects, spots, claims } = dossier;
  const lies = claims.flatMap((claim, i) =>
    claim.by === culprit && !holds(claim, evening, culprit) ? [i] : [],
  );
  return (
    <div className="flex flex-col gap-3 text-left">
      <div className="flex items-start gap-3">
        <Portrait person={suspects[culprit]!} />
        <p className="text-lg leading-snug">{dossier.confession}</p>
      </div>
      <details className="text-lg">
        <summary className="flex min-h-11 cursor-pointer items-center font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-(--px-ink)">
          {t.truth}
        </summary>
        <table className="w-full border-collapse text-base leading-tight">
          <thead>
            <tr>
              <td />
              {evening[0]!.map((_, hour) => (
                <th key={hour} scope="col" className="p-1 text-left">
                  {t.hour(dossier.hourName(hour))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {suspects.map((person, who) => (
              <tr key={person.name} className="border-t-2 border-(--px-parchment-dark)">
                <th scope="row" className="py-1 pr-1 text-left">
                  {person.name}
                </th>
                {evening[who]!.map((place, hour) => (
                  <td
                    key={hour}
                    className={cn(
                      'p-1',
                      who === culprit && hour === dossier.hour && 'font-bold underline',
                    )}
                  >
                    {spots[place]!.name[locale]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 mb-1 font-bold">{t.lie}</p>
        <Quotes dossier={dossier} claims={lies} locale={locale} />
      </details>
    </div>
  );
}

export function Card({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(sheetClass, 'p-3', className)}>
      <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
        <h2 className={cn(titleClass, 'text-xl leading-tight')}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

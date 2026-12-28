'use client';

import { cn } from '@/lib/utils';

import { SheetDialog } from '../../kit/dialog';
import { SeatMark } from '../../kit/seats';
import { ActionButton } from '../../kit/ui';
import { type Locale, otherSeat, type Seat } from '../../types';
import { BeastPicture, TypeIcon } from './art';
import { type Attack, BEAST_TYPES, BEASTS, type BeastId, beats, STATUSES } from './beasts';
import type { Fighter, SeaView, Step } from './engine';
import { seaTexts, type SeaTexts } from './i18n';
import { stepText } from './report';

/** What an attack does besides damage, in a few words. */
export function extras(attack: Attack, t: SeaTexts): string[] {
  const words: string[] = [];
  if (attack.first) words.push(t.first);
  if (attack.status) words.push(t.puts[attack.status]);
  if (attack.guard) words.push(t.guards);
  if (attack.charge) words.push(t.charges);
  if (attack.heal) words.push(t.heals(attack.heal));
  if (attack.recoil) words.push(t.recoil(attack.recoil));
  return words;
}

export function AttackList({ id, t, uses }: { id: BeastId; t: SeaTexts; uses?: number[] }) {
  return (
    <ul className="flex flex-col gap-1 text-sm leading-snug">
      {BEASTS[id].attacks.map((attack, slot) => {
        const left = uses?.[slot] ?? attack.uses ?? -1;
        const words = [
          ...(attack.power > 0 ? [t.damage(attack.power)] : []),
          ...extras(attack, t),
          ...(left > 0 ? [t.usesLeft(left)] : left === 0 ? [t.usedUp] : []),
        ];
        return (
          <li key={attack.id} className="flex gap-2">
            <TypeIcon type={attack.type} size={18} className="mt-0.5" />
            <span>
              <strong className="font-bold">{t.attacks[attack.id]}</strong>
              {`: ${words.join(', ')}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export type GuidePage =
  | { page: 'ring' }
  | { page: 'round'; steps: readonly Step[] }
  | { page: 'team'; seat: Seat };

/** Everything to look up during a fight. */
export function Guide({
  open,
  view,
  seat,
  names,
  locale,
  onClose,
}: {
  open: GuidePage | null;
  view: SeaView;
  seat: Seat;
  names: readonly [string, string];
  locale: Locale;
  onClose: () => void;
}) {
  const t = seaTexts[locale];
  const title =
    open?.page === 'round' ? t.roundTitle : open?.page === 'team' ? names[open.seat] : t.ringTitle;
  return (
    <SheetDialog
      open={open !== null}
      onOpenChange={(next) => !next && onClose()}
      title={title}
      locale={locale}
      footer={
        <ActionButton data-autofocus onClick={onClose}>
          {t.close}
        </ActionButton>
      }
    >
      {open?.page === 'ring' && <RingPage t={t} />}
      {open?.page === 'round' && (
        <ol className="flex flex-col gap-2 text-base leading-snug">
          {open.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2">
              <SeatMark seat={step.seat} size={18} className="mt-0.5" />
              <span>
                <span className="sr-only">{names[step.seat]}: </span>
                {stepText(step, t)}
              </span>
            </li>
          ))}
          {open.steps.length === 0 && <li>{t.nothingYet}</li>}
        </ol>
      )}
      {open?.page === 'team' && (
        <div className="flex flex-col gap-4">
          {(open.seat === seat ? (view.own ?? []) : view.enemy).map((fighter, i) => (
            <FighterInfo
              key={fighter.id}
              fighter={fighter}
              front={view.front[open.seat] === i}
              flip={open.seat === otherSeat(seat)}
              t={t}
            />
          ))}
        </div>
      )}
    </SheetDialog>
  );
}

function FighterInfo({
  fighter,
  front,
  flip,
  t,
}: {
  fighter: Fighter;
  front: boolean;
  flip: boolean;
  t: SeaTexts;
}) {
  const beast = BEASTS[fighter.id];
  const facts = [
    t.types[beast.type],
    fighter.life > 0 ? `${t.life} ${fighter.life}/${beast.life}` : t.fainted,
    `${t.speed} ${beast.speed}`,
    ...(front ? [] : [t.bench]),
    ...(fighter.status
      ? [`${t.statuses[fighter.status.kind]} (${t.statusHelp[fighter.status.kind]})`]
      : []),
    ...(fighter.charged ? [t.charged] : []),
  ];
  return (
    <section className="flex flex-col gap-2 border-t-2 border-current/20 pt-3 first:border-0 first:pt-0">
      <div className="flex items-center gap-3">
        <BeastPicture
          id={fighter.id}
          flip={flip}
          className={cn('h-14 shrink-0', fighter.life === 0 && 'opacity-40')}
        />
        <div>
          <h3 className="text-lg leading-tight font-bold">{t.beasts[fighter.id]}</h3>
          <p className="text-sm leading-snug">{facts.join(', ')}</p>
        </div>
      </div>
      <AttackList id={fighter.id} t={t} uses={fighter.uses} />
    </section>
  );
}

function RingPage({ t }: { t: SeaTexts }) {
  return (
    <div className="flex flex-col gap-4 text-base leading-snug">
      <ul className="flex flex-col gap-2">
        {BEAST_TYPES.map((type) => (
          <li key={type} className="flex items-center gap-2">
            <TypeIcon type={type} size={26} />
            <Arrow />
            <TypeIcon type={beats(type)} size={26} />
            <span className="font-semibold">{t.why[type]}</span>
          </li>
        ))}
      </ul>
      <p>{t.ringHelp}</p>
      <h3 className="text-lg font-bold">{t.effectsTitle}</h3>
      <ul className="flex flex-col gap-1">
        {STATUSES.map((status) => (
          <li key={status}>
            <strong className="font-bold">{t.statuses[status]}</strong>: {t.statusHelp[status]}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Arrow({ size = 12 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges">
      <path d="M1 0h2v1h1v1h1v1h1v1H5v1H4v1H3v1H1V6h1V5h1V4h1V3H3V2H2V1H1z" fill="currentColor" />
    </svg>
  );
}

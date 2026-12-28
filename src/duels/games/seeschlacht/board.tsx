'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat, type Seat } from '../../types';
import { BeastPicture, TypeIcon } from './art';
import { BattleStage, type StageState } from './battle-stage';
import { BEAST_TYPES, BEASTS, type Status } from './beasts';
import {
  INK,
  LANTERN,
  LIFE,
  PARCHMENT,
  SEA_DEEP,
  TEXT_ON_PARCHMENT,
  TYPE_COLORS,
  WOOD,
  WOOD_LIGHT,
} from './colors';
import {
  type Choice,
  damageOf,
  effectOf,
  type Fighter,
  type News,
  type SeaMove,
  type SeaView,
  type Step,
} from './engine';
import { Arrow, extras, Guide, type GuidePage } from './guide';
import { seaTexts, type SeaTexts } from './i18n';
import { currentSnapshot, frontOf, stepAct, stepSeconds, stepText } from './report';
import { TeamPick } from './team-pick';

export default function Board(props: BoardProps<SeaView, SeaMove>) {
  const { view, isActive, locale, onMove } = props;
  const t = seaTexts[locale];
  if (view.phase !== 'pick') return <Battle {...props} />;
  if (!view.own) {
    return (
      <TeamPick
        locale={locale}
        disabled={!isActive}
        onDone={(beasts) => onMove({ type: 'team', beasts })}
      />
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
      <p className="text-lg font-semibold text-balance">{t.teamReady}</p>
      <ul className="flex flex-wrap justify-center gap-4">
        {view.own.map(({ id }) => (
          <li key={id} className="flex flex-col items-center gap-1 font-medium">
            <BeastPicture id={id} className="h-20" />
            {t.beasts[id]}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Plays every step of the report once, also after the phone was passed. */
function useReport(news: News | null) {
  const from = news?.from ?? 0;
  const steps = news?.steps ?? [];
  const [played, setPlayed] = useState(from);
  const index = Math.max(played, from) - from;
  const step: Step | null = steps[index] ?? null;
  const number = from + index;

  useEffect(() => {
    if (!step) return;
    if (step.type === 'attack' && step.damage > 0) playSound('hit');
    else if (step.type === 'faint') playSound('bad');
    else if (step.type === 'self') playSound('good');
    const timer = setTimeout(() => setPlayed(number + 1), stepSeconds(step) * 1000);
    return () => clearTimeout(timer);
  }, [number, step]);

  return {
    step,
    number,
    before: steps[index - 1]?.after ?? news?.start ?? null,
    next: () => setPlayed(number + 1),
    skip: () => setPlayed(from + steps.length),
  };
}

function Battle({ view, seat, isActive, names, locale, onMove }: BoardProps<SeaView, SeaMove>) {
  const t = seaTexts[locale];
  const report = useReport(view.news);
  const [picked, setPicked] = useState<Choice | null>(null);
  const [guide, setGuide] = useState<GuidePage | null>(null);

  const snapshot = report.step?.after ?? currentSnapshot(view, seat);
  const [own, enemy] = frontOf(view, seat, snapshot);
  const stage: StageState = {
    beasts: [own.fighter.id, enemy.fighter.id],
    // The one that goes down still stands until its own step.
    fallen: [own.life === 0, enemy.life === 0].map(
      (down, place) =>
        down &&
        !(
          report.step?.type === 'attack' && (report.step.seat === seat ? place === 1 : place === 0)
        ),
    ) as [boolean, boolean],
    act: report.step && stepAct(report.step, report.number, seat),
  };

  const choosing = isActive && !report.step;
  const send = (choice: Choice) => {
    playSound('place');
    setPicked(null);
    onMove(choice);
  };
  const choose = (choice: Choice) => {
    if (JSON.stringify(choice) === JSON.stringify(picked)) send(choice);
    else setPicked(choice);
  };

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-2xl flex-col gap-1.5 duel-wide:h-full duel-wide:w-72 duel-wide:justify-center lg:duel-wide:w-88">
          <Ring t={t} onOpen={() => setGuide({ page: 'ring' })} />
          <Message
            view={view}
            step={report.step}
            names={names}
            picked={choosing ? picked : null}
            choosing={choosing}
            t={t}
            onNext={report.next}
            onSend={send}
            onRead={() => setGuide({ page: 'round', steps: view.news?.steps ?? [] })}
          />
          <div className="relative">
            {/* Stays in place during the report, so that the stage keeps its size. */}
            {isActive && (
              <div className={report.step ? 'invisible' : undefined}>
                <Choices view={view} seat={seat} picked={picked} t={t} onChoose={choose} />
              </div>
            )}
            {report.step && (
              <ActionButton
                variant="plain"
                className={cn('w-full', isActive && 'absolute inset-x-0 top-0')}
                onClick={report.skip}
              >
                {t.skip}
              </ActionButton>
            )}
          </div>
        </div>
      }
    >
      <div className="flex min-h-0 min-w-0 flex-1 items-center [container-type:size]">
        <div
          className="relative h-[min(100cqh,120cqw)] w-full overflow-hidden border-4"
          style={{ borderColor: WOOD_LIGHT, backgroundColor: SEA_DEEP }}
          onClick={report.step ? report.next : undefined}
        >
          <BattleStage state={stage} />
          <Plate
            className="top-1.5 left-1.5"
            {...enemy}
            who={otherSeat(seat)}
            names={names}
            t={t}
            onOpen={() => setGuide({ page: 'team', seat: otherSeat(seat) })}
          />
          <Plate
            className="right-1.5 bottom-1.5"
            {...own}
            who={seat}
            names={names}
            t={t}
            onOpen={() => setGuide({ page: 'team', seat })}
          />
        </div>
      </div>
      <Guide
        open={guide}
        view={view}
        seat={seat}
        names={names}
        locale={locale}
        onClose={() => setGuide(null)}
      />
    </BoardLayout>
  );
}

/** Name, life and effect of an animal in front. Opens the details of the whole team. */
function Plate({
  fighter,
  life,
  status,
  who,
  names,
  t,
  className,
  onOpen,
}: {
  fighter: Fighter;
  life: number;
  status: Status | null;
  who: Seat;
  names: readonly [string, string];
  t: SeaTexts;
  className: string;
  onOpen: () => void;
}) {
  const beast = BEASTS[fighter.id];
  const share = life / beast.life;
  const color = share > 0.5 ? LIFE.good : share > 0.25 ? LIFE.middle : LIFE.low;
  return (
    <button
      type="button"
      aria-label={[
        t.fighterAt(t.beasts[fighter.id], names[who], life, beast.life),
        ...(status ? [t.statuses[status]] : []),
      ].join(', ')}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className={cn(
        'absolute flex min-h-11 w-[11rem] max-w-[70%] touch-manipulation flex-col justify-center gap-1 border-2 px-2 py-1 text-left focus-visible:outline-3 focus-visible:outline-white lg:w-56',
        className,
      )}
      style={{ borderColor: INK, backgroundColor: PARCHMENT, color: TEXT_ON_PARCHMENT }}
    >
      <span className="flex w-full items-center gap-1 text-sm leading-tight font-bold">
        <SeatMark seat={who} size={14} />
        <span className="min-w-0 flex-1 truncate">{t.beasts[fighter.id]}</span>
        <TypeIcon type={beast.type} size={16} />
      </span>
      <span className="flex w-full items-center gap-1.5">
        <span
          className="h-2.5 min-w-0 flex-1 border"
          style={{ borderColor: INK, backgroundColor: WOOD }}
        >
          <span
            className="block h-full motion-safe:transition-[width] motion-safe:duration-500"
            style={{ width: `${share * 100}%`, backgroundColor: color }}
          />
        </span>
        <span className="text-xs leading-none font-bold tabular-nums">
          {life}/{beast.life}
        </span>
      </span>
      {(status || (fighter.charged && life > 0)) && (
        <span className="text-xs leading-tight font-semibold">
          {status ? t.statuses[status] : t.charged}
        </span>
      )}
    </button>
  );
}

/** The five types in one line, always in view. */
function Ring({ t, onOpen }: { t: SeaTexts; onOpen: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${t.ringTitle} ${t.ringSay}`}
      onClick={onOpen}
      className="flex h-9 w-full touch-manipulation items-center justify-center gap-0.5 text-white focus-visible:outline-3 focus-visible:outline-white min-[380px]:gap-1"
    >
      {[...BEAST_TYPES, BEAST_TYPES[0]].map((type, i) => (
        <span key={i} className="flex items-center gap-0.5 min-[380px]:gap-1">
          {i > 0 && <Arrow size={9} />}
          <TypeIcon type={type} size={16} />
          {i < 5 && (
            <span className="text-[0.8125rem] font-semibold duel-wide:sr-only lg:duel-wide:not-sr-only">
              {t.types[type]}
            </span>
          )}
        </span>
      ))}
    </button>
  );
}

function Message({
  view,
  step,
  names,
  picked,
  choosing,
  t,
  onNext,
  onSend,
  onRead,
}: {
  view: SeaView;
  step: Step | null;
  names: readonly [string, string];
  picked: Choice | null;
  choosing: boolean;
  t: SeaTexts;
  onNext: () => void;
  onSend: (choice: Choice) => void;
  onRead: () => void;
}) {
  const choiceName = (choice: Choice) =>
    choice.type === 'attack'
      ? t.attacks[BEASTS[ownFront(view).id].attacks[choice.slot]!.id]!
      : t.beasts[view.own![choice.to]!.id];

  let title: string;
  let detail: string | null = null;
  if (step) title = stepText(step, t);
  else if (picked) {
    title = choiceName(picked);
    if (picked.type === 'attack') {
      detail = describe(view, picked.slot, t);
    } else {
      const fighter = view.own![picked.to]!;
      const beast = BEASTS[fighter.id];
      detail = `${t.types[beast.type]}, ${t.life} ${fighter.life}/${beast.life}, ${t.speed} ${beast.speed}`;
    }
  } else if (choosing) {
    title = view.mustReplace ? t.askReplace : t.ask(t.beasts[ownFront(view).id]);
  } else if (view.chosen) {
    title =
      view.chosen.type === 'attack'
        ? t.chosenAttack(choiceName(view.chosen))
        : t.chosenSwitch(choiceName(view.chosen));
    detail = t.waiting;
  } else {
    const last = view.news?.steps.at(-1);
    title = last ? stepText(last, t) : t.nothingYet;
  }

  return (
    <div
      className="flex min-h-16 items-center gap-2 border-2 py-1 pr-1.5 pl-2.5"
      style={{ borderColor: INK, backgroundColor: PARCHMENT, color: TEXT_ON_PARCHMENT }}
      onClick={step ? onNext : undefined}
    >
      <div role="log" className="flex min-w-0 flex-1 items-start gap-2">
        {step && <SeatMark seat={step.seat} size={18} className="mt-0.5" />}
        <p className="min-w-0 leading-tight">
          {step && <span className="sr-only">{names[step.seat]}: </span>}
          <span className="block text-base font-bold">{title}</span>
          {detail && <span className="block text-sm font-medium">{detail}</span>}
        </p>
      </div>
      {picked && (
        <ActionButton className="min-h-12 shrink-0 px-5 text-lg" onClick={() => onSend(picked)}>
          {picked.type === 'attack' ? t.go : t.send}
        </ActionButton>
      )}
      {!step && !picked && (view.news?.steps.length ?? 0) > 0 && (
        <button
          type="button"
          onClick={onRead}
          className="min-h-11 shrink-0 px-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-current"
        >
          {t.readRound}
        </button>
      )}
    </div>
  );
}

function ownFront(view: SeaView): Fighter {
  return view.own![view.front[view.ownSeat]]!;
}

function describe(view: SeaView, slot: number, t: SeaTexts): string {
  const me = ownFront(view);
  const foe = view.enemy[view.front[otherSeat(view.ownSeat)]]!;
  const attack = BEASTS[me.id].attacks[slot]!;
  const words: string[] = [];
  if (attack.power > 0) {
    const effect = effectOf(attack.type, BEASTS[foe.id].type);
    words.push(t.damage(damageOf(attack, me, foe)) + (effect ? ` (${t[effect]})` : ''));
  }
  words.push(...extras(attack, t));
  if (me.uses[slot]! > 0) words.push(t.usesLeft(me.uses[slot]!));
  return words.join(', ');
}

function Choices({
  view,
  seat,
  picked,
  t,
  onChoose,
}: {
  view: SeaView;
  seat: Seat;
  picked: Choice | null;
  t: SeaTexts;
  onChoose: (choice: Choice) => void;
}) {
  const me = view.own![view.front[seat]]!;
  const foe = view.enemy[view.front[otherSeat(seat)]]!;
  const bench = view
    .own!.map((fighter, to) => ({ fighter, to }))
    .filter(({ to }) => to !== view.front[seat]);
  return (
    <div className="flex flex-col gap-1.5">
      {!view.mustReplace && (
        <div className="grid grid-cols-2 gap-1.5">
          {BEASTS[me.id].attacks.map((attack, slot) => {
            const left = me.uses[slot]!;
            const on = picked?.type === 'attack' && picked.slot === slot;
            const effect = attack.power > 0 ? effectOf(attack.type, BEASTS[foe.id].type) : null;
            const damage = damageOf(attack, me, foe);
            const line =
              left === 0
                ? t.usedUp
                : attack.power > 0
                  ? [
                      String(damage),
                      ...(effect ? [t[effect]] : []),
                      ...(attack.first ? [t.first] : []),
                      ...(attack.status ? [t.puts[attack.status]] : []),
                    ].join(', ')
                  : attack.guard
                    ? t.guards
                    : attack.charge
                      ? t.charges
                      : t.heals(attack.heal ?? 0);
            return (
              <button
                key={attack.id}
                type="button"
                aria-pressed={on}
                aria-disabled={left === 0}
                aria-label={`${t.attacks[attack.id]}, ${t.types[attack.type]}, ${left === 0 ? t.usedUp : describe(view, slot, t)}`}
                onClick={() => left !== 0 && onChoose({ type: 'attack', slot })}
                className="flex min-h-14 min-w-0 touch-manipulation flex-col justify-center gap-0.5 border-3 px-2 py-1 text-left text-white focus-visible:outline-3 focus-visible:outline-white aria-disabled:opacity-45 min-[700px]:min-h-14 [@media(min-height:760px)]:min-h-17"
                style={{
                  backgroundColor: TYPE_COLORS[attack.type],
                  borderColor: on ? LANTERN : INK,
                }}
              >
                <span className="flex w-full items-center gap-1.5 text-[0.9375rem] leading-tight font-bold">
                  <TypeIcon type={attack.type} size={18} />
                  <span className="min-w-0 flex-1 hyphens-auto wrap-break-word">
                    {t.attacks[attack.id]}
                  </span>
                  {left > 0 && <span className="shrink-0 text-xs font-semibold">{left}x</span>}
                </span>
                <span className="line-clamp-2 text-[0.8125rem] leading-tight font-medium">
                  {line}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t.bench}>
        {bench.map(({ fighter, to }) => {
          const beast = BEASTS[fighter.id];
          const out = fighter.life === 0;
          const on = picked?.type === 'switch' && picked.to === to;
          return (
            <button
              key={to}
              type="button"
              aria-pressed={on}
              aria-disabled={out}
              aria-label={`${t.bench}: ${t.beasts[fighter.id]}, ${out ? t.fainted : `${t.life} ${fighter.life}/${beast.life}`}`}
              onClick={() => !out && onChoose({ type: 'switch', to })}
              className="flex min-h-12 min-w-0 touch-manipulation items-center gap-1.5 border-3 px-1.5 text-left focus-visible:outline-3 focus-visible:outline-white aria-disabled:opacity-45"
              style={{
                backgroundColor: WOOD,
                borderColor: on ? LANTERN : INK,
                color: '#ffffff',
              }}
            >
              <BeastPicture id={fighter.id} className="h-9 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-sm leading-tight font-bold">
                  {t.beasts[fighter.id]}
                </span>
                <span className="block text-xs leading-tight font-medium tabular-nums">
                  {out ? t.fainted : `${fighter.life}/${beast.life}`}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

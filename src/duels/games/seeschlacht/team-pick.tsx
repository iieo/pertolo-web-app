'use client';

import { useState } from 'react';

import { shuffled } from '../../kit/random';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import type { Locale } from '../../types';
import { BeastPicture, TypeIcon } from './art';
import { BEAST_IDS, BEASTS, beatenBy, beats, type BeastId } from './beasts';
import { INK, LANTERN, PARCHMENT, TEXT_ON_PARCHMENT, WOOD } from './colors';
import { TEAM_SIZE } from './engine';
import { AttackList } from './guide';
import { seaTexts } from './i18n';

const COLS = 5;

/** Choose three of fifteen, with everything there is to know about the animal tapped last. */
export function TeamPick({
  locale,
  disabled,
  onDone,
}: {
  locale: Locale;
  disabled: boolean;
  onDone: (team: BeastId[]) => void;
}) {
  const t = seaTexts[locale];
  const [team, setTeam] = useState<BeastId[]>([]);
  const [shown, setShown] = useState<BeastId>(BEAST_IDS[0]);
  const { cellProps } = useGridNav(3, COLS);
  const beast = BEASTS[shown];
  const inTeam = team.includes(shown);

  const toggle = () => {
    playSound('place');
    setTeam(inTeam ? team.filter((id) => id !== shown) : [...team, shown]);
  };

  const grid = (
    <div role="group" aria-label={t.pickTitle} className="grid shrink-0 grid-cols-5 gap-1">
      {BEAST_IDS.map((id, i) => {
        const place = team.indexOf(id);
        const taken = place >= 0;
        return (
          <button
            key={id}
            type="button"
            {...cellProps(Math.floor(i / COLS), i % COLS)}
            aria-label={`${t.beasts[id]}, ${t.types[BEASTS[id].type]}${taken ? `, ${t.yourTeam}` : ''}`}
            aria-pressed={id === shown}
            onClick={() => setShown(id)}
            className="relative flex aspect-5/4 touch-manipulation items-center justify-center border-2 focus-visible:outline-3 focus-visible:outline-white duel-wide:aspect-square [@media(min-height:760px)]:aspect-square"
            style={{
              borderColor: id === shown ? LANTERN : INK,
              backgroundColor: taken ? PARCHMENT : '#1f3f5c',
            }}
          >
            <BeastPicture id={id} className="w-[92%]" />
            <TypeIcon type={BEASTS[id].type} size={16} className="absolute top-0 left-0" />
            {taken && (
              <span
                className="absolute right-0 bottom-0 px-1 text-xs font-bold"
                style={{ backgroundColor: INK, color: '#ffffff' }}
              >
                {place + 1}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const details = (
    <section
      aria-live="polite"
      className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto border-2 p-2.5"
      style={{ borderColor: INK, backgroundColor: PARCHMENT, color: TEXT_ON_PARCHMENT }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-tight font-bold">{t.beasts[shown]}</h2>
          <p className="text-sm leading-snug font-medium">
            {t.types[beast.type]}, {t.life} {beast.life}, {t.speed} {beast.speed}
          </p>
        </div>
        <ActionButton
          className="min-h-11 shrink-0 px-3"
          disabled={disabled || (!inTeam && team.length === TEAM_SIZE)}
          onClick={toggle}
        >
          {inTeam ? t.remove : team.length === TEAM_SIZE ? t.full : t.add}
        </ActionButton>
      </div>
      <AttackList id={shown} t={t} />
      <p className="text-sm leading-snug">
        {t.matchup(t.types[beats(beast.type)], t.types[beatenBy(beast.type)])}
      </p>
    </section>
  );

  const slots = (
    <ol aria-label={t.yourTeam} className="grid shrink-0 grid-cols-3 gap-2">
      {Array.from({ length: TEAM_SIZE }, (_, i) => {
        const id = team[i];
        return (
          <li key={i}>
            <button
              type="button"
              disabled={!id}
              onClick={() => id && setShown(id)}
              aria-label={`${t.slot(i)}: ${id ? t.beasts[id] : t.slotFree}`}
              className="flex h-16 w-full flex-col items-center justify-end overflow-hidden border-2 text-xs leading-tight font-semibold focus-visible:outline-3 focus-visible:outline-white"
              style={{
                borderColor: INK,
                backgroundColor: id ? PARCHMENT : WOOD,
                color: id ? TEXT_ON_PARCHMENT : '#ffffff',
              }}
            >
              {id ? (
                <BeastPicture id={id} className="h-11" />
              ) : (
                <span className="flex-1 pt-3">{t.slotFree}</span>
              )}
              <span className="pb-0.5">{t.slot(i)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  const buttons = (
    <div className="grid shrink-0 grid-cols-2 gap-2">
      <ActionButton
        variant="plain"
        disabled={disabled}
        onClick={() => {
          const next = shuffled(Math.random, BEAST_IDS).slice(0, TEAM_SIZE);
          setTeam(next);
          setShown(next[0]!);
        }}
      >
        {t.shuffle}
      </ActionButton>
      <ActionButton
        disabled={disabled || team.length < TEAM_SIZE}
        onClick={() => {
          playSound('good');
          onDone(team);
        }}
      >
        {t.done}
      </ActionButton>
    </div>
  );

  return (
    <div className="mx-auto grid h-full w-full max-w-2xl grid-rows-[auto_minmax(0,1fr)_auto_auto] gap-2 duel-wide:my-auto duel-wide:max-h-[32rem] duel-wide:max-w-4xl duel-wide:grid-cols-2 duel-wide:grid-rows-[auto_minmax(0,1fr)_auto] duel-wide:gap-x-4">
      {grid}
      <div className="flex min-h-0 duel-wide:col-start-2 duel-wide:row-span-2 duel-wide:row-start-1">
        {details}
      </div>
      <div className="duel-wide:col-start-1 duel-wide:row-start-2">{slots}</div>
      <div className="duel-wide:col-start-2 duel-wide:row-start-3">{buttons}</div>
    </div>
  );
}

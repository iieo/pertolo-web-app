'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { Die } from '../../kit/dice';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { SEATS } from '../../types';
import styles from './board.module.css';
import { COLORS } from './colors';
import {
  BONUS,
  BONUS_FROM,
  bringsExtra,
  DICE_COUNT,
  EXTRA_POINTS,
  isFiveKind,
  type KniffelMove,
  type KniffelState,
  MAX_ROLLS,
  offers,
  upperSum,
} from './engine';
import { boardTexts } from './i18n';
import { FieldIcon } from './icons';

const UPPER = [0, 1, 2, 3, 4, 5];
const LOWER = [6, 7, 8, 9, 10, 11, 12];

export default function Board({
  view,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<KniffelState, KniffelMove>) {
  const t = boardTexts[locale];
  // Belongs to one roll. Any other roll starts with what was kept and without a chosen field.
  const [choice, setChoice] = useState({ throws: -1, held: view.kept, field: -1 });
  const current = choice.throws === view.throws && view.rolls > 0;
  const held = current ? choice.held : view.kept;
  const canPick = isActive && view.rolls > 0;
  const field = current && canPick ? choice.field : -1;
  const values = offers(view);
  const chosen = field >= 0 ? values[field] : null;
  const rollsLeft = MAX_ROLLS - view.rolls;
  const { cellProps } = useGridNav(LOWER.length, 2);

  const toggle = (die: number) =>
    setChoice({
      throws: view.throws,
      held: held.map((on, i) => (i === die ? !on : on)),
      field: -1,
    });

  const pickField = (next: number) => {
    if (!canPick || values[next] === null) return;
    playSound('flip');
    setChoice({ throws: view.throws, held, field: next === field ? -1 : next });
  };

  const roll = () => {
    playSound('roll');
    onMove({ type: 'roll', keep: held });
  };

  const enter = () => {
    if (chosen === null) return;
    playSound(chosen ? 'good' : 'bad');
    onMove({ type: 'score', field });
  };

  const hint =
    field >= 0
      ? t.fields[field]!.hint
      : view.rolls === 0
        ? t.startHint
        : bringsExtra(view)
          ? t.extraHint
          : rollsLeft > 0
            ? t.keepHint
            : t.fieldHint;

  const row = (index: number, line: number, column: number) => {
    const text = t.fields[index]!;
    const offer = values[index] ?? null;
    const selected = index === field;
    return (
      <button
        key={index}
        type="button"
        {...cellProps(line, column)}
        aria-label={[
          text.name,
          ...(offer !== null ? [t.possible(offer)] : []),
          text.hint,
          ...SEATS.map((seat) => `${names[seat]}: ${view.sheets[seat][index] ?? t.free}`),
        ].join(', ')}
        aria-pressed={selected}
        aria-disabled={!canPick || offer === null}
        onClick={() => pickField(index)}
        className={cn(
          styles.row,
          'touch-manipulation focus-visible:z-10 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#221A2C]',
        )}
        style={{ backgroundColor: selected ? COLORS.lantern : undefined }}
      >
        <span className={styles.label}>
          <FieldIcon field={index} />
          <span className={styles.name}>{text.name}</span>
        </span>
        {SEATS.map((seat) => {
          const points = view.sheets[seat][index];
          const open = seat === view.turn ? offer : null;
          const fresh = view.rolls === 0 && view.last?.seat === seat && view.last.field === index;
          return (
            <span key={seat} className={styles.cell}>
              {points !== null ? (
                <span className={cn(styles.entry, fresh && styles.fresh)}>{points}</span>
              ) : (
                open !== null && (
                  <span className={cn(styles.offer, open === 0 && styles.zero)}>{open}</span>
                )
              )}
            </span>
          );
        })}
      </button>
    );
  };

  const head = (
    <div className={cn(styles.row, styles.head)} aria-hidden>
      <span />
      {SEATS.map((seat) => (
        <span key={seat} className={styles.cell}>
          <SeatMark seat={seat} size={16} fill={SEAT_DARK[seat]} />
        </span>
      ))}
    </div>
  );

  const showExtras = view.extras.some((count) => count > 0);
  const over = view.sheets.every((sheet) => sheet.every((points) => points !== null));

  return (
    <BoardLayout
      controls={
        !over && (
          <div className="flex w-full max-w-lg flex-col gap-2 duel-wide:w-44 lg:duel-wide:w-72">
            <p className="flex min-h-5 items-center justify-center text-center text-sm leading-tight font-medium duel-wide:min-h-10">
              {isActive ? hint : ''}
            </p>
            <div
              role="group"
              aria-label={t.dice}
              className="flex justify-center gap-[2.5vw] pt-1 duel-wide:flex-wrap duel-wide:gap-2.5 lg:duel-wide:gap-2"
            >
              {Array.from({ length: DICE_COUNT }, (_, i) => {
                const value = view.dice[i];
                if (value === undefined) {
                  return (
                    <span
                      key={i}
                      aria-hidden
                      className={styles.slot}
                      style={{ width: 50, height: 50 }}
                    />
                  );
                }
                const free = isActive && rollsLeft > 0;
                return (
                  <Die
                    key={i}
                    value={value}
                    size={50}
                    held={held[i]}
                    rollKey={view.thrownIn[i]}
                    onClick={free ? () => toggle(i) : undefined}
                    locale={locale}
                    className={isFiveKind(view.dice) ? styles.joy : undefined}
                  />
                );
              })}
            </div>
            {/* Keeps its height on the waiting phone, so the sheet does not jump. */}
            <div className="flex min-h-13 gap-2 pt-1 duel-wide:min-h-27 duel-wide:flex-col">
              {(isActive || mode === 'local') && (
                <>
                  {rollsLeft > 0 && (
                    <ActionButton
                      variant={field >= 0 ? 'plain' : 'primary'}
                      className="flex-1 px-2"
                      disabled={!isActive || (view.rolls > 0 && held.every(Boolean))}
                      onClick={roll}
                    >
                      {view.rolls === 0 ? t.roll : t.rollAgain(rollsLeft)}
                    </ActionButton>
                  )}
                  {view.rolls > 0 && (
                    <ActionButton
                      variant={field >= 0 || rollsLeft === 0 ? 'primary' : 'plain'}
                      className="flex-1 px-2"
                      disabled={!isActive || chosen === null}
                      onClick={enter}
                    >
                      {typeof chosen === 'number' ? t.enter(chosen) : t.pickField}
                    </ActionButton>
                  )}
                </>
              )}
            </div>
          </div>
        )
      }
    >
      <div role="group" aria-label={t.sheet} className={styles.sheet}>
        <div className={styles.half}>
          {head}
          {UPPER.map((index, line) => row(index, line, 0))}
          <div className={cn(styles.row, styles.sum)}>
            <span className={styles.label}>{t.bonus}</span>
            {SEATS.map((seat) => {
              const sum = upperSum(view.sheets[seat]);
              const reached = sum >= BONUS_FROM;
              return (
                <span key={seat} className={styles.cell}>
                  <span className="sr-only">{t.bonusLabel(names[seat], sum, reached)}</span>
                  <span aria-hidden className={reached ? styles.entry : styles.progress}>
                    {reached ? `+${BONUS}` : sum}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
        <div className={styles.half}>
          {showExtras ? (
            <div className={cn(styles.row, styles.sum)}>
              <span className={styles.label}>{t.extras}</span>
              {SEATS.map((seat) => {
                const points = view.extras[seat] * EXTRA_POINTS;
                return (
                  <span key={seat} className={styles.cell}>
                    <span className="sr-only">{t.extrasLabel(names[seat], points)}</span>
                    <span aria-hidden className={styles.entry}>
                      {points > 0 ? `+${points}` : ''}
                    </span>
                  </span>
                );
              })}
            </div>
          ) : (
            head
          )}
          {LOWER.map((index, line) => row(index, line, 1))}
        </div>
      </div>
    </BoardLayout>
  );
}

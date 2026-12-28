'use client';

import { useEffect, useId, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { type DraftPlace, dropDraft, readDraft, saveDraft } from '../../kit/draft';
import { drawIdeas } from '../../kit/seen';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat } from '../../types';
import { OUTLINE } from '../../kit/paper/colors';
import {
  Centered,
  Paper,
  PaperButton,
  riseClass,
  stampClass,
  toneClass,
  Verdict,
  WoodSign,
} from '../../kit/paper/paper';
import { useReview } from '../../kit/use-review';
import { useTapGuard } from '../../kit/use-tap-guard';
import { checkTexts, MAX_LENGTH, type SolvedEntry, type TruthMove, type TruthView } from './engine';
import texts, { boardTexts } from './i18n';
import { IDEAS } from './ideas';

type Props = BoardProps<TruthView, TruthMove>;

const SLUG = 'zwei-wahrheiten';

export default function Board(props: Props) {
  const { view, seat, names, mode, onMove } = props;
  const last = view.solved.length - 1;
  const review = useReview({
    mode,
    solution: last >= 0 ? last : null,
    showing: view.phase === 'reveal',
    busy: view.phase === 'over' || view.phase === 'guess' || view.own !== null,
    onNext: (round) => onMove({ type: 'next', round }),
  });

  const place: DraftPlace = [...names, seat, view.round];
  const writing = view.phase === 'write' && view.own === null;
  const kept = writing ? JSON.stringify(place) : null;
  useEffect(() => {
    dropDraft(SLUG, kept === null ? null : (JSON.parse(kept) as DraftPlace));
  }, [kept]);

  // After the own guess the other person may still be guessing. The result is already here.
  if (view.phase === 'guess') {
    if (view.guessed) {
      return (
        <Centered>
          <Statements {...props} entry={view.guessed} />
        </Centered>
      );
    }
    return <Guess key={view.round} {...props} />;
  }
  if (review.open) {
    return <Solution key={last} {...props} entries={view.solved[last]!} onClose={review.close} />;
  }
  if (view.phase === 'over') return <Overview {...props} />;
  if (view.own) return <Waiting {...props} own={view.own} />;
  return <Write key={view.round} {...props} place={place} />;
}

function Write({
  view,
  isActive,
  pending,
  mode,
  locale,
  place,
  onMove,
}: Props & { place: DraftPlace }) {
  const t = boardTexts[locale];
  const id = useId();
  const [fields, setFields] = useState(() => {
    const draft = readDraft(SLUG, place, MAX_LENGTH);
    return ['', '', ''].map((empty, i) => draft[i] ?? empty);
  });
  const [idea, setIdea] = useState<number | null>(null);
  const error = checkTexts(fields);
  const labels = [t.truth(1), t.truth(2), t.lie];
  const filled = fields.every((text) => text.trim() !== '');

  const send = () => {
    if (error || !isActive) return;
    playSound('good');
    // Online the text stays until the server has it.
    if (mode === 'local') dropDraft(SLUG);
    onMove({
      type: 'write',
      round: view.round,
      truths: [fields[0]!, fields[1]!],
      lie: fields[2]!,
    });
  };

  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={error !== null || !isActive || pending}
          onClick={send}
        >
          {t.done}
        </ActionButton>
      }
    >
      <div className="mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col [justify-content:safe_center] gap-3 overflow-y-auto p-1">
        <div className="flex min-h-12 shrink-0 items-center gap-3">
          <p aria-live="polite" className="min-w-0 flex-1 text-base leading-tight font-semibold">
            {idea === null ? t.round(view.round + 1, view.rounds) : IDEAS[idea]![locale]}
          </p>
          <ActionButton
            variant="plain"
            className="min-h-11 shrink-0 px-3"
            onClick={() => setIdea(drawIdeas('zwei-wahrheiten-ideas', IDEAS.length, 1)[0]!)}
          >
            {idea === null ? t.idea : t.otherIdea}
          </ActionButton>
        </div>
        {fields.map((value, i) => {
          const isLie = i === 2;
          const left = MAX_LENGTH - value.length;
          return (
            <div key={i} className={cn(toneClass(isLie ? 'wrong' : 'right'), 'shrink-0 p-2 pt-1')}>
              <div className="flex items-baseline justify-between gap-2 px-1">
                <label htmlFor={`${id}-${i}`} className="text-base leading-snug font-bold">
                  {labels[i]}
                </label>
                {left <= 30 && (
                  <span className="text-sm font-semibold tabular-nums">{t.left(left)}</span>
                )}
              </div>
              <textarea
                id={`${id}-${i}`}
                value={value}
                rows={2}
                maxLength={MAX_LENGTH}
                placeholder={isLie ? t.lieExample : t.truthExample}
                autoComplete="off"
                enterKeyHint={isLie ? 'done' : 'next'}
                onChange={(e) => {
                  const next = fields.map((old, n) => (n === i ? e.target.value : old));
                  setFields(next);
                  saveDraft(SLUG, place, next);
                }}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  const next = document.getElementById(`${id}-${i + 1}`);
                  if (next) next.focus();
                  else e.currentTarget.blur();
                }}
                className="block field-sizing-content max-h-24 min-h-13 w-full resize-none bg-[#f8edcf] px-2 py-1 text-base leading-snug text-[#2a1d33] placeholder:text-[#6b5560] focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-white"
              />
            </div>
          );
        })}
        <p role="note" className="min-h-6 shrink-0 text-center text-base leading-tight">
          {error === null ? '' : filled ? texts[locale].errors![error] : t.fillAll}
        </p>
      </div>
    </BoardLayout>
  );
}

function Waiting({ seat, names, locale, own }: Props & { own: NonNullable<TruthView['own']> }) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="flex min-h-0 flex-col gap-3 overflow-y-auto">
        <p className="text-lg font-bold">{t.waitTitle}</p>
        <ul className="flex flex-col gap-2">
          {own.texts.map((text, i) => (
            <li key={i} className="text-base leading-snug wrap-anywhere">
              {text}
              {i === own.lie && <strong className="font-bold"> ({t.isLie})</strong>}
            </li>
          ))}
        </ul>
        <p className="text-base font-semibold">{t.waitWrite(names[otherSeat(seat)])}</p>
      </Paper>
    </Centered>
  );
}

function Guess({ view, seat, isActive, names, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const ready = useTapGuard();
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={!isActive || picked === null}
          onClick={() => {
            if (picked === null || !view.texts) return;
            playSound('flip');
            onMove({ type: 'guess', round: view.round, place: picked });
          }}
        >
          {picked === null ? t.pickFirst : t.confirm}
        </ActionButton>
      }
    >
      <Centered className="gap-4">
        <WoodSign className="shrink-0 text-center text-lg leading-snug font-bold wrap-break-word duel-wide:py-2">
          {t.guessTitle(names[otherSeat(seat)])}
        </WoodSign>
        <div className={cn('flex min-h-0 flex-col gap-3 overflow-y-auto p-1', riseClass)}>
          {(view.texts ?? []).map((text, place) => (
            <PaperButton
              key={place}
              aria-pressed={picked === place}
              aria-disabled={!isActive}
              tone={picked === place ? 'wrong' : 'plain'}
              className="flex min-h-16 shrink-0 items-center gap-3 text-lg leading-snug duel-wide:min-h-14"
              onClick={() => {
                if (!isActive || !ready) return;
                playSound('place');
                setPicked(place);
              }}
            >
              <span className="min-w-0 flex-1 wrap-anywhere">{text}</span>
              {picked === place && <Verdict right={false} />}
            </PaperButton>
          ))}
        </div>
      </Centered>
    </BoardLayout>
  );
}

/** Three sentences with what was true, what was a lie and what the other person thought. */
function Statements({ names, locale, entry }: Props & { entry: SolvedEntry }) {
  const t = boardTexts[locale];
  const guesser = otherSeat(entry.author);
  const found = entry.pick === entry.lie;
  useEffect(() => playSound(found ? 'good' : 'bad'), [found]);
  return (
    <>
      <WoodSign aria-live="polite" className="shrink-0 text-center leading-snug duel-wide:py-2">
        <p className="text-xl font-bold wrap-break-word">
          {found ? t.found(names[guesser]) : t.fooled(names[guesser])}
        </p>
        <p className="text-base wrap-break-word">{t.byAuthor(names[entry.author])}</p>
      </WoodSign>
      <ul className="flex min-h-0 flex-col gap-3 overflow-y-auto p-1">
        {entry.texts.map((text, place) => {
          const isLie = place === entry.lie;
          return (
            <li
              key={place}
              className={cn(
                toneClass(isLie ? 'wrong' : 'right'),
                'flex shrink-0 items-center gap-3 px-3 py-2',
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-base leading-snug font-semibold wrap-anywhere">{text}</p>
                <p className="text-base leading-snug font-bold first-letter:uppercase">
                  {isLie ? t.isLie : t.isTrue}
                </p>
              </div>
              {entry.pick === place && (
                <span
                  className={cn('flex size-9 shrink-0 items-center justify-center', stampClass)}
                  style={{ backgroundColor: OUTLINE }}
                >
                  <span className="sr-only">{t.pickedBy(names[guesser])}</span>
                  <SeatMark seat={guesser} size={22} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function Solution(props: Props & { entries: [SolvedEntry, SolvedEntry]; onClose: () => void }) {
  const { view, seat, locale, pending, entries, onClose } = props;
  const t = boardTexts[locale];
  const [second, setSecond] = useState(false);
  // First what this person just guessed, then what the other one thought.
  const entry = entries[second ? seat : otherSeat(seat)]!;
  const isLast = view.solved.length >= view.rounds;
  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={pending}
          onClick={() => (second ? onClose() : setSecond(true))}
        >
          {!second ? t.next : isLast ? t.finish : t.nextRound}
        </ActionButton>
      }
    >
      <Centered>
        <Statements key={entry.author} {...props} entry={entry} />
      </Centered>
    </BoardLayout>
  );
}

function Overview({ view, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="min-h-0 overflow-y-auto" tabIndex={0} role="region" aria-label={t.overview}>
        <ul className="flex flex-col gap-3">
          {view.solved.flat().map((entry, i) => {
            const guesser = otherSeat(entry.author);
            return (
              <li key={i} className="flex items-start gap-2 text-base leading-snug">
                <SeatMark
                  seat={entry.author}
                  size={16}
                  fill={SEAT_DARK[entry.author]}
                  className="mt-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold wrap-break-word">{t.lieOf(names[entry.author])}</p>
                  <p className="wrap-anywhere">{entry.texts[entry.lie]}</p>
                  <p className="font-semibold wrap-break-word">
                    {entry.pick === entry.lie ? t.found(names[guesser]) : t.fooled(names[guesser])}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Paper>
    </Centered>
  );
}

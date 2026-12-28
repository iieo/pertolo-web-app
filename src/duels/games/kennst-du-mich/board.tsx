'use client';

import { useEffect, useId, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { type DraftPlace, dropDraft, readDraft, saveDraft } from '../../kit/draft';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton, textFieldClass } from '../../kit/ui';
import { type Locale, otherSeat } from '../../types';
import {
  Centered,
  Paper,
  PaperButton,
  riseClass,
  toneClass,
  Verdict,
  WoodSign,
} from '../../kit/paper/paper';
import { addSeen, avoidList } from '../../kit/seen';
import { useReview } from '../../kit/use-review';
import { useTapGuard } from '../../kit/use-tap-guard';
import {
  type Answer,
  type FriendMove,
  type FriendView,
  MAX_TEXT,
  PER_ROUND,
  type Solved,
} from './engine';
import { boardTexts } from './i18n';
import { QUESTIONS } from './questions';

type Props = BoardProps<FriendView, FriendMove>;

const SLUG = 'kennst-du-mich';
const SEEN = SLUG;

function answerText(question: number, answer: Answer, locale: Locale): string {
  if (typeof answer === 'string') return answer;
  return QUESTIONS[question]?.answers?.[locale][answer] ?? '';
}

export default function Board(props: Props) {
  const { view, seat, names, mode, onMove } = props;
  const last = view.solved.length - 1;
  const review = useReview({
    mode,
    solution: last >= 0 ? last : null,
    showing: view.phase === 'reveal',
    busy: view.phase === 'over' || view.task !== 'answer' || view.index > 0,
    onNext: (round) => onMove({ type: 'next', round, avoid: avoidList(SEEN) }),
  });

  const place: DraftPlace = [
    ...names,
    seat,
    view.round,
    view.task,
    view.index,
    view.question ?? '',
  ];
  const kept = view.question !== null && !view.judging ? JSON.stringify(place) : null;
  useEffect(() => {
    dropDraft(SLUG, kept === null ? null : (JSON.parse(kept) as DraftPlace));
  }, [kept]);

  if (review.open) {
    return <Solution key={last} {...props} solved={view.solved[last]!} onClose={review.close} />;
  }
  if (view.phase === 'over') return <Overview {...props} />;
  const key = `${view.round} ${view.task} ${view.index} ${view.question}`;
  if (view.judging) return <Judge key={key} {...props} judging={view.judging} />;
  if (view.question === null) return <Waiting {...props} />;
  return <Ask key={key} {...props} question={view.question} place={place} />;
}

/** One question: about oneself, or a guess about the other person. */
function Ask(props: Props & { question: number; place: DraftPlace }) {
  const { view, seat, isActive, pending, names, mode, locale, question, place, onMove } = props;
  const t = boardTexts[locale];
  const id = useId();
  const ready = useTapGuard();
  const [picked, setPicked] = useState<number | null>(null);
  const [text, setText] = useState(() => readDraft(SLUG, place, MAX_TEXT)[0] ?? '');
  const guessing = view.task === 'guess';
  const about = guessing ? otherSeat(seat) : seat;
  const { text: words, answers } = QUESTIONS[question]!;
  const value: Answer | null = answers ? picked : text.trim() || null;
  const blocked = !isActive || pending;

  const send = () => {
    if (value === null || blocked) return;
    playSound('place');
    // Online the text stays until the server has it.
    if (mode === 'local') dropDraft(SLUG);
    if (!guessing) addSeen(SEEN, [question]);
    onMove({
      type: guessing ? 'guess' : 'answer',
      round: view.round,
      index: view.index,
      value,
    });
  };

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-2xl gap-2 duel-wide:w-44 duel-wide:flex-col">
          {!guessing && view.index > 0 && (
            <ActionButton
              variant="plain"
              className="shrink-0 px-4"
              disabled={blocked}
              onClick={() => onMove({ type: 'back', round: view.round })}
            >
              {t.back}
            </ActionButton>
          )}
          <ActionButton
            className="min-w-0 flex-1 duel-wide:flex-none"
            disabled={value === null || blocked}
            onClick={send}
          >
            {answers && picked === null ? t.pickFirst : guessing ? t.thatIsIt : t.done}
          </ActionButton>
        </div>
      }
    >
      <Centered>
        <div className="flex min-h-11 shrink-0 items-center gap-2">
          <SeatMark seat={about} size={20} />
          <p className="min-w-0 flex-1 text-base leading-tight font-bold wrap-break-word">
            {guessing
              ? t.askedTo(names[about], view.index + 1, PER_ROUND)
              : t.aboutYou(view.index + 1, PER_ROUND)}
          </p>
          {!guessing && (
            <button
              type="button"
              disabled={blocked}
              className="min-h-11 shrink-0 text-base underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-white"
              onClick={() => {
                playSound('flip');
                addSeen(SEEN, [question]);
                onMove({
                  type: 'swap',
                  round: view.round,
                  index: view.index,
                  avoid: avoidList(SEEN),
                });
              }}
            >
              {t.swap}
            </button>
          )}
        </div>
        <WoodSign className="max-h-44 min-h-0 shrink-0 overflow-y-auto text-center leading-snug text-balance hyphens-auto duel-wide:py-2">
          <p className="text-xl font-bold">{words[locale]}</p>
          {guessing && (
            <p className="mt-1 text-base wrap-break-word">{t.guessTitle(names[about])}</p>
          )}
        </WoodSign>
        {answers ? (
          <div className={cn('flex min-h-0 flex-col gap-2 overflow-y-auto p-1', riseClass)}>
            {answers[locale].map((answer, i) => (
              <PaperButton
                key={i}
                aria-pressed={picked === i}
                tone={picked === i ? 'right' : 'plain'}
                className="flex min-h-13 shrink-0 items-center justify-between gap-3 text-lg duel-wide:min-h-11 duel-wide:py-1"
                onClick={() => {
                  if (!ready) return;
                  playSound('place');
                  setPicked(i);
                }}
              >
                <span className="min-w-0 wrap-break-word">{answer}</span>
                {picked === i && <Verdict right />}
              </PaperButton>
            ))}
          </div>
        ) : (
          <div className="flex shrink-0 flex-col gap-1">
            <label htmlFor={id} className="text-base font-bold">
              {guessing ? t.yourGuess : t.yourAnswer}
            </label>
            <input
              id={id}
              value={text}
              maxLength={MAX_TEXT}
              autoComplete="off"
              enterKeyHint="done"
              className={cn(textFieldClass, 'w-full')}
              onChange={(event) => {
                setText(event.target.value);
                saveDraft(SLUG, place, [event.target.value]);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) send();
              }}
            />
          </div>
        )}
      </Centered>
    </BoardLayout>
  );
}

function Judge(props: Props & { judging: NonNullable<FriendView['judging']> }) {
  const { view, seat, isActive, pending, names, locale, judging, onMove } = props;
  const t = boardTexts[locale];
  const ready = useTapGuard();
  const decide = (right: boolean) => {
    if (!ready) return;
    playSound(right ? 'good' : 'bad');
    onMove({ type: 'judge', round: view.round, index: view.index, right });
  };
  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-2xl gap-2 duel-wide:w-44 duel-wide:flex-col">
          {[false, true].map((right) => (
            <ActionButton
              key={String(right)}
              variant="plain"
              className="min-w-0 flex-1 px-2 duel-wide:flex-none"
              disabled={!isActive || pending}
              onClick={() => decide(right)}
            >
              {right ? t.counts : t.countsNot}
            </ActionButton>
          ))}
        </div>
      }
    >
      <Centered>
        <WoodSign className="shrink-0 text-center text-xl leading-snug font-bold text-balance duel-wide:py-2">
          {view.question !== null && QUESTIONS[view.question]?.text[locale]}
        </WoodSign>
        <Paper className="flex min-h-0 flex-col gap-3 overflow-y-auto text-lg leading-snug">
          <div>
            <p className="text-base">{t.you}</p>
            <p className="font-bold wrap-anywhere">{judging.answer}</p>
          </div>
          <div>
            <p className="text-base wrap-break-word">{t.guessOf(names[otherSeat(seat)])}</p>
            <p className="font-bold wrap-anywhere">{judging.guess}</p>
          </div>
        </Paper>
        <p className="shrink-0 text-center text-lg font-bold">{t.doesItCount}</p>
      </Centered>
    </BoardLayout>
  );
}

function Waiting({ view, seat, names, locale }: Props) {
  const t = boardTexts[locale];
  const name = names[otherSeat(seat)];
  return (
    <Centered>
      <Paper className="text-center text-lg leading-snug font-semibold text-balance">
        {view.otherTask === 'answer'
          ? t.waitAnswer(name)
          : view.otherTask === 'judge'
            ? t.waitJudge(name)
            : t.waitGuess(name)}
      </Paper>
    </Centered>
  );
}

function Solution(props: Props & { solved: Solved[]; onClose: () => void }) {
  const { view, seat, names, locale, pending, solved, onClose } = props;
  const t = boardTexts[locale];
  const [second, setSecond] = useState(false);
  const about = second ? otherSeat(seat) : seat;
  const guesser = otherSeat(about);
  const list = solved.filter((item) => item.about === about);
  const hits = list.filter((item) => item.right).length;
  useEffect(() => playSound(hits * 2 > PER_ROUND ? 'good' : 'flip'), [about, hits]);
  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={pending}
          onClick={() => (second ? onClose() : setSecond(true))}
        >
          {!second ? t.next : view.solved.length >= view.rounds ? t.finish : t.nextRound}
        </ActionButton>
      }
    >
      <Centered>
        <WoodSign
          aria-live="polite"
          className="shrink-0 py-2 text-center leading-snug wrap-break-word"
        >
          <p className="text-xl font-bold">{t.knew(names[guesser], hits, PER_ROUND)}</p>
          <p className="text-base">{t.aboutTitle(names[about])}</p>
        </WoodSign>
        <ul
          key={about}
          className={cn('flex min-h-0 flex-col gap-2 overflow-y-auto p-1', riseClass)}
        >
          {list.map((item) => (
            <li
              key={item.question}
              className={cn(
                toneClass(item.right ? 'right' : 'wrong'),
                'shrink-0 px-3 pt-2 pb-3 text-base leading-snug',
              )}
            >
              <Facts names={names} locale={locale} item={item} />
            </li>
          ))}
        </ul>
      </Centered>
    </BoardLayout>
  );
}

/** Question, answer and guess of one item. */
function Facts({ names, locale, item }: Pick<Props, 'names' | 'locale'> & { item: Solved }) {
  const t = boardTexts[locale];
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <p>{QUESTIONS[item.question]?.text[locale]}</p>
        <p className="wrap-anywhere">
          {names[item.about]}:{' '}
          <strong className="font-bold">{answerText(item.question, item.answer, locale)}</strong>
        </p>
        <p className="wrap-anywhere">
          {t.guessed(names[otherSeat(item.about)])}:{' '}
          <strong className="font-bold">{answerText(item.question, item.guess, locale)}</strong>
        </p>
      </div>
      <span className="sr-only">{item.right ? t.right : t.wrong}</span>
      <Verdict right={item.right} className="mt-1" />
    </div>
  );
}

function Overview({ view, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="min-h-0 overflow-y-auto" tabIndex={0} role="region" aria-label={t.overview}>
        <ul className="flex flex-col gap-4 text-base leading-snug">
          {view.solved.flat().map((item) => (
            <li key={item.question} className="flex items-start gap-2">
              <SeatMark seat={item.about} size={16} fill={SEAT_DARK[item.about]} className="mt-1" />
              <div className="min-w-0 flex-1">
                <Facts names={names} locale={locale} item={item} />
              </div>
            </li>
          ))}
        </ul>
      </Paper>
    </Centered>
  );
}

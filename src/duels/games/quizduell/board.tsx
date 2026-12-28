'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { Countdown } from '../../kit/countdown';
import type { BoardProps } from '../../kit/define';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat, type Seat, SEATS } from '../../types';
import { NO_PICK, PER_ROUND, type QuizMove, type QuizView } from './engine';
import { boardTexts, CATEGORY_NAMES } from './i18n';
import { CategoryIcon } from './icons';
import { questionId, QUESTIONS } from './questions';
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
import { addSeen, avoidList } from '../../kit/seen';
import { useReview } from '../../kit/use-review';
import { useTapGuard } from '../../kit/use-tap-guard';

const SEEN = 'quizduell';

type Props = BoardProps<QuizView, QuizMove>;

export default function Board(props: Props) {
  const { view, mode, onMove } = props;
  const review = useReview({
    mode,
    solution: view.solution?.round ?? null,
    showing: view.phase === 'reveal',
    busy: view.phase === 'over' || (view.phase === 'answer' && view.answered > 0),
    onNext: (round) => onMove({ type: 'next', round }),
  });

  if (review.open) return <Solution key={view.solution?.round} {...props} onClose={review.close} />;
  if (view.phase === 'over') return <Overview {...props} />;
  if (view.phase === 'choose') return <Choose key={view.round} {...props} />;
  if (view.mustBegin) return <Begin {...props} />;
  if (view.question === null) return <Waiting {...props} />;
  return <Question key={`${view.round} ${view.answered}`} {...props} />;
}

function Choose({ view, isActive, names, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const ready = useTapGuard();
  return (
    <Centered>
      <WoodSign className="text-center text-lg leading-snug font-bold">
        {isActive ? t.chooseTitle(view.round + 1, view.rounds) : t.waitChoose(names[view.chooser])}
      </WoodSign>
      <div className={cn('grid gap-3 duel-wide:grid-cols-3', riseClass)}>
        {view.offer.map((category) => (
          <PaperButton
            key={category}
            aria-disabled={!isActive}
            className="flex min-h-20 items-center gap-4 px-4 text-lg font-bold duel-wide:flex-col duel-wide:justify-center duel-wide:py-4 duel-wide:text-center"
            onClick={() => {
              if (!isActive || !ready) return;
              playSound('flip');
              const first = questionId(category, 0);
              const own = (id: number) => id >= first && id < first + QUESTIONS[category].length;
              onMove({ type: 'choose', category, avoid: avoidList(SEEN, own) });
            }}
          >
            <CategoryIcon category={category} className="size-12 shrink-0" />
            {CATEGORY_NAMES[locale][category]}
          </PaperButton>
        ))}
      </div>
    </Centered>
  );
}

function Begin({ view, isActive, locale, onMove }: Props) {
  const t = boardTexts[locale];
  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={!isActive}
          onClick={() => onMove({ type: 'begin' })}
        >
          {t.begin}
        </ActionButton>
      }
    >
      <Centered>
        <Paper className="flex flex-col items-center gap-3 text-center">
          {view.category && <CategoryIcon category={view.category} className="size-20" />}
          <p className="text-xl font-bold">
            {view.category && CATEGORY_NAMES[locale][view.category]}
          </p>
          <p className="text-lg font-semibold">{t.beginTitle(view.seconds)}</p>
          <p className="text-base">{t.beginText}</p>
        </Paper>
      </Centered>
    </BoardLayout>
  );
}

function Waiting({ view, seat, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="flex flex-col items-center gap-3 text-center">
        {view.category && <CategoryIcon category={view.category} className="size-20" />}
        <p className="text-xl font-bold">{t.waitTitle}</p>
        <p className="text-base">{t.waitText(names[otherSeat(seat)])}</p>
      </Paper>
    </Centered>
  );
}

function Question({ view, isActive, locale, onMove, clock }: Props) {
  const t = boardTexts[locale];
  const ready = useTapGuard();
  const { question, category } = view;
  if (!question || !category) return null;
  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col justify-center gap-3">
      <div className="flex min-h-9 shrink-0 items-center gap-3">
        <CategoryIcon category={category} className="size-9" />
        <p className="flex-1 text-base leading-tight font-semibold">
          {t.question(view.answered + 1, PER_ROUND)}
        </p>
        {view.deadline !== null && <Countdown deadline={view.deadline} clock={clock} />}
      </div>
      <WoodSign className="flex min-h-0 max-h-60 flex-1 [align-items:safe_center] justify-center overflow-y-auto lg:max-h-72 text-center text-xl leading-snug font-bold text-balance hyphens-auto md:text-2xl">
        {question.text[locale]}
      </WoodSign>
      <div className={cn('grid shrink-0 gap-2 duel-wide:grid-cols-2', riseClass)}>
        {question.answers[locale].map((answer, place) => (
          <PaperButton
            key={place}
            aria-disabled={!isActive}
            className="flex min-h-14 items-center gap-3 text-lg"
            onClick={() => {
              if (!isActive || !ready) return;
              playSound('place');
              onMove({ type: 'answer', question: view.answered, place });
            }}
          >
            <Letter place={place} />
            <span className="min-w-0 flex-1 wrap-break-word hyphens-auto">{answer}</span>
          </PaperButton>
        ))}
      </div>
    </div>
  );
}

function Letter({ place }: { place: number }) {
  return (
    <span aria-hidden className="w-5 shrink-0 text-center opacity-75">
      {String.fromCharCode(65 + place)}
    </span>
  );
}

function Solution({ view, names, locale, onClose, pending }: Props & { onClose: () => void }) {
  const t = boardTexts[locale];
  const [step, setStep] = useState(0);
  const { solution } = view;
  const question = solution?.questions[step];

  useEffect(() => {
    if (solution) {
      addSeen(
        SEEN,
        solution.questions.map((q) => q.id),
      );
    }
  }, [solution]);

  if (!solution || !question) return null;
  const last = step === solution.questions.length - 1;
  const late = SEATS.filter((seat) => question.picks[seat] === NO_PICK);

  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-3xl duel-wide:w-40"
          disabled={pending}
          onClick={() => {
            if (last) return onClose();
            playSound('flip');
            setStep(step + 1);
          }}
        >
          {!last ? t.next : solution.round + 1 >= view.rounds ? t.finish : t.nextRound}
        </ActionButton>
      }
    >
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col justify-center gap-3">
        <div className="flex min-h-9 shrink-0 items-center gap-3">
          <CategoryIcon category={solution.category} className="size-9" />
          <p className="flex-1 text-base leading-tight font-semibold">
            {t.question(step + 1, PER_ROUND)}
          </p>
        </div>
        <WoodSign
          aria-live="polite"
          className="flex min-h-0 max-h-60 flex-1 [align-items:safe_center] justify-center overflow-y-auto lg:max-h-72 text-center text-lg leading-snug font-bold text-balance hyphens-auto md:text-2xl"
        >
          {question.text[locale]}
        </WoodSign>
        <ul key={step} className="grid shrink-0 gap-2 duel-wide:grid-cols-2">
          {question.answers[locale].map((answer, place) => {
            const right = place === question.right;
            const by = SEATS.filter((seat) => question.picks[seat] === place);
            return (
              <li
                key={place}
                className={cn(
                  toneClass(right ? 'right' : by.length > 0 ? 'wrong' : 'quiet'),
                  'flex min-h-12 items-center gap-3 px-3 py-2 text-base leading-tight font-semibold',
                )}
              >
                {right || by.length > 0 ? <Verdict right={right} /> : <Letter place={place} />}
                <span className="min-w-0 flex-1 wrap-break-word hyphens-auto">{answer}</span>
                <span className="sr-only">{right ? t.right : t.wrong}</span>
                {by.length > 0 && (
                  <span className={cn('flex shrink-0 gap-1', stampClass)}>
                    <span className="sr-only">
                      {t.pickedBy(by.map((seat) => names[seat]).join(', '))}
                    </span>
                    {by.map((seat) => (
                      <PickMark key={seat} seat={seat} />
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {late.length > 0 && (
          <p className="shrink-0 text-center text-base">
            {late.map((seat) => t.timeUp(names[seat])).join('. ')}
          </p>
        )}
      </div>
    </BoardLayout>
  );
}

/** Seat shape on a dark ground, so it stands out on green and red. */
function PickMark({ seat }: { seat: Seat }) {
  return (
    <span className="flex size-8 items-center justify-center" style={{ backgroundColor: OUTLINE }}>
      <SeatMark seat={seat} size={20} />
    </span>
  );
}

function Overview({ view, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-xl flex-col justify-center">
      <Paper className="min-h-0 overflow-y-auto" tabIndex={0} role="region" aria-label={t.overview}>
        <ul className="flex flex-col gap-3">
          {view.history.map((round, i) => (
            <li key={i} className="flex items-center gap-2">
              <CategoryIcon category={round.category} className="size-8 shrink-0" />
              <span className="min-w-0 flex-1 text-base leading-tight font-semibold hyphens-auto">
                {CATEGORY_NAMES[locale][round.category]}
              </span>
              {SEATS.map((seat) => (
                <span key={seat} className="flex shrink-0 items-center gap-1">
                  <span className="sr-only">
                    {t.ofThree(names[seat], round.right[seat].filter(Boolean).length)}
                  </span>
                  <SeatMark seat={seat} size={14} fill={SEAT_DARK[seat]} />
                  {round.right[seat].map((right, n) => (
                    <Verdict
                      key={n}
                      right={right}
                      className={cn('h-3 w-4', right ? 'text-[#2f5a30]' : 'text-[#8c3340]')}
                    />
                  ))}
                </span>
              ))}
            </li>
          ))}
        </ul>
        {view.solution && (
          <div className="mt-4 flex flex-col gap-3 border-t-2 border-[#a88b5f] pt-3 text-base leading-tight">
            <p className="font-bold">{t.lastRound}</p>
            {view.solution.questions.map((question) => (
              <p key={question.id} className="hyphens-auto">
                {question.text[locale]}{' '}
                <strong className="font-bold">{question.answers[locale][question.right]}</strong>
              </p>
            ))}
          </div>
        )}
      </Paper>
    </div>
  );
}

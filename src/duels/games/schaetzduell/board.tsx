'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_DARK, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { type Locale, otherSeat, SEATS } from '../../types';
import { Centered, Paper, PaperButton, stampClass, WoodSign } from '../../kit/paper/paper';
import { addSeen, avoidList } from '../../kit/seen';
import { useReview } from '../../kit/use-review';
import type { EstimateMove, EstimateView, SolvedView } from './engine';
import { boardTexts } from './i18n';
import { formatNumber, parseNumber } from './number';
import { Scale } from './scale';

const SEEN = 'schaetzduell';
const MAX_DIGITS = 12;

type Props = BoardProps<EstimateView, EstimateMove>;

export default function Board(props: Props) {
  const { view, mode, onMove } = props;
  const last = view.solved.length - 1;
  const review = useReview({
    mode,
    solution: last >= 0 ? last : null,
    showing: view.phase === 'reveal',
    busy: view.phase === 'over' || (view.phase === 'guess' && view.own !== null),
    onNext: (round) => onMove({ type: 'next', round, avoid: avoidList(SEEN) }),
  });

  if (review.open) return <Solution {...props} item={view.solved[last]!} onClose={review.close} />;
  if (view.phase === 'over') return <Overview {...props} />;
  if (view.own !== null) return <Waiting {...props} own={view.own} />;
  return <Guess key={`${view.round} ${view.question?.id}`} {...props} />;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function Guess({ view, isActive, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const [text, setText] = useState('');
  const { question } = view;
  if (!question) return null;

  const isYear = question.unit === null;
  const value = parseNumber(text, locale);
  const canSend = isActive && value !== null;

  const send = () => {
    if (!canSend) return;
    playSound('place');
    onMove({ type: 'guess', round: view.round, id: question.id, value });
  };
  const change = (digits: string) => {
    const clean = digits.replace(/^0+(?=\d)/, '');
    if (clean.length > MAX_DIGITS) return;
    setText(clean === '' ? '' : formatNumber(Number(clean), locale, isYear));
  };
  const digits = text.replace(/\D/g, '');
  const press = (digit: string) => {
    playSound('flip');
    change(digits + digit);
  };

  const pad = (
    <div className="grid w-full max-w-sm grid-cols-3 gap-1.5 duel-wide:w-56 lg:duel-wide:w-80">
      {DIGITS.map((digit) => (
        <PadKey key={digit} onClick={() => press(digit)}>
          {digit}
        </PadKey>
      ))}
      <PadKey aria-label={t.clear} onClick={() => change('')}>
        <span className="text-xl">C</span>
      </PadKey>
      <PadKey onClick={() => press('0')}>0</PadKey>
      <PadKey aria-label={t.remove} onClick={() => change(digits.slice(0, -1))}>
        <svg viewBox="0 0 16 12" shapeRendering="crispEdges" className="mx-auto h-5" aria-hidden>
          <path d="M0 5h2v2H0zM2 3h2v6H2zM4 1h2v10H4zM6 0h10v12H6z" fill="currentColor" />
          <path d="M8 3h2v2h2V3h2v2h-2v2h2v2h-2V7h-2v2H8V7h2V5H8z" fill="#ecdcb4" />
        </svg>
      </PadKey>
    </div>
  );

  return (
    <BoardLayout
      controls={
        <>
          {pad}
          <ActionButton
            className="w-full max-w-sm duel-wide:w-56 lg:duel-wide:w-80"
            disabled={!canSend}
            onClick={send}
          >
            {text !== '' && value === null ? t.invalid : t.confirm}
          </ActionButton>
        </>
      }
    >
      <form
        className="mx-auto flex h-full w-full max-w-2xl flex-col justify-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex min-h-11 shrink-0 items-center justify-between gap-3">
          <p className="text-base font-semibold">{t.question(view.round + 1, view.rounds)}</p>
          {view.canSwap && (
            <button
              type="button"
              className="min-h-11 px-1 text-base font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-white"
              onClick={() => {
                addSeen(SEEN, [question.id]);
                onMove({
                  type: 'swap',
                  round: view.round,
                  id: question.id,
                  avoid: avoidList(SEEN),
                });
              }}
            >
              {t.swap}
            </button>
          )}
        </div>
        <WoodSign className="flex max-h-60 min-h-0 flex-1 [align-items:safe_center] justify-center overflow-y-auto p-2 text-center text-base leading-snug font-bold text-balance hyphens-auto lg:max-h-72 [@media(min-height:700px)]:p-4 [@media(min-height:700px)]:text-xl">
          {question.text[locale]}
        </WoodSign>
        <Paper className="flex shrink-0 items-baseline gap-3 px-3 py-2 focus-within:outline-4 focus-within:outline-offset-2 focus-within:outline-white">
          <input
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d.,'’\s]/g, '').slice(0, 24))}
            aria-label={isYear ? `${t.input}, ${t.year}` : `${t.input}, ${question.unit![locale]}`}
            // The pad below is made for thumbs, a real keyboard still works.
            inputMode="none"
            autoComplete="off"
            placeholder="?"
            className="w-0 min-w-0 flex-1 bg-transparent text-right text-3xl leading-tight font-bold tabular-nums outline-none placeholder:text-[#6b5560]"
          />
          <span className="max-w-1/2 flex-1 text-base leading-tight font-semibold wrap-break-word">
            {isYear ? t.year : question.unit![locale]}
          </span>
        </Paper>
      </form>
    </BoardLayout>
  );
}

function PadKey({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <PaperButton
      className={cn(
        'h-[clamp(2.75rem,7.5dvh,4rem)] min-h-0 py-0 text-center text-2xl font-bold tabular-nums select-none duel-wide:h-[clamp(2.75rem,13dvh,4rem)]',
        className,
      )}
      {...props}
    />
  );
}

function withUnit(value: number, item: Pick<SolvedView, 'unit'>, locale: Locale) {
  const text = formatNumber(value, locale, item.unit === null);
  return item.unit ? `${text} ${item.unit[locale]}` : text;
}

function Waiting({ view, seat, names, locale, own }: Props & { own: number }) {
  const t = boardTexts[locale];
  return (
    <Centered>
      {view.question && (
        <WoodSign className="text-center text-lg leading-snug font-bold text-balance hyphens-auto">
          {view.question.text[locale]}
        </WoodSign>
      )}
      <Paper className="flex flex-col items-center gap-2 text-center">
        <p className="text-base font-semibold">{t.waitTitle}</p>
        <p className="text-3xl leading-tight font-bold">
          {withUnit(own, view.question ?? { unit: null }, locale)}
        </p>
        <p className="text-base">{t.waitText(names[otherSeat(seat)])}</p>
      </Paper>
    </Centered>
  );
}

function Solution({
  view,
  names,
  locale,
  pending,
  item,
  onClose,
}: Props & { item: SolvedView; onClose: () => void }) {
  const t = boardTexts[locale];
  useEffect(() => addSeen(SEEN, [item.id]), [item.id]);
  const exact = item.guesses.includes(item.value);
  useEffect(() => playSound(exact ? 'win' : 'good'), [exact, item.id]);

  return (
    <BoardLayout
      controls={
        <ActionButton
          className="w-full max-w-2xl duel-wide:w-40"
          disabled={pending}
          onClick={onClose}
        >
          {view.solved.length >= view.rounds ? t.finish : t.next}
        </ActionButton>
      }
    >
      <Centered>
        <WoodSign className="min-h-0 overflow-y-auto text-center text-lg leading-snug font-bold text-balance hyphens-auto duel-wide:py-3">
          {item.text[locale]}
        </WoodSign>
        <Paper className="flex flex-col gap-3 duel-wide:gap-2 duel-wide:py-3">
          <div className="text-center" aria-live="polite">
            <p className="text-base font-semibold">{t.solution}</p>
            <p className={cn('text-3xl leading-tight font-bold wrap-break-word', stampClass)}>
              {withUnit(item.value, item, locale)}
            </p>
          </div>
          <div className="mx-auto w-full max-w-md duel-wide:max-w-64 lg:duel-wide:max-w-md">
            <Scale value={item.value} guesses={item.guesses} />
          </div>
          <ul className="flex flex-col gap-2">
            {SEATS.map((seat) => {
              const off = Math.abs(item.guesses[seat] - item.value);
              return (
                <li key={seat} className="flex items-center gap-2 text-base leading-tight">
                  <SeatMark seat={seat} size={18} fill={SEAT_DARK[seat]} />
                  <span className="min-w-0 flex-1">
                    <span className="font-bold wrap-break-word">{names[seat]}</span>
                    {': '}
                    <span className="font-semibold">
                      {formatNumber(item.guesses[seat], locale, item.unit === null)}
                    </span>
                    {', '}
                    {off === 0 ? t.exact : t.off(formatNumber(off, locale), off === 1)}
                  </span>
                  <span className="shrink-0 font-bold">{t.points(item.gain[seat])}</span>
                </li>
              );
            })}
          </ul>
        </Paper>
      </Centered>
    </BoardLayout>
  );
}

function Overview({ view, names, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <Centered>
      <Paper className="min-h-0 overflow-y-auto" tabIndex={0} role="region" aria-label={t.overview}>
        <ol className="flex flex-col gap-3">
          {view.solved.map((item) => (
            <li key={item.id} className="flex items-start gap-3 text-base leading-tight">
              <span className="min-w-0 flex-1">
                {item.text[locale]}{' '}
                <strong className="font-bold">{withUnit(item.value, item, locale)}</strong>
              </span>
              {SEATS.map((seat) => (
                <span
                  key={seat}
                  className="flex w-9 shrink-0 items-center gap-1 font-bold tabular-nums"
                >
                  <SeatMark seat={seat} size={14} fill={SEAT_DARK[seat]} />
                  <span className="sr-only">{names[seat]}</span>
                  {item.gain[seat]}
                </span>
              ))}
            </li>
          ))}
        </ol>
      </Paper>
    </Centered>
  );
}

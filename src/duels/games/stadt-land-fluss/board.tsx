'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { Countdown } from '../../kit/countdown';
import type { BoardProps } from '../../kit/define';
import { addSeen } from '../../kit/seen';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton, textFieldClass } from '../../kit/ui';
import { type Locale, otherSeat, type Seat, SEATS } from '../../types';
import { LetterTile, MarkSign } from '../../kit/words/tile';
import {
  CATEGORIES,
  type Category,
  CATEGORY_IDS,
  DEFAULT_CATEGORIES,
  ROUND_LETTERS,
} from './categories';
import { PAPER } from './colors';
import {
  type CategoriesMove,
  type CategoriesView,
  isSame,
  MAX_ANSWER,
  MAX_CATEGORIES,
  MIN_CATEGORIES,
  type RoundResult,
  simplify,
  startsWith,
  type Verdict,
  type Vote,
} from './engine';
import { boardTexts } from './i18n';

type Props = BoardProps<CategoriesView, CategoriesMove>;

const columnClass = 'mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col gap-2 duel-wide:pr-3';
const scrollClass = 'min-h-0 flex-1 overflow-y-auto overscroll-contain';
const sheetStyle = {
  backgroundColor: PAPER.sheet,
  color: PAPER.ink,
  boxShadow: `inset 0 -4px 0 ${PAPER.sheetDark}, 0 0 0 2px ${PAPER.outline}`,
};

export default function Board(props: Props) {
  const { view, isActive } = props;
  if (view.phase === 'choose') return isActive ? <Choose {...props} /> : null;
  if (view.phase === 'over') {
    return (
      <BoardLayout>
        <div className={columnClass}>{view.last && <Results {...props} result={view.last} />}</div>
      </BoardLayout>
    );
  }
  if (view.phase === 'vote') return <Judge key={view.round} {...props} />;
  if (view.done) return <Sent {...props} />;
  if (view.deadline === null) return <Ready {...props} />;
  return <Write key={view.round} {...props} />;
}

function Choose({ isActive, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const [chosen, setChosen] = useState<readonly Category[]>(DEFAULT_CATEGORIES);
  const full = chosen.length >= MAX_CATEGORIES;
  const toggle = (id: Category) => {
    if (chosen.includes(id)) setChosen(chosen.filter((other) => other !== id));
    else if (!full) setChosen([...chosen, id]);
  };
  return (
    <BoardLayout>
      <div className={columnClass}>
        <h2 className="text-center text-xl leading-tight font-bold">{t.choose}</h2>
        <div
          role="group"
          aria-label={t.choose}
          className={cn(scrollClass, 'grid auto-rows-min grid-cols-2 gap-1.5 p-1 lg:grid-cols-4')}
        >
          {CATEGORY_IDS.map((id) => {
            const on = chosen.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                aria-disabled={!on && full}
                onClick={() => toggle(id)}
                className={cn(
                  'flex min-h-11 touch-manipulation items-center gap-2 px-2 text-left text-base leading-tight font-semibold focus-visible:outline-3 focus-visible:outline-white',
                  !on && full && 'opacity-60',
                )}
                style={
                  on
                    ? sheetStyle
                    : {
                        backgroundColor: PAPER.slot,
                        color: PAPER.slotText,
                        boxShadow: `inset 0 0 0 2px ${PAPER.slotEdge}`,
                      }
                }
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center"
                  style={{ boxShadow: 'inset 0 0 0 2px currentColor' }}
                >
                  {on && <MarkSign mark="right" className="size-4" />}
                </span>
                {CATEGORIES[id][locale]}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="text-center text-base leading-tight">
          {t.chooseCount(chosen.length)}
        </p>
        <ActionButton
          disabled={!isActive || chosen.length < MIN_CATEGORIES}
          onClick={() => onMove({ type: 'choose', categories: [...chosen] })}
        >
          {t.chooseDone}
        </ActionButton>
      </div>
    </BoardLayout>
  );
}

function Ready(props: Props) {
  const { view, isActive, locale, onMove } = props;
  const t = boardTexts[locale];
  return (
    <BoardLayout>
      <div className={cn(columnClass, !view.last && 'justify-center')}>
        {view.last && <Results {...props} result={view.last} />}
        <div className="flex shrink-0 flex-col gap-2 text-center">
          <h2 className="text-xl leading-tight font-bold">
            {t.round(view.round + 1, view.rounds)}
          </h2>
          {!view.last && (
            <p className="text-lg leading-snug">
              {view.categories.map((id) => CATEGORIES[id][locale]).join(', ')}
            </p>
          )}
          <p className="text-base leading-snug text-balance">{t.ready(view.seconds)}</p>
          <ActionButton
            disabled={!isActive}
            onClick={() => {
              playSound('flip');
              onMove({ type: 'start' });
            }}
          >
            {t.start}
          </ActionButton>
        </div>
      </div>
    </BoardLayout>
  );
}

const TICK_MS = 200;

function Write({ view, isActive, locale, mode, clock, onMove }: Props) {
  const t = boardTexts[locale];
  const id = useId();
  const letter = view.letter ?? '';
  useEffect(() => {
    const place = ROUND_LETTERS.indexOf(letter);
    if (letter !== '' && place >= 0) addSeen('stadt-land-fluss', [place]);
  }, [letter]);
  const [answers, setAnswers] = useState<readonly string[]>(view.answers);
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  const latest = useRef({ answers, isActive, onMove });
  useEffect(() => {
    latest.current = { answers, isActive, onMove };
  });

  // The engine ends the time with the last draft it knows, so what people type is sent along. Just
  // before the end the final version goes out.
  const { deadline } = view;
  useEffect(() => {
    if (deadline === null) return;
    const online = mode === 'online';
    let sent = view.answers.join('\n');
    let sentAt = clock();
    const timer = setInterval(() => {
      const now = latest.current;
      if (!now.isActive) return;
      if (deadline - clock() < (online ? 1200 : 2 * TICK_MS)) {
        now.onMove({ type: 'done', answers: [...now.answers] });
        return;
      }
      const text = now.answers.join('\n');
      if (text === sent || clock() - sentAt < (online ? 2500 : 400)) return;
      sent = text;
      sentAt = clock();
      now.onMove({ type: 'draft', answers: [...now.answers] });
    }, TICK_MS);
    return () => clearInterval(timer);
    // The view changes with every draft, only the time matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline, clock, mode]);

  // The keyboard of the phone opens after the field got the focus and may take its place.
  useEffect(() => {
    const show = () => {
      const field = fields.current.find((element) => element === document.activeElement);
      field?.scrollIntoView({ block: 'nearest' });
    };
    window.addEventListener('resize', show);
    return () => window.removeEventListener('resize', show);
  }, []);

  const finish = () => {
    if (!isActive) return;
    playSound('good');
    onMove({ type: 'done', answers: [...answers] });
  };

  return (
    <BoardLayout>
      <div className={columnClass}>
        <div className="flex shrink-0 items-center gap-3">
          <div role="img" aria-label={t.letter(letter)} className="w-14 shrink-0 duel-wide:w-12">
            <LetterTile letter={letter} />
          </div>
          <Countdown deadline={deadline} clock={clock} className="flex-1 text-center" />
          <ActionButton disabled={!isActive} onClick={finish}>
            {t.done}
          </ActionButton>
        </div>
        <form
          autoComplete="off"
          onSubmit={(e) => e.preventDefault()}
          className={cn(
            scrollClass,
            'grid auto-rows-min gap-x-4 gap-y-1.5 p-1 duel-wide:grid-cols-2 lg:duel-wide:grid-cols-1 lg:duel-wide:gap-y-3',
          )}
        >
          {view.categories.map((category, at) => {
            const value = answers[at] ?? '';
            const wrong = simplify(value) !== '' && !startsWith(value, letter);
            const field = `${id}-${category}`;
            return (
              <div key={category} className="grid grid-cols-[36%_1fr] items-center gap-x-2">
                <label htmlFor={field} className="text-base leading-tight font-semibold">
                  {CATEGORIES[category][locale]}
                </label>
                <input
                  id={field}
                  ref={(element) => {
                    fields.current[at] = element;
                  }}
                  value={value}
                  onChange={(e) =>
                    setAnswers(answers.map((old, i) => (i === at ? e.target.value : old)))
                  }
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    e.preventDefault();
                    const next = fields.current[at + 1];
                    if (next) next.focus();
                    else e.currentTarget.blur();
                  }}
                  maxLength={MAX_ANSWER}
                  placeholder={`${letter} …`}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  spellCheck={false}
                  enterKeyHint={at === view.categories.length - 1 ? 'done' : 'next'}
                  aria-invalid={wrong}
                  aria-describedby={wrong ? `${field}-wrong` : undefined}
                  className={cn(textFieldClass, 'h-11 min-w-0 scroll-my-8 px-3 text-base')}
                />
                {wrong && (
                  <p id={`${field}-wrong`} className="col-start-2 text-sm leading-tight">
                    {t.wrongLetter(letter)}
                  </p>
                )}
              </div>
            );
          })}
        </form>
      </div>
    </BoardLayout>
  );
}

function Sent({ view, locale }: Props) {
  const t = boardTexts[locale];
  return (
    <BoardLayout>
      <div className={cn(columnClass, 'justify-center')}>
        <h2 className="text-center text-lg font-bold">{t.sent}</h2>
        <dl className={cn(scrollClass, 'flex-initial p-3')} style={sheetStyle}>
          {view.categories.map((category, at) => (
            <div key={category} className="grid grid-cols-[40%_1fr] gap-2 py-1 text-base">
              <dt style={{ color: PAPER.inkSoft }}>{CATEGORIES[category][locale]}</dt>
              <dd className="font-semibold wrap-break-word">{view.answers[at] || t.empty}</dd>
            </div>
          ))}
        </dl>
      </div>
    </BoardLayout>
  );
}

/** The sheet of paper both answers are written on, one line per field. */
function Sheet({
  categories,
  names,
  locale,
  cell,
}: {
  categories: readonly Category[];
  names: readonly [string, string];
  locale: Locale;
  cell: (seat: Seat, at: number) => React.ReactNode;
}) {
  return (
    <div className={cn(scrollClass, 'flex-initial')} style={sheetStyle}>
      <table className="w-full table-fixed border-collapse text-left text-base leading-tight">
        <colgroup>
          <col className="w-[27%]" />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr style={{ borderBottom: `2px solid ${PAPER.line}` }}>
            <th scope="col" className="p-1.5 text-sm font-medium">
              {boardTexts[locale].category}
            </th>
            {SEATS.map((seat) => (
              <th key={seat} scope="col" className="p-1.5 font-bold">
                <span className="flex items-center gap-1.5">
                  <SeatMark seat={seat} size={14} fill={PAPER.ink} />
                  <span className="truncate">{names[seat]}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((category, at) => (
            <tr key={category} style={{ borderBottom: `1px solid ${PAPER.line}` }}>
              <th
                scope="row"
                className="p-1.5 text-sm leading-tight font-medium wrap-break-word hyphens-auto"
                style={{ color: PAPER.inkSoft }}
              >
                {CATEGORIES[category][locale]}
              </th>
              {SEATS.map((seat) => (
                <td key={seat} className="p-0">
                  {cell(seat, at)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Results({
  result,
  view,
  names,
  locale,
}: Pick<Props, 'view' | 'names' | 'locale'> & { result: RoundResult }) {
  const t = boardTexts[locale];
  const notes: Record<Verdict, string | null> = {
    ok: null,
    disputed: t.disputed,
    rejected: t.rejected,
    letter: t.badLetter,
    missing: null,
  };
  return (
    <>
      <h2 className="text-center text-lg leading-tight font-bold">{t.lastRound(result.letter)}</h2>
      <Sheet
        categories={view.categories}
        names={names}
        locale={locale}
        cell={(seat, at) => {
          const verdict = result.verdicts[seat][at] ?? 'missing';
          const answer = result.answers[seat][at];
          return (
            <div className="flex items-baseline justify-between gap-1 p-1.5">
              <span className="min-w-0 wrap-break-word">
                <span
                  className={cn(
                    'font-semibold',
                    (verdict === 'rejected' || verdict === 'letter') && 'line-through',
                  )}
                >
                  {answer || t.empty}
                </span>
                {notes[verdict] && (
                  <span className="block text-sm" style={{ color: PAPER.no }}>
                    {notes[verdict]}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-bold tabular-nums">
                {result.points[seat][at]}
                <span className="sr-only"> {t.points(result.points[seat][at] ?? 0)}</span>
              </span>
            </div>
          );
        }}
      />
    </>
  );
}

function Judge({ view, seat: me, isActive, names, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const sheets = view.sheets ?? [[], []];
  const letter = view.letter ?? '';
  const own = view.votes[me];
  const other = otherSeat(me);
  const theirs = view.votes[other];
  const [draft, setDraft] = useState<Vote>(() => {
    const none = view.categories.map(() => false);
    // Whoever votes second starts from what the first person thinks.
    return theirs ?? [none, none];
  });
  const vote = own ?? draft;
  const canVote = isActive && own === null;

  const toggle = (seat: Seat, at: number) => {
    const rejected = !draft[seat][at];
    const both = isSame(sheets[0][at] ?? '', sheets[1][at] ?? '');
    const next = (who: Seat) =>
      draft[who].map((old, i) => (i === at && (who === seat || both) ? rejected : old));
    setDraft([next(0), next(1)]);
  };

  return (
    <BoardLayout>
      <div className={columnClass}>
        <h2 className="text-center text-lg leading-tight font-bold">
          {t.letter(letter)}
          {canVote && <span className="block text-base font-medium">{t.judge}</span>}
        </h2>
        <Sheet
          categories={view.categories}
          names={names}
          locale={locale}
          cell={(seat, at) => {
            const answer = sheets[seat][at] ?? '';
            if (simplify(answer) === '') {
              return (
                <p className="flex min-h-11 items-center p-1.5" style={{ color: PAPER.inkSoft }}>
                  {t.empty}
                </p>
              );
            }
            if (!startsWith(answer, letter)) {
              return (
                <p className="p-1.5">
                  <span className="wrap-break-word line-through">{answer}</span>
                  <span className="block text-sm" style={{ color: PAPER.no }}>
                    {t.badLetter}
                  </span>
                </p>
              );
            }
            const no = vote[seat][at] ?? false;
            const note = [
              no ? t.notCounts : null,
              theirs?.[seat][at] ? t.doubts(names[other]) : null,
            ].filter((text) => text !== null);
            return (
              <button
                type="button"
                aria-pressed={no}
                aria-label={`${names[seat]}, ${answer}: ${no ? t.notCounts : t.counts}${
                  theirs?.[seat][at] ? `, ${t.doubts(names[other])}` : ''
                }`}
                aria-disabled={!canVote}
                onClick={() => canVote && toggle(seat, at)}
                className="flex min-h-11 w-full touch-manipulation items-center gap-1.5 p-1.5 text-left focus-visible:outline-3 focus-visible:-outline-offset-3"
                style={{ outlineColor: PAPER.ink }}
              >
                <span
                  className="flex size-5 shrink-0 items-center justify-center"
                  style={{
                    boxShadow: 'inset 0 0 0 2px currentColor',
                    color: no ? PAPER.no : PAPER.yes,
                  }}
                >
                  {no ? <Cross /> : <MarkSign mark="right" className="size-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('font-semibold wrap-break-word', no && 'line-through')}>
                    {answer}
                  </span>
                  {note.length > 0 && (
                    <span className="block text-sm" style={{ color: PAPER.no }}>
                      {note.join(', ')}
                    </span>
                  )}
                </span>
              </button>
            );
          }}
        />
        {own === null && (
          <ActionButton
            className="shrink-0"
            disabled={!isActive}
            onClick={() => onMove({ type: 'vote', rejected: [...draft] })}
          >
            {t.judgeDone}
          </ActionButton>
        )}
      </div>
    </BoardLayout>
  );
}

function Cross() {
  return (
    <svg aria-hidden viewBox="0 0 9 9" shapeRendering="crispEdges" className="size-4">
      <path
        fill="currentColor"
        d="M1 1h2v1h1v1h1V2h1V1h2v2H7v1H6v1h1v1h1v2H6V7H5V6H4v1H3v1H1V6h1V5h1V4H2V3H1z"
      />
    </svg>
  );
}

export function Illustration({ locale = 'de' }: { locale?: Locale }) {
  const rows: Record<Locale, readonly (readonly [Category, string])[]> = {
    de: [
      ['city', 'Salzburg'],
      ['country', 'Spanien'],
      ['river', 'Spree'],
      ['animal', 'Seehund'],
    ],
    en: [
      ['city', 'Seattle'],
      ['country', 'Spain'],
      ['river', 'Severn'],
      ['animal', 'Seal'],
    ],
  };
  return (
    <div aria-hidden className="w-full [container-type:inline-size]">
      <div className="flex flex-col p-[6cqw] text-[10cqw] leading-tight" style={sheetStyle}>
        <div className="mb-[3cqw] w-[34cqw] self-center">
          <LetterTile letter="S" />
        </div>
        {rows[locale].map(([category, answer]) => (
          <div
            key={category}
            className="py-[2cqw]"
            style={{ borderTop: `1px solid ${PAPER.line}` }}
          >
            <div className="text-[8cqw]" style={{ color: PAPER.inkSoft }}>
              {CATEGORIES[category][locale]}
            </div>
            <div className="font-bold">{answer}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

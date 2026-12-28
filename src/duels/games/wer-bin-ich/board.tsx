'use client';

import { useRef, useState, useSyncExternalStore } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout, useSize } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { type Locale, otherSeat, SEATS } from '../../types';
import { PixelImage } from '../../kit/pixel-art';
import styles from './board.module.css';
import { FACES } from './colors';
import type { FacesMove, FacesView } from './engine';
import { boardTexts, QUESTION_TEXTS } from './i18n';
import { answerFor, PEOPLE, type Question, QUESTIONS } from './people';
import { PORTRAITS } from './portrait';

type Props = BoardProps<FacesView, FacesMove>;

/** Same as the `duel-wide` variant. */
const WIDE = '(orientation: landscape) and (min-width: 640px)';

function useWide() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener('change', notify);
      return () => query.removeEventListener('change', notify);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

const nameOf = (person: number | null | undefined) =>
  person === null || person === undefined ? '' : (PEOPLE[person]?.name ?? '');

function Portrait({ person, className }: { person: number; className?: string }) {
  const art = PORTRAITS[person];
  return art ? <PixelImage art={art} className={className} /> : null;
}

export default function Board(props: Props) {
  const { view, isActive } = props;
  if (view.phase === 'over') return <Reveal {...props} />;
  if (view.phase === 'pick') return <Pick {...props} />;
  // Fresh drafts for every step.
  return <Play key={`${view.phase}-${isActive}-${view.asked.length}`} {...props} />;
}

/** Width divided by height, with room for the name under every portrait. */
const gridRatio = (cols: number) => (cols * 24) / ((PEOPLE.length / cols) * 29);

const cardWidth = (cols: number, width: number, height: number) =>
  Math.min(width, height * gridRatio(cols)) / cols;

function Faces({
  locale,
  down = [],
  mine = null,
  selected = null,
  fresh,
  toggles = false,
  onTap,
  locked,
}: {
  locale: Locale;
  down?: readonly number[];
  mine?: number | null;
  selected?: number | null;
  /** Cards that have just been turned down. */
  fresh?: (person: number) => boolean;
  /** Tapping turns a card down or up. Otherwise it selects one. */
  toggles?: boolean;
  onTap: (person: number) => void;
  /** Cards that can't be tapped right now. */
  locked: (person: number) => boolean;
}) {
  const t = boardTexts[locale];
  const room = useRef<HTMLDivElement>(null);
  const { width, height } = useSize(room);
  const cols = cardWidth(6, width, height) > cardWidth(4, width, height) ? 6 : 4;
  const rows = PEOPLE.length / cols;
  const { cellProps } = useGridNav(rows, cols);
  return (
    <div ref={room} className="flex h-full min-h-0 w-full min-w-0">
      <BoardFrame ratio={gridRatio(cols)} maxWidth={cols * 145}>
        <div
          role="group"
          aria-label={t.people}
          className="grid h-full w-full gap-[1cqw]"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          {PEOPLE.map((person, i) => {
            const isDown = down.includes(i);
            const isSelected = selected === i;
            const label = [
              person.name,
              isDown && !toggles ? t.down : null,
              mine === i ? t.secret : null,
            ].filter((text) => text !== null);
            return (
              <button
                key={person.name}
                type="button"
                {...cellProps(Math.floor(i / cols), i % cols)}
                aria-label={label.join(', ')}
                aria-pressed={toggles ? isDown : isSelected}
                aria-disabled={locked(i)}
                onClick={() => !locked(i) && onTap(i)}
                className={cn(styles.card, isDown && fresh?.(i) && styles.down)}
                style={{
                  backgroundColor: isDown ? FACES.backDark : FACES.parchment,
                  color: isDown ? FACES.wall : FACES.ink,
                  boxShadow: isSelected
                    ? `0 0 0 2px ${FACES.outline}, 0 0 0 5px ${FACES.gold}`
                    : `0 0 0 2px ${FACES.outline}`,
                  zIndex: isSelected ? 1 : undefined,
                }}
              >
                <span className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden">
                  {isDown && !isSelected ? (
                    <Back />
                  ) : (
                    <Portrait person={i} className="h-full w-full" />
                  )}
                </span>
                <span
                  className={cn(
                    'block w-full text-center leading-[1.25] font-bold',
                    cols === 6 ? 'text-[max(11px,2.3cqw)]' : 'text-[max(11px,3.4cqw)]',
                  )}
                >
                  {person.name}
                </span>
              </button>
            );
          })}
        </div>
      </BoardFrame>
    </div>
  );
}

function Back() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" shapeRendering="crispEdges" className="h-full w-full">
      <path fill={FACES.back} d="M0 0h24v24H0z" />
      <path
        fill={FACES.backLight}
        d="M2 2h20v1H2zM2 21h20v1H2zM2 3h1v18H2zM21 3h1v18h-1zM11 7h2v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1h-2v-1h-1v-1H9v-1H8v-1H7v-2h1v-1h1V9h1V8h1z"
      />
      <path fill={FACES.back} d="M11 10h2v1h1v2h-1v1h-2v-1h-1v-2h1z" />
    </svg>
  );
}

const panelClass =
  'flex w-full shrink-0 flex-col justify-center gap-2 text-center duel-wide:w-60 lg:duel-wide:w-80';

function Pick({ view, isActive, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const [choice, setChoice] = useState<number | null>(null);
  const done = view.mine !== null;
  const selected = view.mine ?? choice;
  return (
    <BoardLayout
      controls={
        <div className={panelClass}>
          <p className="text-base leading-snug text-balance">
            {done ? t.picked(nameOf(view.mine)) : t.pickHint}
          </p>
          {!done && (
            <div className="flex gap-2 duel-wide:flex-col">
              <ActionButton
                variant="plain"
                className="flex-1"
                disabled={!isActive}
                onClick={() => {
                  playSound('flip');
                  setChoice(Math.floor(Math.random() * PEOPLE.length));
                }}
              >
                {t.random}
              </ActionButton>
              <ActionButton
                className="flex-1"
                disabled={!isActive || choice === null}
                onClick={() => choice !== null && onMove({ type: 'pick', person: choice })}
              >
                {t.pick(choice === null ? '…' : nameOf(choice))}
              </ActionButton>
            </div>
          )}
        </div>
      }
    >
      <Faces
        locale={locale}
        selected={selected}
        locked={() => done || !isActive}
        onTap={(person) => {
          playSound('place');
          setChoice(person);
        }}
      />
    </BoardLayout>
  );
}

function Play(props: Props) {
  const { view, seat, isActive, names, locale, onMove } = props;
  const t = boardTexts[locale];
  const wide = useWide();
  const flipping = view.phase === 'flip' && view.turn === seat;
  const asking = isActive && view.phase === 'ask';
  const [down, setDown] = useState<readonly number[]>(view.down);
  const [guess, setGuess] = useState<number | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const other = otherSeat(seat);

  const tap = (person: number) => {
    playSound('flip');
    if (flipping) {
      setDown(down.includes(person) ? down.filter((i) => i !== person) : [...down, person]);
    } else {
      setQuestion(null);
      setGuess(guess === person ? null : person);
    }
  };

  const last = view.asked.at(-1);
  const fresh = (person: number) => {
    if (flipping) return !view.down.includes(person);
    if (!last || !view.auto || (asking && !view.again)) return false;
    const fits = ({ question: q, answer }: typeof last) => answerFor(PEOPLE[person]!, q) === answer;
    return !fits(last) && view.asked.slice(0, -1).every(fits);
  };

  const info = (
    <div className="flex w-full items-center gap-2 text-left text-sm leading-tight">
      {view.mine !== null && (
        <span
          className="size-11 shrink-0 duel-wide:size-10 lg:duel-wide:size-14"
          style={{ boxShadow: `0 0 0 2px ${FACES.outline}` }}
        >
          <Portrait person={view.mine} className="size-full" />
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-bold">{t.mine(nameOf(view.mine))}</span>
        <span className="block">{t.otherLeft(names[other], view.left[other])}</span>
        {asking && !view.again && <News {...props} />}
      </span>
    </div>
  );

  const list = (
    <QuestionList
      view={view}
      locale={locale}
      selected={question}
      canAsk={asking}
      onSelect={(next) => {
        setGuess(null);
        setQuestion(next);
      }}
    />
  );

  const askButton = (
    <ActionButton
      className="w-full"
      disabled={!asking || question === null}
      onClick={() => {
        if (question === null) return;
        playSound('good');
        onMove({ type: 'ask', question });
      }}
    >
      {t.ask}
    </ActionButton>
  );

  const guessPanel = guess !== null && (
    <div className="flex w-full flex-col gap-2">
      <p className="text-base leading-snug">
        <strong className="block text-lg">{t.guessTitle(nameOf(guess))}</strong>
        {view.strict ? t.guessLose : t.guessSkip}
      </p>
      <div className="flex gap-2">
        <ActionButton variant="plain" className="flex-1" onClick={() => setGuess(null)}>
          {t.cancel}
        </ActionButton>
        <ActionButton
          className="flex-1"
          disabled={!asking}
          onClick={() => onMove({ type: 'guess', person: guess })}
        >
          {t.guess}
        </ActionButton>
      </div>
    </div>
  );

  const flipPanel = flipping && (
    <>
      <p className="text-base leading-snug">
        {down.length === PEOPLE.length ? t.allDown : t.flipHint}
      </p>
      <ActionButton
        className="w-full"
        disabled={!isActive || down.length === PEOPLE.length}
        onClick={() => onMove({ type: 'end', down: [...down] })}
      >
        {t.flipDone}
      </ActionButton>
    </>
  );

  const faces = (
    <Faces
      locale={locale}
      down={down}
      mine={view.mine}
      selected={guess}
      fresh={fresh}
      toggles={flipping}
      locked={(person) => !isActive || (!flipping && view.auto && down.includes(person))}
      onTap={tap}
    />
  );

  if (wide) {
    return (
      <BoardLayout
        controls={
          <div className="flex h-full min-h-0 w-60 flex-col justify-center gap-2 text-center lg:w-80">
            {info}
            {flipPanel || guessPanel || (
              <>
                {list}
                {askButton}
              </>
            )}
          </div>
        }
      >
        {faces}
      </BoardLayout>
    );
  }

  return (
    <BoardLayout
      controls={
        <div className={panelClass}>
          {flipPanel ||
            guessPanel ||
            (listOpen ? (
              <>
                <p className="text-base leading-snug font-semibold">
                  {question ? QUESTION_TEXTS[locale][question][1] : t.chooseFirst}
                </p>
                <div className="flex gap-2">
                  <ActionButton
                    variant="plain"
                    className="flex-1"
                    onClick={() => setListOpen(false)}
                  >
                    {t.people}
                  </ActionButton>
                  <span className="flex-1">{askButton}</span>
                </div>
              </>
            ) : (
              <>
                <p className="text-base leading-snug text-balance">
                  {!asking ? t.waiting : view.auto ? t.askHint : t.askHintHand}
                </p>
                <ActionButton
                  variant={asking ? 'primary' : 'plain'}
                  className="w-full"
                  onClick={() => setListOpen(true)}
                >
                  {t.choose}
                </ActionButton>
              </>
            ))}
        </div>
      }
    >
      <div className="flex h-full min-h-0 w-full flex-col gap-2">
        {info}
        <div className="flex min-h-0 flex-1">
          {listOpen && !flipping && guess === null ? list : faces}
        </div>
      </div>
    </BoardLayout>
  );
}

/** What the other person has just done. On one phone they did it unseen. */
function News({ view, seat, names, locale }: Props) {
  const t = boardTexts[locale];
  const name = names[otherSeat(seat)];
  const { lastGuess } = view;
  const asked = view.askedByOther.at(-1);
  const text =
    lastGuess && lastGuess.seat !== seat
      ? t.otherWrong(name, nameOf(lastGuess.person))
      : asked && view.askedByOther.length >= view.asked.length
        ? t.otherAsked(name, QUESTION_TEXTS[locale][asked.question][1], asked.answer)
        : null;
  return text && <span className="block">{text}</span>;
}

const GROUPS = [
  ['hair', QUESTIONS.slice(0, 8)],
  ['face', QUESTIONS.slice(8, 15)],
  ['sweater', QUESTIONS.slice(15)],
] as const;

function QuestionList({
  view,
  locale,
  selected,
  canAsk,
  onSelect,
}: {
  view: FacesView;
  locale: Locale;
  selected: Question | null;
  canAsk: boolean;
  onSelect: (question: Question) => void;
}) {
  const t = boardTexts[locale];
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-1 text-left duel-wide:flex-initial">
      {GROUPS.map(([group, questions]) => (
        <section key={group} aria-label={t[group]}>
          <h3 className="mb-1 text-base leading-tight font-bold">{t[group]}</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {questions.map((question) => {
              const [short, long] = QUESTION_TEXTS[locale][question];
              const old = view.asked.find((asked) => asked.question === question);
              const answer = old && (old.answer ? t.yes : t.no);
              const on = selected === question;
              return (
                <button
                  key={question}
                  type="button"
                  aria-pressed={on}
                  aria-label={answer ? `${long} ${answer}` : long}
                  aria-disabled={!canAsk || old !== undefined}
                  onClick={() => canAsk && !old && onSelect(question)}
                  className="flex min-h-11 touch-manipulation items-center justify-between gap-1 px-2 text-left text-base leading-tight font-semibold focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-white duel-wide:text-sm lg:duel-wide:text-base"
                  style={
                    old
                      ? { backgroundColor: FACES.backDark, color: FACES.wall }
                      : {
                          backgroundColor: on ? FACES.gold : FACES.parchment,
                          color: FACES.ink,
                          boxShadow: `inset 0 -3px 0 ${FACES.parchmentDark}, 0 0 0 2px ${on ? '#ffffff' : FACES.outline}`,
                        }
                  }
                >
                  <span className="min-w-0 hyphens-auto wrap-break-word">{short}</span>
                  {answer && <strong className="text-white">{answer}</strong>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Reveal({ view, seat, names, locale }: Props) {
  const t = boardTexts[locale];
  const { lastGuess } = view;
  const people = seat === 0 ? [view.mine, view.theirs] : [view.theirs, view.mine];
  return (
    <BoardLayout>
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col items-center justify-center gap-4 text-center">
        {lastGuess && (
          <p className="text-xl leading-tight font-bold text-balance">
            {(lastGuess.right ? t.endRight : t.endWrong)(
              names[lastGuess.seat],
              nameOf(lastGuess.person),
            )}
          </p>
        )}
        <div className="flex w-full justify-center gap-4 px-1">
          {SEATS.map((who) => {
            const person = people[who];
            if (person === null || person === undefined) return null;
            return (
              <figure
                key={who}
                className="w-[min(46%,34dvh)] duel-wide:w-[min(44%,48dvh)]"
                style={{
                  backgroundColor: FACES.parchment,
                  color: FACES.ink,
                  boxShadow: `0 0 0 3px ${FACES.outline}`,
                }}
              >
                <Portrait person={person} className="block w-full" />
                <figcaption className="p-2 text-base leading-tight font-bold wrap-break-word">
                  {t.had(names[who], nameOf(person))}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </BoardLayout>
  );
}

export function Illustration() {
  return (
    <div aria-hidden className="grid w-full grid-cols-3 gap-1">
      {[13, 2, null, null, 15, 4, 6, null, 20].map((person, i) => (
        <div key={i} style={{ boxShadow: `0 0 0 1px ${FACES.outline}` }}>
          {person === null ? <Back /> : <Portrait person={person} className="block w-full" />}
        </div>
      ))}
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, Lock as LockIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

import type { BoardProps } from '../../kit/define';
import { SheetDialog } from '../../kit/dialog';
import { sheetClass, titleClass } from '../../kit/look';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import type { Locale } from '../../types';
import { ThingPicture } from './art';
import { INK, LIGHT, WALLS } from './colors';
import { HINTS, type RoomMove, type RoomView, type ThingView } from './engine';
import { ExhibitView } from './exhibit';
import { roomTexts } from './i18n';
import { Answer, Lock, PART_OF_LOCK } from './lock';
import { type Story, stories } from './stories';

function useSounds(last: RoomView['last']) {
  const heard = useRef(last?.count ?? 0);
  const count = last?.count ?? 0;
  const outcome = last?.outcome;
  useEffect(() => {
    if (count === heard.current) return;
    heard.current = count;
    playSound(outcome === 'solved' ? 'good' : outcome === 'wrong' ? 'bad' : 'flip');
  }, [count, outcome]);
}

function Room({
  view,
  story,
  open,
  locale,
  onOpen,
}: {
  view: RoomView;
  story: Story;
  open: string;
  locale: Locale;
  onOpen: (id: string) => void;
}) {
  const t = roomTexts[locale];
  const { wall, joint, shelf } = WALLS[view.room];
  return (
    <div
      role="group"
      aria-label={t.things}
      className="grid shrink-0 grid-cols-4 content-start duel-wide:grid-cols-3 gap-x-1 gap-y-1.5 border-4 p-1.5 duel-wide:min-h-0 duel-wide:w-[42%] duel-wide:max-w-xl duel-wide:overflow-y-auto sm:gap-x-2 sm:p-3"
      style={{
        borderColor: INK,
        backgroundColor: wall,
        backgroundImage: `linear-gradient(${joint} 3px, transparent 3px), linear-gradient(90deg, ${joint} 3px, transparent 3px)`,
        backgroundSize: view.room === 'lighthouse' ? '48px 24px' : '36px 100%',
      }}
    >
      {view.things.map(({ id, fresh, lock }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === open}
          onClick={() => onOpen(id)}
          className={cn(
            'relative flex min-h-19 min-w-0 cursor-pointer flex-col items-center border-3 border-transparent pt-1 text-white focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-white',
            id === open && 'bg-black/35',
          )}
          style={id === open ? { borderColor: LIGHT } : undefined}
        >
          <ThingPicture
            id={id}
            className="h-[39px] w-12 [@media(min-width:640px)_and_(min-height:640px)]:h-[78px] [@media(min-width:640px)_and_(min-height:640px)]:w-24"
          />
          <span aria-hidden className="h-1.5 w-full" style={{ background: shelf }} />
          <span className="flex flex-1 items-center text-center text-xs leading-[1.1] [@media(min-width:640px)_and_(min-height:640px)]:text-sm font-bold hyphens-auto [text-shadow:0_1px_0_#221a2c]">
            {story.things[id]!.name}
          </span>
          {lock && (
            <span
              role="img"
              aria-label={lock.answer ? t.isOpen : t.isLocked}
              className="absolute top-0.5 right-0.5 flex size-5 items-center justify-center border-2"
              style={{
                borderColor: INK,
                background: lock.answer ? '#6fbf73' : '#d9a441',
                color: INK,
              }}
            >
              {lock.answer ? (
                <Check aria-hidden size={14} strokeWidth={4} />
              ) : (
                <LockIcon aria-hidden size={12} strokeWidth={3} />
              )}
            </span>
          )}
          {fresh && (
            <span
              className="absolute top-0.5 left-0.5 border-2 px-1 text-xs leading-tight font-bold"
              style={{ borderColor: INK, background: LIGHT, color: INK }}
            >
              {t.fresh}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function Hints({
  view,
  story,
  locale,
  pending,
  onHint,
}: {
  view: RoomView;
  story: Story;
  locale: Locale;
  pending: boolean;
  onHint: (puzzle: string) => void;
}) {
  const t = roomTexts[locale];
  return (
    <div className="flex flex-col gap-5">
      <p>{t.hintIntro}</p>
      {view.hints.map(({ puzzle, taken, answer, kind }) => (
        <section key={puzzle} className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">{story.puzzles[puzzle]!.name}</h2>
          {taken > 0 && (
            <ol className="flex list-decimal flex-col gap-2 pl-5">
              {story.puzzles[puzzle]!.hints.slice(0, taken).map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ol>
          )}
          {answer && (
            <div className="flex flex-col gap-2">
              <p className="font-bold">{t.solution}</p>
              <Answer answer={answer} puzzle={puzzle} kind={kind} locale={locale} />
            </div>
          )}
          {taken < HINTS && (
            <ActionButton variant="plain" disabled={pending} onClick={() => onHint(puzzle)}>
              {t.takeHint[taken]}
            </ActionButton>
          )}
        </section>
      ))}
    </div>
  );
}

const firstOpen = (things: ThingView[]) => (things.find(({ fresh }) => fresh) ?? things[0]!).id;

export default function Board(props: BoardProps<RoomView, RoomMove>) {
  const { view, isActive, locale, onMove, pending, clock } = props;
  const t = roomTexts[locale];
  const story = stories[locale][view.room];
  const [open, setOpen] = useState(() => firstOpen(view.things));
  const [asking, setAsking] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useSounds(view.last);

  const thing = view.things.find(({ id }) => id === open) ?? view.things[0]!;
  const { exhibit, lock } = thing;
  const texts = story.things[thing.id]!;
  const thingName = (id: string) => story.things[id]?.name ?? story.puzzles[id]?.name ?? '';

  return (
    <div
      lang={locale}
      className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 duel-wide:flex-row"
    >
      <Room
        view={view}
        story={story}
        open={thing.id}
        locale={locale}
        onOpen={(id) => {
          setOpen(id);
          panel.current?.scrollTo({ top: 0 });
        }}
      />
      <div className={cn(sheetClass, 'flex min-h-0 min-w-0 flex-1 flex-col')}>
        <div
          ref={panel}
          className="relative -mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-1"
        >
          <section
            key={thing.id}
            aria-labelledby="fluchtraum-thing"
            className="mx-auto flex max-w-xl flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 id="fluchtraum-thing" className={cn(titleClass, 'pt-1 text-xl leading-tight')}>
                {texts.name}
              </h2>
              {isActive && (
                <button
                  type="button"
                  onClick={() => setAsking(true)}
                  className="-mt-1 flex min-h-11 shrink-0 cursor-pointer items-center gap-1 px-2 font-bold underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-current"
                >
                  <Lightbulb aria-hidden size={18} strokeWidth={2.5} />
                  {t.hint}
                </button>
              )}
            </div>
            {view.solved.length === 0 && thing === view.things[0] && (
              <p className="border-l-4 pl-3 text-sm" style={{ borderColor: INK }}>
                {story.intro} <strong>{t.youAre(story.place[view.side])}</strong>
              </p>
            )}
            <p>{texts.text}</p>
            {exhibit && !(lock && PART_OF_LOCK.has(exhibit.type)) && (
              <ExhibitView exhibit={exhibit} locale={locale} thingName={thingName} />
            )}
            {lock && (
              <Lock
                key={lock.puzzle}
                lock={lock}
                exhibit={exhibit}
                locale={locale}
                clock={clock}
                pending={pending || !isActive}
                onTry={(answer) => onMove({ type: 'try', puzzle: lock.puzzle, answer })}
              />
            )}
          </section>
        </div>
      </div>
      <SheetDialog
        open={asking}
        onOpenChange={setAsking}
        title={t.hints}
        locale={locale}
        footer={
          <ActionButton data-autofocus onClick={() => setAsking(false)}>
            {t.close}
          </ActionButton>
        }
      >
        <Hints
          view={view}
          story={story}
          locale={locale}
          pending={pending}
          onHint={(puzzle) => onMove({ type: 'hint', puzzle })}
        />
      </SheetDialog>
    </div>
  );
}

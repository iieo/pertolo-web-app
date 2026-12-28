'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Gavel, NotebookPen, Users } from 'lucide-react';

import { VillageScene } from '@/components/pixel/VillageScene';
import { SheetDialog } from '@/duels/kit/dialog';
import { panelClass, sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { countedDay, dayKey, useOnTime } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { playAreaClass } from '../../kit/layout';
import { Stars } from '../../kit/level-select';
import { playSound } from '../../kit/settings';
import { Notebook } from './book';
import { dossierOf } from './dossier';
import { Solver } from './engine';
import { gameTexts } from './i18n';
import { PlaceIcon, Portrait, Refutal, Truth } from './parts';
import {
  complete,
  dailyRun,
  endlessRun,
  mayHint,
  openStory,
  type Progress,
  type Run,
  starsOf,
  storyRun,
} from './save';
import { STORY } from './story';

const DUSK = 0.4;

export default function Play(props: PlayProps<Progress, Run>) {
  // Every case starts with a clean table.
  const { run } = props;
  return <CasePlay key={`${run.mode} ${run.index} ${run.seed} ${run.solved}`} {...props} />;
}

function CasePlay({
  locale,
  run,
  setRun,
  progress,
  setProgress,
  finish,
  calm,
  paused,
}: PlayProps<Progress, Run>) {
  const t = gameTexts[locale];
  const { mode, index, seed, level, crime } = run;
  const dossier = useMemo(
    () => dossierOf({ mode, index, seed, level, crime } as Run, locale),
    [mode, index, seed, level, crime, locale],
  );
  const solver = useMemo(() => new Solver(dossier), [dossier]);
  const { suspects, spots, claims, words, culprit } = dossier;
  const [view, setView] = useState<'village' | 'book'>('village');
  /** The person in front of you, null at the scene of the crime. */
  const [talking, setTalking] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [accusing, setAccusing] = useState(false);
  const [accused, setAccused] = useState<number | null>(null);
  /** Somebody who is proven innocent, by a hint or by a wrong accusation. */
  const [proof, setProof] = useState<{ who: number; by: 'hint' | 'wrong' } | null>(null);
  const [over, setOver] = useState(false);
  useOnTime(run, setRun);
  const book = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const out = [...run.hints, ...run.wrong];

  const talkTo = (who: number | null) => {
    setTalking(who);
    playSound('flip');
    card.current?.scrollTo(0, 0);
    if (who !== null) {
      setRun((old) => (old.heard.includes(who) ? old : { ...old, heard: [...old.heard, who] }));
    }
    const block = book.current?.querySelector(who === null ? '#book-clues' : `#book-${who}`);
    if (block && book.current) {
      const top = block.getBoundingClientRect().top - book.current.getBoundingClientRect().top;
      book.current.scrollBy({ top: top - 8, behavior: calm ? 'auto' : 'smooth' });
    }
  };
  const turnPage = (by: number) => {
    const page = ((talking ?? -1) + 1 + by + suspects.length + 1) % (suspects.length + 1);
    talkTo(page === 0 ? null : page - 1);
  };

  const compare = () => {
    const group = [...run.picked].sort((a, b) => a - b);
    if (!solver.clash(group)) {
      playSound('bad');
      return setMessage(t.noClash);
    }
    playSound('good');
    // The liar is somebody without whose words the rest could be true.
    const liars = [...new Set(group.flatMap((i) => claims[i]!.by ?? []))].filter(
      (who) =>
        solver.count(
          who,
          group.filter((i) => claims[i]!.by !== who),
        ) > 0,
    );
    setMessage(t.clash(liars.map((who) => suspects[who]!.name)));
    setRun((old) => ({
      ...old,
      picked: [],
      found: old.found.some((other) => other.join() === group.join())
        ? old.found
        : [...old.found, group].slice(-30),
    }));
  };

  const hint = () => {
    const left = suspects
      .map((_, who) => who)
      .filter((who) => who !== culprit && !out.includes(who))
      .map((who) => ({ who, size: solver.contradiction(who).length }))
      .sort((a, b) => a.size - b.size)[0];
    if (!left) return setMessage(t.hintNone);
    if (!mayHint(run)) return setMessage(t.hintOnce);
    setRun((old) => ({ ...old, hints: [...old.hints, left.who] }));
    setProof({ who: left.who, by: 'hint' });
  };

  const accuse = (who: number) => {
    setAccusing(false);
    setAccused(null);
    const name = suspects[culprit]!.name;
    if (who === culprit) {
      const today = dayKey();
      const counted = countedDay(run, progress.streak);
      setOver(true);
      setView('village');
      setTalking(culprit);
      const after = complete(progress, run, counted);
      setProgress((old) => complete(old, run, counted));
      const story = openStory(after);
      const next =
        mode === 'endless'
          ? { label: t.nextEndless, run: endlessRun(seed, run.solved + 1, run.lives) }
          : mode === 'story' && story !== null
            ? { label: t.nextStory, run: storyRun(story) }
            : !after.days[today]
              ? { label: t.nextDaily, run: dailyRun(today) }
              : story !== null
                ? { label: t.nextStory, run: storyRun(story) }
                : undefined;
      finish(
        {
          title: t.won(name),
          outcome: 'won',
          score: mode === 'endless' ? run.solved + 1 : undefined,
          text: mode === 'story' && index === STORY.length - 1 ? t.storyDone : undefined,
          extra: (
            <div className="flex flex-col gap-3">
              {mode === 'endless' ? (
                <p className="text-lg">{t.badges(run.lives)}.</p>
              ) : (
                <Stars count={starsOf(run)} size={36} locale={locale} />
              )}
              <Truth dossier={dossier} locale={locale} />
            </div>
          ),
          next,
          again: null,
        },
        calm ? 300 : 1400,
      );
      return;
    }
    const lives = mode === 'endless' ? run.lives - 1 : run.lives;
    if (lives === 0) {
      setOver(true);
      setProgress((old) => ({ ...old, shift: undefined }));
      finish({
        title: t.lost,
        text: t.lostText(name),
        outcome: 'lost',
        score: run.solved,
        lines: [{ label: t.solved, value: String(run.solved) }],
        extra: <Truth dossier={dossier} locale={locale} />,
        again: (fresh) => endlessRun(fresh.seed),
      });
      return;
    }
    playSound('bad');
    setRun((old) => ({
      ...old,
      lives,
      wrong: old.wrong.includes(who) ? old.wrong : [...old.wrong, who],
    }));
    setProof({ who, by: 'wrong' });
  };

  const players = useMemo(
    () =>
      suspects.map((person, who) => ({
        id: String(who),
        name: person.name,
        seed: person.figure,
        voted: !run.heard.includes(who),
        highlighted: talking === who,
        tone: over && who === culprit ? ('berry' as const) : ('honey' as const),
      })),
    [suspects, run.heard, talking, over, culprit],
  );
  const against = proof ? solver.contradiction(proof.who) : [];
  const title =
    mode === 'story'
      ? `${index + 1}. ${dossier.title}`
      : mode === 'endless'
        ? `${run.solved + 1}. ${dossier.title}`
        : dossier.title;
  const person = talking === null ? null : suspects[talking]!;
  const said = claims.flatMap((claim, i) => (claim.by === talking ? [i] : []));
  const tab = 'min-h-12 min-w-0 gap-1.5 px-1 text-base min-[400px]:text-lg';

  return (
    <div
      className={cn(
        playAreaClass,
        'absolute inset-0 grid grid-rows-[auto_minmax(0,1fr)_auto] gap-2 duel-wide:grid-cols-2 duel-wide:gap-x-4 lg:duel-wide:grid-cols-[minmax(0,1fr)_34rem]',
      )}
    >
      <div className={cn(panelClass, 'relative z-10 px-3 py-2')}>
        <h1
          data-game-focus
          tabIndex={-1}
          className={cn(
            titleClass,
            'text-xl leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon)',
          )}
        >
          {title}
        </h1>
        <p className="mt-0.5 flex items-center gap-2 text-base leading-snug text-(--px-on-wood)">
          <PlaceIcon place={spots[dossier.place]!} size={20} />
          {t.where(spots[dossier.place]!.at[locale], dossier.atHour(dossier.hour))}
        </p>
        {mode === 'endless' && <p className="text-base">{t.badges(run.lives)}</p>}
      </div>

      <div
        className={cn(
          'relative flex min-h-0 flex-col duel-wide:col-start-1 duel-wide:row-start-2 duel-wide:flex',
          view === 'book' && 'hidden',
        )}
      >
        <div className="relative -mx-3 min-h-0 flex-1">
          <VillageScene
            label={t.suspects}
            players={players}
            daylight={DUSK}
            pace={calm ? 'still' : 'quiet'}
            covered={paused || accusing || proof !== null}
            onSelect={over ? undefined : (id) => talkTo(Number(id))}
            describe={({ id, name }) =>
              out.includes(Number(id))
                ? t.excluded(name)
                : run.heard.includes(Number(id))
                  ? name
                  : t.notHeard(name)
            }
          />
        </div>
        <section
          className={cn(
            sheetClass,
            'relative z-10 flex h-[46%] shrink-0 flex-col p-0 duel-wide:hidden',
          )}
        >
          <div className="flex items-center gap-2 px-1 pt-1">
            <PageButton label={t.back} onClick={() => turnPage(-1)}>
              <ChevronLeft size={26} strokeWidth={3} aria-hidden />
            </PageButton>
            <h2
              aria-live="polite"
              className="flex min-w-0 flex-1 items-center justify-center gap-2 text-lg leading-tight"
            >
              {person && <Portrait person={person} />}
              <span className="min-w-0">
                <span className={cn(titleClass, 'block text-xl leading-tight')}>
                  {person?.name ?? t.scene}
                </span>
                {person?.job[locale]}
              </span>
            </h2>
            <PageButton label={t.next} onClick={() => turnPage(1)}>
              <ChevronRight size={26} strokeWidth={3} aria-hidden />
            </PageButton>
          </div>
          <div
            ref={card}
            tabIndex={0}
            role="group"
            aria-label={person?.name ?? t.scene}
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 pt-1 pb-3 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-(--px-ink)"
          >
            {person === null ? (
              <Scene dossier={dossier} words={words} said={said} locale={locale} />
            ) : (
              <>
                {said.map((i) => (
                  <p key={i} className="text-lg leading-snug">
                    {words[i]}
                  </p>
                ))}
                {dossier.remarks[talking!] && (
                  <p className="text-lg leading-snug italic">{dossier.remarks[talking!]}</p>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      <div
        ref={book}
        className={cn(
          'relative z-10 min-h-0 overflow-y-auto overscroll-contain duel-wide:col-start-2 duel-wide:row-span-3 duel-wide:row-start-1 duel-wide:mt-10 duel-wide:block',
          view === 'village' && 'hidden',
        )}
      >
        <section className={cn(sheetClass, 'mb-3 hidden flex-col gap-2 p-3 duel-wide:flex')}>
          <h2 className={cn(titleClass, 'text-xl')}>{t.scene}</h2>
          <Scene dossier={dossier} words={words} said={[]} locale={locale} />
        </section>
        <Notebook
          dossier={dossier}
          run={run}
          setRun={(change) => {
            setMessage('');
            setRun(change);
          }}
          locale={locale}
          onCompare={compare}
          onHint={hint}
          message={message}
        />
      </div>

      <div className="relative z-10 grid grid-cols-2 gap-2 duel-wide:col-start-1 duel-wide:row-start-3 duel-wide:grid-cols-1">
        <ActionButton
          variant="plain"
          onClick={() => setView(view === 'village' ? 'book' : 'village')}
          className={cn(tab, 'duel-wide:hidden')}
        >
          {view === 'village' ? (
            <NotebookPen size={20} aria-hidden />
          ) : (
            <Users size={20} aria-hidden />
          )}
          {view === 'village' ? t.book : t.village}
        </ActionButton>
        <ActionButton onClick={() => setAccusing(true)} disabled={over} className={tab}>
          <Gavel size={20} aria-hidden />
          {t.accuse}
        </ActionButton>
      </div>

      <SheetDialog
        open={accusing}
        onOpenChange={setAccusing}
        title={t.accuseTitle}
        locale={locale}
        footer={
          <div className="grid gap-2">
            <ActionButton
              disabled={accused === null}
              onClick={() => accused !== null && accuse(accused)}
            >
              {accused === null ? t.pickOne : t.accuseName(suspects[accused]!.name)}
            </ActionButton>
            <ActionButton variant="plain" onClick={() => setAccusing(false)}>
              {t.notYet}
            </ActionButton>
          </div>
        }
      >
        <p className="mb-3 text-lg leading-snug">
          {mode === 'endless' ? t.accuseHelpEndless : t.accuseHelp}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {suspects.map((suspect, who) => (
            <button
              key={suspect.name}
              type="button"
              aria-pressed={accused === who}
              disabled={out.includes(who)}
              aria-label={out.includes(who) ? t.excluded(suspect.name) : undefined}
              onClick={() => setAccused(who)}
              className={cn(
                'flex min-h-14 cursor-pointer items-center gap-2 border-3 p-1 text-left text-lg leading-tight font-bold focus-visible:outline-3 focus-visible:outline-(--px-ink) disabled:cursor-default disabled:line-through',
                accused === who
                  ? 'border-(--px-ink) bg-(--px-honey)'
                  : 'border-(--px-parchment-dark) bg-(--px-parchment-light)',
              )}
            >
              <Portrait person={suspect} />
              {suspect.name}
            </button>
          ))}
        </div>
      </SheetDialog>

      <SheetDialog
        open={proof !== null}
        onOpenChange={(open) => !open && setProof(null)}
        title={
          proof
            ? (proof.by === 'wrong' ? t.wrongTitle : t.hintTitle)(suspects[proof.who]!.name)
            : ''
        }
        locale={locale}
        footer={
          <ActionButton data-autofocus onClick={() => setProof(null)}>
            {t.goOn}
          </ActionButton>
        }
      >
        {proof && (
          <Refutal
            dossier={dossier}
            suspect={proof.who}
            against={against}
            broken={solver.brokenHour(proof.who, against)}
            locale={locale}
          />
        )}
      </SheetDialog>
    </div>
  );
}

function Scene({
  dossier,
  words,
  said,
  locale,
}: {
  dossier: ReturnType<typeof dossierOf>;
  words: readonly string[];
  said: readonly number[];
  locale: PlayProps<Progress, Run>['locale'];
}) {
  const t = gameTexts[locale];
  return (
    <>
      <p className="text-lg leading-snug">{dossier.what}</p>
      {said.length > 0 && (
        <ul className="flex flex-col gap-2">
          {said.map((i) => (
            <li key={i} className="border-l-4 border-(--px-leaf) pl-3 text-lg leading-snug">
              {words[i]}
            </li>
          ))}
        </ul>
      )}
      {dossier.lesson && (
        <p className="bg-(--px-parchment-dark)/45 p-2 text-lg leading-snug">
          <strong>{t.lesson}:</strong> {dossier.lesson}
        </p>
      )}
    </>
  );
}

function PageButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-12 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-(--px-ink)"
    >
      {children}
    </button>
  );
}

'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { DUEL_GROUPS, type DuelGroup, DUELS, type DuelSlug } from '@/duels/catalog';
import { LanguageChoice } from '@/duels/kit/choice';
import { KIT_TEXTS } from '@/duels/kit/i18n';
import { jumpTo } from '@/duels/kit/jump';
import { setLocale, useLocale } from '@/duels/kit/locale';
import {
  bigButtonClass,
  panelClass,
  textFieldClass,
  titleClass,
  titleOnNightClass,
} from '@/duels/kit/look';
import { BackTo, NightPage } from '@/duels/kit/night-page';
import { DuelPicture } from '@/duels/kit/picture';
import { ActionButton } from '@/duels/kit/ui';
import { ONLINE_ENABLED } from '@/duels/online';
import type { Locale } from '@/duels/types';
import { cn } from '@/lib/utils';

import { matchesSearch } from './search';

/** The sign in front of each group. */
const GROUP_PICTURES: Record<DuelGroup, DuelSlug> = {
  tactics: 'schach',
  chance: 'kniffel',
  words: 'wortduell',
  skill: 'darts',
  adventure: 'bombe',
};

const READY = DUELS.filter((duel) => duel.ready);
/** A short list needs no search field. */
const SEARCH_FROM = 12;

/** The search lives in the history entry, so it is still there after a look at a game. */
const QUERY_KEY = 'duelSearch';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

function readQuery(): string {
  const saved: unknown = window.history.state?.[QUERY_KEY];
  return typeof saved === 'string' ? saved : '';
}

function saveQuery(query: string) {
  window.history.replaceState({ ...window.history.state, [QUERY_KEY]: query }, '');
  listeners.forEach((listener) => listener());
}

export function Overview() {
  const locale = useLocale();
  const t = KIT_TEXTS[locale];
  const id = useId();
  const router = useRouter();
  const query = useSyncExternalStore(subscribe, readQuery, () => '');
  const searching = query.trim() !== '';
  const shown = READY.filter((duel) => matchesSearch(duel, query, locale));

  const groups = DUEL_GROUPS.map((group) => ({
    ...group,
    duels: shown.filter((duel) => duel.group === group.key),
  })).filter((group) => group.duels.length > 0);

  const startRandom = () => {
    const from = shown.length > 0 ? shown : READY;
    const duel = from[Math.floor(Math.random() * from.length)];
    if (duel) router.push(`/duels/${duel.slug}`);
  };

  /** How long, and what one phone means for this game. */
  const facts = (duel: (typeof READY)[number]) =>
    [
      t.shortMinutes(duel.minutes),
      duel.sharedScreen ? t.tagShared : duel.privacy === 'handover' ? t.tagHandover : null,
      ONLINE_ENABLED && !duel.online ? t.tagOnePhone : null,
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <NightPage locale={locale} className="pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <div className="mx-auto w-full max-w-6xl">
        <BackTo href="/">{t.allGames}</BackTo>
        <main>
          <header className="mt-2 px-1">
            <h1 className={cn(titleOnNightClass, 'text-4xl leading-none sm:text-5xl lg:text-6xl')}>
              {t.overviewTitle}
            </h1>
            <p className="mt-2 text-lg leading-snug lg:text-xl">
              {ONLINE_ENABLED ? t.overviewTextOnline : t.overviewText}
            </p>
          </header>

          <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
            <div className={cn(panelClass, 'flex flex-col gap-3')}>
              <ActionButton
                onClick={startRandom}
                aria-describedby={`${id}-random`}
                className={bigButtonClass}
              >
                {t.randomGame}
              </ActionButton>
              <p id={`${id}-random`} className="text-center text-base leading-snug text-balance">
                {t.randomHint}
              </p>
            </div>
            <div className={cn(panelClass, 'py-2')}>
              <LanguageChoice label={t.language} value={locale} onChange={setLocale} />
              {ONLINE_ENABLED && <CodeForm locale={locale} />}
            </div>
          </div>

          {READY.length >= SEARCH_FROM && (
            <div className="mt-6 grid items-end gap-4 md:grid-cols-2">
              <div>
                <label htmlFor={`${id}-search`} className="mb-1.5 block text-lg font-bold">
                  {t.search}
                </label>
                <input
                  id={`${id}-search`}
                  type="search"
                  value={query}
                  onChange={(e) => saveQuery(e.target.value)}
                  autoComplete="off"
                  enterKeyHint="search"
                  className={textFieldClass}
                />
              </div>
              {!searching && (
                <nav
                  aria-label={t.jumpTo}
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5"
                >
                  {groups.map((group) => (
                    <a
                      key={group.key}
                      href={`#${group.key}`}
                      onClick={(e) => jumpTo(e, group.key)}
                      className={cn(
                        panelClass,
                        'flex min-h-13 min-w-0 items-center gap-2 p-2 text-base leading-tight font-bold hover:[--face:#5d4034] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon) md:flex-col md:justify-center md:gap-1 md:text-center',
                      )}
                    >
                      <DuelPicture slug={GROUP_PICTURES[group.key]} scale={1.25} />
                      <span className="min-w-0 wrap-break-word">{group.title[locale]}</span>
                    </a>
                  ))}
                </nav>
              )}
            </div>
          )}
          <p role="status" className={shown.length === 0 ? 'mt-6 text-lg font-bold' : 'sr-only'}>
            {shown.length === 0 ? t.noMatch : searching ? t.found(shown.length) : ''}
          </p>

          {groups.map((group) => (
            <section key={group.key} aria-labelledby={group.key} className="mt-9">
              <h2
                id={group.key}
                tabIndex={-1}
                className={cn(
                  titleOnNightClass,
                  'mb-3 scroll-mt-4 px-1 text-2xl focus:outline-none md:text-3xl',
                )}
              >
                {group.title[locale]}
              </h2>
              <ul className="grid gap-2 md:grid-cols-2 md:gap-3 lg:grid-cols-3">
                {group.duels.map((duel) => (
                  <li key={duel.slug}>
                    <Link
                      href={`/duels/${duel.slug}`}
                      prefetch={false}
                      className={cn(
                        panelClass,
                        'flex h-full items-center gap-3 p-3 hover:[--face:#5d4034] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon) active:translate-y-0.5',
                      )}
                    >
                      <DuelPicture slug={duel.slug} />
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(titleClass, 'block text-xl leading-tight wrap-break-word')}
                        >
                          {duel.shyTitle?.[locale] ?? duel.title[locale]}
                        </span>
                        <span className="block text-base leading-tight">
                          {duel.description[locale]}
                        </span>
                        <span className="mt-1 block text-base leading-tight font-bold text-(--px-honey)">
                          {facts(duel)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </main>
      </div>
    </NightPage>
  );
}

function CodeForm({ locale }: { locale: Locale }) {
  const t = KIT_TEXTS[locale];
  const id = useId();
  const router = useRouter();
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);

  return (
    <form
      noValidate
      className="border-t-2 border-(--px-wood-dark) py-3"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = code.trim().toUpperCase();
        if (/^[A-Z]{6}$/.test(clean)) router.push(`/duels/room/${clean}`);
        else setInvalid(true);
      }}
    >
      <label htmlFor={id} className="mb-1.5 block text-lg leading-tight font-bold">
        {t.codeLabel}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setInvalid(false);
          }}
          maxLength={8}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          className={`${textFieldClass} min-w-0 flex-1 uppercase`}
        />
        <ActionButton variant="plain" type="submit">
          {t.codeButton}
        </ActionButton>
      </div>
      {invalid && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-base font-bold">
          {t.codeInvalid}
        </p>
      )}
    </form>
  );
}

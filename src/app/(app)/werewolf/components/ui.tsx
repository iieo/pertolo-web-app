'use client';

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Menu, X } from 'lucide-react';

import {
  enterFullscreen,
  exitFullscreen,
  useFullscreenSupported,
  useIsFullscreen,
} from '@/components/game/fullscreen';
import { useScrollLock, useThemeColor } from '@/components/game/hooks';
import {
  type Look,
  PixelButton,
  PixelPanel,
  PixelPerson,
  PixelRoot,
  PixelTitle,
} from '@/components/pixel';
import { cn } from '@/lib/utils';

import { errorMessage, LOCALES } from '../i18n';
import { ROLE_INFO, ROLES, type Team } from '../lib/roles';
import { useCalm } from './calm';
import { useI18n } from './locale';
import { useRoom } from './room-context';
import { type Marks, type Pick, useStageCover, useStageInset, useStageWish } from './stage';

const NIGHT_SKY = '#151222';
/** Above this the figures get small, so choosing starts with the list. */
const LIST_FIRST_FROM = 13;

const focusRing =
  'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current';

/** Second colour of a text on parchment and wood, both above 4.5:1. */
export const softText = 'text-[color-mix(in_srgb,currentColor_82%,transparent)]';

export const textButtonClass = cn(
  'inline-flex min-h-12 cursor-pointer items-center px-1 text-lg font-bold underline underline-offset-4 disabled:opacity-60',
  focusRing,
);

export const inputClass =
  'h-14 w-full border-3 border-[#80573f] bg-[#fdf4dc] px-4 text-xl text-[#36232a] placeholder:text-[#6a4a41] focus-visible:border-[#2b1c1d] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2b1c1d]';

function useMedia(query: string) {
  return useSyncExternalStore(
    useCallback(
      (listener) => {
        const media = window.matchMedia(query);
        media.addEventListener('change', listener);
        return () => media.removeEventListener('change', listener);
      },
      [query],
    ),
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Controls stand beside the village instead of below it. */
export const useWide = () => useMedia('(orientation: landscape) and (min-width: 640px)');

const pixelLetters = { fontFamily: 'var(--px-font-letters), monospace' };

/**
 * The ring of the kit is cream and lies outside: invisible on parchment, cut off in a list. This one
 * lies inside in the colour of the text. The figures (placed by `style`) and `focusRing` keep theirs.
 */
const buttonRing =
  '[&_button:not([style],[class*=focus-visible]):focus-visible]:outline-3! [&_button:not([style],[class*=focus-visible]):focus-visible]:-outline-offset-6! [&_button:not([style],[class*=focus-visible]):focus-visible]:outline-current!';

/** Fonts and colours for everything of this game. */
export function Root({ children, lang }: { children: React.ReactNode; lang: string }) {
  useThemeColor(NIGHT_SKY);
  return (
    <PixelRoot
      lang={lang}
      // Pixel letters only in titles: names, codes and buttons have to be read at a glance
      style={{ '--px-font-title': 'var(--px-font-text)' } as React.CSSProperties}
      className={cn('min-h-dvh [&_button]:text-[1.3rem]!', buttonRing)}
    >
      {children}
    </PixelRoot>
  );
}

/** Tells the village which part of the window is free. Small changes do not move it. */
function useMeasuredInset(
  head: React.RefObject<HTMLElement | null>,
  panel: React.RefObject<HTMLElement | null>,
  wide: boolean,
) {
  const setInset = useStageInset();
  useLayoutEffect(() => {
    let shown: { top: number; bottom: number; left: number } | null = null;
    const measure = () => {
      if (!head.current || !panel.current) return;
      const top = head.current.getBoundingClientRect();
      const box = panel.current.getBoundingClientRect();
      const next = wide
        ? { top: 8, bottom: 8, left: Math.round(box.right) + 12 }
        : {
            top: Math.round(top.bottom),
            bottom: Math.ceil((window.innerHeight - box.top + 6) / 16) * 16,
            left: 0,
          };
      const grown = shown ? next.bottom - shown.bottom : 1;
      if (shown && grown <= 0 && grown > -64 && next.left === shown.left && next.top === shown.top)
        return;
      shown = next;
      setInset(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (head.current) observer.observe(head.current);
    if (panel.current) observer.observe(panel.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [head, panel, wide, setInset]);
}

/**
 * Layout of every phase of a running game. The village is the stage, `children` is the one
 * instruction in the dialogue box, `footer` the controls. With `pick` people are chosen by tapping
 * their figure or in a list, both change the same selection.
 */
export function GameScreen({
  title,
  speaker,
  children,
  extra,
  footer,
  actions,
  pick,
  notes,
  marks,
  pendingIds,
  asleepIds,
  lively = false,
  settled = false,
  showRole = true,
}: {
  title: string;
  speaker?: string;
  children: React.ReactNode;
  /** Longer content below the instruction, scrolls. */
  extra?: React.ReactNode;
  footer?: React.ReactNode;
  /** Smaller buttons in one row. */
  actions?: React.ReactNode;
  pick?: Pick;
  /** Second line in the list, by player. */
  notes?: Record<string, string>;
  marks?: Marks;
  pendingIds?: string[];
  asleepIds?: string[];
  lively?: boolean;
  /** The choice is made: the list steps back for the village. */
  settled?: boolean;
  showRole?: boolean;
}) {
  useScrollLock();
  const { t, view, game } = useRoom();
  const wide = useWide();
  const roomy = useMedia('(min-width: 1000px) and (min-height: 700px)');
  const [asList, setAsList] = useState(view.players.length >= LIST_FIRST_FROM);
  const [wasSettled, setWasSettled] = useState(settled);
  if (settled !== wasSettled) {
    setWasSettled(settled);
    if (settled) setAsList(false);
  }
  /** A phone on its side: no height for a list below the text, so it lies on the village. */
  const low = useMedia('(max-height: 520px)') && wide;
  const list = pick && (asList || roomy);
  const head = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const born = useRef(0);
  useMeasuredInset(head, panel, wide);
  useStageWish({ pick, marks, pendingIds, asleepIds, lively, covered: Boolean(list && low) });
  useEffect(() => {
    born.current = performance.now();
  }, []);

  const night = game?.phase === 'night';
  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex h-dvh touch-manipulation flex-col overflow-hidden select-none"
      // A tap that was meant for the screen before must not press a new button at the same place
      onClickCapture={(e) => {
        if (performance.now() - born.current < 350) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)]',
          wide ? 'w-[clamp(20rem,43vw,27rem)]' : 'pr-[env(safe-area-inset-right)]',
        )}
      >
        <GameHeader ref={head} title={title} showRole={showRole} />
        <div
          ref={panel}
          className={cn(
            'pointer-events-auto mt-auto flex min-h-0 w-full flex-col gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]',
            !wide && 'mx-auto max-w-lg',
            !wide && (list || extra ? 'max-h-[66dvh]' : 'max-h-[56dvh]'),
          )}
        >
          <PixelPanel
            look={night ? 'dark' : 'parchment'}
            className={cn('flex min-h-16 flex-col', speaker && !low && 'mt-6')}
            style={{ padding: speaker && !low ? '20px 16px 14px' : '14px 16px' }}
          >
            {speaker && !low && (
              <p
                aria-hidden
                className="absolute -top-5 left-4 bg-[#4e342b] px-3 py-1 text-lg leading-tight font-bold text-[#faecce] shadow-[0_0_0_3px_#2b1c1d]"
                style={{ fontFamily: 'var(--px-font-title)' }}
              >
                {speaker}
              </p>
            )}
            <div className="flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain text-xl leading-snug wrap-break-word">
              {children}
              {(!list || roomy) && extra}
            </div>
          </PixelPanel>
          {list && !low && (
            <PickList
              pick={pick}
              notes={notes}
              className={cn(
                'content-start shrink-9999 overflow-y-auto',
                pick.ids.length > 2 ? 'min-h-32' : 'min-h-16',
              )}
            />
          )}
          {(actions || (pick && !roomy)) && (
            <div className="flex shrink-0 gap-0 [&>*]:flex-1">
              {pick && !roomy && (
                <SmallButton onClick={() => setAsList((on) => !on)}>
                  {asList ? t.showVillage : t.showList}
                </SmallButton>
              )}
              {actions}
            </div>
          )}
          {footer && <div className="flex shrink-0 flex-col">{footer}</div>}
        </div>
      </div>
      {list && low && (
        <PickList
          pick={pick}
          notes={notes}
          className="pointer-events-auto absolute inset-y-0 right-[env(safe-area-inset-right)] left-[calc(clamp(20rem,43vw,27rem)+env(safe-area-inset-left))] content-start overflow-y-auto bg-[#151222] p-2"
        />
      )}
    </div>
  );
}

export function SmallButton(props: React.ComponentProps<typeof PixelButton>) {
  return <PixelButton look="secondary" {...props} className={cn('px-2!', props.className)} />;
}

/** Centered line between the buttons, readable on the village. */
export function FooterNote({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className="mx-1.5 my-1 bg-[#2b1c1d] px-3 py-2 text-center text-lg leading-snug font-bold text-[#faecce] empty:hidden"
      {...props}
    >
      {children}
    </p>
  );
}

function PickList({
  pick,
  notes,
  className,
}: {
  pick: Pick;
  notes?: Record<string, string>;
  className?: string;
}) {
  const { name, view, t } = useRoom();
  return (
    <div
      role="group"
      aria-label={pick.label}
      className={cn('grid auto-rows-max grid-cols-2 overscroll-contain', className)}
    >
      {pick.ids.map((id) => (
        <PersonButton
          key={id}
          name={name(id)}
          sub={[id === view.meId && t.you, notes?.[id]].filter(Boolean).join(', ')}
          selected={pick.selected.includes(id)}
          onClick={() => pick.onToggle(id)}
        />
      ))}
    </div>
  );
}

export function PersonButton({
  name,
  sub,
  label,
  selected,
  disabled,
  onClick,
}: {
  name: string;
  sub?: string;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <PixelButton
      look="secondary"
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className="min-h-14! min-w-0 justify-start! p-1.5! pr-2! text-left!"
    >
      <Face name={name} />
      <span className="min-w-0 flex-1" style={{ fontFamily: 'var(--px-font-text)' }}>
        <span className="block text-lg leading-tight font-bold wrap-anywhere">{name}</span>
        {sub && <span className="block text-base leading-tight font-normal">{sub}</span>}
      </span>
    </PixelButton>
  );
}

/** The head of the figure in the village, so that names and figures belong together. */
export function Face({ name, alive = true }: { name: string; alive?: boolean }) {
  return (
    <span aria-hidden className="block h-11 w-8 shrink-0">
      <PixelPerson seed={name} look={useLook(name)} alive={alive} scale={1} />
    </span>
  );
}

function useLook(name: string): Look | undefined {
  return useRoom().looks.get(name);
}

const iconButton = cn(
  'flex size-12 shrink-0 cursor-pointer items-center justify-center bg-transparent',
  focusRing,
);

function GameHeader({
  ref,
  title,
  showRole,
}: {
  ref: React.Ref<HTMLElement>;
  title: string;
  showRole: boolean;
}) {
  const { game, roleButton } = useRoom();
  return (
    <header
      ref={ref}
      className="flex w-full shrink-0 items-center justify-between gap-1 pt-1 pl-3 [&_button]:pointer-events-auto"
    >
      <PixelTitle
        small
        style={pixelLetters}
        className="min-w-0 flex-1 wrap-break-word hyphens-auto max-[480px]:text-[1.35rem]! landscape:text-[1.35rem]! lg:text-[1.75rem]!"
      >
        {title}
      </PixelTitle>
      <div className="flex shrink-0 items-center">
        {showRole && game?.me && roleButton}
        <MenuButton />
      </div>
    </header>
  );
}

/** Everything that is not needed for playing: motion, sound, rules, leaving. */
export function MenuButton() {
  const { t, view, narration, quit } = useRoom();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<'no' | 'ask' | 'busy'>('no');
  const close = () => {
    setOpen(false);
    setLeaving('no');
  };
  const canFull = useFullscreenSupported();
  const isFull = useIsFullscreen();

  return (
    <>
      <PixelButton
        look="secondary"
        aria-label={t.menu}
        className="min-h-12! min-w-12! p-0!"
        onClick={() => setOpen(true)}
      >
        <Menu size={24} aria-hidden />
      </PixelButton>
      {open && (
        <Sheet title={leaving === 'no' ? t.menu : t.quitTitle} onClose={close}>
          {leaving === 'no' ? (
            <div className="flex flex-col gap-1">
              <CalmSwitch />
              {view.isHost && narration.supported && (
                <Switch
                  label={t.narration}
                  hint={t.narrationHint}
                  on={narration.enabled}
                  onChange={narration.toggle}
                />
              )}
              <LocaleToggle />
              {canFull && (
                <PixelButton
                  look="secondary"
                  onClick={() => {
                    // Fullscreen would lie on top of the open dialog
                    close();
                    void (isFull ? exitFullscreen() : enterFullscreen());
                  }}
                >
                  {isFull ? t.fullscreenOff : t.fullscreenOn}
                </PixelButton>
              )}
              <RulesButton wide />
              <PixelButton look="secondary" onClick={() => setLeaving('ask')}>
                {t.quit}
              </PixelButton>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-xl">{t.quitDescription}</p>
              <PixelButton onClick={close}>{t.keepPlaying}</PixelButton>
              <PixelButton
                look="secondary"
                disabled={leaving === 'busy'}
                onClick={async () => {
                  setLeaving('busy');
                  await quit();
                }}
              >
                {t.quit}
              </PixelButton>
            </div>
          )}
        </Sheet>
      )}
    </>
  );
}

/** Modal on parchment. Mount it to open it; `onClose` has to unmount it. */
export function Sheet({
  title,
  look = 'parchment',
  onClose,
  children,
}: {
  title: string;
  look?: 'parchment' | 'dark';
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useStageCover(true);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    // Closing before it leaves the page gives the focus back
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      {...{ closedby: 'any' }}
      // A dialog inside this one bubbles, and strict mode closes and opens again at the start
      onClose={(e) => e.target === e.currentTarget && !e.currentTarget.open && onClose()}
      className="pointer-events-auto m-auto w-full max-w-xl overflow-visible bg-transparent p-3 select-text backdrop:bg-black/60 [&:modal]:max-h-none [&:modal]:max-w-xl"
    >
      <PixelPanel
        look={look}
        className="max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain"
        style={{ padding: '4px 16px 16px' }}
      >
        <div className="flex items-center justify-between gap-2">
          <h1
            id={id}
            className="min-w-0 text-2xl leading-tight font-bold wrap-break-word"
            style={{ fontFamily: 'var(--px-font-title)' }}
          >
            {title}
          </h1>
          <button
            type="button"
            aria-label={t.close}
            className={cn(iconButton, '-mr-2')}
            onClick={onClose}
          >
            <X size={24} aria-hidden />
          </button>
        </div>
        {children}
      </PixelPanel>
    </dialog>
  );
}

export function Switch({
  label,
  hint,
  on,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  on: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={id}
      aria-describedby={`${id}-hint`}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        'flex min-h-16 w-full cursor-pointer items-center gap-4 py-2 text-left',
        focusRing,
      )}
    >
      <span className="min-w-0 flex-1">
        <span id={id} className="block text-xl font-bold">
          {label}
        </span>
        <span id={`${id}-hint`} className={cn('block text-lg leading-snug', softText)}>
          {hint}
        </span>
      </span>
      <span
        aria-hidden
        className={cn(
          'flex h-9 w-16 shrink-0 border-3 border-[#2b1c1d] p-0.5',
          on ? 'justify-end bg-[#456f3d]' : 'justify-start bg-[#80573f]',
        )}
      >
        <span className="block h-full w-6 bg-[#fdf4dc]" />
      </span>
    </button>
  );
}

/** Stops every motion of the village on this device. */
export function CalmSwitch() {
  const { t } = useI18n();
  const [calm, setCalm] = useCalm();
  return <Switch label={t.calm} hint={t.calmHint} on={calm} onChange={() => setCalm(!calm)} />;
}

export function LocaleToggle() {
  const { t, locale, setLocale } = useI18n();
  return (
    <div role="group" aria-label={t.language} className="flex items-center text-xl">
      {LOCALES.map((option, i) => (
        <Fragment key={option}>
          {i > 0 && <span aria-hidden>/</span>}
          <button
            type="button"
            lang={option}
            onClick={() => setLocale(option)}
            aria-pressed={locale === option}
            className={cn(
              'flex min-h-12 min-w-12 cursor-pointer items-center justify-center',
              focusRing,
              locale === option && 'font-bold underline underline-offset-4',
            )}
          >
            {option.toUpperCase()}
          </button>
        </Fragment>
      ))}
    </div>
  );
}

const RULE_TEAMS: Team[] = ['village', 'wolves', 'solo'];

export function RulesButton({ wide }: { wide?: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <PixelButton look="secondary" wide={wide} onClick={() => setOpen(true)}>
        {t.rules}
      </PixelButton>
      {open && (
        <Sheet title={t.rulesTitle} onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-8 text-lg leading-relaxed">
            <ol className="flex list-decimal flex-col gap-4 pl-6">
              {t.rulesList.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ol>
            {RULE_TEAMS.map((team) => (
              <section key={team} className="flex flex-col gap-4">
                <PanelHeading>{t.teams[team]}</PanelHeading>
                <dl className="flex flex-col gap-4">
                  {ROLES.filter((role) => ROLE_INFO[role].team === team).map((role) => (
                    <div key={role}>
                      <dt className="text-xl font-bold">{t.roles[role].name}</dt>
                      <dd>{t.roles[role].ability}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
            <PixelButton onClick={() => setOpen(false)}>{t.rulesConfirm}</PixelButton>
          </div>
        </Sheet>
      )}
    </>
  );
}

export function PanelHeading({
  id,
  as: Tag = 'h2',
  children,
}: {
  id?: string;
  as?: 'h2' | 'h3';
  children: React.ReactNode;
}) {
  return (
    <Tag
      id={id}
      className={cn('leading-tight font-bold', Tag === 'h2' ? 'text-2xl' : 'text-xl')}
      style={{ fontFamily: 'var(--px-font-title)' }}
    >
      {children}
    </Tag>
  );
}

/** Scrolling page for start, join and lobby. The village stands above it, or beside it when wide. */
export function PageShell({
  title,
  start,
  end,
  footer,
  children,
}: {
  title: string;
  /** Left and right end of the first line. */
  start?: React.ReactNode;
  end?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const wide = useWide();
  const head = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const setInset = useStageInset();
  const [scrolled, setScrolled] = useState(false);
  useStageWish({ covered: scrolled && !wide });

  useLayoutEffect(() => {
    let width = 0;
    const measure = () => {
      // The address bar of phones changes the height all the time while scrolling
      if (window.innerWidth === width || !head.current || !body.current) return;
      width = window.innerWidth;
      const box = body.current.getBoundingClientRect();
      setInset(
        wide
          ? { top: 16, bottom: 16, left: Math.round(box.right) + 8 }
          : {
              top: Math.round(head.current.getBoundingClientRect().height),
              bottom: Math.round(window.innerHeight - (box.top + window.scrollY)) + 8,
              left: 0,
            },
      );
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [setInset, wide]);

  useEffect(() => {
    const read = () => setScrolled(window.scrollY > window.innerHeight * 0.3);
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  const heading = (
    <PixelTitle style={pixelLetters} className="min-w-0 wrap-break-word">
      {title}
    </PixelTitle>
  );

  return (
    <div className="pointer-events-none relative z-10 min-h-dvh pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <div
        className={cn(
          'flex min-h-dvh flex-col px-3 [&>*]:pointer-events-auto',
          wide ? 'w-[clamp(22rem,46vw,36rem)]' : 'mx-auto max-w-xl',
        )}
      >
        <header
          ref={head}
          className="flex flex-col gap-1 pt-[calc(env(safe-area-inset-top)+0.5rem)]"
        >
          <div className="flex min-h-12 items-center justify-between gap-2 text-shadow-[0_2px_#151222,2px_0_#151222,-2px_0_#151222,0_-2px_#151222]">
            {start ?? heading}
            <div className="flex items-center">{end}</div>
          </div>
          {start && heading}
        </header>
        <div
          ref={body}
          className={cn('flex-1 pb-8', wide ? 'pt-6' : 'mt-[clamp(9rem,34svh,20rem)]')}
        >
          <main className="flex flex-col gap-6">{children}</main>
        </div>
        {footer && (
          <div className="sticky bottom-0 z-10 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <PixelPanel look="wood" className="flex flex-col gap-1" style={{ padding: '8px 6px' }}>
              {footer}
            </PixelPanel>
          </div>
        )}
      </div>
    </div>
  );
}

/** Inline error from the last own action. */
export function ActionError() {
  const { error, t } = useRoom();
  if (!error) return null;
  return <FooterNote role="alert">{errorMessage(t, error)}</FooterNote>;
}

function useServerNow(active: boolean, every: number) {
  const { clockOffset } = useRoom();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [active, every]);
  return now + clockOffset;
}

/** Counts down the last seconds of my turn; the server ends the turn. */
export function TurnTimer() {
  const { game, t } = useRoom();
  const at = game?.turnEndsAt ?? null;
  const now = useServerNow(at !== null, 500);
  if (at === null) return null;
  const seconds = Math.max(0, Math.ceil((at - now) / 1000));
  if (seconds > 20) return null;
  return <FooterNote role="timer">{t.timeLeft(seconds)}</FooterNote>;
}

/** Host fallback for a stuck step: appears once the server allows skipping. */
const HOST_LOCK_MS = 900;

/**
 * Moves the whole table on. It appears where another button was a moment ago, so it ignores taps
 * that were still meant for that one.
 */
export function HostButton({
  onClick,
  from = null,
  disabled,
  children,
  ...props
}: Omit<React.ComponentProps<typeof PixelButton>, 'onClick'> & {
  onClick: () => void;
  /** Server time from which it can be used; counts down until then. */
  from?: number | null;
}) {
  const now = useServerNow(from !== null, 500);
  const wait = from === null ? 0 : Math.max(0, Math.ceil((from - now) / 1000));
  const openFrom = useRef(Infinity);
  useEffect(() => {
    openFrom.current = performance.now() + HOST_LOCK_MS;
  }, []);
  return (
    <PixelButton
      {...props}
      disabled={disabled || wait > 0}
      onClick={() => {
        if (performance.now() >= openFrom.current) onClick();
      }}
    >
      {children}
      {wait > 0 && ` (${wait})`}
    </PixelButton>
  );
}

export function HostSkip({ onSkip, label }: { onSkip: () => void; label?: string }) {
  const { game, t, busy } = useRoom();
  const at = game?.skipAvailableAt ?? null;
  const now = useServerNow(at !== null, 1000);
  if (at === null || now < at) return null;
  return (
    <>
      <FooterNote>{t.skipText}</FooterNote>
      <HostButton look="secondary" disabled={busy} onClick={onSkip}>
        {label ?? t.skipButton}
      </HostButton>
    </>
  );
}

const NAME_KEY = 'ww-name';
const LAST_GAME_KEY = 'ww-last-game';
/** As long as the player cookie lives. */
const LAST_GAME_MS = 12 * 60 * 60 * 1000;

export function readLastGame(): string | null {
  try {
    const [code, at] = (localStorage.getItem(LAST_GAME_KEY) ?? '').split(':');
    return code && Date.now() - Number(at) < LAST_GAME_MS ? code : null;
  } catch {
    return null;
  }
}

export function storeLastGame(code: string | null) {
  try {
    if (code) localStorage.setItem(LAST_GAME_KEY, `${code}:${Date.now()}`);
    else localStorage.removeItem(LAST_GAME_KEY);
  } catch {}
}

export function readStoredName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function storeName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name.trim());
  } catch {}
}

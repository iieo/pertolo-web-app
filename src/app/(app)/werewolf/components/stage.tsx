'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { type Inset, type VillagePlayer, VillageScene as Village } from '@/components/pixel';

import type { VillageScene } from '../lib/scene';
import { useCalm } from './calm';
import { useI18n } from './locale';

export interface Pick {
  /** The question, read out as the name of the group. */
  label: string;
  ids: string[];
  selected: string[];
  onToggle: (id: string) => void;
}

export type Marks = Record<string, NonNullable<VillagePlayer['tone']>>;

/** Nobody in particular, so that the start page is not deserted. */
const VILLAGERS = ['Ada', 'Emil', 'Greta', 'Hugo', 'Ida', 'Karl', 'Luise'].map((seed) => ({
  id: seed,
  seed,
  name: '',
  disabled: false,
}));

/** What the current screen wants from the village. */
interface Wish {
  /** Part of the window that the controls cover. Nothing is drawn before it is known. */
  inset: Inset | null;
  pick: Pick | null;
  marks: Marks;
  /** Already dead in the data, but the short scene has not told it yet. */
  pendingIds: string[];
  /** Everybody else is awake, these lie still. */
  asleepIds: string[];
  lively: boolean;
  covered: boolean;
}

const NOTHING: Omit<Wish, 'inset'> = {
  pick: null,
  marks: {},
  pendingIds: [],
  asleepIds: [],
  lively: false,
  covered: false,
};

interface StageApi {
  set: (wish: Partial<Wish>) => void;
  /** Stops drawing until the returned function is called. */
  cover: () => () => void;
}

const StageContext = createContext<StageApi | null>(null);

/**
 * The village behind all screens. It stays mounted while the phases change and only ever draws the
 * public scene plus the wishes of the screen in front of it.
 */
export function StageProvider({
  scene,
  children,
}: {
  scene: VillageScene | null;
  children: React.ReactNode;
}) {
  const [wish, setWish] = useState<Wish>({ inset: null, ...NOTHING });
  const [covers, setCovers] = useState(0);
  const api = useMemo<StageApi>(
    () => ({
      set: (next) => setWish((old) => ({ ...old, ...next })),
      cover: () => {
        setCovers((n) => n + 1);
        return () => setCovers((n) => n - 1);
      },
    }),
    [],
  );
  return (
    <StageContext.Provider value={api}>
      <StageLayer scene={scene} wish={wish} covered={covers > 0 || wish.covered} />
      {children}
    </StageContext.Provider>
  );
}

function useStage() {
  const api = useContext(StageContext);
  if (!api) throw new Error('needs StageProvider');
  return api;
}

export function useStageWish(wish: Partial<Omit<Wish, 'inset'>>) {
  const { set } = useStage();
  const toggle = useRef(wish.pick?.onToggle);
  useEffect(() => {
    toggle.current = wish.pick?.onToggle;
  });
  // Every poll brings new objects, so the content decides
  const key = JSON.stringify(wish);
  useLayoutEffect(() => {
    const next = JSON.parse(key) as Partial<Wish>;
    const pick = next.pick && { ...next.pick, onToggle: (id: string) => toggle.current?.(id) };
    set({ ...NOTHING, ...next, pick: pick ?? null });
  }, [key, set]);
}

export function useStageInset() {
  const { set } = useStage();
  return useCallback((inset: Inset) => set({ inset }), [set]);
}

export function useStageCover(on: boolean) {
  const { cover } = useStage();
  useEffect(() => (on ? cover() : undefined), [on, cover]);
}

function StageLayer({
  scene,
  wish,
  covered,
}: {
  scene: VillageScene | null;
  wish: Wish;
  covered: boolean;
}) {
  const { t } = useI18n();
  const [calm] = useCalm();
  const { pick, marks, pendingIds, asleepIds } = wish;
  const night = scene?.moment === 'night';
  const meId = scene?.figures.find((f) => f.isMe)?.id;

  const content = JSON.stringify(
    (scene?.figures ?? []).map((f) => {
      const alive = f.alive || pendingIds.includes(f.id);
      const label = f.isMe ? t.youMark : f.name;
      return {
        id: f.id,
        seed: f.name,
        name: f.votes > 0 ? `${label}: ${f.votes}` : label,
        alive,
        asleep: alive && (night || asleepIds.includes(f.id)),
        voted: scene?.moment === 'vote' && f.hasVoted,
        highlighted: f.id in marks || (pick?.selected.includes(f.id) ?? false),
        tone: marks[f.id] ?? 'honey',
        disabled: pick ? !pick.ids.includes(f.id) : false,
      };
    }),
  );
  const players = useMemo(() => {
    const list = JSON.parse(content) as (VillagePlayer & { disabled: boolean })[];
    return list.length > 0 ? list : VILLAGERS;
  }, [content]);

  if (!wish.inset) return null;
  return (
    <div className="fixed inset-0">
      <Village
        label={pick?.label ?? t.village}
        players={players}
        daylight={scene?.daylight ?? 0.3}
        inset={wish.inset}
        pace={calm ? 'still' : wish.lively ? 'lively' : 'quiet'}
        covered={covered}
        onSelect={pick?.onToggle}
        describe={(p) =>
          [
            p.seed ?? p.name,
            p.id === meId && t.you,
            p.alive === false && t.dead,
            p.voted && t.hasVoted,
            pick && p.alive !== false && !pick.ids.includes(p.id) && t.notSelectable,
          ]
            .filter(Boolean)
            .join(', ')
        }
      />
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';

import { PixelButton } from '@/components/pixel';

import type { Death } from '../lib/engine';
import type { JoinedView } from '../lib/view';
import { useStillness } from './calm';
import { useRoom } from './room-context';
import type { Marks } from './stage';
import { GameScreen } from './ui';
import { useVerdict } from './vote';

export type SceneKind = 'morning' | 'verdict' | 'end';

interface Beat {
  text: string;
  ms: number;
  marks?: Marks;
  /** Players the village does not know to be dead yet. */
  pending: string[];
  asleep?: string[];
}

/**
 * Plays only when this phone saw the change happen, so nobody has to sit through it after a
 * reload, and never when the picture has to stay calm.
 */
export function useShortScene(view: JoinedView) {
  const still = useStillness();
  const game = view.status === 'lobby' ? null : view.game;
  const phase = game?.phase;
  const [seen, setSeen] = useState(phase);
  const [kind, setKind] = useState<SceneKind | null>(null);
  if (phase !== seen) {
    setSeen(phase);
    const next: SceneKind | null =
      still || !seen
        ? null
        : seen === 'night' && phase === 'day'
          ? 'morning'
          : seen === 'vote' && phase === 'voteResult'
            ? 'verdict'
            : phase === 'end' && (game?.announcement.length ?? 0) > 0
              ? 'end'
              : null;
    setKind(next);
  }
  const done = useCallback(() => setKind(null), []);
  return { kind: still ? null : kind, done };
}

export function ShortScene({ kind, onDone }: { kind: SceneKind; onDone: () => void }) {
  const { game, t, name } = useRoom();
  const verdict = useVerdict();
  // The hunter may shoot while the scene plays; it tells what was known when it began
  const [beats] = useState(() => {
    const deaths = game?.announcement ?? [];
    if (kind === 'verdict') return verdictBeats(deaths);
    const list = deathBeats(deaths, kind === 'morning');
    if (kind === 'end') return list;
    const all = deaths.map((d) => d.playerId);
    return [{ text: t.speech.dayBreaks, ms: 2200, pending: all, asleep: all }, ...list];
  });
  const [step, setStep] = useState(0);
  const beat = beats[step];

  function deathBeats(deaths: Death[], morning: boolean): Beat[] {
    if (deaths.length === 0) return morning ? [{ text: t.noDeaths, ms: 2800, pending: [] }] : [];
    // More than two would take too long one by one
    const groups = deaths.length > 2 ? [deaths] : deaths.map((d) => [d]);
    return groups.flatMap((group, i) => {
      const later = groups.slice(i + 1).flatMap((g) => g.map((d) => d.playerId));
      const now = group.map((d) => d.playerId);
      const marks: Marks = Object.fromEntries(now.map((id) => [id, 'berry']));
      const asleep = morning ? [...now, ...later] : [];
      return [
        {
          text:
            group.length === 1 && group[0]!.cause === 'vote'
              ? t.eliminated(name(group[0]!.playerId))
              : t.hasDied(group.map((d) => name(d.playerId)).join(t.and), group.length),
          ms: 1500,
          marks,
          pending: [...now, ...later],
          asleep,
        },
        {
          text: group.map((d) => t.nameWasRole(name(d.playerId), t.roles[d.role].name)).join(' '),
          ms: 1800 + 700 * group.length,
          marks,
          pending: later,
          asleep: morning ? later : [],
        },
      ];
    });
  }

  function verdictBeats(deaths: Death[]): Beat[] {
    const all = deaths.map((d) => d.playerId);
    const chain = deaths.filter((d) => d.playerId !== verdict?.id);
    if (!verdict) return [];
    const marks: Marks = verdict.id ? { [verdict.id]: 'berry' } : {};
    return [
      { text: t.votesCounted, ms: 2200, pending: all },
      { text: verdict.text, ms: 2600, marks, pending: all },
      ...(verdict.id && verdict.role
        ? [
            {
              text: t.nameWasRole(name(verdict.id), t.roles[verdict.role].name),
              ms: 2400,
              marks,
              pending: chain.map((d) => d.playerId),
            },
          ]
        : []),
      ...deathBeats(chain, false),
    ];
  }

  useEffect(() => {
    if (!beat) return onDone();
    const timer = setTimeout(() => setStep((s) => s + 1), beat.ms);
    return () => clearTimeout(timer);
  }, [beat, onDone]);

  if (!game || !beat) return null;
  return (
    <GameScreen
      title={kind === 'verdict' ? t.resultTitle : t.dayLabel(game.round)}
      speaker={t.narrator}
      lively
      marks={beat.marks}
      pendingIds={beat.pending}
      asleepIds={beat.asleep}
      footer={
        <PixelButton look="secondary" onClick={onDone}>
          {t.skipScene}
        </PixelButton>
      }
    >
      <p aria-live="polite" className="min-h-[2lh] font-bold">
        {beat.text}
      </p>
    </GameScreen>
  );
}

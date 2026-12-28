'use client';

import { useState } from 'react';

import { PixelButton } from '@/components/pixel';

import { act } from '../actions';
import type { Turn } from '../lib/view';
import { useRoom } from './room-context';
import { ActionError, GameScreen, TurnTimer } from './ui';

export function HunterTurn({ turn }: { turn: Extract<Turn, { kind: 'hunter' }> }) {
  const { t, name, run, busy, gameId } = useRoom();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <GameScreen
      title={t.hunterTitle}
      lively
      pick={{
        label: t.hunterText,
        ids: turn.targets,
        selected: selected ? [selected] : [],
        onToggle: (id) => setSelected((s) => (s === id ? null : id)),
      }}
      marks={selected ? { [selected]: 'berry' } : undefined}
      footer={
        <>
          <ActionError />
          <TurnTimer />
          <PixelButton
            disabled={busy || !selected}
            onClick={() =>
              selected && run(() => act(gameId, { type: 'hunterShot', targetId: selected }))
            }
          >
            {selected ? t.shoot(name(selected)) : t.tapPerson}
          </PixelButton>
        </>
      }
    >
      <p>{t.hunterText}</p>
    </GameScreen>
  );
}

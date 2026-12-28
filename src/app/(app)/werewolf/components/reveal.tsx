'use client';

import { useState } from 'react';

import { PixelButton } from '@/components/pixel';

import { ready, skipStep } from '../actions';
import { RoleSheet } from './my-role';
import { useRoom } from './room-context';
import { ActionError, GameScreen, HostSkip } from './ui';

export function RevealScreen() {
  const { game, view, t, run, busy, gameId } = useRoom();
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState(false);
  const reveal = game?.reveal;
  if (!game?.me || !reveal) return null;

  const waitingFor = view.players
    .filter((p) => p.alive && !reveal.readyIds.includes(p.id))
    .map((p) => p.name);

  return (
    <GameScreen
      title={t.revealTitle}
      speaker={t.narrator}
      showRole={reveal.meReady}
      footer={
        <>
          <ActionError />
          {!reveal.meReady && seen && (
            <PixelButton look="secondary" onClick={() => setShown(true)}>
              {t.showRoleAgain}
            </PixelButton>
          )}
          {!reveal.meReady && (
            <PixelButton
              disabled={busy}
              onClick={() => {
                if (seen) return void run(() => ready(gameId));
                setShown(true);
                setSeen(true);
              }}
            >
              {seen ? t.ready : t.showRole}
            </PixelButton>
          )}
          <HostSkip onSkip={() => run(() => skipStep(gameId))} />
        </>
      }
    >
      <p aria-live="polite">
        {!reveal.meReady
          ? seen
            ? t.readyHint
            : t.revealHint
          : waitingFor.length > 0
            ? t.waitingFor(waitingFor.join(', '))
            : t.waitingForOthers}
      </p>
      {shown && <RoleSheet closeLabel={t.hideRole} onClose={() => setShown(false)} />}
    </GameScreen>
  );
}

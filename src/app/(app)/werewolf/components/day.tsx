'use client';

import { skipStep, startVote } from '../actions';
import { SecretCheckButton, useSecretCheck } from './my-role';
import { DeathLines, MorningInfo, RosterButton } from './people';
import { useRoom } from './room-context';
import { ActionError, FooterNote, GameScreen, HostButton, HostSkip } from './ui';

export function DayScreen() {
  const { game, view, t, name, run, busy, gameId } = useRoom();
  const secret = useSecretCheck();
  if (!game) return null;
  const meAlive = view.players.find((p) => p.isMe)?.alive ?? false;
  const hunterId = game.pendingHunterId;

  return (
    <GameScreen
      title={t.dayLabel(game.round)}
      speaker={t.narrator}
      actions={
        <>
          {secret && <SecretCheckButton />}
          <RosterButton />
        </>
      }
      footer={
        <>
          <ActionError />
          {view.isHost && (
            <>
              <HostSkip onSkip={() => run(() => skipStep(gameId))} />
              <HostButton
                disabled={busy || hunterId !== null}
                onClick={() => run(() => startVote(gameId))}
              >
                {t.startVote}
              </HostButton>
            </>
          )}
          {!view.isHost && hunterId === null && (
            <FooterNote>{t.hostStartsVote(name(view.hostId))}</FooterNote>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-1" aria-live="polite">
        {game.announcement.length === 0 ? (
          <p>
            <strong>{t.noDeaths}</strong>
            {game.quietNight && ` ${t.quietNight}`}
          </p>
        ) : (
          <>
            <p>{t.diedHeading}</p>
            <DeathLines deaths={game.announcement} />
          </>
        )}
        <MorningInfo />
        {hunterId && <p className="font-bold">{t.hunterChoosing(name(hunterId))}</p>}
      </div>
      {hunterId === null && (
        <p>
          {!meAlive
            ? game.allRoles
              ? t.youSeeAllRoles
              : t.youAreOut
            : secret
              ? `${t.secretText} ${t.discussText}`
              : t.discussText}
        </p>
      )}
    </GameScreen>
  );
}

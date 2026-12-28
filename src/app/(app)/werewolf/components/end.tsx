'use client';

import { playAgain, startGame } from '../actions';
import { PersonRow } from './people';
import { useRoom } from './room-context';
import type { Marks } from './stage';
import { ActionError, FooterNote, GameScreen, HostButton, PanelHeading } from './ui';

export function EndScreen() {
  const { game, view, t, name, run, busy, gameId } = useRoom();
  const end = game?.end;
  if (!end) return null;
  const marks: Marks = Object.fromEntries(end.winnerIds.map((id) => [id, 'honey']));

  return (
    <GameScreen
      title={t.winTitles[end.winner]}
      marks={marks}
      showRole={false}
      extra={
        <section className="flex flex-col gap-3 pt-2">
          {game.announcement.length > 0 && (
            <p>
              {`${t.lastDeaths}: ${game.announcement
                .map((d) => `${name(d.playerId)} (${t.roles[d.role].name})`)
                .join(', ')}`}
            </p>
          )}
          {end.lovers && <p>{t.lovers(name(end.lovers[0]), name(end.lovers[1]))}</p>}
          <PanelHeading>{t.everyoneHeading}</PanelHeading>
          <ul className="flex flex-col gap-2">
            {view.players.map((p) => {
              const dealt = end.initialRoles[p.id];
              return (
                <PersonRow
                  key={p.id}
                  name={p.name}
                  you={p.isMe}
                  alive={p.alive}
                  notes={[
                    p.role && t.roles[p.role].name,
                    dealt && dealt !== p.role && t.dealtAs(t.roles[dealt].name),
                    end.winnerIds.includes(p.id) && t.won,
                    !p.alive && t.dead,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                />
              );
            })}
          </ul>
        </section>
      }
      footer={
        <>
          <ActionError />
          {view.isHost ? (
            <>
              <HostButton
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const lobby = await playAgain(gameId);
                    return lobby.success ? startGame(gameId) : lobby;
                  })
                }
              >
                {t.playAgain}
              </HostButton>
              <HostButton
                look="secondary"
                disabled={busy}
                onClick={() => run(() => playAgain(gameId))}
              >
                {t.toLobby}
              </HostButton>
            </>
          ) : (
            <FooterNote>{t.waitingForNewRound(name(view.hostId))}</FooterNote>
          )}
        </>
      }
    >
      <p>
        <strong>{end.winnerIds.includes(view.meId) ? t.youWon : t.youLost}</strong>
        {` ${t.winTexts[end.winner]}`}
      </p>
    </GameScreen>
  );
}

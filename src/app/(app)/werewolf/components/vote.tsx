'use client';

import { useState } from 'react';

import { PixelButton } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { continueGame, endVote, skipStep, vote } from '../actions';
import { DeathLines, MorningInfo, RosterButton } from './people';
import { useRoom } from './room-context';
import {
  ActionError,
  FooterNote,
  GameScreen,
  HostButton,
  HostSkip,
  Sheet,
  SmallButton,
  softText,
} from './ui';

export function VoteScreen() {
  const { game, view, t, name, player, run, busy, gameId } = useRoom();
  const current = game?.vote;
  // undefined = nothing picked, null = abstain.
  const [selected, setSelected] = useState<string | null | undefined>(current?.myVote);
  if (!game || !current) return null;

  const meAlive = view.players.find((p) => p.isMe)?.alive ?? false;
  const waiting = current.eligibleIds.filter((id) => !current.votedIds.includes(id));
  const voted = current.myVote !== undefined;
  const changed = selected !== undefined && selected !== current.myVote;
  const question = current.second ? t.secondVoteText : t.voteText;
  const notes: Record<string, string> = {};
  for (const id of current.targets) {
    const parts = [
      id === game.mayorId && t.roles.mayor.name,
      current.votedIds.includes(id) && t.hasVoted,
      !player(id)?.connected && t.away,
    ].filter(Boolean);
    if (parts.length > 0) notes[id] = parts.join(', ');
  }

  return (
    <GameScreen
      title={current.second ? t.secondVoteTitle : t.voteTitle}
      speaker={t.narrator}
      lively
      settled={voted && !changed}
      extra={!voted && <MorningInfo />}
      pick={
        current.canVote
          ? {
              label: question,
              ids: current.targets,
              selected: selected ? [selected] : [],
              onToggle: (id) => setSelected((s) => (s === id ? (current.myVote ?? undefined) : id)),
            }
          : undefined
      }
      notes={notes}
      actions={
        current.canVote ? (
          <SmallButton
            aria-pressed={selected === null}
            onClick={() => setSelected((s) => (s === null ? undefined : null))}
          >
            {t.abstain}
          </SmallButton>
        ) : (
          <RosterButton />
        )
      }
      footer={
        <>
          <ActionError />
          {current.canVote && (!voted || changed) && (
            <PixelButton
              disabled={busy || !changed}
              onClick={() => selected !== undefined && run(() => vote(gameId, selected))}
            >
              {selected === undefined
                ? t.tapPerson
                : selected === null
                  ? t.castAbstain
                  : t.voteFor(name(selected))}
            </PixelButton>
          )}
          {view.isHost && (!current.canVote || voted) && (
            <HostSkip onSkip={() => run(() => endVote(gameId))} label={t.endVote} />
          )}
        </>
      }
    >
      {!voted && (
        <p>
          {current.canVote ? (
            <strong>{question}</strong>
          ) : meAlive ? (
            t.cannotVote
          ) : game.allRoles ? (
            t.youSeeAllRoles
          ) : (
            t.youAreOut
          )}
          {current.canVote && current.myWeight > 1 && ` ${t.voteDouble}`}
        </p>
      )}
      {voted && (
        <p aria-live="polite">
          <strong>
            {current.myVote === null ? t.youAbstained : t.yourVote(name(current.myVote))}
          </strong>
          {` ${t.changeVoteHint}`}
        </p>
      )}
      {(voted || !current.canVote) && (
        <p>
          {t.votedCount(current.eligibleIds.length - waiting.length, current.eligibleIds.length)}
          {waiting.length > 0 &&
            ` ${t.waitingFor(
              waiting
                .map((id) => (player(id)?.connected ? name(id) : `${name(id)} (${t.away})`))
                .join(', '),
            )}`}
        </p>
      )}
    </GameScreen>
  );
}

/** What the vote decided, in one sentence. */
export function useVerdict() {
  const { game, t, name, player } = useRoom();
  const result = game?.voteResult;
  if (!game || !result) return null;
  const id = result.eliminatedId;
  if (!id) return { id, role: null, text: result.tally.length === 0 ? t.noVotes : t.tie };
  if (result.idiotRevealed) return { id, role: null, text: t.idiotRevealed(name(id)) };
  const role = game.announcement.find((d) => d.playerId === id)?.role ?? player(id)?.role ?? null;
  return { id, role, text: result.scapegoat ? t.scapegoatDied(name(id)) : t.eliminated(name(id)) };
}

export function VoteResultScreen() {
  const { game, view, t, name, run, busy, gameId } = useRoom();
  const verdict = useVerdict();
  const result = game?.voteResult;
  if (!game || !result || !verdict) return null;

  const chain = game.announcement.filter((d) => d.playerId !== result.eliminatedId);
  const hunterId = game.pendingHunterId;

  return (
    <GameScreen
      title={result.second ? t.secondResultTitle : t.resultTitle}
      speaker={t.narrator}
      actions={
        <>
          {(result.tally.length > 0 || result.abstained > 0) && <TallyButton />}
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
                from={hunterId === null ? game.nightFrom : null}
                disabled={busy || hunterId !== null}
                onClick={() => run(() => continueGame(gameId))}
              >
                {t.continueToNight}
              </HostButton>
            </>
          )}
          {!view.isHost && hunterId === null && (
            <FooterNote>{t.hostContinues(name(view.hostId))}</FooterNote>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-1" aria-live="polite">
        <p>
          <strong>{verdict.text}</strong>
          {verdict.role && ` ${t.wasRole(t.roles[verdict.role].name)}`}
        </p>
        {chain.length > 0 && (
          <>
            <p>{t.alsoDied}</p>
            <DeathLines deaths={chain} />
          </>
        )}
        {hunterId && <p className="font-bold">{t.hunterChoosing(name(hunterId))}</p>}
        {game.judgeCanStillAct && !hunterId && <p>{t.judgeMayAct}</p>}
      </div>
    </GameScreen>
  );
}

function TallyButton() {
  const { game, t, name } = useRoom();
  const [open, setOpen] = useState(false);
  const result = game?.voteResult;
  if (!result) return null;
  return (
    <>
      <SmallButton onClick={() => setOpen(true)}>{t.whoVoted}</SmallButton>
      {open && (
        <Sheet title={t.whoVoted} onClose={() => setOpen(false)}>
          <ul className="flex flex-col gap-4 text-xl leading-snug">
            {result.tally.map((row) => (
              <li key={row.playerId}>
                <p className="font-bold wrap-anywhere">
                  {`${name(row.playerId)}: ${t.votesCount(row.votes)}`}
                </p>
                {row.voterIds.length > 0 && (
                  <p className={cn('text-lg wrap-anywhere', softText)}>
                    {t.votedBy(row.voterIds.map(name).join(', '))}
                  </p>
                )}
              </li>
            ))}
            {result.abstained > 0 && (
              <li className="wrap-anywhere">
                {result.abstainedIds.length > 0
                  ? t.abstainedBy(result.abstainedIds.map(name).join(', '))
                  : t.abstainedCount(result.abstained)}
              </li>
            )}
          </ul>
        </Sheet>
      )}
    </>
  );
}

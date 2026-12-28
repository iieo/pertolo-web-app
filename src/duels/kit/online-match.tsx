'use client';

import { exitFullscreen } from '@/components/game/fullscreen';

import type { JoinedRoom } from '../server/room-view';
import { otherSeat } from '../types';
import { BoardSignals, useBoardSignals } from './board-signals';
import type { DuelClient } from './define';
import { dropDraft } from './draft';
import { BoardGuard, DuelShell } from './duel-shell';
import { KIT_TEXTS } from './i18n';
import { useLocale } from './locale';
import { ResultPanel, resultTitle } from './result-panel';
import { errorText, statusText } from './status';
import { ActionButton } from './ui';
import { useErrorLine } from './use-error';

/** What the room page hands to the lazily loaded game. */
export interface OnlineRoom {
  room: JoinedRoom & { names: readonly [string, string] };
  pending: boolean;
  /** Error key of the last action. */
  error: string | null;
  connectionLost: boolean;
  clock: () => number;
  onMove: (move: unknown) => void;
  onRematch: () => void;
  onQuit: () => void;
}

/** Two phones: shows what the server sent for this seat and sends moves back. */
export function OnlineMatch({ game, room: online }: { game: DuelClient; room: OnlineRoom }) {
  const locale = useLocale();
  const t = KIT_TEXTS[locale];
  const { room, pending, error, connectionLost, clock, onMove, onRematch, onQuit } = online;
  const { seat, names, view, rematch } = room;
  const { shown, spoken, signals } = useBoardSignals(room, room.version);
  const { active, result } = shown.view === null ? room : shown;
  const { Board } = game;
  const other = otherSeat(seat);
  const outdated = room.view === null;
  const isActive = !room.result && !outdated && room.active.includes(seat);
  const shownView = shown.view ?? view;
  const args = {
    view: shownView,
    seat,
    isActive: isActive && !result && active.includes(seat),
    names,
    locale,
    mode: 'online' as const,
  };

  let status = '';
  if (connectionLost) status = t.offline;
  else if (outdated) status = t.outdated;
  else if (result) status = resultTitle(result, names, locale, seat);
  else if (room.away && !isActive) status = t.away(names[other]);
  else status = statusText(game, args, active);

  const message = useErrorLine(error && errorText(game, locale, error));

  let note: string | null = null;
  if (rematch[seat]) note = t.rematchWaiting(names[other]);
  else if (rematch[other]) note = t.rematchOffered(names[other]);

  let panel: React.ReactNode = null;
  if (outdated) {
    panel = (
      <div className="flex flex-col gap-2">
        {note && <p className="text-center text-base font-medium">{note}</p>}
        <ActionButton className="w-full" onClick={onRematch} disabled={rematch[seat] || pending}>
          {t.again}
        </ActionButton>
      </div>
    );
  } else if (result) {
    panel = (
      <ResultPanel
        result={result}
        names={names}
        series={shown.series}
        locale={locale}
        me={seat}
        detail={game.resultDetail?.({ ...args, result })}
        note={note}
        rematchDisabled={rematch[seat] || pending}
        onRematch={onRematch}
      />
    );
  }

  return (
    <DuelShell
      game={game}
      locale={locale}
      names={names}
      active={result || outdated ? [] : active}
      scores={outdated ? null : (game.scores?.(shownView) ?? null)}
      status={message.visible ?? status}
      onBoardTap={message.onTap}
      quitText={t.quitOnline}
      onQuit={() => {
        void exitFullscreen();
        dropDraft(game.slug);
        onQuit();
      }}
      spoken={message.spoken ?? spoken}
      hideStatus={result !== null && message.visible === null && !connectionLost}
      panel={panel}
    >
      {!outdated && (
        <BoardSignals value={signals}>
          <BoardGuard locale={locale} onReset={() => window.location.reload()}>
            <Board
              view={view}
              seat={seat}
              isActive={isActive && !pending}
              names={names}
              locale={locale}
              mode="online"
              onMove={onMove}
              pending={pending}
              clock={clock}
            />
          </BoardGuard>
        </BoardSignals>
      )}
    </DuelShell>
  );
}

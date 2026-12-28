import type { JoinedView } from './view';

export interface SceneFigure {
  id: string;
  name: string;
  seat: number;
  isMe: boolean;
  isHost: boolean;
  alive: boolean;
  connected: boolean;
  /** The vote is in; for whom stays hidden until everything is counted. */
  hasVoted: boolean;
  /** Counted votes against this player (the mayor counts double), 0 before the result. */
  votes: number;
  /** Counted vote of this player: target id, null = abstained or no vote known. */
  votedFor: string | null;
}

/**
 * Everything a stage behind the controls may draw. Other people can see this phone, so it is the
 * same for every player apart from `isMe`, and it never contains or hints at roles, turns or
 * night actions. Extend it only with things the whole village knows.
 */
export interface VillageScene {
  /** 0 night, 1 day. Follows the phase and nothing else. */
  daylight: number;
  moment: 'lobby' | 'reveal' | 'night' | 'day' | 'vote' | 'voteResult' | 'end';
  round: number;
  figures: SceneFigure[];
  /** Players whose death was announced last. */
  justDiedIds: string[];
  /** Known to everybody once the game is over. */
  winnerIds: string[];
}

const DAYLIGHT: Record<VillageScene['moment'], number> = {
  lobby: 0.3,
  reveal: 0.3,
  night: 0,
  day: 1,
  vote: 0.55,
  voteResult: 0.3,
  end: 0.55,
};

export function toVillageScene(view: JoinedView): VillageScene {
  const game = view.status === 'lobby' ? null : view.game;
  const moment = game?.phase ?? 'lobby';
  const result = moment === 'voteResult' ? game?.voteResult : null;
  const votedFor = new Map(
    result?.tally.flatMap((row) => row.voterIds.map((id) => [id, row.playerId] as const)),
  );
  return {
    daylight: DAYLIGHT[moment],
    moment,
    round: game?.round ?? 0,
    figures: view.players.map((p) => ({
      id: p.id,
      name: p.name,
      seat: p.seat,
      isMe: p.isMe,
      isHost: p.isHost,
      alive: p.alive,
      connected: p.connected,
      hasVoted: game?.vote?.votedIds.includes(p.id) ?? false,
      votes: result?.tally.find((row) => row.playerId === p.id)?.votes ?? 0,
      votedFor: votedFor.get(p.id) ?? null,
    })),
    justDiedIds: moment === 'night' ? [] : (game?.announcement.map((d) => d.playerId) ?? []),
    winnerIds: game?.end?.winnerIds ?? [],
  };
}

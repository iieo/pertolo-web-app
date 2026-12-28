'use client';

import { defineDuel } from '../../kit/define';
import { DuelGame, type DuelGameProps } from '../../kit/duel-game';
import { defaultStatus } from '../../kit/status';
import Board, { Illustration } from './board';
import engine, { type BackgammonState, legalSteps, startPosition } from './engine';
import texts, { boardTexts } from './i18n';

const START = startPosition().points.join();

type Texts = (typeof boardTexts)['de'];

function wonText({ won, target }: BackgammonState, names: readonly [string, string], t: Texts) {
  return won && t.gameWon(names[won.seat], t.kinds[won.kind], target > 1 ? won.points : null);
}

function diceText(dice: readonly number[], t: Texts) {
  return dice.length > 2 ? t.double(dice[0]!) : dice.join(t.and);
}

const game = defineDuel({
  slug: 'backgammon',
  engine,
  Board,
  texts,
  Illustration,
  scores: (view) => (view.target > 1 ? view.wins : null),
  resultDetail: ({ view, names, locale }) =>
    view.won && view.won.kind !== 'single' ? wonText(view, names, boardTexts[locale]) : null,
  status: ({ view, names, locale, mode, seat }) => {
    const t = boardTexts[locale];
    if (view.phase === 'over') return null;
    if (view.phase === 'gameOver') return wonText(view, names, t);

    const turn = defaultStatus([view.turn], names, locale, mode === 'online' ? seat : null);
    if (view.phase === 'roll') {
      const blocked = view.trail?.moves.length === 0;
      return blocked && view.trail
        ? `${t.rolled(names[view.trail.seat], diceText(view.trail.dice, t))} ${t.noMove} ${turn}`
        : turn;
    }

    const start =
      view.trail === null && view.history.length === 0 && view.position.points.join() === START;
    const rolled = start
      ? t.opening(names, view.opening, names[view.turn])
      : t.rolled(names[view.turn], diceText(view.dice, t));
    if (mode === 'online' && seat !== view.turn) return rolled;
    const legal = legalSteps(view.position, view.turn, view.left);
    if (legal.length === 0) return `${rolled} ${view.history.length > 0 ? t.allDone : t.noMove}`;
    return `${rolled} ${view.position.bar[view.turn] > 0 ? t.enterFirst : t.pick}`;
  },
});

export default function Client(props: DuelGameProps) {
  return <DuelGame game={game} {...props} />;
}

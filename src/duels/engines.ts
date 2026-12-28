import type { DuelSlug } from './catalog';
import type { AnyDuelEngine } from './types';

/**
 * For the server only. Pages import the engine of their own game, so bundles stay small. Every
 * engine is loaded on its own: a broken game must not take the rooms of all others with it.
 */
export const ENGINES: Record<DuelSlug, () => Promise<{ default: AnyDuelEngine }>> = {
  'schiffe-versenken': () => import('./games/schiffe-versenken/engine'),
  'vier-gewinnt': () => import('./games/vier-gewinnt/engine'),
  kaesekaestchen: () => import('./games/kaesekaestchen/engine'),
  'ultimate-tic-tac-toe': () => import('./games/ultimate-tic-tac-toe/engine'),
  muehle: () => import('./games/muehle/engine'),
  dame: () => import('./games/dame/engine'),
  schach: () => import('./games/schach/engine'),
  reversi: () => import('./games/reversi/engine'),
  mauerlauf: () => import('./games/mauerlauf/engine'),
  gomoku: () => import('./games/gomoku/engine'),
  hex: () => import('./games/hex/engine'),
  mancala: () => import('./games/mancala/engine'),
  pentago: () => import('./games/pentago/engine'),
  isola: () => import('./games/isola/engine'),
  inselreich: () => import('./games/inselreich/engine'),
  kniffel: () => import('./games/kniffel/engine'),
  maexchen: () => import('./games/maexchen/engine'),
  backgammon: () => import('./games/backgammon/engine'),
  'mau-mau': () => import('./games/mau-mau/engine'),
  schwimmen: () => import('./games/schwimmen/engine'),
  kartenduell: () => import('./games/kartenduell/engine'),
  'memory-duell': () => import('./games/memory-duell/engine'),
  wortduell: () => import('./games/wortduell/engine'),
  galgenmaennchen: () => import('./games/galgenmaennchen/engine'),
  mastermind: () => import('./games/mastermind/engine'),
  'stadt-land-fluss': () => import('./games/stadt-land-fluss/engine'),
  quizduell: () => import('./games/quizduell/engine'),
  'wer-bin-ich': () => import('./games/wer-bin-ich/engine'),
  schaetzduell: () => import('./games/schaetzduell/engine'),
  'zwei-wahrheiten': () => import('./games/zwei-wahrheiten/engine'),
  montagsmaler: () => import('./games/montagsmaler/engine'),
  'kennst-du-mich': () => import('./games/kennst-du-mich/engine'),
  minigolf: () => import('./games/minigolf/engine'),
  billard: () => import('./games/billard/engine'),
  curling: () => import('./games/curling/engine'),
  bowling: () => import('./games/bowling/engine'),
  artillerie: () => import('./games/artillerie/engine'),
  darts: () => import('./games/darts/engine'),
  elfmeter: () => import('./games/elfmeter/engine'),
  turmbau: () => import('./games/turmbau/engine'),
  reaktionsduell: () => import('./games/reaktionsduell/engine'),
  'air-hockey': () => import('./games/air-hockey/engine'),
  seeschlacht: () => import('./games/seeschlacht/engine'),
  bombe: () => import('./games/bombe/engine'),
  fluchtraum: () => import('./games/fluchtraum/engine'),
};

/** Rejects when the code of this game is broken. */
export async function loadEngine(slug: DuelSlug): Promise<AnyDuelEngine> {
  return (await ENGINES[slug]()).default;
}

'use client';

import type { ComponentType } from 'react';
import dynamic from 'next/dynamic';

import type { DuelSlug } from '@/duels/catalog';
import type { DuelGameProps } from '@/duels/kit/duel-game';

const loading = () => <div className="min-h-dvh bg-black" />;

/** The room page loads only the game it needs. Import paths must be literals for next/dynamic. */
export const GAME_CLIENTS: Record<DuelSlug, ComponentType<DuelGameProps>> = {
  'schiffe-versenken': dynamic(() => import('@/duels/games/schiffe-versenken/client'), {
    ssr: false,
    loading,
  }),
  'vier-gewinnt': dynamic(() => import('@/duels/games/vier-gewinnt/client'), {
    ssr: false,
    loading,
  }),
  kaesekaestchen: dynamic(() => import('@/duels/games/kaesekaestchen/client'), {
    ssr: false,
    loading,
  }),
  'ultimate-tic-tac-toe': dynamic(() => import('@/duels/games/ultimate-tic-tac-toe/client'), {
    ssr: false,
    loading,
  }),
  muehle: dynamic(() => import('@/duels/games/muehle/client'), { ssr: false, loading }),
  dame: dynamic(() => import('@/duels/games/dame/client'), { ssr: false, loading }),
  schach: dynamic(() => import('@/duels/games/schach/client'), { ssr: false, loading }),
  reversi: dynamic(() => import('@/duels/games/reversi/client'), { ssr: false, loading }),
  mauerlauf: dynamic(() => import('@/duels/games/mauerlauf/client'), { ssr: false, loading }),
  gomoku: dynamic(() => import('@/duels/games/gomoku/client'), { ssr: false, loading }),
  hex: dynamic(() => import('@/duels/games/hex/client'), { ssr: false, loading }),
  mancala: dynamic(() => import('@/duels/games/mancala/client'), { ssr: false, loading }),
  pentago: dynamic(() => import('@/duels/games/pentago/client'), { ssr: false, loading }),
  isola: dynamic(() => import('@/duels/games/isola/client'), { ssr: false, loading }),
  inselreich: dynamic(() => import('@/duels/games/inselreich/client'), { ssr: false, loading }),
  kniffel: dynamic(() => import('@/duels/games/kniffel/client'), { ssr: false, loading }),
  maexchen: dynamic(() => import('@/duels/games/maexchen/client'), { ssr: false, loading }),
  backgammon: dynamic(() => import('@/duels/games/backgammon/client'), { ssr: false, loading }),
  'mau-mau': dynamic(() => import('@/duels/games/mau-mau/client'), { ssr: false, loading }),
  schwimmen: dynamic(() => import('@/duels/games/schwimmen/client'), { ssr: false, loading }),
  kartenduell: dynamic(() => import('@/duels/games/kartenduell/client'), { ssr: false, loading }),
  'memory-duell': dynamic(() => import('@/duels/games/memory-duell/client'), {
    ssr: false,
    loading,
  }),
  wortduell: dynamic(() => import('@/duels/games/wortduell/client'), { ssr: false, loading }),
  galgenmaennchen: dynamic(() => import('@/duels/games/galgenmaennchen/client'), {
    ssr: false,
    loading,
  }),
  mastermind: dynamic(() => import('@/duels/games/mastermind/client'), { ssr: false, loading }),
  'stadt-land-fluss': dynamic(() => import('@/duels/games/stadt-land-fluss/client'), {
    ssr: false,
    loading,
  }),
  quizduell: dynamic(() => import('@/duels/games/quizduell/client'), { ssr: false, loading }),
  'wer-bin-ich': dynamic(() => import('@/duels/games/wer-bin-ich/client'), { ssr: false, loading }),
  schaetzduell: dynamic(() => import('@/duels/games/schaetzduell/client'), { ssr: false, loading }),
  'zwei-wahrheiten': dynamic(() => import('@/duels/games/zwei-wahrheiten/client'), {
    ssr: false,
    loading,
  }),
  montagsmaler: dynamic(() => import('@/duels/games/montagsmaler/client'), { ssr: false, loading }),
  'kennst-du-mich': dynamic(() => import('@/duels/games/kennst-du-mich/client'), {
    ssr: false,
    loading,
  }),
  minigolf: dynamic(() => import('@/duels/games/minigolf/client'), { ssr: false, loading }),
  billard: dynamic(() => import('@/duels/games/billard/client'), { ssr: false, loading }),
  curling: dynamic(() => import('@/duels/games/curling/client'), { ssr: false, loading }),
  bowling: dynamic(() => import('@/duels/games/bowling/client'), { ssr: false, loading }),
  artillerie: dynamic(() => import('@/duels/games/artillerie/client'), { ssr: false, loading }),
  darts: dynamic(() => import('@/duels/games/darts/client'), { ssr: false, loading }),
  elfmeter: dynamic(() => import('@/duels/games/elfmeter/client'), { ssr: false, loading }),
  turmbau: dynamic(() => import('@/duels/games/turmbau/client'), { ssr: false, loading }),
  reaktionsduell: dynamic(() => import('@/duels/games/reaktionsduell/client'), {
    ssr: false,
    loading,
  }),
  'air-hockey': dynamic(() => import('@/duels/games/air-hockey/client'), { ssr: false, loading }),
  seeschlacht: dynamic(() => import('@/duels/games/seeschlacht/client'), { ssr: false, loading }),
  bombe: dynamic(() => import('@/duels/games/bombe/client'), { ssr: false, loading }),
  fluchtraum: dynamic(() => import('@/duels/games/fluchtraum/client'), { ssr: false, loading }),
};

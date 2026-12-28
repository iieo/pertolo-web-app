'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import { Illustration } from './picture';
import Play from './play';
import save, { isBegun, newRun } from './save';

const game = defineSolo({
  slug: 'nachtwache',
  texts,
  save,
  newRun,
  Play,
  Home,
  Illustration,
  realtime: true,
  startLabel: ({ progress, run, locale }) => {
    const t = gameTexts[locale];
    if (run && isBegun(run)) return t.resume(run.day);
    if (!progress.taught) return t.playFirst;
    return progress.endless && progress.won > 0
      ? t.playEndless
      : t.play(Math.min(progress.step, progress.won + 1));
  },
  score: { better: 'high', format: (value, locale) => gameTexts[locale].points(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

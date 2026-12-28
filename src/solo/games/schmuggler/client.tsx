'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun, nextLevel } from './save';

const game = defineSolo({
  slug: 'schmuggler',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  realtime: true,
  countdown: true,
  startLabel: ({ progress, run, locale }) => {
    const t = gameTexts[locale];
    if (run?.trip) return t.resumeTrip;
    return run?.world ? t.resume(run.level) : t.play(run?.level ?? nextLevel(progress));
  },
  score: { better: 'low', format: (value, locale) => gameTexts[locale].time(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

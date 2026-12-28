'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home, { Illustration } from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'tiefseetaucher',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  Illustration,
  realtime: true,
  countdown: true,
  startLabel: ({ run, progress, locale }) => {
    const t = gameTexts[locale];
    if (run?.day) return t.resumeDaily;
    if (run?.dive) return t.resume;
    return progress.dives > 0 ? t.toBoat : t.start;
  },
  score: { better: 'high', format: (value, locale) => gameTexts[locale].coins(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

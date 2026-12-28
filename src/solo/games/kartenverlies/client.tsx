'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import { RELAXED } from './fight';
import { Home, ModeChoice } from './home';
import texts, { gameTexts } from './i18n';
import { Illustration } from './illustration';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'kartenverlies',
  texts,
  save,
  newRun,
  Play,
  Home,
  StartChoice: ModeChoice,
  Illustration,
  startLabel: ({ progress, run, locale }) =>
    gameTexts[locale][
      run && (run.daily || run.path.length > 0)
        ? 'resume'
        : progress.depth === RELAXED
          ? 'startRelaxed'
          : 'start'
    ],
  score: { better: 'high', format: (value, locale) => gameTexts[locale].points(String(value)) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun, nextLevel } from './save';

const game = defineSolo({
  slug: 'leuchtturm',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  startLabel: ({ progress, run, locale }) =>
    run && run.moves.length > 0
      ? gameTexts[locale].resume(run.level)
      : gameTexts[locale].play(run?.level ?? nextLevel(progress)),
  score: { better: 'low', format: (value, locale) => gameTexts[locale].turnCount(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import { Illustration } from './illustration';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'inselgaertner',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  Illustration,
  startLabel: ({ run, locale }) => gameTexts[locale][run ? 'resume' : 'play'],
  score: { better: 'high', format: (value, locale) => gameTexts[locale].points(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

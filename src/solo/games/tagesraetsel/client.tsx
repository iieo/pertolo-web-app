'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'tagesraetsel',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  startLabel: ({ run, locale }) => gameTexts[locale][run ? 'resume' : 'play'],
});

export default function Client() {
  return <SoloGame game={game} />;
}

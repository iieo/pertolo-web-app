'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home, { Illustration } from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'angelsee',
  texts,
  save,
  newRun,
  Play,
  Home,
  homeStarts: true,
  Illustration,
  realtime: true,
  countdown: true,
  startLabel: ({ progress, locale }) =>
    progress.casts > 0 ? gameTexts[locale].goOn : gameTexts[locale].start,
});

export default function Client() {
  return <SoloGame game={game} />;
}

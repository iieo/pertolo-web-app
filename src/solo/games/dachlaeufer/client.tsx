'use client';

import { defineSolo } from '../../kit/define';
import { SoloGame } from '../../kit/solo-game';
import Home from './home';
import texts, { gameTexts } from './i18n';
import Play from './play';
import save, { newRun } from './save';

const game = defineSolo({
  slug: 'dachlaeufer',
  texts,
  save,
  newRun,
  Play,
  Home,
  realtime: true,
  countdown: true,
  startLabel: ({ run, locale }) => (run ? gameTexts[locale].running : gameTexts[locale].go),
  score: { better: 'high', format: (value, locale) => gameTexts[locale].metres(value) },
});

export default function Client() {
  return <SoloGame game={game} />;
}

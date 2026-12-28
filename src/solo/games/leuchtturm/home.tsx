'use client';

import type { HomeProps } from '../../kit/define';
import { LevelGroup } from '../../kit/level-select';
import { gameTexts } from './i18n';
import { CHAPTER_SIZE, LEVELS } from './levels';
import { isOpen, nextLevel, type Progress, type Run, startLevel } from './save';

export default function Home({ locale, progress, run, open }: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const current = run?.level ?? nextLevel(progress);
  return t.chapters.map((chapter, i) => {
    const first = i * CHAPTER_SIZE + 1;
    return (
      <LevelGroup
        key={chapter.title}
        group="chapters"
        title={chapter.title}
        text={chapter.text}
        locale={locale}
        open={Math.floor((current - 1) / CHAPTER_SIZE) === i}
        levels={LEVELS.slice(first - 1, first - 1 + CHAPTER_SIZE).map((_, k) => {
          const level = first + k;
          const stars = progress.stars[level];
          return {
            id: String(level),
            label: String(level),
            state: stars ? 'solved' : isOpen(progress, level) ? 'open' : 'locked',
            stars: stars ?? 0,
            current: level === current,
          };
        })}
        onSelect={(id) => open(startLevel(Number(id)))}
      />
    );
  });
}

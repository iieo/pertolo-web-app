'use client';

import { countedDay, dayKey, useOnTime } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { CrossPlay } from './cross-play';
import { gameTexts } from './i18n';
import { ShareButton } from './parts';
import { nextOf, shareText } from './results';
import { complete, keyOf, type Progress, type Run } from './save';
import { SudokuPlay } from './sudoku-play';
import { WordPlay } from './word-play';

/** Called by the three puzzles when they are over. */
export type Done = (end: {
  run: Run;
  mark: string;
  title: string;
  text?: string;
  lost?: boolean;
}) => void;

export default function Play(props: PlayProps<Progress, Run>) {
  const { locale, run, progress, setProgress, finish, calm, setRun } = props;
  useOnTime(run, setRun);
  const done: Done = ({ run: ended, mark, title, text, lost }) => {
    const counted = countedDay(ended, progress.streak);
    const after = complete(progress, ended, mark, counted);
    setProgress((old) => complete(old, ended, mark, counted));
    const next = nextOf(after, ended.day, locale);
    const address = `${window.location.origin}/solo/tagesraetsel`;
    const allDone = !next && ended.day === dayKey();
    finish(
      {
        title,
        outcome: lost ? 'lost' : 'won',
        extra: (
          <>
            {(text || allDone) && (
              <p className="text-lg leading-snug">
                {[text, allDone && gameTexts[locale].allDone].filter(Boolean).join(' ')}
              </p>
            )}
            <ShareButton
              locale={locale}
              text={shareText(after, ended.day, locale, [keyOf(ended)], address)}
            />
          </>
        ),
        next: next ?? undefined,
        again: null,
      },
      calm ? 300 : 1300,
    );
  };
  if (run.kind === 'word') return <WordPlay {...props} run={run} setRun={setRun} done={done} />;
  if (run.kind === 'sudoku') return <SudokuPlay {...props} run={run} setRun={setRun} done={done} />;
  return <CrossPlay {...props} run={run} setRun={setRun} done={done} />;
}

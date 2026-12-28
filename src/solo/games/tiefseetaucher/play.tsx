'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { PlayProps } from '../../kit/define';
import Boat from './boat';
import { FINDS } from './data';
import Dive, { type Ending } from './dive';
import { valueOf } from './engine';
import { gameTexts } from './i18n';
import { dailyRun, diveIn, type Progress, rang, type Run, settleDaily, settleDive } from './save';

export default function Play(props: PlayProps<Progress, Run>) {
  const { locale, run, setRun, progress, setProgress, calm, finish } = props;
  const t = gameTexts[locale];

  // Several things can happen between two pictures of React, so the newest values live here too.
  const latest = useRef({ progress, run });
  useEffect(() => {
    latest.current = { progress, run };
  }, [progress, run]);
  const change = useCallback(
    (next: (old: Progress) => Progress) => {
      latest.current.progress = next(latest.current.progress);
      setProgress(next);
    },
    [setProgress],
  );
  const write = useCallback(
    (next: Run | ((old: Run) => Run)) => {
      latest.current.run = typeof next === 'function' ? next(latest.current.run) : next;
      setRun(next);
    },
    [setRun],
  );

  // The first run chooses the sea that stays.
  useEffect(() => {
    if (run.day === null && progress.sea === null) change((old) => ({ ...old, sea: run.sea }));
  }, [run, progress.sea, change]);

  // The boat pulls the diver up for a moment while the run is at the boat already.
  const [place, setPlace] = useState(run.place);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onEnd = (ending: Ending) => {
    const safe = ending.over !== 'drowned';
    const wait = calm ? 500 : safe ? 500 : 1600;
    const now = latest.current;
    if (now.run.day !== null) {
      const { day } = now.run;
      const value = valueOf(ending.cargo);
      if (safe) change((old) => settleDaily(old, day, value));
      const depth = { label: t.statDeep, value: t.metres(ending.deepest) };
      finish(
        safe
          ? {
              title: t.dailySafe,
              outcome: 'won',
              score: value,
              board: `daily-${day}`,
              lines: [depth],
              again: ({ today }) => dailyRun(today),
            }
          : {
              title: t.dailyLost,
              text: t.dailyLostText,
              outcome: 'lost',
              lines: [depth],
              again: ({ today }) => dailyRun(today),
            },
        wait,
      );
      return;
    }
    const settled = settleDive(now.progress, now.run, {
      safe,
      cargo: ending.cargo,
      deepest: ending.deepest,
    });
    change(() => settled.progress);
    const atBoat: Run = { ...now.run, place: 'boat', dive: null, report: settled.report };
    if (ending.over === 'bell') {
      const { dives, known, deepest } = settled.progress;
      change(rang);
      finish(
        {
          title: t.wonTitle,
          text: t.wonText,
          outcome: 'won',
          lines: [
            { label: t.statDives, value: String(dives) },
            { label: t.statBook, value: t.bookCount(known.length, FINDS.length) },
            { label: t.statDeep, value: t.metres(deepest) },
          ],
          next: { label: t.wonNext, run: atBoat },
          again: null,
        },
        wait,
      );
      return;
    }
    write(atBoat);
    timer.current = setTimeout(() => setPlace('boat'), wait);
  };

  if (place === 'boat')
    return (
      <Boat
        locale={locale}
        progress={progress}
        run={run}
        change={change}
        onDive={() => {
          write((old) => diveIn(old));
          setPlace('dive');
        }}
      />
    );
  return (
    <Dive
      key={run.seed}
      locale={locale}
      run={run}
      progress={progress}
      latest={latest}
      change={change}
      setRun={write}
      paused={props.paused}
      calm={calm}
      registerSnapshot={props.registerSnapshot}
      onEnd={onEnd}
    />
  );
}

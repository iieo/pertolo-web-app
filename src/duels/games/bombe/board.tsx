'use client';

import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import type { BoardProps } from '../../kit/define';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat } from '../../types';
import { Bomb, Clock } from './bomb';
import {
  type BombMove,
  type BombSide,
  type BombView,
  holder,
  manualSeat,
  type ManualSide,
} from './engine';
import { bombTexts } from './i18n';
import { Manual } from './manual';

/** Sound for what just happened. */
function useSounds(view: BombView) {
  const heard = useRef(view.last?.count ?? 0);
  const count = view.last?.count ?? 0;
  const outcome = view.last?.outcome;
  useEffect(() => {
    if (count === heard.current) return;
    heard.current = count;
    playSound(outcome === 'solved' ? 'good' : 'hit');
  }, [count, outcome]);
}

export default function Board(props: BoardProps<BombView, BombMove>) {
  const { view, seat, names, locale, mode, onMove, clock, views, pending } = props;
  const t = bombTexts[locale];
  const [turned, setTurned] = useState(false);
  useSounds(view);

  const send = (move: BombMove) => onMove(move, holder(view));
  const reader = manualSeat(view);
  const both = views && view.sharing === 'split';

  if (view.phase === 'ready') {
    const mayStart = mode === 'local' || seat === view.bomber;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
        <ul className="flex flex-col gap-2 text-lg font-bold">
          <li className="flex items-center justify-center gap-2">
            <SeatMark seat={view.bomber} size={20} />
            {t.roleBomb(names[view.bomber])}
          </li>
          <li className="flex items-center justify-center gap-2">
            <SeatMark seat={reader} size={20} />
            {t.roleManual(names[reader])}
          </li>
        </ul>
        <p className="max-w-sm text-base text-balance">
          {mode === 'online' ? t.readyOnline : both ? t.readySplit : t.readyPass}
        </p>
        {mayStart ? (
          <ActionButton className="px-8" disabled={pending} onClick={() => send({ type: 'start' })}>
            {t.start}
          </ActionButton>
        ) : (
          <p className="max-w-sm font-semibold text-balance">
            {t.waitForStart(names[view.bomber])}
          </p>
        )}
      </div>
    );
  }

  const bombView = (views?.[view.bomber] ?? view) as BombSide;
  const manualView = (views?.[reader] ?? view) as ManualSide;
  const running = view.phase === 'running';

  const bomb = (
    <Bomb
      view={bombView}
      clock={clock}
      locale={locale}
      disabled={!running || pending}
      onAct={(target, action) => send({ type: 'act', module: target, action })}
    />
  );

  if (both) {
    // Portrait: the phone lies between two people. Landscape: they sit side by side.
    return (
      <div className="flex h-full min-h-0 flex-col gap-2 duel-wide:flex-row-reverse">
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1 basis-0',
            turned ? 'duel-wide:rotate-180' : 'rotate-180 duel-wide:rotate-0',
          )}
        >
          <Manual
            chapters={manualView.chapters!}
            locale={locale}
            onTurn={() => setTurned(!turned)}
          />
        </div>
        <div className="min-h-0 min-w-0 flex-[1.15] basis-0 duel-wide:flex-1 [@media(max-height:700px)]:not-landscape:flex-[1.45]">
          {bomb}
        </div>
      </div>
    );
  }

  const passing = mode === 'local';
  const shown = passing ? view.shown : seat === view.bomber ? 'bomb' : 'manual';
  const reads = shown === 'bomb' ? view.bomber : reader;

  if (view.phase === 'paused') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
        <Clock view={view} clock={clock} t={t} />
        <p className="flex max-w-sm flex-col items-center gap-3 text-lg font-bold text-balance">
          <SeatMark seat={reads} size={32} />
          {t.passTo(names[reads], shown === 'bomb' ? t.bomb : t.manual)}
        </p>
        <ActionButton onClick={() => send({ type: 'resume' })}>{t.resume}</ActionButton>
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col gap-2">
      {shown === 'manual' && (
        <div className="flex shrink-0 justify-center text-white">
          <Clock view={view} clock={clock} t={t} />
        </div>
      )}
      <div className="min-h-0 flex-1">
        {shown === 'bomb' ? bomb : <Manual chapters={manualView.chapters!} locale={locale} />}
      </div>
      {passing && running && (
        <ActionButton
          variant="plain"
          className="shrink-0"
          onClick={() => {
            playSound('flip');
            send({ type: 'pass' });
          }}
        >
          {t.pass(names[otherSeat(reads)])}
        </ActionButton>
      )}
    </div>
  );
}

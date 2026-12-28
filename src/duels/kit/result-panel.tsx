'use client';

import Link from 'next/link';

import { exitFullscreen } from '@/components/game/fullscreen';
import { cn } from '@/lib/utils';

import type { Series } from '../core';
import type { DuelResult, Locale, Seat } from '../types';
import { KIT_TEXTS } from './i18n';
import { buttonClass, sheetClass, titleClass } from './look';
import { SeatMark } from './seats';
import { ActionButton } from './ui';
import { useTapGuard } from './use-tap-guard';

export function resultTitle(
  result: DuelResult,
  names: readonly [string, string],
  locale: Locale,
  /** Own seat on two phones, null on one phone. */
  me: Seat | null,
): string {
  const t = KIT_TEXTS[locale];
  if ('team' in result) return result.team === 'won' ? t.teamWon : t.teamLost;
  if (result.winner === 'draw') return t.draw;
  return result.winner === me ? t.youWin : t.wins(names[result.winner]);
}

function seriesText(
  series: Series,
  result: DuelResult,
  names: readonly [string, string],
  locale: Locale,
) {
  const t = KIT_TEXTS[locale];
  const [a, b] = series.wins;
  if ('team' in result) return t.seriesTeam(a, b);
  const score = `${names[0]} ${a}\u00a0:\u00a0${b} ${names[1]}`;
  return series.draws > 0 ? `${score}, ${t.seriesDraws(series.draws)}` : score;
}

/**
 * The score next to "Mia gewinnt", hers first. Where fewer points win, for example strokes in golf,
 * it would read like a mistake. There the sentence below the title has the numbers.
 */
function titleScore(result: DuelResult): readonly [number, number] | null {
  const { score } = result;
  if (!score || 'team' in result || result.winner === 'draw') return score ?? null;
  const [own, other] = result.winner === 0 ? score : [score[1], score[0]];
  return own < other ? null : [own, other];
}

/** Who won, the score of this game, the running series, rematch and the way to other games. */
export function ResultPanel({
  result,
  names,
  series,
  locale,
  me,
  detail,
  note,
  rematchLabel,
  rematchDisabled = false,
  onRematch,
  onLeave,
}: {
  result: DuelResult;
  names: readonly [string, string];
  series: Series;
  locale: Locale;
  me: Seat | null;
  detail?: string | null;
  note?: string | null;
  rematchLabel?: string;
  rematchDisabled?: boolean;
  onRematch: () => void;
  onLeave?: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const score = titleScore(result);
  // The panel appears where the last move was tapped.
  const ready = useTapGuard();
  return (
    <section
      data-result
      aria-label={t.series}
      className={cn(sheetClass, 'flex max-h-full min-h-0 flex-col gap-2 p-4 duel-wide:p-3')}
    >
      <div className="flex min-h-0 flex-col gap-1 overflow-y-auto">
        <h2
          className={cn(
            titleClass,
            'flex items-start gap-2 text-2xl leading-tight duel-wide:text-xl lg:duel-wide:text-2xl',
          )}
        >
          {'winner' in result && result.winner !== 'draw' && (
            <SeatMark seat={result.winner} size={26} className="mt-0.5" />
          )}
          <span className="min-w-0 wrap-anywhere">
            {resultTitle(result, names, locale, me)}
            {score && (
              <>
                {' '}
                <span className="whitespace-nowrap">
                  {score[0]} : {score[1]}
                </span>
              </>
            )}
          </span>
        </h2>
        {note && <p className="text-base leading-snug font-bold duel-wide:leading-tight">{note}</p>}
        {detail && <p className="text-base leading-snug duel-wide:leading-tight">{detail}</p>}
        <p className="text-base leading-snug wrap-break-word duel-wide:leading-tight">
          {t.series}: {seriesText(series, result, names, locale)}
        </p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2">
        <ActionButton
          className="px-2"
          onClick={() => ready && onRematch()}
          disabled={rematchDisabled}
        >
          {rematchLabel ?? ('team' in result ? t.again : t.rematch)}
        </ActionButton>
        <Link
          href="/duels"
          onClick={(e) => {
            if (!ready) {
              e.preventDefault();
              return;
            }
            void exitFullscreen();
            onLeave?.();
          }}
          className={cn(buttonClass.plain, 'px-2')}
        >
          {t.otherGame}
        </Link>
      </div>
    </section>
  );
}

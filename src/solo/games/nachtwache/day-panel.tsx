'use client';

import { bigButtonClass, panelClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { BuildingKind, HelperId } from './data';
import { costOf, type DayAction, kindsOf, mendCost, refundOf } from './engine';
import { buildingAt, houseAt } from './field';
import type { GameTexts } from './i18n';
import { buildingSprite, Sprite } from './picture';
import type { Run } from './types';
import { useKeptFocus } from './use-kept-focus';

export type Choice = { type: 'field'; at: number } | { type: 'helper'; who: HelperId } | null;

/** Always as tall as the panel of the night, so the board never jumps. */
export const controlsClass =
  'flex h-[11.25rem] flex-col gap-1.5 duel-wide:h-auto duel-wide:min-h-[12.25rem] lg:duel-wide:min-h-[16rem]';

export function DayPanel({
  run,
  t,
  line,
  tool,
  choice,
  idle,
  onTool,
  onAct,
  onClose,
  onNight,
}: {
  run: Run;
  t: GameTexts;
  line: string;
  tool: BuildingKind | null;
  choice: Choice;
  /** The parchment of the morning is open. */
  idle: boolean;
  onTool: (kind: BuildingKind) => void;
  onAct: (action: DayAction) => void;
  onClose: () => void;
  onNight: () => void;
}) {
  const box = useKeptFocus<HTMLDivElement>(`${idle} ${choice?.type}`);
  if (idle) return <div className={controlsClass} />;
  const at = choice?.type === 'field' ? choice.at : -1;
  const b = at < 0 ? undefined : buildingAt(run, at);
  const house = at < 0 ? undefined : houseAt(run, at);

  let text = line;
  if (choice?.type === 'helper')
    text = `${t.helpers[choice.who].text} ${t.move(t.helpers[choice.who].name)}`;
  else if (b)
    text = `${t.buildings[b.kind].name}, ${t.level(b.level)}. ${
      b.level < 3 ? `${t.improve}: ${t.buildings[b.kind].levels[b.level - 1]}` : `${t.best}.`
    }`;
  else if (house)
    text =
      house.hp <= 0
        ? `${t.houseDark}.`
        : house.hp < house.max
          ? `${t.houseHurt(Math.ceil(house.hp), house.max)}.`
          : `${t.houseIntact}.`;
  else if (at >= 0) {
    const place = run.tiles[at] === 'F' ? t.fire : t.stores;
    text = `${place.name}: ${place.text}`;
  }

  const up = b && b.level < 3 ? costOf(run, b.kind, b.level + 1) : 0;
  const mend = house && house.hp < house.max ? mendCost(house.max - house.hp) : 0;

  return (
    <div ref={box} className={controlsClass}>
      <p
        role="status"
        className={cn(
          panelClass,
          'flex min-h-16 flex-1 items-center px-3 py-1 text-base leading-tight text-pretty',
        )}
      >
        <span className="line-clamp-4 duel-wide:line-clamp-none">{text}</span>
      </p>
      {choice ? (
        <div className="flex min-h-13 gap-2 duel-wide:flex-wrap">
          {b && b.level < 3 && (
            <ActionButton
              className="flex-1 flex-col gap-0 px-1 py-0 leading-none"
              disabled={run.wood < up}
              onClick={() => onAct({ type: 'improve', at })}
            >
              {t.improve}
              <span className="text-base">{t.costs(up)}</span>
            </ActionButton>
          )}
          {b && (
            <ActionButton
              variant="plain"
              className="flex-1 flex-col gap-0 px-1 py-0 leading-none"
              onClick={() => {
                onAct({ type: 'remove', at });
                onClose();
              }}
            >
              {t.remove}
              <span className="text-base">{t.gives(refundOf(b))}</span>
            </ActionButton>
          )}
          {mend > 0 && (
            <ActionButton
              className="flex-1 flex-col gap-0 px-1 py-0 leading-none"
              disabled={run.wood < mend}
              onClick={() => onAct({ type: 'mend', at })}
            >
              {t.mend}
              <span className="text-base">{t.costs(mend)}</span>
            </ActionButton>
          )}
          <ActionButton
            data-game-focus=""
            variant="plain"
            className="flex-1 px-1"
            onClick={onClose}
          >
            {t.done}
          </ActionButton>
        </div>
      ) : (
        <Palette run={run} t={t} tool={tool} onTool={onTool} />
      )}
      <ActionButton
        className={cn(bigButtonClass, 'min-h-12 shrink-0 py-0')}
        disabled={run.lesson === 1 || run.lesson === 2}
        onClick={onNight}
      >
        {t.startNight}
      </ActionButton>
    </div>
  );
}

function Palette({
  run,
  t,
  tool,
  onTool,
}: {
  run: Run;
  t: GameTexts;
  tool: BuildingKind | null;
  onTool: (kind: BuildingKind) => void;
}) {
  const kinds = kindsOf(run);
  return (
    <div className="flex min-h-13 gap-1.5 duel-wide:grid duel-wide:grid-cols-3">
      {kinds.map((kind) => {
        const cost = costOf(run, kind);
        const poor = run.wood < cost;
        return (
          <button
            key={kind}
            type="button"
            data-game-focus={tool === kind ? '' : undefined}
            aria-pressed={tool === kind}
            aria-label={`${t.buildings[kind].name}, ${t.costs(cost)}`}
            onClick={() => onTool(kind)}
            className={cn(
              'relative flex h-13 min-w-11 flex-1 cursor-pointer items-center justify-center gap-1 overflow-hidden border-[3px] border-(--px-wood-dark) bg-(--px-wood) text-lg font-bold text-(--px-on-wood) focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-(--px-moon)',
              tool === kind && 'border-(--px-honey) bg-(--px-wood-dark)',
            )}
          >
            <span
              className={cn(
                'flex h-11 w-6 shrink-0 items-center justify-center',
                poor && 'opacity-45',
              )}
            >
              <Sprite name={buildingSprite(kind)} scale={0.8} />
            </span>
            <span className={cn('tabular-nums', poor && 'text-(--px-on-wood-soft) line-through')}>
              {cost}
            </span>
          </button>
        );
      })}
    </div>
  );
}

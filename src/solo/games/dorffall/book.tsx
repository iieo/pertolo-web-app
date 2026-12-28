'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Lightbulb, Square, SquareCheck } from 'lucide-react';

import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import type { Dossier } from './dossier';
import { gameTexts } from './i18n';
import { Card, PlaceIcon, Portrait } from './parts';
import type { Run } from './save';

export const MAX_PICKED = 5;
const focus =
  'focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-(--px-ink)';

export function Notebook({
  dossier,
  run,
  setRun,
  locale,
  onCompare,
  onHint,
  message,
}: {
  dossier: Dossier;
  run: Run;
  setRun: (change: (old: Run) => Run) => void;
  locale: Locale;
  onCompare: () => void;
  onHint: () => void;
  message: string;
}) {
  const t = gameTexts[locale];
  const { people, claims, suspects, words } = dossier;
  const out = [...run.hints, ...run.wrong];
  /** Field of the table that is being filled in. */
  const [cell, setCell] = useState<number | null>(null);
  const fields = useRef(new Map<number, HTMLButtonElement>());
  const toggle = (i: number) =>
    setRun((old) => ({
      ...old,
      picked: old.picked.includes(i)
        ? old.picked.filter((other) => other !== i)
        : [...old.picked, i].slice(-MAX_PICKED),
    }));
  const statement = (i: number) => {
    const picked = run.picked.includes(i);
    return (
      <li key={i}>
        <button
          type="button"
          aria-pressed={picked}
          onClick={() => toggle(i)}
          className={cn(
            'flex min-h-11 w-full cursor-pointer items-start gap-2 p-2 text-left text-lg leading-snug',
            focus,
            picked ? 'bg-(--px-honey)' : 'bg-(--px-parchment-light)',
          )}
        >
          <span className="mt-0.5 shrink-0" aria-hidden>
            {picked ? <SquareCheck size={22} /> : <Square size={22} />}
          </span>
          {words[i]}
        </button>
      </li>
    );
  };
  const of = (by: number | null) => claims.flatMap((claim, i) => (claim.by === by ? [i] : []));
  const clues = of(null);

  return (
    <div className="flex flex-col gap-3">
      <Grid
        dossier={dossier}
        run={run}
        locale={locale}
        open={cell}
        onOpen={setCell}
        fields={fields}
      />
      <Card title={t.statements}>
        <p className="mb-2 text-lg leading-snug">{t.statementsHelp}</p>
        <div className="flex flex-col gap-4">
          <div id="book-clues">
            <h3 className="mb-1 text-lg font-bold">{t.clues}</h3>
            {clues.length === 0 ? (
              <p className="text-lg">{t.noClues}</p>
            ) : (
              <ul className="flex flex-col gap-1.5">{clues.map(statement)}</ul>
            )}
          </div>
          {Array.from({ length: people }, (_, by) => (
            <div key={by} id={`book-${by}`} className="scroll-mt-2">
              <h3 className="mb-1 flex items-center gap-2 text-lg leading-tight">
                <Portrait person={suspects[by]!} />
                <span>
                  <strong className={out.includes(by) ? 'line-through decoration-2' : undefined}>
                    {suspects[by]!.name}
                  </strong>
                  , {suspects[by]!.job[locale]}
                  {out.includes(by) && <span className="sr-only">, {t.notGuilty}</span>}
                </span>
              </h3>
              <ul className="flex flex-col gap-1.5">{of(by).map(statement)}</ul>
            </div>
          ))}
        </div>
      </Card>
      {run.found.length > 0 && (
        <Card title={t.found}>
          <ol className="flex flex-col gap-3">
            {run.found.map((group) => (
              <li key={group.join()} className="border-l-4 border-(--px-berry) pl-3">
                {group.map((i) => (
                  <p key={i} className="text-lg leading-snug">
                    <strong>
                      {claims[i]!.by === null ? t.clue : suspects[claims[i]!.by!]!.name}:
                    </strong>{' '}
                    {words[i]}
                  </p>
                ))}
              </li>
            ))}
          </ol>
        </Card>
      )}
      <div className="sticky bottom-0 z-10 border-3 border-(--px-ink) bg-(--px-wood) p-2 text-(--px-on-wood)">
        {cell !== null ? (
          <Picker
            dossier={dossier}
            run={run}
            setRun={setRun}
            locale={locale}
            open={cell}
            onClose={() => {
              fields.current.get(cell)?.focus({ preventScroll: true });
              setCell(null);
            }}
          />
        ) : (
          <>
            <p role="status" className={cn('px-1 text-lg leading-snug', message && 'mb-2')}>
              {message}
            </p>
            <div className="grid grid-cols-[1.6fr_1fr] gap-2">
              <ActionButton
                variant="plain"
                aria-disabled={run.picked.length < 2}
                onClick={() => run.picked.length >= 2 && onCompare()}
                className="aria-disabled:opacity-60 min-h-11 gap-2 px-2 text-lg"
              >
                <Check size={20} aria-hidden />
                {t.compare(run.picked.length)}
              </ActionButton>
              <ActionButton
                variant="plain"
                onClick={onHint}
                className="min-h-11 gap-2 px-2 text-lg"
              >
                <Lightbulb size={20} aria-hidden />
                {t.hint}
              </ActionButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const EMPTY = { was: null, not: [] as number[] };
type Cell = { was: number | null; not: number[] };

function Grid({
  dossier,
  run,
  locale,
  open,
  onOpen,
  fields,
}: {
  dossier: Dossier;
  run: Run;
  locale: Locale;
  open: number | null;
  onOpen: (cell: number | null) => void;
  fields: React.RefObject<Map<number, HTMLButtonElement>>;
}) {
  const t = gameTexts[locale];
  const { hours, suspects, spots } = dossier;
  const cellAt = (i: number): Cell => run.cells[i] ?? EMPTY;
  const out = [...run.hints, ...run.wrong];

  const describe = (cell: Cell) =>
    cell.was !== null
      ? t.was(spots[cell.was]!.name[locale])
      : cell.not.map((p) => t.not(spots[p]!.name[locale])).join('; ') || t.open;

  return (
    <Card title={t.grid}>
      <table className="w-full table-fixed border-separate border-spacing-1">
        <thead>
          <tr>
            <td className="w-[4.6rem]" />
            {Array.from({ length: hours }, (_, hour) => (
              <th key={hour} scope="col" className="pb-1 text-base leading-tight">
                {t.hour(dossier.hourName(hour))}
                {hour === dossier.hour && (
                  <span className="block font-normal underline decoration-(--px-berry) decoration-3 underline-offset-2">
                    {t.crimeCell}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {suspects.map((person, who) => (
            <tr key={person.name}>
              <th
                scope="row"
                className={cn(
                  'text-left text-lg leading-none',
                  out.includes(who) && 'line-through decoration-2',
                )}
              >
                {person.name}
              </th>
              {Array.from({ length: hours }, (_, hour) => {
                const i = who * hours + hour;
                const cell = cellAt(i);
                return (
                  <td key={hour} className="p-0">
                    <button
                      ref={(element) => {
                        if (element) fields.current.set(i, element);
                        else fields.current.delete(i);
                      }}
                      type="button"
                      aria-label={`${t.cell(person.name, dossier.atHour(hour))}: ${describe(cell)}`}
                      aria-expanded={open === i}
                      onClick={(e) => {
                        const field = e.currentTarget;
                        onOpen(open === i ? null : i);
                        // The bar at the bottom grows with the places and may cover the field.
                        requestAnimationFrame(() => field.scrollIntoView({ block: 'nearest' }));
                      }}
                      className={cn(
                        'flex h-13 w-full scroll-mt-1 scroll-mb-44 cursor-pointer flex-col items-center justify-center border-2 bg-(--px-parchment-light) text-base leading-none',
                        focus,
                        open === i
                          ? 'border-(--px-ink) bg-(--px-honey)'
                          : 'border-(--px-parchment-dark)',
                      )}
                    >
                      {cell.was !== null ? (
                        <>
                          <PlaceIcon place={spots[cell.was]!} />
                          <span className="max-w-full truncate">
                            {spots[cell.was]!.name[locale]}
                          </span>
                        </>
                      ) : cell.not.length > 0 ? (
                        <span className="flex flex-wrap justify-center gap-0.5">
                          {spots.map((spot, p) =>
                            cell.not.includes(p) ? null : (
                              <PlaceIcon key={p} place={spot} size={18} />
                            ),
                          )}
                        </span>
                      ) : (
                        '?'
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-lg leading-snug">{t.gridHelp}</p>
    </Card>
  );
}

/** Sits in the bar at the bottom, so it never hides below the table. */
function Picker({
  dossier,
  run,
  setRun,
  locale,
  open,
  onClose,
}: {
  dossier: Dossier;
  run: Run;
  setRun: (change: (old: Run) => Run) => void;
  locale: Locale;
  open: number;
  onClose: () => void;
}) {
  const t = gameTexts[locale];
  const { people, hours, suspects, spots } = dossier;
  const cell: Cell = run.cells[open] ?? EMPTY;
  const turn = (place: number) =>
    setRun((old) => {
      const cells = Array.from({ length: people * hours }, (_, i) => old.cells[i] ?? EMPTY);
      const { was, not } = cells[open]!;
      if (was === place)
        cells[open] = { was: null, not: [...not.filter((p) => p !== place), place] };
      else if (not.includes(place)) cells[open] = { was, not: not.filter((p) => p !== place) };
      else cells[open] = { was: place, not };
      return { ...old, cells };
    });

  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => panel.current?.focus({ preventScroll: true }), [open]);
  const title = t.cell(suspects[Math.floor(open / hours)]!.name, dossier.atHour(open % hours));
  return (
    <div ref={panel} role="group" aria-label={title} tabIndex={-1} className="outline-none">
      <div className="flex items-center justify-between gap-2 pl-1">
        <strong className="text-lg leading-snug">{title}</strong>
        <ActionButton onClick={onClose} className="min-h-11 px-4 text-lg">
          {t.done}
        </ActionButton>
      </div>
      <p className="mt-1 px-1 text-base leading-tight">{t.cellHelp}</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {spots.map((spot, place) => {
          const name = spot.name[locale];
          const was = cell.was === place;
          const not = cell.not.includes(place);
          return (
            <button
              key={name}
              type="button"
              aria-label={was ? t.was(name) : not ? t.not(name) : `${name}, ${t.open}`}
              onClick={() => turn(place)}
              className={cn(
                'flex min-h-12 cursor-pointer flex-col items-center justify-center gap-0.5 border-2 px-1 py-1 text-base leading-none font-bold text-(--px-ink) sm:flex-row sm:gap-1.5',
                focus,
                was
                  ? 'border-(--px-ink) bg-(--px-honey)'
                  : 'border-(--px-parchment-dark) bg-(--px-parchment-light)',
                not && 'line-through decoration-2',
              )}
            >
              <PlaceIcon place={spot} />
              <span className="max-w-full min-w-0 truncate">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

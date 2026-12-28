'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import type { Death } from '../lib/engine';
import { RolesInPlay } from './my-role';
import { useRoom } from './room-context';
import { Face, PanelHeading, Sheet, SmallButton, softText } from './ui';

/** "Anna ist gestorben. Sie war Hexe." in one line, without a pronoun. */
export function DeathLines({ deaths }: { deaths: Death[] }) {
  const { t, name } = useRoom();
  return deaths.map((d) => (
    <p key={d.playerId}>
      <strong>{name(d.playerId)}</strong>
      {`: ${[t.roles[d.role].name, t.causes[d.cause]].filter(Boolean).join(', ')}`}
    </p>
  ));
}

/** Public morning news: the bear tamer's bear and the grumpy grandma's pick. */
export function MorningInfo() {
  const { game, t, name } = useRoom();
  const morning = game?.morning;
  if (!morning) return null;
  return (
    <>
      {morning.bearGrowl !== null && <p>{morning.bearGrowl ? t.bearGrowls : t.bearQuiet}</p>}
      {morning.silencedId && <p>{t.silencedToday(name(morning.silencedId))}</p>}
    </>
  );
}

export function PersonRow({
  name,
  you,
  notes,
  alive = true,
}: {
  name: string;
  you?: boolean;
  notes: string;
  alive?: boolean;
}) {
  const { t } = useRoom();
  return (
    <li className="flex items-center gap-3">
      <Face name={name} alive={alive} />
      <span className="min-w-0">
        <span className="block text-xl leading-tight font-bold wrap-anywhere">
          {name}
          {you && <span className="font-normal">{` (${t.you})`}</span>}
        </span>
        {notes && <span className={cn('block text-lg leading-snug', softText)}>{notes}</span>}
      </span>
    </li>
  );
}

/** Everything the village knows: who lives, who died as what, and which roles were dealt. */
export function RosterButton() {
  const { view, game, t } = useRoom();
  const [open, setOpen] = useState(false);
  const alive = view.players.filter((p) => p.alive);
  const dead = view.players.filter((p) => !p.alive);

  return (
    <>
      <SmallButton onClick={() => setOpen(true)}>{t.rosterButton}</SmallButton>
      {open && (
        <Sheet title={t.rosterButton} onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-3">
              <PanelHeading>{t.aliveHeading(alive.length)}</PanelHeading>
              <ul className="grid gap-2 sm:grid-cols-2">
                {alive.map((p) => (
                  <PersonRow
                    key={p.id}
                    name={p.name}
                    you={p.isMe}
                    notes={[
                      game?.allRoles?.[p.id] && t.roles[game.allRoles[p.id]!].name,
                      p.id === game?.mayorId && !game.allRoles && t.roles.mayor.name,
                      p.idiotRevealed && p.role && !game?.allRoles && t.roles[p.role].name,
                      p.idiotRevealed && t.cannotVoteNote,
                      p.id === game?.morning?.silencedId && t.cannotVoteToday,
                      !p.connected && t.away,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  />
                ))}
              </ul>
            </section>
            {dead.length > 0 && (
              <section className="flex flex-col gap-3">
                <PanelHeading>{t.deadHeading}</PanelHeading>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {dead.map((p) => (
                    <PersonRow
                      key={p.id}
                      name={p.name}
                      you={p.isMe}
                      alive={false}
                      notes={p.role ? t.roles[p.role].name : ''}
                    />
                  ))}
                </ul>
              </section>
            )}
            <section className="flex flex-col gap-3">
              <PanelHeading>{t.rolesInGame}</PanelHeading>
              <RolesInPlay />
            </section>
          </div>
        </Sheet>
      )}
    </>
  );
}

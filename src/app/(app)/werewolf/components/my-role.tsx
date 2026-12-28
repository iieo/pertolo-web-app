'use client';

import { useState } from 'react';

import { PixelButton } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { judge } from '../actions';
import type { Dictionary } from '../i18n';
import type { NightStep } from '../lib/engine';
import { ROLE_INFO, ROLES, type Role, type Team } from '../lib/roles';
import type { PrivateInfo } from '../lib/view';
import { useRoom } from './room-context';
import { ActionError, Sheet, SmallButton, softText, textButtonClass } from './ui';

/** The narrator's call a role listens for; several wolf roles hunt with the pack. */
function callFor(role: Role): NightStep | null {
  switch (role) {
    case 'werewolf':
    case 'wolf_cub':
    case 'big_bad_wolf':
    case 'infect_father':
    case 'white_werewolf':
      return 'werewolves';
    case 'cupid':
    case 'wild_child':
    case 'wanderer':
    case 'protector':
    case 'priest':
    case 'seer':
    case 'wolf_seer':
    case 'fox':
    case 'detective':
    case 'serial_killer':
    case 'witch':
    case 'grumpy_grandma':
    case 'piper':
      return role;
    default:
      return null;
  }
}

/** Pack members with a second call of their own. */
const EXTRA_CALL: Partial<Record<Role, NightStep>> = {
  big_bad_wolf: 'big_bad_wolf',
  infect_father: 'infect_father',
  white_werewolf: 'white_werewolf',
};

/** Everything this player privately knows. Only ever rendered on their own phone. */
export function RoleDetails({ me }: { me: PrivateInfo }) {
  const { t, name, view, game } = useRoom();
  const role = t.roles[me.role];
  const named = (id: string) => (id === view.meId ? `${name(id)} (${t.you})` : name(id));
  const news = newsFor(me, t, name);
  const firstNightOver = (game?.round ?? 0) > 1 || (game?.round === 1 && game.phase !== 'night');
  const onlyFirstNight = me.role === 'cupid' || me.role === 'wild_child';
  const call = me.wildChild?.converted
    ? 'werewolves'
    : onlyFirstNight && firstNightOver
      ? null
      : callFor(me.role);
  const extraCall = me.infectUsed ? undefined : EXTRA_CALL[me.role];
  const lines: string[] = [];
  const groups: { heading: string; names: string[] }[] = [];

  if (me.wolfIds && me.wolfIds.length > 0) {
    groups.push({
      heading: me.role === 'traitor' ? t.traitorWolvesHeading : t.packHeading,
      names: me.wolfIds.map(name),
    });
  }
  if (
    me.siblingIds &&
    me.siblingIds.length > 0 &&
    (me.role === 'sisters' || me.role === 'brothers')
  ) {
    groups.push({ heading: t.siblingsHeading[me.role], names: me.siblingIds.map(name) });
  }
  if (me.charmedIds) {
    if (me.charmedIds.length > 0) {
      groups.push({ heading: t.charmedHeading, names: me.charmedIds.map(named) });
    } else {
      lines.push(t.charmedNone);
    }
  }
  if (me.beholder) {
    lines.push(me.beholder.seerId ? t.beholderSeer(name(me.beholder.seerId)) : t.beholderNoSeer);
    if (me.beholder.apprenticeId) lines.push(t.beholderApprentice(name(me.beholder.apprenticeId)));
  }
  if (me.wildChild?.modelId && !me.wildChild.converted) {
    lines.push(t.wildChildModel(name(me.wildChild.modelId)));
  }
  if (me.witch) {
    lines.push(me.witch.heal ? t.healLeft : t.healUsed);
    lines.push(me.witch.poison ? t.poisonLeft : t.poisonUsed);
  }
  if (me.protectorLastId) lines.push(t.protectorLast(name(me.protectorLastId)));
  if (me.priest) {
    lines.push(
      !me.priest.used
        ? t.priestAvailable
        : me.priest.blessedId
          ? t.priestBlessed(named(me.priest.blessedId))
          : t.priestSpent,
    );
  }
  if (me.fox?.powerLost) lines.push(t.foxPowerLost);
  if (me.infectUsed !== null) lines.push(me.infectUsed ? t.infectUsed : t.infectLeft);
  if (me.judgeUsed !== null) lines.push(me.judgeUsed ? t.judgeUsed : t.judgeLeft);
  if (me.elderHit !== null) lines.push(me.elderHit ? t.elderUsed : t.elderLeft);

  const results = [
    ...(me.seerResults ?? []).map((r) => ({
      round: r.round,
      text: t.seerResultLine(name(r.targetId), t.roles[r.role].name),
    })),
    ...(me.wolfSeerResults ?? []).map((r) => ({
      round: r.round,
      text: t.seerResultLine(name(r.targetId), t.roles[r.role].name),
    })),
    ...(me.fox?.results ?? []).map((r) => ({
      round: r.round,
      text: t.foxLine(name(r.targetId), r.wolf),
    })),
    ...(me.detectiveResults ?? []).map((r) => ({
      round: r.round,
      text: t.detectiveLine(name(r.targetIds[0]), name(r.targetIds[1]), r.same),
    })),
  ].sort((a, b) => a.round - b.round);

  return (
    <div className="flex flex-col gap-4 text-xl leading-snug">
      <div className="flex flex-col gap-2">
        <p className="text-2xl font-bold wrap-break-word hyphens-auto">{role.name}</p>
        <p className="font-bold">{t.teamLine(t.teams[me.team])}</p>
        {news.map((line) => (
          <p key={line} className="font-bold">
            {line}
          </p>
        ))}
        {me.formerRole && <p>{t.dealtRole(t.roles[me.formerRole].name)}</p>}
        <p>{role.ability}</p>
      </div>

      {groups.map((group) => (
        <p key={group.heading}>
          {group.heading}: <strong>{group.names.join(', ')}</strong>
        </p>
      ))}

      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}

      {results.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="font-bold">{t.seerResultsHeading}</p>
          <ul className="flex flex-col gap-1">
            {results.map((r, i) => (
              <li key={i}>{`${t.nightLabel(r.round)}: ${r.text}`}</li>
            ))}
          </ul>
        </div>
      )}

      <p>{call ? t.calledAs(t.speech.steps[call].wake) : t.notCalled}</p>
      {extraCall && <p>{t.calledAgain(t.speech.steps[extraCall].wake)}</p>}
    </div>
  );
}

/** What happened to this player: love, a new role, a charm. */
function newsFor(me: PrivateInfo, t: Dictionary, name: (id: string) => string) {
  const news: string[] = [];
  if (me.transformedBy) news.push(t.transformed[me.transformedBy]);
  if (me.wildChild?.converted) news.push(t.wildChildConverted);
  if (me.loverId) {
    news.push(t.loverInfo(name(me.loverId)));
    if (me.loversMixed !== null) news.push(me.loversMixed ? t.loversMixed : t.loversSame);
  }
  if (me.charmedIds && me.role !== 'piper') news.push(t.charmedSelf);
  return news;
}

const TEAMS: Team[] = ['village', 'wolves', 'solo'];

/** Public list of the dealt roles, so nobody has to remember the lobby. */
export function RolesInPlay() {
  const { game, t } = useRoom();
  const config = game?.rolesInPlay;
  if (!config) return null;
  const roles = TEAMS.flatMap((team) =>
    ROLES.filter((r) => ROLE_INFO[r].team === team && config[r] > 0),
  );
  return (
    <ul className="flex flex-col gap-3">
      {roles.map((role) => (
        <li key={role}>
          <span className="block text-xl font-bold">
            {config[role] > 1 ? `${config[role]} ${t.roles[role].plural}` : t.roles[role].name}
          </span>
          <span className={cn('block text-lg leading-snug', softText)}>{t.roles[role].short}</span>
        </li>
      ))}
    </ul>
  );
}

/** Dark for every role, so a glance from the side tells nothing. */
export function RoleSheet({
  onClose,
  check = false,
  closeLabel,
}: {
  onClose: () => void;
  /** Opened to see whether the night changed something. */
  check?: boolean;
  closeLabel?: string;
}) {
  const { game, t, name, gameId, busy, run } = useRoom();
  const me = game?.me;
  if (!me) return null;
  return (
    <Sheet title={t.myRole} look="dark" onClose={onClose}>
      <div className="flex flex-col gap-4">
        {check && newsFor(me, t, name).length === 0 && (
          <p className="text-xl font-bold">{t.secretNothing}</p>
        )}
        <RoleDetails me={me} />
        {game.judgeAvailable && (
          <div className="flex flex-col gap-1">
            <p className="text-lg leading-snug">{t.judgeHint}</p>
            <ActionError />
            <PixelButton
              look="secondary"
              disabled={busy || game.pendingHunterId !== null}
              onClick={async () => {
                if (await run(() => judge(gameId))) onClose();
              }}
            >
              {t.judgeButton}
            </PixelButton>
          </div>
        )}
        <PixelButton look="secondary" onClick={onClose}>
          {closeLabel ?? t.close}
        </PixelButton>
        <details>
          <summary className={textButtonClass}>{t.rolesInGame}</summary>
          <div className="pt-3">
            <RolesInPlay />
          </div>
        </details>
      </div>
    </Sheet>
  );
}

export function MyRoleButton() {
  const { game, t } = useRoom();
  const [open, setOpen] = useState(false);
  if (!game?.me) return null;
  return (
    <>
      <PixelButton
        look="secondary"
        className="px-3! max-[400px]:text-base!"
        onClick={() => setOpen(true)}
      >
        {t.myRole}
      </PixelButton>
      {open && <RoleSheet onClose={() => setOpen(false)} />}
    </>
  );
}

const CHANGING_ROLES: Role[] = [
  'piper',
  'infect_father',
  'cursed',
  'wild_child',
  'apprentice_seer',
  'wolf_seer',
];

/** Everybody gets the same prompt, so looking gives away nothing about lovers or infections. */
export function useSecretCheck() {
  const { game, view } = useRoom();
  const meAlive = view.players.find((p) => p.isMe)?.alive;
  if (!game || !meAlive) return false;
  const roles = game.rolesInPlay;
  return (roles.cupid > 0 && game.round === 1) || CHANGING_ROLES.some((role) => roles[role] > 0);
}

export function SecretCheckButton() {
  const { t } = useRoom();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SmallButton onClick={() => setOpen(true)}>{t.secretButton}</SmallButton>
      {open && <RoleSheet check onClose={() => setOpen(false)} />}
    </>
  );
}

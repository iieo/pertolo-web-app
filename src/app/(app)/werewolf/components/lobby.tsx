'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

import { PixelButton, PixelPanel } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { kickPlayer, setDeadSeeRoles, setRoles, startGame } from '../actions';
import { errorMessage } from '../i18n';
import {
  fillVillagers,
  MAX_PLAYERS,
  ROLE_INFO,
  ROLES,
  roleTotal,
  validateRoles,
  type Role,
  type RolesConfig,
  type Team,
} from '../lib/roles';
import { useRoom } from './room-context';
import {
  ActionError,
  CalmSwitch,
  Face,
  MenuButton,
  PageShell,
  PanelHeading,
  RulesButton,
  softText,
  Switch,
  textButtonClass,
} from './ui';

const GOOD_FROM = 6;
const TEAMS: Team[] = ['village', 'wolves', 'solo'];
const ROLES_BY_TEAM = TEAMS.map((team) => ({
  team,
  roles: ROLES.filter((r) => ROLE_INFO[r].team === team),
}));

export function Lobby() {
  const { view, t, run, busy, gameId } = useRoom();
  const lobby = view.lobby;
  if (!lobby) return null;
  const isHost = view.isHost;
  const error = lobby.rolesError;
  const small = view.players.length < GOOD_FROM;

  return (
    <PageShell
      title={t.title}
      end={<MenuButton />}
      footer={
        isHost ? (
          <>
            <ActionError />
            {(error || small) && (
              <p
                className={cn(
                  'px-2 text-center text-lg leading-snug',
                  !error && '[@media(max-height:520px)]:hidden',
                )}
                role="status"
              >
                {error ? t.rolesErrors[error] : t.biggerIsBetter}
              </p>
            )}
            <PixelButton
              disabled={busy || error !== null}
              onClick={() => {
                run(() => startGame(gameId));
              }}
            >
              {t.start}
            </PixelButton>
          </>
        ) : (
          <p className="p-2 text-center text-xl">{t.waitingForHost}</p>
        )
      }
    >
      <CodeSection />
      {isHost && <SoundSection />}
      <PlayersSection />
      <RolesSection />
      <DeadSeeRolesSection />
      <PixelPanel>
        <CalmSwitch />
      </PixelPanel>
    </PageShell>
  );
}

/** The host decides, everybody else only reads it when it is on. */
function DeadSeeRolesSection() {
  const { view, t, run, busy, gameId } = useRoom();
  const on = view.lobby!.deadSeeRoles;
  if (!view.isHost && !on) return null;
  return (
    <PixelPanel>
      {view.isHost ? (
        <Switch
          label={t.deadSeeRoles}
          hint={t.deadSeeRolesHint}
          on={on}
          disabled={busy}
          onChange={() => run(() => setDeadSeeRoles(gameId, !on))}
        />
      ) : (
        <>
          <p className="text-xl font-bold">{t.deadSeeRoles}</p>
          <p className={cn('text-lg leading-snug', softText)}>{t.deadSeeRolesHint}</p>
        </>
      )}
    </PixelPanel>
  );
}

function CodeSection() {
  const { view, t } = useRoom();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = `${window.location.origin}/werewolf/${view.gameId}`;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: t.title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {}
  };

  return (
    <PixelPanel as="section" aria-labelledby="ww-code-heading" className="flex flex-col gap-1">
      <PanelHeading id="ww-code-heading">{t.codeHeading}</PanelHeading>
      <p
        className="text-7xl leading-none font-bold tracking-[0.12em]"
        style={{ fontFamily: 'var(--px-font-title)' }}
        aria-live="off"
      >
        {view.gameId}
      </p>
      <p className="py-1 text-lg leading-snug">{t.shareHint}</p>
      <div className="-mx-1.5 flex flex-wrap [&>*]:flex-1">
        <PixelButton look="secondary" onClick={share}>
          <span aria-live="polite">{copied ? t.linkCopied : t.shareLink}</span>
        </PixelButton>
        <RulesButton />
      </div>
    </PixelPanel>
  );
}

function SoundSection() {
  const { t, narration } = useRoom();
  if (!narration.supported) return null;
  return (
    <PixelPanel as="section" className="flex flex-col gap-1">
      <p className="text-xl leading-snug">{narration.enabled ? t.soundHint : t.soundOff}</p>
      <PixelButton look="secondary" onClick={narration.enabled ? narration.test : narration.toggle}>
        {narration.enabled ? t.soundTest : t.soundOn}
      </PixelButton>
    </PixelPanel>
  );
}

function PlayersSection() {
  const { view, t, run, busy, gameId } = useRoom();

  return (
    <PixelPanel as="section" aria-labelledby="ww-players-heading" className="flex flex-col gap-3">
      <PanelHeading id="ww-players-heading">{t.playersHeading(view.players.length)}</PanelHeading>
      <ul className="flex flex-col gap-1">
        {view.players.map((p) => {
          const notes = [p.isMe && t.you, p.isHost && t.host, !p.connected && t.offline].filter(
            Boolean,
          );
          return (
            <li key={p.id} className="flex min-h-14 items-center gap-3">
              <Face name={p.name} />
              <span className="min-w-0 flex-1">
                <span className="block text-xl leading-tight font-bold wrap-anywhere">
                  {p.name}
                </span>
                {notes.length > 0 && (
                  <span className={cn('block text-lg leading-snug', softText)}>
                    {notes.join(', ')}
                  </span>
                )}
              </span>
              {view.isHost && !p.isMe && (
                <button
                  type="button"
                  className={cn(textButtonClass, 'shrink-0')}
                  aria-label={t.kickLabel(p.name)}
                  disabled={busy}
                  onClick={() => run(() => kickPlayer(gameId, p.id))}
                >
                  {t.kick}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </PixelPanel>
  );
}

function RolesSection() {
  const { view, t } = useRoom();
  const [editing, setEditing] = useState(false);
  return (
    <PixelPanel as="section" aria-labelledby="ww-roles-heading" className="flex flex-col gap-6">
      {editing && view.isHost ? <RolePlanner /> : <RolesSummary />}
      {view.isHost && (
        <PixelButton look="secondary" onClick={() => setEditing((e) => !e)}>
          {editing ? t.closeRoles : t.changeRoles}
        </PixelButton>
      )}
    </PixelPanel>
  );
}

function RolesSummary() {
  const { view, t } = useRoom();
  const config = view.lobby!.rolesConfig;

  return (
    <>
      <PanelHeading id="ww-roles-heading">{t.rolesInGame}</PanelHeading>
      {ROLES_BY_TEAM.map(({ team, roles }) => {
        const active = roles.filter((r) => config[r] > 0);
        if (active.length === 0) return null;
        return (
          <section key={team} className="flex flex-col gap-3">
            <PanelHeading as="h3">{t.teams[team]}</PanelHeading>
            <ul className="flex flex-col gap-3">
              {active.map((role) => (
                <li key={role}>
                  <span className="block text-xl leading-tight font-bold">
                    {config[role] > 1
                      ? `${config[role]} ${t.roles[role].plural}`
                      : t.roles[role].name}
                  </span>
                  <span className={cn('block text-lg leading-snug', softText)}>
                    {t.roles[role].short}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

function RolePlanner() {
  const { view, t, run, busy, gameId, refresh } = useRoom();
  const lobby = view.lobby!;
  const playerCount = view.players.length;
  const [draft, setDraft] = useState<RolesConfig | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const latest = useRef<RolesConfig | null>(null);
  const sending = useRef(false);

  const config = draft ?? lobby.rolesConfig;
  const total = roleTotal(config);
  const rolesError = draft ? validateRoles(draft, playerCount) : lobby.rolesError;

  // Taps update a local draft right away; the latest draft is sent one request at a time.
  const flush = async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      while (latest.current) {
        const next = latest.current;
        const result = await setRoles(gameId, next);
        if (!result.success) {
          setSendError(result.error);
          latest.current = null;
          break;
        }
        if (latest.current !== next) continue;
        await refresh();
        if (latest.current === next) latest.current = null;
      }
    } catch {
      setSendError('NETWORK');
      latest.current = null;
    } finally {
      sending.current = false;
      if (!latest.current) setDraft(null);
    }
  };

  const change = (role: Role, delta: number) => {
    const base = latest.current ?? lobby.rolesConfig;
    const { max, group } = ROLE_INFO[role];
    // Sisters and brothers only exist as a full group, so they step by the group size.
    const value = Math.min(max ?? MAX_PLAYERS, Math.max(0, base[role] + delta * (group ?? 1)));
    const next = fillVillagers({ ...base, [role]: value }, playerCount);
    latest.current = next;
    setDraft(next);
    setSendError(null);
    void flush();
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <PanelHeading id="ww-roles-heading">{t.rolesHeading}</PanelHeading>
          <span className="text-xl font-bold tabular-nums" aria-live="polite">
            {t.rolesCount(total, playerCount)}
          </span>
        </div>
        <p className="text-lg leading-snug" aria-live="polite">
          {sendError
            ? errorMessage(t, sendError)
            : rolesError
              ? t.rolesErrors[rolesError]
              : t.rolesOk}
        </p>
        {(lobby.rolesCustom || draft) && (
          <button
            type="button"
            className={cn(textButtonClass, '-ml-1 self-start')}
            disabled={busy}
            onClick={() => run(() => setRoles(gameId, null))}
          >
            {t.resetPreset}
          </button>
        )}
      </div>
      {ROLES_BY_TEAM.map(({ team, roles }) => (
        <section key={team} aria-labelledby={`ww-team-${team}`} className="flex flex-col gap-2">
          <PanelHeading as="h3" id={`ww-team-${team}`}>
            {`${t.teams[team]}: ${roles.reduce((sum, r) => sum + config[r], 0)}`}
          </PanelHeading>
          <ul className="flex flex-col">
            {roles.map((role) => (
              <RoleRow
                key={role}
                role={role}
                count={config[role]}
                canIncrease={config[role] < (ROLE_INFO[role].max ?? MAX_PLAYERS)}
                onChange={role === 'villager' ? undefined : (delta) => change(role, delta)}
              />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function RoleRow({
  role,
  count,
  canIncrease,
  onChange,
}: {
  role: Role;
  count: number;
  canIncrease: boolean;
  /** Missing for villagers, who fill up by themselves. */
  onChange?: (delta: number) => void;
}) {
  const { t } = useRoom();
  const text = t.roles[role];

  return (
    <li className="flex min-h-20 items-center gap-2 border-t-3 border-[#dec28d] py-2">
      <div className="min-w-0 flex-1">
        <p className="text-xl leading-tight font-bold wrap-break-word hyphens-auto">
          {count > 1 || ROLE_INFO[role].group ? text.plural : text.name}
        </p>
        <p className={cn('text-lg leading-snug', softText)}>
          {onChange ? text.short : t.villagersFill}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        {onChange && (
          <PixelButton
            look="secondary"
            className="px-2!"
            aria-label={t.decrease(text.name)}
            disabled={count === 0}
            onClick={() => onChange(-1)}
          >
            <Minus size={20} aria-hidden />
          </PixelButton>
        )}
        <span
          className={cn('w-7 text-center text-2xl font-bold tabular-nums', !onChange && 'mr-14')}
        >
          {count}
        </span>
        {onChange && (
          <PixelButton
            look="secondary"
            className="px-2!"
            aria-label={t.increase(text.name)}
            disabled={!canIncrease}
            onClick={() => onChange(1)}
          >
            <Plus size={20} aria-hidden />
          </PixelButton>
        )}
      </div>
    </li>
  );
}

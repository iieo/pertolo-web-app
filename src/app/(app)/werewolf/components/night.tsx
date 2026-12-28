'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { PixelButton } from '@/components/pixel';

import { act, type ActAction } from '../actions';
import type { Dictionary } from '../i18n';
import type { GameView, Turn } from '../lib/view';
import { RosterButton } from './people';
import { useRoom } from './room-context';
import { ActionError, FooterNote, GameScreen, SmallButton, TurnTimer } from './ui';

type NightTurn = Exclude<Turn, { kind: 'hunter' | 'result' }>;
type SingleTurnKind =
  | 'wild_child'
  | 'wanderer'
  | 'protector'
  | 'priest'
  | 'seer'
  | 'wolf_seer'
  | 'fox'
  | 'infect_father'
  | 'big_bad_wolf'
  | 'white_werewolf'
  | 'serial_killer'
  | 'grumpy_grandma';
type SingleNightTurn = Extract<NightTurn, { kind: SingleTurnKind }>;

const NOT_YOU_MS = 8000;

/**
 * Phones lie on the table at night. Every living player sees the same screen with the same button,
 * whether it is their turn or not. Only the tap opens the private view.
 */
export function NightScreen() {
  const { game, refresh } = useRoom();
  const turn = game?.turn && game.turn.kind !== 'hunter' ? game.turn : null;
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState(turn?.kind);
  if (turn?.kind !== last) {
    setLast(turn?.kind);
    // The next call needs a new tap. Only the result still belongs to the same call.
    if (last !== undefined && turn?.kind !== 'result') setOpen(false);
  }
  const close = useCallback(() => setOpen(false), []);

  if (!game || !open) {
    return (
      <NightRest
        onOpen={() => {
          setOpen(true);
          void refresh();
        }}
      />
    );
  }
  if (!turn) return <NotYourTurn onClose={close} />;
  if (turn.kind === 'result') return <NightResult game={game} />;
  // A second wolf consensus round starts with fresh picks, so it gets a fresh screen.
  const key = turn.kind === 'werewolves' ? `werewolves:${turn.chosenIds.length}` : turn.kind;
  return <NightTurnScreen key={key} turn={turn} />;
}

function NightRest({ onOpen }: { onOpen: () => void }) {
  const { game, view, t, name, narration } = useRoom();
  const meAlive = view.players.find((p) => p.isMe)?.alive ?? false;
  const silent = view.isHost && narration.supported && !narration.enabled;
  const sound = silent && (
    <>
      <FooterNote>{t.soundOff}</FooterNote>
      <PixelButton look="secondary" onClick={narration.toggle}>
        {t.soundOn}
      </PixelButton>
    </>
  );

  if (!meAlive) {
    return (
      <GameScreen
        title={t.nightLabel(game?.round ?? 1)}
        speaker={t.narrator}
        actions={<RosterButton />}
        footer={sound}
      >
        <p aria-live="polite">
          {game?.nightStep ? t.speech.steps[game.nightStep].wake : t.speech.nightFalls}
        </p>
        <p>{game?.allRoles ? t.youSeeAllRoles : t.youAreOut}</p>
      </GameScreen>
    );
  }
  return (
    <GameScreen
      title={t.nightLabel(game?.round ?? 1)}
      speaker={t.narrator}
      footer={
        <>
          {sound}
          <PixelButton onClick={onOpen}>{t.amITurn}</PixelButton>
        </>
      }
    >
      <p>{view.isHost ? t.nightTextHost : t.nightText(name(view.hostId))}</p>
    </GameScreen>
  );
}

/** Same look and place for all private night views, only the words differ. */
function PrivateText({ lead, children }: { lead?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} tabIndex={-1} className="flex flex-col gap-2 outline-none">
      {lead && <p className="font-bold">{lead}</p>}
      {children}
    </div>
  );
}

function NotYourTurn({ onClose }: { onClose: () => void }) {
  const { game, t } = useRoom();
  useEffect(() => {
    const timer = setTimeout(onClose, NOT_YOU_MS);
    return () => clearTimeout(timer);
  }, [onClose]);
  return (
    <GameScreen
      key="not-you"
      title={t.nightLabel(game?.round ?? 1)}
      footer={<PixelButton onClick={onClose}>{t.eyesClosed}</PixelButton>}
    >
      <PrivateText>
        <p>{t.notYourTurn}</p>
      </PrivateText>
    </GameScreen>
  );
}

function roundResults(game: GameView) {
  const me = game.me;
  const round = game.round;
  return {
    seer: me?.seerResults?.find((r) => r.round === round),
    wolfSeer: me?.wolfSeerResults?.find((r) => r.round === round),
    fox: me?.fox?.results.find((r) => r.round === round),
    detective: me?.detectiveResults?.find((r) => r.round === round),
  };
}

function NightResult({ game }: { game: GameView }) {
  const { t, name, run, busy, gameId } = useRoom();
  const { seer, wolfSeer, fox, detective } = roundResults(game);

  let title = t.seerResultTitle;
  const lines: string[] = [];
  const seen = seer ?? wolfSeer;
  if (seen) {
    lines.push(`${t.seerResultText(name(seen.targetId))} ${t.roles[seen.role].name}.`);
    if (seer) lines.push(t.teamLine(t.teams[seer.team]));
  } else if (fox) {
    title = t.foxResultTitle;
    lines.push(`${t.foxQuestion(name(fox.targetId))} ${fox.wolf ? t.yes : t.no}.`);
    if (!fox.wolf) lines.push(t.foxPowerLost);
  } else if (detective) {
    title = t.detectiveResultTitle;
    const [a, b] = detective.targetIds;
    lines.push(`${t.detectiveQuestion(name(a), name(b))} ${detective.same ? t.yes : t.no}.`);
  }

  return (
    <GameScreen
      key="result"
      title={t.nightLabel(game.round)}
      footer={
        <>
          <ActionError />
          <TurnTimer />
          <PixelButton disabled={busy} onClick={() => run(() => act(gameId, { type: 'sleep' }))}>
            {t.understood}
          </PixelButton>
        </>
      }
    >
      <PrivateText lead={title}>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </PrivateText>
    </GameScreen>
  );
}

type Note = string | null | false | undefined;

/** The question plus notes, with the news for players whose role changed. */
function Intro({ role, text, notes = [] }: { role: string; text: string; notes?: Note[] }) {
  const { game, t } = useRoom();
  const cause = game?.me?.transformedBy;
  const lines = [
    cause && t.transformed[cause],
    game?.me?.wildChild?.converted && t.wildChildConverted,
    ...notes,
  ].filter(Boolean) as string[];
  return (
    <PrivateText lead={role}>
      <p>{text}</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </PrivateText>
  );
}

function NightTurnScreen({ turn }: { turn: NightTurn }) {
  const { t } = useRoom();
  switch (turn.kind) {
    case 'cupid':
      return (
        <MultiTurn
          title={t.cupidTitle}
          text={t.cupidText}
          targets={turn.targets}
          min={2}
          max={2}
          toAction={([a, b]) => (a && b ? { type: 'cupid', targetIds: [a, b] } : null)}
        />
      );
    case 'detective':
      return (
        <MultiTurn
          title={t.detectiveTitle}
          text={t.detectiveText}
          targets={turn.targets}
          min={2}
          max={2}
          toAction={([a, b]) => (a && b ? { type: 'detect', targetIds: [a, b] } : null)}
        />
      );
    case 'piper':
      return (
        <MultiTurn
          title={t.piperTitle}
          text={t.piperText(turn.maxPicks)}
          targets={turn.targets}
          min={1}
          max={turn.maxPicks}
          toAction={(ids) => ({ type: 'charm', targetIds: ids })}
        />
      );
    case 'witch':
      return <WitchTurn turn={turn} />;
    case 'werewolves':
      return <WolvesTurn turn={turn} />;
    default:
      return <SingleTurn turn={turn} />;
  }
}

interface SingleConfig {
  title: string;
  text: string;
  note?: string | null;
  targets: string[];
  toAction: (targetId: string) => ActAction;
  pass?: { label: string; action: ActAction };
}

function singleConfig(
  turn: SingleNightTurn,
  t: Dictionary,
  name: (id: string | null) => string,
): SingleConfig {
  switch (turn.kind) {
    case 'wild_child':
      return {
        title: t.wildChildTitle,
        text: t.wildChildText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'wildChild', targetId }),
      };
    case 'wanderer':
      return {
        title: t.wandererTitle,
        text: t.wandererText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'wander', targetId }),
      };
    case 'protector':
      return {
        title: t.protectorTitle,
        text: t.protectorText,
        note: turn.lastProtectedId && t.protectorLastNote(name(turn.lastProtectedId)),
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'protect', targetId }),
      };
    case 'priest':
      return {
        title: t.priestTitle,
        text: t.priestText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'bless', targetId }),
        pass: { label: t.priestPass, action: { type: 'bless', targetId: null } },
      };
    case 'seer':
      return {
        title: t.seerTitle,
        text: t.seerText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'see', targetId }),
      };
    case 'wolf_seer':
      return {
        title: t.wolfSeerTitle,
        text: t.wolfSeerText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'wolfSee', targetId }),
      };
    case 'fox':
      return {
        title: t.foxTitle,
        text: t.foxText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'fox', targetId }),
      };
    case 'infect_father':
      return {
        title: t.infectTitle,
        text: t.infectText,
        targets: turn.victimIds,
        toAction: (targetId) => ({ type: 'infect', targetId }),
        pass: { label: t.infectPass, action: { type: 'infect', targetId: null } },
      };
    case 'big_bad_wolf':
      return {
        title: t.bigBadWolfTitle,
        text: t.bigBadWolfText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'bigBadWolf', targetId }),
      };
    case 'white_werewolf':
      return {
        title: t.whiteWolfTitle,
        text: t.whiteWolfText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'whiteWolf', targetId }),
        pass: turn.required
          ? undefined
          : { label: t.whiteWolfPass, action: { type: 'whiteWolf', targetId: null } },
      };
    case 'serial_killer':
      return {
        title: t.serialKillerTitle,
        text: t.serialKillerText,
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'serialKill', targetId }),
      };
    case 'grumpy_grandma':
      return {
        title: t.grandmaTitle,
        text: t.grandmaText,
        note: turn.lastSilencedId && t.grandmaLastNote(name(turn.lastSilencedId)),
        targets: turn.targets,
        toAction: (targetId) => ({ type: 'silence', targetId }),
      };
  }
}

/** One screen for everybody who chooses people at night: same place, same colour, same button. */
function Choose({
  role,
  text,
  notes,
  listNotes,
  targets,
  selected,
  onToggle,
  label,
  onConfirm,
  disabled,
  status,
  pass,
}: {
  role: string;
  text: string;
  notes?: Note[];
  listNotes?: Record<string, string>;
  targets: string[];
  selected: string[];
  onToggle: (id: string) => void;
  label: string;
  onConfirm: () => void;
  disabled: boolean;
  status?: string | null;
  pass?: { label: string; onClick: () => void };
}) {
  const { t, game, busy } = useRoom();
  return (
    <GameScreen
      title={t.nightLabel(game?.round ?? 1)}
      pick={targets.length > 0 ? { label: text, ids: targets, selected, onToggle } : undefined}
      notes={listNotes}
      actions={
        pass && (
          <SmallButton disabled={busy} onClick={pass.onClick}>
            {pass.label}
          </SmallButton>
        )
      }
      footer={
        <>
          <ActionError />
          <FooterNote role="status">{status}</FooterNote>
          <TurnTimer />
          <PixelButton disabled={busy || disabled} onClick={onConfirm}>
            {label}
          </PixelButton>
        </>
      }
    >
      <Intro role={role} text={text} notes={notes} />
    </GameScreen>
  );
}

function SingleTurn({ turn }: { turn: SingleNightTurn }) {
  const { t, name, run, gameId } = useRoom();
  const only = turn.kind === 'infect_father' && turn.victimIds.length === 1;
  const [selected, setSelected] = useState<string | null>(only ? turn.victimIds[0]! : null);
  const config = singleConfig(turn, t, (id) => name(id));
  const pass = config.pass;

  return (
    <Choose
      role={config.title}
      text={config.text}
      notes={[config.note]}
      targets={config.targets}
      selected={selected ? [selected] : []}
      onToggle={(id) => setSelected((s) => (s === id && !only ? null : id))}
      label={
        selected
          ? (turn.kind === 'infect_father' ? t.infect : t.choose)(name(selected))
          : t.tapPerson
      }
      disabled={!selected}
      onConfirm={() => selected && run(() => act(gameId, config.toAction(selected)))}
      pass={pass && { label: pass.label, onClick: () => run(() => act(gameId, pass.action)) }}
    />
  );
}

function MultiTurn({
  title,
  text,
  targets,
  min,
  max,
  toAction,
}: {
  title: string;
  text: string;
  targets: string[];
  min: number;
  max: number;
  toAction: (ids: string[]) => ActAction | null;
}) {
  const { t, name, run, gameId } = useRoom();
  const [selected, setSelected] = useState<string[]>([]);
  const action = selected.length >= min ? toAction(selected) : null;

  return (
    <Choose
      role={title}
      text={text}
      targets={targets}
      selected={selected}
      onToggle={(id) =>
        setSelected((s) =>
          s.includes(id)
            ? s.filter((x) => x !== id)
            : s.length < max
              ? [...s, id]
              : [...s.slice(1), id],
        )
      }
      label={
        action
          ? t.choose(selected.map(name).join(t.and))
          : selected.length > 0
            ? t.tapOneMore
            : min > 1
              ? t.tapTwo
              : t.tapPerson
      }
      disabled={!action}
      onConfirm={() => action && run(() => act(gameId, action))}
    />
  );
}

function WolvesTurn({ turn }: { turn: Extract<NightTurn, { kind: 'werewolves' }> }) {
  const { t, name, run, gameId, view } = useRoom();
  const [selected, setSelected] = useState<string | null>(turn.myPick);

  const others = turn.picks.filter((p) => p.wolfId !== view.meId);
  const undecided = others.filter((p) => p.targetId === null).map((p) => name(p.wolfId));
  const status =
    turn.myPick === null || others.length === 0
      ? null
      : undecided.length > 0
        ? t.wolvesPicked(name(turn.myPick), undecided.join(', '))
        : t.wolvesDisagree;
  const listNotes: Record<string, string> = {};
  for (const id of turn.targets) {
    const by = turn.picks.filter((p) => p.targetId === id);
    if (by.length > 0)
      listNotes[id] = t.pickedBy(
        by.map((p) => (p.wolfId === view.meId ? t.you : name(p.wolfId))).join(', '),
      );
  }

  return (
    <Choose
      role={t.wolvesTitle}
      text={others.length > 0 ? t.wolvesText : t.wolvesAlone}
      notes={[
        turn.newPackIds.length > 0 && t.newInPack(turn.newPackIds.map(name).join(t.and)),
        turn.kills > 1 && t.wolvesTwoKills,
        turn.chosenIds.length > 0 && t.wolvesSecond(name(turn.chosenIds[0])),
        ...others.map((p) => p.targetId && t.wolfChose(name(p.wolfId), name(p.targetId))),
      ]}
      listNotes={listNotes}
      targets={turn.targets}
      selected={selected ? [selected] : []}
      onToggle={setSelected}
      status={status}
      label={selected ? t.choose(name(selected)) : t.tapPerson}
      disabled={!selected || selected === turn.myPick}
      onConfirm={() => selected && run(() => act(gameId, { type: 'wolfPick', targetId: selected }))}
    />
  );
}

/** Two short questions, sent together after the second. */
function WitchTurn({ turn }: { turn: Extract<NightTurn, { kind: 'witch' }> }) {
  const { t, name, run, busy, gameId } = useRoom();
  const victims = turn.victimIds;
  const healing = turn.canHeal && victims.length > 0;
  const [step, setStep] = useState<'heal' | 'poison'>(healing ? 'heal' : 'poison');
  const [healId, setHealId] = useState<string | null>(null);
  const [poisonId, setPoisonId] = useState<string | null>(null);
  const attacked =
    victims.length > 0
      ? t.witchVictims(victims.map((id) => name(id)).join(t.and))
      : t.witchNoVictim;

  const send = (heal: string | null, poison: string | null) =>
    run(() => act(gameId, { type: 'witch', healId: heal, poisonId: poison }));

  if (step === 'heal') {
    const next = (id: string | null) => {
      setHealId(id);
      if (turn.canPoison) setStep('poison');
      else void send(id, null);
    };
    const target = healId ?? (victims.length === 1 ? victims[0]! : null);
    return (
      <Choose
        key="heal"
        role={t.witchTitle}
        text={`${attacked} ${t.witchHealQuestion}`}
        targets={victims}
        selected={target ? [target] : []}
        onToggle={setHealId}
        label={target ? t.witchHeal(name(target)) : t.tapPerson}
        disabled={!target}
        onConfirm={() => next(target)}
        pass={{ label: t.witchHealPass, onClick: () => next(null) }}
      />
    );
  }

  const before = healing
    ? healId
      ? t.witchHealing(name(healId))
      : t.witchNotHealing
    : [attacked, victims.length > 0 && t.healUsed].filter(Boolean).join(' ');
  if (!turn.canPoison) {
    return (
      <Choose
        key="none"
        role={t.witchTitle}
        text={`${before} ${t.poisonUsed}`}
        targets={[]}
        selected={[]}
        onToggle={() => {}}
        label={t.understood}
        disabled={busy}
        onConfirm={() => send(healId, null)}
      />
    );
  }
  return (
    <Choose
      key="poison"
      role={t.witchTitle}
      text={t.witchPoisonQuestion}
      notes={[before]}
      targets={turn.poisonTargets}
      selected={poisonId ? [poisonId] : []}
      onToggle={(id) => setPoisonId((p) => (p === id ? null : id))}
      label={poisonId ? t.witchPoison(name(poisonId)) : t.tapPerson}
      disabled={!poisonId}
      onConfirm={() => send(healId, poisonId)}
      pass={{ label: t.witchPoisonPass, onClick: () => send(healId, null) }}
    />
  );
}

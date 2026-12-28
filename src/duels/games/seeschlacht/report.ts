import { otherSeat, type Seat } from '../../types';
import { BEASTS, type BeastType } from './beasts';
import type { StageAct } from './battle-stage';
import type { SeaView, Snapshot, Step } from './engine';
import type { SeaTexts } from './i18n';

/** One line of the battle report. */
export function stepText(step: Step, t: SeaTexts): string {
  const beast = t.beasts[step.beast];
  switch (step.type) {
    case 'enter':
      return step.from ? t.say.switched(t.beasts[step.from], beast) : t.say.enter(beast);
    case 'attack': {
      const attack = t.attacks[BEASTS[step.beast].attacks[step.slot]!.id]!;
      const parts = [t.say.attack(beast, attack, step.damage)];
      if (step.guarded) parts.push(t.say.guarded);
      else if (step.effect) parts.push(t.say[step.effect]);
      return parts.join(' ');
    }
    case 'self': {
      const attack = BEASTS[step.beast].attacks[step.slot]!;
      const name = t.attacks[attack.id]!;
      if (attack.heal) return t.say.heals(beast, name, step.healed);
      return attack.charge ? t.say.charges(beast, name) : t.say.guards(beast, name);
    }
    case 'status':
      return t.say.status[step.status](beast);
    case 'over':
      return t.say.over[step.status](beast);
    case 'hurt':
      return t.say[step.by](beast, step.damage);
    case 'faint':
      return t.say.faint(beast);
  }
}

const SECONDS: Record<Step['type'], number> = {
  enter: 1.4,
  attack: 1.7,
  self: 1.6,
  status: 1.3,
  over: 1.1,
  hurt: 1.3,
  faint: 1.5,
};
export const stepSeconds = (step: Step) => SECONDS[step.type];

export function stepAct(step: Step, n: number, me: Seat): StageAct | null {
  const seat = step.seat === me ? 0 : 1;
  const act = (kind: StageAct['kind'], tint: BeastType, seconds: number): StageAct => ({
    n,
    kind,
    seat,
    tint,
    hurts: step.type === 'attack' && step.damage > 0,
    seconds,
  });
  switch (step.type) {
    case 'attack':
      return act('attack', BEASTS[step.beast].attacks[step.slot]!.type, 0.9);
    case 'self':
      return act('self', BEASTS[step.beast].type, 1);
    case 'enter':
      return act('enter', 'wave', 0.8);
    case 'faint':
      return act('faint', 'jaw', 1);
    case 'hurt':
      return act(
        'hurt',
        step.by === 'poison' ? 'venom' : step.by === 'storm' ? 'wave' : 'jaw',
        0.8,
      );
    case 'status':
      return act('hurt', step.status === 'poison' ? 'venom' : 'spark', 0.6);
    case 'over':
      return null;
  }
}

/** Both animals in front, from the view of `me`: own first. */
export function frontOf(view: SeaView, me: Seat, snapshot: Snapshot) {
  const other = otherSeat(me);
  return [
    {
      fighter: view.own![snapshot.front[me]]!,
      life: snapshot.life[me],
      status: snapshot.status[me],
    },
    {
      fighter: view.enemy[snapshot.front[other]]!,
      life: snapshot.life[other],
      status: snapshot.status[other],
    },
  ] as const;
}

export function currentSnapshot(view: SeaView, me: Seat): Snapshot {
  const own = view.own![view.front[me]]!;
  const enemy = view.enemy[view.front[otherSeat(me)]]!;
  const pair = <T>(mine: T, theirs: T): [T, T] => (me === 0 ? [mine, theirs] : [theirs, mine]);
  return {
    front: view.front,
    life: pair(own.life, enemy.life),
    status: pair(own.status?.kind ?? null, enemy.status?.kind ?? null),
  };
}

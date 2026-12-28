'use client';

import { useState } from 'react';

import { bigButtonClass, sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { CHAPTERS } from './data/foes';
import { cardDef } from './data/cards';
import { eventDef } from './data/events';
import { relicDef, type RelicId } from './data/relics';
import type { CardRef } from './data/types';
import {
  type Action,
  canChoose,
  canImprove,
  mayPick,
  priceOf,
  relicMod,
  removePrice,
  restAmount,
  type Run,
  SOUP,
  STORY,
} from './engine';
import { gameTexts } from './i18n';
import { cardText, choiceText, nameOf, plainText, relicText } from './text';
import { CardFacts, cardFace, CardGrid, CardTile, focusRing, Icon, RichText } from './ui';

interface RoomProps {
  run: Run;
  locale: Locale;
  hint: string | null;
  act: (action: Action) => void;
}

const Panel = ({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: React.ReactNode;
}) => (
  <section className={cn(sheetClass, 'flex min-h-0 flex-col gap-2 p-3.5')}>
    <div className="flex flex-col gap-1 duel-wide:max-lg:flex-row duel-wide:max-lg:items-baseline duel-wide:max-lg:gap-4">
      <h2
        data-game-focus
        tabIndex={-1}
        className={cn(titleClass, 'text-xl leading-tight outline-none')}
      >
        {title}
      </h2>
      {aside && <p className="leading-snug">{aside}</p>}
    </div>
    {children}
  </section>
);
const rowClass = cn(
  sheetClass,
  focusRing,
  'flex w-full min-w-0 cursor-pointer items-center gap-2.5 px-2 py-1.5 text-left [--step:2px] [--face:var(--px-parchment-light)] disabled:cursor-not-allowed disabled:brightness-75',
);
const chosenClass = '[--line:var(--px-berry)] [--step:4px]';

const Hint = ({ text }: { text: string | null }) => text && <p className="leading-snug">{text}</p>;

function Reward({ run, locale, hint, act }: RoomProps) {
  const t = gameTexts[locale];
  const [chosen, setChosen] = useState<number | null>(null);
  const { phase } = run;
  if (phase.k !== 'reward') return null;
  const relics = phase.relics.length > 0;
  const list = relics ? phase.relics : phase.cards;
  const sel = chosen !== null && chosen < list.length ? chosen : null;
  const hinted = list.length === 3 && phase.got.length === 0 && !phase.boss && hint !== null;
  // Four long cards have to fit on the smallest phone too. Coins and life are on top anyway.
  const tight = list.length > 3 || hinted;
  const loot = [
    phase.gold > 0 && !tight && t.rewardGold(phase.gold),
    phase.healed > 0 && !tight && t.rewardHealed(phase.healed),
    ...phase.got.map((id) => `${t.gotRelic}: ${relicDef(id).name[locale]}`),
  ].filter(Boolean);
  const take = () => {
    if (sel === null) return;
    setChosen(null);
    act({ k: relics ? 'takeRelic' : 'takeCard', index: sel });
  };
  return (
    <Panel
      title={list.length ? (relics ? t.rewardRelic : t.rewardCard) : t.reward}
      aside={loot.join(', ')}
    >
      {list.length === 0 && phase.got.map((id) => <RelicLine key={id} id={id} locale={locale} />)}
      {hinted && <Hint text={hint} />}
      <ul
        className={cn(
          'grid p-1 duel-wide:max-lg:gap-1.5',
          tight ? 'gap-1.5' : 'gap-2.5',
          list.length > 3 ? 'duel-wide:grid-cols-2' : 'duel-wide:grid-cols-3',
        )}
      >
        {list.map((item, i) => (
          <li key={i} className="flex">
            <button
              type="button"
              aria-pressed={sel === i}
              onClick={() => setChosen(i)}
              className={cn(
                rowClass,
                tight && 'py-0.5',
                typeof item !== 'string' && cardFace(item),
                sel === i && chosenClass,
              )}
            >
              {typeof item === 'string' ? (
                <RelicLine id={item} locale={locale} />
              ) : (
                <>
                  <Icon name={item.c} scale={2} />
                  <span className="min-w-0 flex-1">
                    <CardFacts card={item} locale={locale} text={cardText(item, locale)} />
                  </span>
                </>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <ActionButton
          variant={list.length ? 'plain' : 'primary'}
          className="flex-1"
          onClick={() => {
            setChosen(null);
            act({ k: 'leave' });
          }}
        >
          {list.length ? t.skip : phase.boss ? t.descend : t.onward}
        </ActionButton>
        {list.length > 0 && (
          <ActionButton className="flex-1" disabled={sel === null} onClick={take}>
            {t.take}
          </ActionButton>
        )}
      </div>
    </Panel>
  );
}

const RelicLine = ({ id, locale }: { id: RelicId; locale: Locale }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <Icon name={id} scale={2} />
    <span className="min-w-0 leading-snug">
      <b className="block">{relicDef(id).name[locale]}</b>
      <RichText text={relicText(id, locale)} locale={locale} />
    </span>
  </span>
);

function Encounter({ run, locale, act }: RoomProps) {
  const t = gameTexts[locale];
  const { phase } = run;
  if (phase.k !== 'event') return null;
  const def = eventDef(phase.id);
  if (phase.done) {
    const { choice, won, got, improved } = phase.done;
    const c = def.choices[choice]!;
    return (
      <Panel title={def.name[locale]}>
        <p className="leading-snug">{(won ? c.after : (c.afterLose ?? c.after))[locale]}</p>
        {got.map((id) => (
          <RelicLine key={id} id={id} locale={locale} />
        ))}
        {improved.length > 0 && (
          <p>{t.improved(improved.map((id) => cardDef(id).name[locale]).join(', '))}</p>
        )}
        <ActionButton data-first onClick={() => act({ k: 'leave' })}>
          {t.onward}
        </ActionButton>
      </Panel>
    );
  }
  return (
    <Panel title={def.name[locale]}>
      <p className="leading-snug">{def.text[locale]}</p>
      <div className="grid gap-2.5 p-1 duel-wide:grid-cols-3 duel-wide:max-lg:gap-1.5">
        {def.choices.map((c, index) => {
          const can = canChoose(run, c);
          return (
            <button
              key={index}
              type="button"
              disabled={!can}
              className={rowClass}
              onClick={() => act({ k: 'choose', index })}
            >
              <span className="leading-snug">
                <b className="block">{c.label[locale]}</b>
                {can ? <RichText text={choiceText(c, locale)} locale={locale} /> : t.cantPay}
              </span>
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

function Camp({ run, locale, hint, act }: RoomProps) {
  const t = gameTexts[locale];
  const noRest = relicMod(run.relics, 'noRest') > 0;
  const options = [
    {
      what: 'rest',
      icon: 'camp',
      name: t.rest,
      text: noRest ? t.noRest : t.restText(restAmount(run)),
      can: !noRest,
    },
    {
      what: 'improve',
      icon: 'sledge',
      name: t.improve,
      text: t.improveText,
      can: run.deck.some(canImprove),
    },
    { what: 'story', icon: 'braveHeart', name: t.story, text: t.storyText(STORY), can: true },
  ] as const;
  return (
    <Panel title={t.camp}>
      <p className="leading-snug">{hint ?? t.campText}</p>
      <div className="grid gap-2.5 p-1 duel-wide:grid-cols-3 duel-wide:max-lg:gap-1.5">
        {options.map((o) => (
          <button
            key={o.what}
            type="button"
            disabled={!o.can}
            className={rowClass}
            onClick={() => act({ k: 'camp', what: o.what })}
          >
            <Icon name={o.icon} scale={2} />
            <span className="leading-snug">
              <b className="block">{o.name}</b>
              {o.text}
            </span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

type Good = { k: 'card' | 'relic'; i: number } | { k: 'soup' } | { k: 'remove' };
function Trader({ run, locale, hint, act }: RoomProps) {
  const t = gameTexts[locale];
  const [chosen, setChosen] = useState<Good | null>(null);
  const { phase } = run;
  if (phase.k !== 'trader') return null;
  const { stock } = phase;
  const price = (g: Good): number | null => {
    if (g.k === 'card') return stock.cards[g.i]?.price ?? null;
    if (g.k === 'relic') return stock.relics[g.i]?.price ?? null;
    if (g.k === 'soup') return stock.soup ? priceOf(run, SOUP.price) : null;
    return stock.removed ? null : removePrice(run);
  };
  const same = (g: Good) =>
    chosen?.k === g.k && ('i' in g && 'i' in chosen ? g.i === chosen.i : true);
  const buy = () => {
    if (!chosen) return;
    if (chosen.k === 'card') act({ k: 'buyCard', index: chosen.i });
    else if (chosen.k === 'relic') act({ k: 'buyRelic', index: chosen.i });
    else act({ k: chosen.k });
    setChosen(null);
  };
  const Price = ({ g }: { g: Good }) => {
    const n = price(g);
    return (
      <span
        className={cn(
          'flex h-6 items-center justify-center gap-1 text-base font-bold',
          n !== null && n > run.gold && 'text-[#9a1f33]',
        )}
      >
        {n === null ? t.sold : n}
        {n !== null && <Icon name="gold" scale={0.8} />}
      </span>
    );
  };
  const tileClass = (g: Good) =>
    cn(
      sheetClass,
      focusRing,
      'flex h-15 w-full cursor-pointer items-center justify-center p-1 [--step:2px] [--face:var(--px-parchment-light)] disabled:brightness-75',
      same(g) && chosenClass,
    );
  const others: { g: Good; icon: string; name: string }[] = [
    ...stock.relics.map((r, i) => ({
      g: { k: 'relic', i } as Good,
      icon: r?.id ?? 'gold',
      name: r ? relicDef(r.id).name[locale] : t.sold,
    })),
    { g: { k: 'soup' }, icon: 'stoke', name: t.soup },
    { g: { k: 'remove' }, icon: 'burnOut', name: t.remove },
  ];
  const cost = chosen && price(chosen);
  const card = chosen?.k === 'card' ? stock.cards[chosen.i]?.card : undefined;
  const relic = chosen?.k === 'relic' ? stock.relics[chosen.i]?.id : undefined;
  return (
    <Panel title={t.trader}>
      <div className="grid grid-cols-5 gap-x-2 gap-y-1 duel-wide:grid-cols-10">
        {stock.cards.map((c, i) => (
          <div key={i}>
            {c ? (
              <CardTile
                card={c.card}
                locale={locale}
                className="h-15 w-full"
                label={`${nameOf(c.card, locale)}. ${plainText(cardText(c.card, locale), locale)} ${t.buy(c.price)}`}
                selected={same({ k: 'card', i })}
                aria-pressed={same({ k: 'card', i })}
                onClick={() => setChosen({ k: 'card', i })}
              />
            ) : (
              <div className="h-15" />
            )}
            <Price g={{ k: 'card', i }} />
          </div>
        ))}
        {others.map(({ g, icon, name }, i) => (
          <div key={i}>
            <button
              type="button"
              disabled={price(g) === null}
              aria-pressed={same(g)}
              aria-label={`${name}. ${price(g) === null ? t.sold : t.buy(price(g)!)}`}
              className={tileClass(g)}
              onClick={() => setChosen(g)}
            >
              <Icon name={icon} scale={1.8} />
            </button>
            <Price g={g} />
          </div>
        ))}
      </div>
      <div className="min-h-22">
        {card ? (
          <CardFacts card={card} locale={locale} text={cardText(card, locale)} />
        ) : relic ? (
          <RelicLine id={relic} locale={locale} />
        ) : chosen?.k === 'soup' ? (
          <p>
            <b className="block">{t.soup}</b>
            {t.soupText(SOUP.heal)}
          </p>
        ) : chosen?.k === 'remove' ? (
          <p>
            <b className="block">{t.remove}</b>
            {t.removeText}
          </p>
        ) : (
          <p className="leading-snug">{hint ?? t.traderText}</p>
        )}
      </div>
      <div className="flex gap-2">
        <ActionButton variant="plain" className="flex-1 px-2" onClick={() => act({ k: 'leave' })}>
          {t.leave}
        </ActionButton>
        <ActionButton
          className="flex-[1.4] px-2"
          disabled={cost === null || cost > run.gold}
          onClick={buy}
        >
          {cost === null ? t.buyNone : cost > run.gold ? t.cantPay : t.buy(cost)}
        </ActionButton>
      </div>
    </Panel>
  );
}

function Pick({ run, locale, act }: RoomProps) {
  const t = gameTexts[locale];
  const [at, setAt] = useState<number | null>(null);
  const { phase } = run;
  if (phase.k !== 'pick') return null;
  const card = at === null ? undefined : run.deck[at];
  const better: CardRef | undefined =
    card && phase.why === 'improve' ? { ...card, u: true } : undefined;
  return (
    <Panel title={t.pick[phase.why]}>
      <div className="grid gap-2 duel-wide:max-lg:grid-cols-2 duel-wide:max-lg:gap-x-5">
        <CardGrid
          cards={run.deck}
          locale={locale}
          label={(c) => `${nameOf(c, locale)}. ${plainText(cardText(c, locale), locale)}`}
          selected={at}
          onSelect={setAt}
          may={(c) => mayPick(phase.why, c)}
          rows={3}
        />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="min-h-37 flex-1">
            {card ? (
              <div className="space-y-1.5">
                <CardFacts
                  card={card}
                  locale={locale}
                  text={cardText(card, locale)}
                  extra={better && t.before}
                />
                {better && (
                  <CardFacts
                    card={better}
                    locale={locale}
                    text={cardText(better, locale)}
                    extra={t.after}
                  />
                )}
              </div>
            ) : (
              <p>{t.pickNone}</p>
            )}
          </div>
          <div className="flex gap-2">
            {phase.from !== 'gift' && (
              <ActionButton variant="plain" className="flex-1" onClick={() => act({ k: 'leave' })}>
                {t.back}
              </ActionButton>
            )}
            <ActionButton
              className="flex-1"
              disabled={at === null}
              onClick={() => at !== null && act({ k: 'pick', index: at })}
            >
              {t.pickDo[phase.why]}
            </ActionButton>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Changed({ run, locale, act }: RoomProps) {
  const t = gameTexts[locale];
  const { phase } = run;
  if (phase.k !== 'changed') return null;
  return (
    <Panel title={t.changed}>
      {[phase.from, phase.to].map((card, i) => (
        <div key={i} className="flex gap-3">
          <Icon name={card.c} scale={2} className="self-start" />
          <div className="min-w-0 flex-1">
            <CardFacts
              card={card}
              locale={locale}
              text={cardText(card, locale)}
              extra={i ? t.after : t.before}
            />
          </div>
        </div>
      ))}
      <ActionButton className={bigButtonClass} onClick={() => act({ k: 'leave' })}>
        {t.onward}
      </ActionButton>
    </Panel>
  );
}

export function Room(props: RoomProps) {
  // A new room starts with nothing chosen.
  const key = `${props.run.chapter}-${props.run.path.length}`;
  switch (props.run.phase.k) {
    case 'reward':
      return <Reward key={key} {...props} />;
    case 'event':
      return <Encounter key={key} {...props} />;
    case 'camp':
      return <Camp key={key} {...props} />;
    case 'trader':
      return <Trader key={key} {...props} />;
    case 'pick':
      return <Pick key={`${key}-${props.run.deck.length}`} {...props} />;
    case 'changed':
      return <Changed key={key} {...props} />;
    default:
      return null;
  }
}
export const chapterName = (run: Run, locale: Locale) => CHAPTERS[run.chapter]!.name[locale];

'use client';

import { useState } from 'react';

import { SheetDialog } from '@/duels/kit/dialog';
import { ActionButton } from '@/duels/kit/ui';

import type { Locale } from '../../types';
import { cardDef } from './data/cards';
import { foeDef } from './data/foes';
import { relicDef, type RelicId } from './data/relics';
import { type CardRef, STATUSES } from './data/types';
import { type Fight, isBright, isDark, LATE, movesOf, type Unit, unrestLimit } from './fight';
import { gameTexts } from './i18n';
import { cardText, nameOf, plainText, planText, relicText, wordsOf } from './text';
import { Bar, CardFacts, CardGrid, FoePicture, Icon, RichText } from './ui';
import { type WordId, WORDS } from './words';

export type Sheet =
  | { k: 'foe'; key: number }
  | { k: 'me' }
  | { k: 'card'; card: CardRef }
  | { k: 'cards'; title: string; cards: readonly CardRef[]; info?: string }
  | { k: 'relics' };

const Entry = ({
  icon,
  name,
  children,
}: {
  icon: string;
  name: string;
  children: React.ReactNode;
}) => (
  <li className="flex gap-3">
    <Icon name={icon} scale={1.5} className="self-start" />
    <p className="min-w-0 leading-snug">
      <b className="block">{name}</b>
      {children}
    </p>
  </li>
);

/** Explains words, each with its picture. */
export function Glossary({
  words,
  locale,
  amounts,
}: {
  words: readonly WordId[];
  locale: Locale;
  amounts?: Partial<Record<WordId, number>>;
}) {
  return (
    <ul className="space-y-3">
      {words.map((w) => (
        <Entry
          key={w}
          icon={ICON_OF[w] ?? w}
          name={`${WORDS[w].name[locale]}${amounts?.[w] ? ` ${amounts[w]}` : ''}`}
        >
          {WORDS[w].text[locale]}
        </Entry>
      ))}
    </ul>
  );
}
const ICON_OF: Partial<Record<WordId, string>> = {
  bright: 'littleSun',
  dark: 'newMoon',
  gone: 'burnOut',
  keep: 'hush',
  chain: 'rhythm',
};

export function RelicList({ ids, locale }: { ids: readonly RelicId[]; locale: Locale }) {
  return (
    <ul className="space-y-3">
      {ids.map((id) => (
        <Entry key={id} icon={id} name={relicDef(id).name[locale]}>
          <RichText text={relicText(id, locale)} locale={locale} />
        </Entry>
      ))}
    </ul>
  );
}

const signsOf = (unit: Unit) => {
  const words = STATUSES.filter((s) => unit.st[s]);
  return {
    words: [...(unit.guard ? (['guard'] as const) : []), ...words],
    amounts: { ...unit.st, guard: unit.guard },
  };
};

export function CardSheetBody({
  card,
  locale,
  fight,
}: {
  card: CardRef;
  locale: Locale;
  fight?: Fight;
}) {
  const t = gameTexts[locale];
  const def = cardDef(card.c);
  const text = cardText(card, locale, { fight });
  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Icon name={card.c} scale={3} className="self-start" />
        <div className="min-w-0 flex-1">
          <CardFacts card={card} locale={locale} text={text} />
          <p className="mt-1">
            {t.rarity[def.rarity]}, {t.owner[def.owner]}
          </p>
        </div>
      </div>
      {def.type === 'power' && <p>{t.typeInfo.power}</p>}
      <Glossary words={wordsOf(text)} locale={locale} />
    </div>
  );
}

function CardsBody({
  cards,
  locale,
  info,
}: {
  cards: readonly CardRef[];
  locale: Locale;
  info?: string;
}) {
  const t = gameTexts[locale];
  const [at, setAt] = useState<number | null>(null);
  const card = at === null ? undefined : cards[at];
  if (!cards.length) return <p>{t.empty}</p>;
  return (
    <div className="space-y-3 pt-2">
      <CardGrid
        cards={cards}
        locale={locale}
        label={(c) => `${nameOf(c, locale)}. ${plainText(cardText(c, locale), locale)}`}
        selected={at}
        onSelect={setAt}
      />
      <div className="min-h-24">
        {card ? (
          <CardFacts card={card} locale={locale} text={cardText(card, locale)} />
        ) : (
          <p>{info ?? t.pickNone}</p>
        )}
      </div>
    </div>
  );
}

export function GameSheet({
  sheet,
  close,
  locale,
  fight,
  relics,
  hp,
  max,
}: {
  sheet: Sheet | null;
  close: () => void;
  locale: Locale;
  fight: Fight | null;
  relics: readonly RelicId[];
  hp: number;
  max: number;
}) {
  const t = gameTexts[locale];
  let title = '';
  let body: React.ReactNode = null;
  const foe = sheet?.k === 'foe' ? fight?.foes.find((f) => f.key === sheet.key) : undefined;
  if (sheet?.k === 'foe' && fight && foe) {
    const def = foeDef(foe.id);
    const plan = planText(movesOf(foe), locale, fight, foe);
    const { words, amounts } = signsOf(foe);
    const more = wordsOf(plan).filter((w) => !words.includes(w as never));
    title = def.name[locale];
    body = (
      <div className="space-y-4">
        <div className="flex items-end gap-4">
          <FoePicture id={foe.id} scale={1.5} />
          <div className="min-w-0 flex-1">
            <p>{t.life}</p>
            <Bar value={foe.hp} max={foe.max} />
          </div>
        </div>
        <p>
          <b className="block">{t.next}</b>
          <RichText text={plan} locale={locale} />
        </p>
        <p>{def.tip[locale]}</p>
        {fight.turn >= LATE && <p>{t.lateTurn}</p>}
        <Glossary words={[...words, ...more]} locale={locale} amounts={amounts} />
      </div>
    );
  } else if (sheet?.k === 'me' && fight) {
    const { words, amounts } = signsOf(fight.me);
    title = t.yourself;
    body = (
      <div className="space-y-4">
        <Glossary
          words={[
            'light',
            isBright(fight) ? 'bright' : isDark(fight) ? 'dark' : 'bright',
            'unrest',
            'breath',
            ...words,
          ]}
          locale={locale}
          amounts={{ ...amounts, light: fight.light, breath: fight.breath }}
        />
        <p>
          {WORDS.unrest.name[locale]}: {t.bookCount(fight.unrest, unrestLimit(fight))}
        </p>
        {!words.length && <p>{t.noSigns}</p>}
        {fight.powers.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-bold">{t.gifts}</h2>
            <ul className="space-y-3">
              {fight.powers.map((i) => {
                const card = fight.cards[i]!;
                return (
                  <Entry key={i} icon={card.c} name={nameOf(card, locale)}>
                    <RichText text={cardText(card, locale)} locale={locale} />
                  </Entry>
                );
              })}
            </ul>
          </section>
        )}
        <section>
          <h2 className="mb-2 text-lg font-bold">{t.keepsakes}</h2>
          <RelicList ids={relics} locale={locale} />
        </section>
      </div>
    );
  } else if (sheet?.k === 'card') {
    title = nameOf(sheet.card, locale);
    body = <CardSheetBody card={sheet.card} locale={locale} fight={fight ?? undefined} />;
  } else if (sheet?.k === 'cards') {
    title = sheet.title;
    body = <CardsBody cards={sheet.cards} locale={locale} info={sheet.info} />;
  } else if (sheet?.k === 'relics') {
    title = t.keepsakes;
    body = (
      <div className="space-y-3">
        <p>
          {t.life}: {hp} / {max}
        </p>
        <RelicList ids={relics} locale={locale} />
      </div>
    );
  }
  return (
    <SheetDialog
      open={body !== null}
      onOpenChange={(open) => !open && close()}
      title={title}
      locale={locale}
      footer={
        <ActionButton data-autofocus onClick={close}>
          {t.close}
        </ActionButton>
      }
    >
      {body}
    </SheetDialog>
  );
}

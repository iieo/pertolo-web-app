'use client';

import { useState } from 'react';

import { SheetDialog } from '@/duels/kit/dialog';
import { titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { FindLine } from './choices';
import { canAccuse, type DayAction, fitting, huntNight, preview, signs } from './engine';
import type { GameTexts } from './i18n';
import { isBoss } from './night';
import { HelperPicture, Sprite, SuspectPicture, wolfSprite } from './picture';
import type { Run } from './types';

/** Everything people may look up by day: tonight, their finds and people, and the hunt. */
export function VillageBook({
  open,
  onOpenChange,
  run,
  t,
  locale,
  onAct,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  run: Run;
  t: GameTexts;
  locale: Locale;
  onAct: (action: DayAction) => void;
}) {
  const [asked, setAsked] = useState<number | null>(null);
  const { hunt } = run;
  const tonight = preview(run);
  const left = fitting(hunt);
  const name = (i: number) => t.names[hunt.suspects[i]!.name]!;
  const close = (next: boolean) => {
    setAsked(null);
    onOpenChange(next);
  };
  const head = (text: string) => (
    <h2 className={cn(titleClass, 'border-b-[3px] border-(--px-wood) pb-1 text-xl')}>{text}</h2>
  );

  if (asked !== null)
    return (
      <SheetDialog
        open={open}
        onOpenChange={close}
        title={t.accuse(name(asked))}
        locale={locale}
        className="max-w-sm"
        footer={
          <>
            <ActionButton data-autofocus variant="plain" onClick={() => setAsked(null)}>
              {t.accuseNo}
            </ActionButton>
            <ActionButton
              onClick={() => {
                onAct({ type: 'accuse', suspect: asked });
                setAsked(null);
              }}
            >
              {t.accuseYes}
            </ActionButton>
          </>
        }
      >
        <div className="flex items-center gap-4 text-lg leading-snug">
          <SuspectPicture suspect={hunt.suspects[asked]!} scale={2} />
          <p>{t.accuseSure}</p>
        </div>
      </SheetDialog>
    );

  return (
    <SheetDialog
      open={open}
      onOpenChange={close}
      title={t.book}
      locale={locale}
      footer={
        <ActionButton data-autofocus onClick={() => close(false)}>
          {t.done}
        </ActionButton>
      }
    >
      <div className="flex flex-col gap-6 text-lg leading-snug">
        <section className="flex flex-col gap-3">
          {head(t.bookWolves)}
          <ul className="flex flex-col gap-3">
            {tonight.kinds.map((kind) => (
              <li key={kind} className="flex items-center gap-3">
                <span className="flex w-20 shrink-0 justify-center bg-(--px-night) p-1">
                  <Sprite name={wolfSprite(kind)} scale={isBoss(kind) ? 1 : 1.4} />
                </span>
                <span className="min-w-0">
                  <strong className="block">
                    {t.wolves[kind].name}
                    {!run.met.includes(kind) && kind !== 'grey' && ` (${t.unknownWolf})`}
                  </strong>
                  <span className="block text-base leading-snug">{t.wolves[kind].text}</span>
                  <span className="block text-base leading-snug font-bold">
                    {t.wolves[kind].tip}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          {head(t.bookHunt)}
          <p className="text-base leading-snug">{t.huntText(huntNight(run))}</p>
          {hunt.found === 0 ? (
            <p className="font-bold">{t.huntNoClue(huntNight(run) - 3)}</p>
          ) : (
            <div className="border-l-[6px] border-(--px-berry) pl-3">
              <strong>{t.huntSigns}</strong>
              <ul>
                {signs(hunt).map(({ feature, yes }) => (
                  <li key={feature}>{t.features[feature][yes ? 0 : 1]}</li>
                ))}
              </ul>
              <strong>{t.huntLeft(left.length)}</strong>
            </div>
          )}
          {hunt.accused !== null && (
            <p className="font-bold">{t.accused(name(hunt.accused), huntNight(run))}</p>
          )}
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {hunt.suspects.map((s, i) => (
              <li
                key={s.name}
                className="flex flex-col items-center gap-1 bg-(--px-parchment-dark) p-2 text-center"
              >
                <SuspectPicture suspect={s} scale={2} />
                <strong>{name(i)}</strong>
                {hunt.found > 0 && (
                  <span className="text-base">{left.includes(i) ? t.suspicious : t.cleared}</span>
                )}
                {canAccuse(run) && (
                  <ActionButton
                    variant="plain"
                    className="w-full px-2 text-base"
                    onClick={() => setAsked(i)}
                  >
                    {t.accuse(name(i))}
                  </ActionButton>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          {head(t.bookFinds)}
          {run.finds.length === 0 ? (
            <p>{t.noFinds}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {run.finds.map((id) => (
                <li key={id}>
                  <FindLine id={id} t={t} locale={locale} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-3">
          {head(t.bookPeople)}
          <ul className="flex flex-col gap-3">
            {run.helpers.map(({ who }) => (
              <li key={who} className="flex items-center gap-3">
                <HelperPicture who={who} />
                <span className="min-w-0">
                  <strong className="block">{t.helpers[who].name}</strong>
                  <span className="block text-base leading-snug">{t.helpers[who].text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </SheetDialog>
  );
}

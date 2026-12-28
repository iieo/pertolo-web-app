'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

import { duelInfo, type DuelSlug } from '@/duels/catalog';
import { MAX_NAME_LENGTH } from '@/duels/core';
import { dropClaim, hasClaim, readClaim } from '@/duels/kit/claim';
import { KIT_TEXTS } from '@/duels/kit/i18n';
import {
  bigButtonClass,
  buttonClass,
  sheetClass,
  textButtonClass,
  titleClass,
} from '@/duels/kit/look';
import { storeNames, useStoredNames } from '@/duels/kit/names';
import { BackTo, VillagePage } from '@/duels/kit/night-page';
import { errorKeyOrNetwork } from '@/duels/kit/online-errors';
import { DuelPicture } from '@/duels/kit/picture';
import { ActionButton, textFieldClass } from '@/duels/kit/ui';
import type { VisitorRoom } from '@/duels/server/room-view';
import type { Locale } from '@/duels/types';
import { cn } from '@/lib/utils';

import { joinRoom } from '../actions';

const boxClass = cn(sheetClass, 'flex flex-col gap-5');
const headingClass = cn(titleClass, 'text-3xl leading-tight text-balance wrap-break-word');

export function LoadingScreen({
  locale,
  connectionLost,
}: {
  locale: Locale;
  connectionLost: boolean;
}) {
  const t = KIT_TEXTS[locale];
  return (
    <VillagePage locale={locale}>
      <p role="status" className="self-center bg-(--px-night) px-4 py-2 text-center text-lg">
        {connectionLost ? t.offline : t.loading}
      </p>
    </VillagePage>
  );
}

function Message({
  locale,
  title,
  text,
  children,
}: {
  locale: Locale;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <VillagePage locale={locale}>
      <div className={boxClass}>
        <h1 className={headingClass}>{title}</h1>
        <p className="text-lg leading-snug">{text}</p>
        <div className="flex flex-col gap-2">{children}</div>
      </div>
    </VillagePage>
  );
}

export function GoneScreen({ locale }: { locale: Locale }) {
  const t = KIT_TEXTS[locale];
  return (
    <Message locale={locale} title={t.goneTitle} text={t.goneText}>
      <Link href="/duels" className={cn(buttonClass.primary, bigButtonClass)}>
        {t.back}
      </Link>
    </Message>
  );
}

export function JoinScreen({
  locale,
  room,
  onJoined,
}: {
  locale: Locale;
  room: VisitorRoom;
  onJoined: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const info = duelInfo(room.slug);
  const names = useStoredNames();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A full room may be full of this very phone, when the answer to the first try got lost.
  if (room.full && !joining && !hasClaim(room.code)) {
    return (
      <Message locale={locale} title={t.fullTitle} text={t.fullText}>
        <Link href={`/duels/${room.slug}`} className={cn(buttonClass.primary, bigButtonClass)}>
          {t.ownGame}
        </Link>
        <Link href="/duels" className={buttonClass.plain}>
          {t.back}
        </Link>
      </Message>
    );
  }

  const join = async () => {
    if (joining) return;
    setJoining(true);
    setError(null);
    try {
      const result = await joinRoom(room.code, names[0], readClaim(room.code));
      if (result.success) {
        dropClaim(room.code);
        onJoined();
        return;
      }
      if (result.error === 'ROOM_FULL') dropClaim(room.code);
      setError(t.errors[result.error] ?? t.errors.SERVER_ERROR!);
      onJoined();
    } catch (thrown) {
      setError(t.errors[errorKeyOrNetwork(thrown)]!);
    }
    setJoining(false);
  };

  return (
    <VillagePage locale={locale} top={<BackTo href="/duels">{t.back}</BackTo>}>
      <form
        className={boxClass}
        onSubmit={(e) => {
          e.preventDefault();
          void join();
        }}
      >
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            {room.hostName !== null && (
              <p className="text-lg leading-snug font-bold wrap-break-word">
                {t.roomOf(room.hostName)}
              </p>
            )}
            <h1 className={headingClass}>{info.shyTitle?.[locale] ?? info.title[locale]}</h1>
          </div>
          <DuelPicture slug={room.slug} scale={3} />
        </div>
        <p className="text-lg leading-snug">{info.description[locale]}</p>
        <label className="flex flex-col gap-1.5">
          <span className="text-lg font-bold">{t.yourName}</span>
          <input
            value={names[0]}
            onChange={(e) => storeNames([e.target.value, names[1]])}
            required
            maxLength={MAX_NAME_LENGTH}
            autoComplete="nickname"
            enterKeyHint="go"
            className={textFieldClass}
          />
          <span className="text-base leading-snug">{t.joinText}</span>
        </label>
        {error && (
          <p role="alert" className="text-lg leading-snug font-bold text-(--px-berry)">
            {error}
          </p>
        )}
        <ActionButton type="submit" disabled={joining} className={bigButtonClass}>
          {joining ? t.starting : t.join}
        </ActionButton>
      </form>
    </VillagePage>
  );
}

export function WaitingScreen({
  locale,
  code,
  slug,
  connectionLost,
  onQuit,
}: {
  locale: Locale;
  code: string;
  slug: DuelSlug;
  connectionLost: boolean;
  onQuit: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const title = duelInfo(slug).title[locale];
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const link = () => `${window.location.origin}/duels/room/${code}`;

  const copyLink = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(link());
      setCopy('done');
      timer.current = setTimeout(() => setCopy('idle'), 3000);
    } catch {
      setCopy('failed');
    }
  };

  const share = async () => {
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title, text: t.shareText(title), url: link() });
    } catch (error) {
      // Closing the share sheet is not an error.
      if (error instanceof Error && error.name !== 'AbortError') await copyLink();
    }
  };

  return (
    <VillagePage
      locale={locale}
      wide
      top={
        <button
          type="button"
          onClick={onQuit}
          className={cn(textButtonClass, 'flex gap-2 no-underline')}
        >
          <X size={20} strokeWidth={3} aria-hidden />
          {t.quit}
        </button>
      }
    >
      <div
        className={cn(
          boxClass,
          'duel-wide:grid duel-wide:grid-cols-2 duel-wide:gap-x-6 duel-wide:gap-y-3',
        )}
      >
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-lg leading-snug font-bold">{title}</p>
            <h1 className={headingClass}>{t.waitingTitle}</h1>
          </div>
          <DuelPicture slug={slug} scale={3} />
        </div>
        <p className="text-lg leading-snug duel-wide:row-start-2">{t.waitingText}</p>
        <div className="border-[3px] border-(--px-wood-dark) bg-(--px-wood) py-3 duel-wide:col-start-2 duel-wide:row-start-1 duel-wide:self-start text-center text-(--px-on-wood)">
          <p className="text-base leading-none">{t.code}</p>
          <p
            className={'pl-[0.12em] text-5xl font-bold tracking-[0.12em] select-text'}
            aria-label={code.split('').join(' ')}
          >
            {code}
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <ActionButton onClick={share} className={bigButtonClass}>
            {t.share}
          </ActionButton>
          <ActionButton variant="plain" onClick={copyLink}>
            {t.copy}
          </ActionButton>
          <p
            role="status"
            className="min-h-6 text-center text-base leading-snug font-bold wrap-anywhere select-text"
          >
            {copy === 'done' && t.copied}
            {copy === 'failed' && `${t.copyFailed} ${link()}`}
            {copy === 'idle' && connectionLost && t.offline}
          </p>
        </div>
      </div>
    </VillagePage>
  );
}

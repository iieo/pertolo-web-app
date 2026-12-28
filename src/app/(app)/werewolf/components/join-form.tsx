'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import { PixelButton, pixelButtonClass, PixelPanel } from '@/components/pixel';

import { joinGame } from '../actions';
import { errorMessage } from '../i18n';
import type { NotJoinedView } from '../lib/view';
import { useI18n } from './locale';
import {
  CalmSwitch,
  inputClass,
  LocaleToggle,
  PageShell,
  PanelHeading,
  readStoredName,
  RulesButton,
  storeName,
} from './ui';

export function JoinForm({
  gameId,
  view,
  onJoined,
}: {
  gameId: string;
  view: NotJoinedView;
  onJoined: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (nameRef.current && !nameRef.current.value) nameRef.current.value = readStoredName();
  }, []);

  const join = async (name: string) => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await joinGame(gameId, name);
      if (!result.success) {
        setError(result.error);
        return;
      }
      storeName(name);
      await onJoined();
    } catch {
      setError('NETWORK');
    } finally {
      setPending(false);
    }
  };

  const rejoinable = view.rejoinableNames;

  return (
    <PageShell
      title={t.joinGameTitle(view.gameId)}
      start={<p className="text-xl font-bold">{t.title}</p>}
      end={<LocaleToggle />}
    >
      <PixelPanel className="flex flex-col gap-3">
        {view.canJoinNew ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              join(String(new FormData(e.currentTarget).get('name') ?? ''));
            }}
          >
            <p className="text-xl leading-snug">{t.joinGameHint}</p>
            <label className="flex flex-col gap-1">
              <span className="text-lg font-bold">{t.nameLabel}</span>
              <input
                ref={nameRef}
                name="name"
                required
                maxLength={20}
                autoComplete="nickname"
                placeholder={t.namePlaceholder}
                className={inputClass}
              />
            </label>
            <PixelButton type="submit" disabled={pending}>
              {t.join}
            </PixelButton>
          </form>
        ) : (
          <p className="text-xl leading-snug">{t.gameRunning}</p>
        )}
        {error && (
          <p role="alert" className="text-lg font-bold text-[#9f2f45]">
            {errorMessage(t, error)}
          </p>
        )}
      </PixelPanel>

      {rejoinable.length > 0 && (
        <PixelPanel
          as="section"
          className="flex flex-col gap-2"
          aria-labelledby="ww-rejoin-heading"
        >
          <PanelHeading id="ww-rejoin-heading">{t.rejoinHeading}</PanelHeading>
          <p className="text-lg leading-snug">{t.rejoinHint}</p>
          <div className="grid grid-cols-2">
            {rejoinable.map((name) => (
              <PixelButton
                key={name}
                look="secondary"
                className="min-w-0 wrap-anywhere"
                aria-label={t.rejoinAs(name)}
                disabled={pending}
                onClick={() => join(name)}
              >
                {name}
              </PixelButton>
            ))}
          </div>
        </PixelPanel>
      )}

      <PixelPanel className="flex flex-col gap-1">
        <CalmSwitch />
        <RulesButton />
        <Link href="/werewolf" className={pixelButtonClass('secondary')}>
          {t.backToStart}
        </Link>
      </PixelPanel>
    </PageShell>
  );
}

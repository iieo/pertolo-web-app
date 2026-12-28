'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { BackLink } from '@/components/game/back-link';
import { PixelButton, pixelButtonClass, PixelPanel } from '@/components/pixel';
import type { Result } from '@/util/types';

import { createGame, joinGame } from '../actions';
import { errorMessage } from '../i18n';
import { useI18n } from './locale';
import { StageProvider } from './stage';
import {
  CalmSwitch,
  inputClass,
  LocaleToggle,
  PageShell,
  readLastGame,
  readStoredName,
  Root,
  RulesButton,
  storeName,
} from './ui';

type Kind = 'create' | 'join';

const noSubscription = () => () => {};

function FormError({ text }: { text: string }) {
  return (
    <p role="alert" className="text-lg font-bold text-[#9f2f45]">
      {text}
    </p>
  );
}

export function SetupScreen() {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [pending, setPending] = useState<Kind | null>(null);
  const [error, setError] = useState<{ kind: Kind; code: string } | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const lastGame = useSyncExternalStore(noSubscription, readLastGame, () => null);

  useEffect(() => {
    if (nameRef.current && !nameRef.current.value) nameRef.current.value = readStoredName();
  }, []);

  const submit = async (
    kind: Kind,
    name: string,
    action: () => Promise<Result<{ gameId: string }>>,
  ) => {
    if (pending) return;
    setPending(kind);
    setError(null);
    try {
      const result = await action();
      if (!result.success) {
        setError({ kind, code: result.error });
        setPending(null);
        return;
      }
      storeName(name);
      router.push(`/werewolf/${result.data.gameId}`);
    } catch {
      setError({ kind, code: 'NETWORK' });
      setPending(null);
    }
  };

  return (
    <Root lang={locale}>
      <StageProvider scene={null}>
        <PageShell
          title={t.title}
          start={<BackLink locale={locale} className="ml-0 text-lg" />}
          end={<LocaleToggle />}
        >
          <PixelPanel className="flex flex-col gap-4">
            <p className="text-xl leading-snug">{t.subtitle}</p>
            {lastGame && (
              <Link href={`/werewolf/${lastGame}`} className={pixelButtonClass()}>
                {t.resumeGame(lastGame)}
              </Link>
            )}
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = nameRef.current?.value ?? '';
                submit('create', name, () => createGame(name));
              }}
            >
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
              {error?.kind === 'create' && <FormError text={errorMessage(t, error.code)} />}
              <PixelButton
                type="submit"
                look={lastGame ? 'secondary' : 'primary'}
                aria-describedby="ww-create-hint"
                disabled={pending !== null}
              >
                {t.create}
              </PixelButton>
              <p id="ww-create-hint" className="text-lg leading-snug">
                {t.createHint}
              </p>
            </form>
          </PixelPanel>

          <PixelPanel>
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!nameRef.current?.reportValidity()) return;
                const name = nameRef.current.value;
                const code = String(new FormData(e.currentTarget).get('code') ?? '')
                  .trim()
                  .toUpperCase();
                submit('join', name, () => joinGame(code, name));
              }}
            >
              <p className="text-xl leading-snug">{t.joinHint}</p>
              <label className="flex flex-col gap-1">
                <span className="text-lg font-bold">{t.codeLabel}</span>
                <input
                  name="code"
                  required
                  minLength={4}
                  maxLength={4}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  placeholder="ABCD"
                  className={`${inputClass} font-bold tracking-[0.3em] uppercase`}
                />
              </label>
              {error?.kind === 'join' && <FormError text={errorMessage(t, error.code)} />}
              <PixelButton type="submit" look="secondary" disabled={pending !== null}>
                {t.join}
              </PixelButton>
            </form>
          </PixelPanel>

          <PixelPanel className="flex flex-col gap-1">
            <CalmSwitch />
            <RulesButton wide />
          </PixelPanel>
        </PageShell>
      </StageProvider>
    </Root>
  );
}

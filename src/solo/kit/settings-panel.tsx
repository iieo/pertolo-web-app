'use client';

import { Choice, LanguageChoice } from '@/duels/kit/choice';
import { panelClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { KIT_TEXTS } from './i18n';
import { setCalm, setLocale, setSound, useCalmSetting, useSound } from './settings';

/** Sound, calm picture and language on a wooden board. */
export function SettingsPanel({ locale }: { locale: Locale }) {
  const t = KIT_TEXTS[locale];
  const sound = useSound();
  const calm = useCalmSetting();
  const onOff = [
    { value: 'off', label: t.off },
    { value: 'on', label: t.on },
  ] as const;
  return (
    <section aria-label={t.settings} className={cn(panelClass, 'py-2')}>
      <Choice
        label={t.sound}
        value={sound ? 'on' : 'off'}
        options={onOff}
        onChange={(value) => setSound(value === 'on')}
      />
      <Choice
        label={t.calm}
        description={t.calmText}
        value={calm ? 'on' : 'off'}
        options={onOff}
        onChange={(value) => setCalm(value === 'on')}
      />
      <LanguageChoice label={t.language} value={locale} onChange={setLocale} />
    </section>
  );
}

'use client';

import { createLocaleStore } from '@/components/game/locale';

import { DICTIONARIES } from '../i18n';

const { useLocale, setLocale } = createLocaleStore('ww-locale');

export { setLocale };

export function useI18n() {
  const locale = useLocale();
  return { locale, t: DICTIONARIES[locale], setLocale };
}

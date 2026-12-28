import { createLocaleStore } from '@/components/game/locale';

/** One language for all games for two. */
export const { useLocale, setLocale } = createLocaleStore('duels-locale');

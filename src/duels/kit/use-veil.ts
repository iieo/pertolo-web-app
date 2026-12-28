import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * True from the moment the app goes to the background until `lift` is called, so the picture in the
 * app switcher shows no secrets. `on`: there is something to hide.
 */
export function useVeil(on: boolean): readonly [veiled: boolean, lift: () => void] {
  const [veiled, setVeiled] = useState(false);

  useEffect(() => {
    if (!on) return;
    // Right away, the browser may stop painting after the event.
    const veil = () => {
      // An open sheet would lie above the cover and could not be closed there.
      for (const dialog of document.querySelectorAll('dialog')) dialog.close();
      flushSync(() => setVeiled(true));
    };
    const onVisibility = () => document.visibilityState === 'hidden' && veil();
    // Phones often report the lost focus first. With a mouse it only means another window.
    const onBlur = () => window.matchMedia('(pointer: coarse)').matches && veil();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', veil);
    window.addEventListener('blur', onBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', veil);
      window.removeEventListener('blur', onBlur);
    };
  }, [on]);

  const lift = useCallback(() => setVeiled(false), []);
  return [on && veiled, lift];
}

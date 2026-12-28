'use client';

import { useEffect, useSyncExternalStore } from 'react';

import { ONLINE_ENABLED } from '@/duels/online';

type SaveStatus = 'saving' | 'ready' | 'incomplete';

const ONLINE_ONLY = ONLINE_ENABLED
  ? 'Murderi, Bet, Werewolf and games on two phones'
  : 'Murderi, Bet and Werewolf';

let saveStatus: SaveStatus | null = null;
const listeners = new Set<() => void>();

function onWorkerMessage(event: MessageEvent) {
  const data: unknown = event.data;
  if (typeof data !== 'object' || data === null) return;
  if (!('type' in data) || data.type !== 'offline-status' || !('status' in data)) return;
  const { status } = data;
  if (status !== 'saving' && status !== 'ready' && status !== 'incomplete') return;
  saveStatus = status;
  listeners.forEach((listener) => listener());
}

function subscribeStatus(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Registers public/sw.js and lets it store the games. Production only, it would break hot reload. */
export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const worker = navigator.serviceWorker;
    worker.addEventListener('message', onWorkerMessage);
    worker.startMessages();
    const save = () =>
      worker.ready.then((registration) =>
        registration.active?.postMessage({ type: 'save', build: process.env.NEXT_PUBLIC_BUILD }),
      );
    // After an update the first message still went to the old worker, which only knows the old list.
    // On a first visit both reach the same worker, it joins them into one save.
    worker.addEventListener('controllerchange', save);
    worker
      .register('/sw.js', { updateViaCache: 'none' })
      .then(save)
      .catch((error: unknown) => console.error('Offline support is not available', error));
    return () => {
      worker.removeEventListener('message', onWorkerMessage);
      worker.removeEventListener('controllerchange', save);
    };
  }, []);

  return null;
}

function statusText(online: boolean, status: SaveStatus | null) {
  if (!online) return `You’re offline. ${ONLINE_ONLY} need internet.`;
  if (status === 'saving') return 'Saving the games for offline play…';
  if (status === 'ready') return `Ready to play offline, except ${ONLINE_ONLY}.`;
  return '';
}

export function OfflineStatus({ className }: { className?: string }) {
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const status = useSyncExternalStore(
    subscribeStatus,
    () => saveStatus,
    () => null,
  );

  return (
    <p role="status" className={className}>
      {statusText(online, status)}
    </p>
  );
}

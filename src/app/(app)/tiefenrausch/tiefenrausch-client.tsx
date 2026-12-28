'use client';

import { BackLink } from '@/components/game/back-link';
import { FullscreenButton } from '@/components/game/fullscreen-button';
import { useScrollLock, useThemeColor } from '@/components/game/hooks';

const BG = '#0E2142';

/** The game is plain HTML and canvas in public/tiefenrausch, so it runs in its own document. */
export function TiefenrauschClient() {
  useScrollLock();
  useThemeColor(BG);

  return (
    <div
      lang="de"
      className="fixed inset-0 flex h-dvh flex-col overflow-hidden pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-white [@media(max-height:500px)]:flex-row"
      style={{ backgroundColor: BG }}
    >
      <header className="flex shrink-0 items-center justify-between px-4 [@media(max-height:500px)]:w-12 [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:px-0">
        <BackLink
          locale="de"
          className="[@media(max-height:500px)]:ml-0 [@media(max-height:500px)]:w-12 [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-0 [@media(max-height:500px)]:text-[0px]"
        />
        <FullscreenButton lang="de" />
      </header>
      <iframe
        src="/tiefenrausch/index.html"
        title="Tiefenrausch"
        className="min-h-0 w-full min-w-0 flex-1 border-0"
      />
    </div>
  );
}

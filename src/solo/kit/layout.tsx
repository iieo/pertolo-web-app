import { cn } from '@/lib/utils';

/** Padding for everything that has to stay clear of the header, notch and home bar. */
export const playAreaClass =
  'pt-[calc(env(safe-area-inset-top)+3.25rem)] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]';

/**
 * Game area with a slim line for the state on top and controls below. On low, wide screens both sit
 * in a column beside the game. `scene` lies behind everything and fills the screen.
 */
export function PlayLayout({
  scene,
  status,
  controls,
  children,
}: {
  scene?: React.ReactNode;
  status?: React.ReactNode;
  controls?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      {scene && <div className="absolute inset-0">{scene}</div>}
      <div
        className={cn(
          playAreaClass,
          'absolute inset-0 grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 duel-wide:grid-cols-[minmax(0,1fr)_13rem] duel-wide:grid-rows-[minmax(0,1fr)_auto] duel-wide:gap-x-4 duel-wide:pt-[max(0.75rem,env(safe-area-inset-top))] duel-wide:pl-[calc(env(safe-area-inset-left)+7rem)] lg:duel-wide:grid-cols-[minmax(0,1fr)_17rem]',
        )}
      >
        {status && (
          <div className="mx-auto w-full max-w-2xl duel-wide:order-2 duel-wide:self-end">
            {status}
          </div>
        )}
        <div className="relative min-h-0 min-w-0 duel-wide:order-1 duel-wide:row-span-2">
          {children}
        </div>
        {controls && <div className="mx-auto w-full max-w-2xl duel-wide:order-3">{controls}</div>}
      </div>
    </>
  );
}

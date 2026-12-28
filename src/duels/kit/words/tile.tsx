import { cn } from '@/lib/utils';

import { COLORS } from './colors';
import type { Mark } from './letters';

const LOOK: Record<Mark | 'key', readonly [string, string, string, string]> = {
  right: [COLORS.green, COLORS.greenLight, COLORS.greenDark, COLORS.cream],
  elsewhere: [COLORS.brass, COLORS.brassLight, COLORS.brassDark, COLORS.ink],
  absent: [COLORS.stone, COLORS.stoneLight, COLORS.stoneDark, COLORS.cream],
  key: [COLORS.parchment, COLORS.parchmentLight, COLORS.parchmentDark, COLORS.ink],
};

/** Block with a lit upper and a shaded lower edge. `null` is plain parchment. */
export function markStyle(mark: Mark | null): React.CSSProperties {
  const [face, light, dark, text] = LOOK[mark ?? 'key'];
  return {
    backgroundColor: face,
    color: text,
    boxShadow: `inset 0 2px 0 ${light}, inset 0 -3px 0 ${dark}, 0 0 0 1px ${COLORS.outline}`,
  };
}

const SIGNS: Record<Mark, string> = {
  right: 'M7 1h1v2H7v1H6v1H5v1H4v1H3V6H2V5H1V3h1v1h1v1h1V4h1V3h1V2h1z',
  elsewhere: 'M2 1h1v1h4v1H3v1H2V3H1V2h1zM6 5h1v1h1v1H7v1H6V7H2V6h4z',
  absent: 'M2 4h5v1H2z',
};

/** Tick, two arrows or a stroke: the meaning of a mark without its colour. */
export function MarkSign({ mark, className }: { mark: Mark; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 9 9" shapeRendering="crispEdges" className={className}>
      <path d={SIGNS[mark]} fill="currentColor" />
    </svg>
  );
}

/** One square of a word. Fills the width of its place, the text grows with the container. */
export function LetterTile({
  letter,
  mark = null,
  className,
}: {
  letter: string | null;
  mark?: Mark | null;
  className?: string;
}) {
  return (
    <span
      className={cn(
        '[container-type:inline-size] relative flex aspect-square w-full items-center justify-center',
        className,
      )}
      style={
        letter
          ? markStyle(mark)
          : {
              backgroundColor: COLORS.night,
              boxShadow: `inset 0 0 0 2px ${COLORS.slotEdge}`,
            }
      }
    >
      <span className="text-[60cqw] leading-none font-bold">{letter}</span>
      {letter && mark && (
        <MarkSign mark={mark} className="absolute top-[6cqw] right-[6cqw] size-[24cqw]" />
      )}
    </span>
  );
}

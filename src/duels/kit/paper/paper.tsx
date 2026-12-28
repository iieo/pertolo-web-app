'use client';

import { cn } from '@/lib/utils';

import css from './paper.module.css';

/** A sheet of parchment for texts that are read on the board. */
export function Paper({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(css.paper, 'p-4', className)} {...props} />;
}

/** A wooden sign, for questions and headings. */
export function WoodSign({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(css.wood, 'p-4', className)} {...props} />;
}

export type Tone = 'plain' | 'right' | 'wrong' | 'quiet';

export function toneClass(tone: Tone): string {
  return cn(css.tile, tone !== 'plain' && css[tone]);
}

/** Something to choose on the board. Not for actions such as "next", those are ActionButtons. */
export function PaperButton({
  tone = 'plain',
  className,
  ...props
}: { tone?: Tone } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        toneClass(tone),
        'min-h-12 touch-manipulation px-3 py-2 text-left text-base leading-tight font-semibold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white',
        className,
      )}
      {...props}
    />
  );
}

export const riseClass = css.rise!;
export const stampClass = css.stamp!;

/**
 * Pixel picture from text: one character per pixel, looked up in `colors`. A space or dot is
 * empty. Neighbours in a row become one rectangle.
 */
export function Pixels({
  rows,
  colors,
  className,
}: {
  rows: readonly string[];
  colors: Readonly<Record<string, string>>;
  className?: string;
}) {
  const width = Math.max(...rows.map((row) => row.length));
  const rects: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const char = row[x]!;
      let end = x + 1;
      while (row[end] === char) end++;
      const fill = colors[char];
      if (fill)
        rects.push(
          <rect key={`${x} ${y}`} x={x} y={y} width={end - x} height={1.02} fill={fill} />,
        );
      x = end;
    }
  });
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      className={className}
    >
      {rects}
    </svg>
  );
}

const CHECK = [
  '.......##',
  '......###',
  '.....###.',
  '##..###..',
  '######...',
  '.####....',
  '..##.....',
];
const CROSS = ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'];

export function Verdict({ right, className }: { right: boolean; className?: string }) {
  return (
    <Pixels
      rows={right ? CHECK : CROSS}
      colors={{ '#': 'currentColor' }}
      className={cn('inline-block h-4 w-5 shrink-0', className)}
    />
  );
}

/** Content in the middle of the board, not wider than is pleasant to read. */
export function Centered({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'mx-auto flex h-full min-h-0 w-full max-w-2xl flex-col justify-center gap-3',
        className,
      )}
    >
      {children}
    </div>
  );
}

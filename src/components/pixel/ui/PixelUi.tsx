import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { pixelFonts } from './fonts';
import css from './pixel.module.css';

/** Sets fonts, colours and the night background. Everything else of the kit belongs inside. */
export function PixelRoot({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn(pixelFonts, css.root, className)} {...props} />;
}

interface PanelProps extends HTMLAttributes<HTMLElement> {
  look?: 'parchment' | 'wood' | 'dark';
  as?: 'div' | 'section' | 'aside' | 'header' | 'footer';
}

export function PixelPanel({
  look = 'parchment',
  as: Tag = 'div',
  className,
  ...props
}: PanelProps) {
  return <Tag className={cn(css.panel, css[look], className)} {...props} />;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  look?: 'primary' | 'secondary';
  /** Fills the line. */
  wide?: boolean;
}

export function PixelButton({
  look = 'primary',
  wide,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(css.button, css[look], wide && css.wide, className)}
      {...props}
    />
  );
}

/** The look of PixelButton for links. */
export const pixelButtonClass = (look: 'primary' | 'secondary' = 'primary', wide = false) =>
  cn(css.button, css[look], wide && css.wide);

interface TitleProps extends HTMLAttributes<HTMLHeadingElement> {
  level?: 1 | 2 | 3;
  small?: boolean;
}

export function PixelTitle({ level = 1, small, className, ...props }: TitleProps) {
  const Tag = `h${level}` as const;
  return <Tag className={cn(css.title, small && css.small, className)} {...props} />;
}

interface PlateProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'honey' | 'berry' | 'sky';
  gone?: boolean;
}

export function NamePlate({ tone, gone, className, ...props }: PlateProps) {
  return (
    <span
      className={cn(css.plate, className)}
      data-tone={tone}
      data-gone={gone || undefined}
      {...props}
    />
  );
}

interface DialogueProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  speaker?: string;
  look?: 'parchment' | 'dark';
  children: ReactNode;
}

export function PixelDialogue({
  speaker,
  look = 'parchment',
  className,
  children,
  ...props
}: DialogueProps) {
  return (
    <PixelPanel look={look} className={cn(css.dialogue, className)} {...props}>
      {speaker && <p className={css.speaker}>{speaker}</p>}
      {children}
    </PixelPanel>
  );
}

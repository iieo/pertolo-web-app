'use client';

import { cn } from '@/lib/utils';

import { buttonClass } from './look';

export { textFieldClass } from './look';

/** Button for actions in a game (roll, fire, done). One primary button at a time. */
export function ActionButton({
  variant = 'primary',
  className,
  ...props
}: { variant?: keyof typeof buttonClass } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={cn(buttonClass[variant], className)} {...props} />;
}

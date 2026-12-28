'use client';

import { Component, useEffect, useRef } from 'react';

import { titleOnNightClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

/** Keeps a broken game from taking the page and the saved progress down. */
export class Guard extends Component<
  { fallback: (retry: () => void) => React.ReactNode; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[solo] game failed', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback(() => this.setState({ failed: false }));
  }
}

/** One message in the middle with its ways out. Takes the focus. */
export function Notice({
  as: Heading,
  title,
  text,
  children,
}: {
  as: 'h1' | 'h2';
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <Heading
        ref={heading}
        tabIndex={-1}
        className={cn(titleOnNightClass, 'text-2xl outline-none')}
      >
        {title}
      </Heading>
      <p className="max-w-sm text-lg">{text}</p>
      {children}
    </div>
  );
}

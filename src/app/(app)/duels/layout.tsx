import type { Viewport } from 'next';

import { PixelRoot } from '@/components/pixel';
import { NIGHT, rootClass } from '@/duels/kit/look';

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: NIGHT,
};

/** Gives all games for two the pixel fonts and colours. The fonts are preloaded here. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PixelRoot className={rootClass}>{children}</PixelRoot>;
}

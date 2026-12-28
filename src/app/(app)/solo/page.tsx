import type { Metadata } from 'next';

import { Overview } from './overview';

export const metadata: Metadata = {
  title: 'Spiele für dich allein',
  description: 'Rätsel, Abenteuer und Geschick für eine Person, auch ohne Internet.',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Solo' },
};

export default function SoloPage() {
  return <Overview />;
}

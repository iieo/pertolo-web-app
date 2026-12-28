import type { Metadata } from 'next';

import { Overview } from './overview';

export const metadata: Metadata = {
  title: 'Spiele zu zweit',
  description: 'Brettspiele, Karten, Würfel und mehr für zwei auf einem Handy.',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Zu zweit' },
};

export default function DuelsPage() {
  return <Overview />;
}

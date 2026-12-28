import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'Tiefenrausch',
  description: 'Zapf Bier unter dem Meer, kämpf mit deinem Team und bekehre acht Weltmeere.',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Tiefenrausch' },
};

export const viewport: Viewport = {
  themeColor: '#0E2142',
  viewportFit: 'cover',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { ONLINE_ENABLED } from '@/duels/online';
import { normalizeRoomCode } from '@/duels/server/session';

import { RoomClient } from './room-client';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Spiel zu zweit',
  description: 'Jemand möchte mit dir spielen. Öffne den Link und los geht’s.',
  robots: { index: false },
};

export default async function DuelRoomPage({ params }: { params: Promise<{ code: string }> }) {
  if (!ONLINE_ENABLED) notFound();
  const { code: raw } = await params;
  const code = normalizeRoomCode(raw);
  if (!code) notFound();
  // The seat cookie belongs to the path in capital letters.
  if (code !== raw) redirect(`/duels/room/${code}`);
  return <RoomClient code={code} />;
}

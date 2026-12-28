import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/memory-duell/client';

export const metadata = duelMetadata('memory-duell');

export default function Page() {
  return <Client />;
}

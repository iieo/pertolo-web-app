import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/mancala/client';

export const metadata = duelMetadata('mancala');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/backgammon/client';

export const metadata = duelMetadata('backgammon');

export default function Page() {
  return <Client />;
}

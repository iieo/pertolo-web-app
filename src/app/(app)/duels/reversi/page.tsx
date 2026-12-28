import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/reversi/client';

export const metadata = duelMetadata('reversi');

export default function Page() {
  return <Client />;
}

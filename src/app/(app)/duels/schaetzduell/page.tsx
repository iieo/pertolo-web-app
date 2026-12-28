import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/schaetzduell/client';

export const metadata = duelMetadata('schaetzduell');

export default function Page() {
  return <Client />;
}

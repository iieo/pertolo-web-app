import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/gomoku/client';

export const metadata = duelMetadata('gomoku');

export default function Page() {
  return <Client />;
}

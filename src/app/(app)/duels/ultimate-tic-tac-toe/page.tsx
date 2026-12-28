import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/ultimate-tic-tac-toe/client';

export const metadata = duelMetadata('ultimate-tic-tac-toe');

export default function Page() {
  return <Client />;
}

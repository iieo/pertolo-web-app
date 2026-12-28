import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/minigolf/client';

export const metadata = duelMetadata('minigolf');

export default function Page() {
  return <Client />;
}

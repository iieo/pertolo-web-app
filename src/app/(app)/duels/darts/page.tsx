import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/darts/client';

export const metadata = duelMetadata('darts');

export default function Page() {
  return <Client />;
}

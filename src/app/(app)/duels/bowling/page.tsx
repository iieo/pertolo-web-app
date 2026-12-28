import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/bowling/client';

export const metadata = duelMetadata('bowling');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/stadt-land-fluss/client';

export const metadata = duelMetadata('stadt-land-fluss');

export default function Page() {
  return <Client />;
}

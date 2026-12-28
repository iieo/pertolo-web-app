import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/pentago/client';

export const metadata = duelMetadata('pentago');

export default function Page() {
  return <Client />;
}

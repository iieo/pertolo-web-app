import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/schwimmen/client';

export const metadata = duelMetadata('schwimmen');

export default function Page() {
  return <Client />;
}

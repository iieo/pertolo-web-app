import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/hex/client';

export const metadata = duelMetadata('hex');

export default function Page() {
  return <Client />;
}

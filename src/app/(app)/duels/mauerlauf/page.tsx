import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/mauerlauf/client';

export const metadata = duelMetadata('mauerlauf');

export default function Page() {
  return <Client />;
}

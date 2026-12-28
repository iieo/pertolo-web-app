import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/muehle/client';

export const metadata = duelMetadata('muehle');

export default function Page() {
  return <Client />;
}

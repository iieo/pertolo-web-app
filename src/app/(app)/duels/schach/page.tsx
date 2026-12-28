import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/schach/client';

export const metadata = duelMetadata('schach');

export default function Page() {
  return <Client />;
}

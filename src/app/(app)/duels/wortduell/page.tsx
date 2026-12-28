import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/wortduell/client';

export const metadata = duelMetadata('wortduell');

export default function Page() {
  return <Client />;
}

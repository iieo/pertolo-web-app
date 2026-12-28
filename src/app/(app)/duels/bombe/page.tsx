import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/bombe/client';

export const metadata = duelMetadata('bombe');

export default function Page() {
  return <Client />;
}

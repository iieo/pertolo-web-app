import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/fluchtraum/client';

export const metadata = duelMetadata('fluchtraum');

export default function Page() {
  return <Client />;
}

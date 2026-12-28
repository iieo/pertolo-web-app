import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/dame/client';

export const metadata = duelMetadata('dame');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/mastermind/client';

export const metadata = duelMetadata('mastermind');

export default function Page() {
  return <Client />;
}

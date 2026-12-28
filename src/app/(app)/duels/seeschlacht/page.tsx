import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/seeschlacht/client';

export const metadata = duelMetadata('seeschlacht');

export default function Page() {
  return <Client />;
}

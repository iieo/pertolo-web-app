import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/curling/client';

export const metadata = duelMetadata('curling');

export default function Page() {
  return <Client />;
}

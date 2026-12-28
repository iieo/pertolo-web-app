import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/inselreich/client';

export const metadata = duelMetadata('inselreich');

export default function Page() {
  return <Client />;
}

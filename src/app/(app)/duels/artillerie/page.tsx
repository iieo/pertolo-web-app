import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/artillerie/client';

export const metadata = duelMetadata('artillerie');

export default function Page() {
  return <Client />;
}

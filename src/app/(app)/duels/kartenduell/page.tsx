import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/kartenduell/client';

export const metadata = duelMetadata('kartenduell');

export default function Page() {
  return <Client />;
}

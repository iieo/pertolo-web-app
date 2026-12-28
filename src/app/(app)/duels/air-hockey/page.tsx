import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/air-hockey/client';

export const metadata = duelMetadata('air-hockey');

export default function Page() {
  return <Client />;
}

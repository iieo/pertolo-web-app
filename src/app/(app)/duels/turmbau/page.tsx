import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/turmbau/client';

export const metadata = duelMetadata('turmbau');

export default function Page() {
  return <Client />;
}

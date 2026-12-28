import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/mau-mau/client';

export const metadata = duelMetadata('mau-mau');

export default function Page() {
  return <Client />;
}

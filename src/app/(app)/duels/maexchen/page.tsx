import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/maexchen/client';

export const metadata = duelMetadata('maexchen');

export default function Page() {
  return <Client />;
}

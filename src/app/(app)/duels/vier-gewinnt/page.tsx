import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/vier-gewinnt/client';

export const metadata = duelMetadata('vier-gewinnt');

export default function Page() {
  return <Client />;
}

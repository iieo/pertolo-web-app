import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/isola/client';

export const metadata = duelMetadata('isola');

export default function Page() {
  return <Client />;
}

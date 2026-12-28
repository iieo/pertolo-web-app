import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/billard/client';

export const metadata = duelMetadata('billard');

export default function Page() {
  return <Client />;
}

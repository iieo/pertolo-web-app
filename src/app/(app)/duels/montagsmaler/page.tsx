import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/montagsmaler/client';

export const metadata = duelMetadata('montagsmaler');

export default function Page() {
  return <Client />;
}

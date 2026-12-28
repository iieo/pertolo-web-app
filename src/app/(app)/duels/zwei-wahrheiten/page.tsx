import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/zwei-wahrheiten/client';

export const metadata = duelMetadata('zwei-wahrheiten');

export default function Page() {
  return <Client />;
}

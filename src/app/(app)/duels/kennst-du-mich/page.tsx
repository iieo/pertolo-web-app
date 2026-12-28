import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/kennst-du-mich/client';

export const metadata = duelMetadata('kennst-du-mich');

export default function Page() {
  return <Client />;
}

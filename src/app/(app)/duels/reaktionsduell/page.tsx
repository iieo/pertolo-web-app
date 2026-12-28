import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/reaktionsduell/client';

export const metadata = duelMetadata('reaktionsduell');

export default function Page() {
  return <Client />;
}

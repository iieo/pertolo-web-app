import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/elfmeter/client';

export const metadata = duelMetadata('elfmeter');

export default function Page() {
  return <Client />;
}

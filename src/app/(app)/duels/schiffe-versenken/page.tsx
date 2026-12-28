import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/schiffe-versenken/client';

export const metadata = duelMetadata('schiffe-versenken');

export default function Page() {
  return <Client />;
}

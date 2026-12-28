import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/quizduell/client';

export const metadata = duelMetadata('quizduell');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/wer-bin-ich/client';

export const metadata = duelMetadata('wer-bin-ich');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/kaesekaestchen/client';

export const metadata = duelMetadata('kaesekaestchen');

export default function Page() {
  return <Client />;
}

import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/galgenmaennchen/client';

export const metadata = duelMetadata('galgenmaennchen');

export default function Page() {
  return <Client />;
}

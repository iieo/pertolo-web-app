import { duelMetadata } from '@/duels/metadata';
import Client from '@/duels/games/kniffel/client';

export const metadata = duelMetadata('kniffel');

export default function Page() {
  return <Client />;
}

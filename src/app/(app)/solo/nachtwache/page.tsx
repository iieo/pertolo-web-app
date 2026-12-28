import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/nachtwache/client';

export const metadata = soloMetadata('nachtwache');

export default function Page() {
  return <Client />;
}

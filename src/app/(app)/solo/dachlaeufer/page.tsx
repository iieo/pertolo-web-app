import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/dachlaeufer/client';

export const metadata = soloMetadata('dachlaeufer');

export default function Page() {
  return <Client />;
}

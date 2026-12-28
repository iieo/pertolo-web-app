import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/angelsee/client';

export const metadata = soloMetadata('angelsee');

export default function Page() {
  return <Client />;
}

import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/tagesraetsel/client';

export const metadata = soloMetadata('tagesraetsel');

export default function Page() {
  return <Client />;
}

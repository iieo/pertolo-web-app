import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/leuchtturm/client';

export const metadata = soloMetadata('leuchtturm');

export default function Page() {
  return <Client />;
}

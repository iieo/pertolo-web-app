import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/schmuggler/client';

export const metadata = soloMetadata('schmuggler');

export default function Page() {
  return <Client />;
}

import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/dorffall/client';

export const metadata = soloMetadata('dorffall');

export default function Page() {
  return <Client />;
}

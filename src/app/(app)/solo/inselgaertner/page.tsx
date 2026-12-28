import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/inselgaertner/client';

export const metadata = soloMetadata('inselgaertner');

export default function Page() {
  return <Client />;
}

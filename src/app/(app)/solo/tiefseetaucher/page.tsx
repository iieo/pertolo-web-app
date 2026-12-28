import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/tiefseetaucher/client';

export const metadata = soloMetadata('tiefseetaucher');

export default function Page() {
  return <Client />;
}

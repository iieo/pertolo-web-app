import { soloMetadata } from '@/solo/metadata';
import Client from '@/solo/games/kartenverlies/client';

export const metadata = soloMetadata('kartenverlies');

export default function Page() {
  return <Client />;
}

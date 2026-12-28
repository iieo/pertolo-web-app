import type { Metadata } from 'next';

import { soloInfo, type SoloSlug } from './catalog';

export function soloMetadata(slug: SoloSlug): Metadata {
  const { title, description, ready } = soloInfo(slug);
  return {
    title: title.de,
    description: description.de,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: title.de },
    ...(!ready && { robots: { index: false } }),
  };
}

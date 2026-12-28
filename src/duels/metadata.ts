import type { Metadata } from 'next';

import { duelInfo, type DuelSlug } from './catalog';

export function duelMetadata(slug: DuelSlug): Metadata {
  const { title, description } = duelInfo(slug);
  return {
    title: title.de,
    description: description.de,
    appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: title.de },
  };
}

import { db } from '@/db';
import { imposterCategoriesTable, impostorWordsTable } from '@/db/schema';

import { ImposterClient } from './imposter-client';

export const dynamic = 'force-dynamic';

export default async function ImposterGame() {
  const [categories, words] = await Promise.all([
    db
      .select({
        id: imposterCategoriesTable.id,
        name: imposterCategoriesTable.name,
        description: imposterCategoriesTable.description,
      })
      .from(imposterCategoriesTable),
    db
      .select({ word: impostorWordsTable.word, categoryId: impostorWordsTable.categoryId })
      .from(impostorWordsTable),
  ]);

  // All words come with the page, so a round can start without internet.
  return (
    <ImposterClient
      categories={categories.map((category) => ({
        ...category,
        words: words.filter((row) => row.categoryId === category.id).map((row) => row.word),
      }))}
    />
  );
}

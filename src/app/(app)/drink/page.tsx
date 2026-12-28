import { db } from '@/db';
import { drinkCategoryTable, drinkTaskTable } from '@/db/schema';
import { countPlayerSlots } from '@/util/tasks';

import { CATEGORY_KEYS } from './categories';
import { DrinkClient } from './drink-client';
import { toDrinkTask } from './tasks';
import { DrinkCategory, DrinkTask, LoadError } from './types';

export const dynamic = 'force-dynamic';

function countSlots(tasks: DrinkTask[]): DrinkCategory['slotCounts'] {
  const taskCounts = new Map<number, number>();
  for (const task of tasks) {
    const slots = countPlayerSlots(task.content);
    taskCounts.set(slots, (taskCounts.get(slots) ?? 0) + 1);
  }
  return Array.from(taskCounts, ([slots, taskCount]) => ({ slots, count: taskCount }));
}

// All tasks come with the page, so a round can start without internet.
async function loadGame(): Promise<{ categories: DrinkCategory[]; tasks: DrinkTask[] }> {
  const [categoryRows, taskRows] = await Promise.all([
    db
      .select({ id: drinkCategoryTable.id, name: drinkCategoryTable.name })
      .from(drinkCategoryTable),
    db
      .select({ categoryId: drinkTaskTable.categoryId, content: drinkTaskTable.content })
      .from(drinkTaskTable),
  ]);

  const tasks = taskRows.flatMap((row) => toDrinkTask(row.categoryId, row.content) ?? []);
  const categories = CATEGORY_KEYS.flatMap((key) => {
    const row = categoryRows.find((r) => r.name === key);
    if (!row) return [];
    const slotCounts = countSlots(tasks.filter((task) => task.categoryId === row.id));
    return slotCounts.length > 0 ? [{ id: row.id, key, slotCounts }] : [];
  });
  return { categories, tasks };
}

export default async function DrinkGame() {
  let categories: DrinkCategory[] = [];
  let tasks: DrinkTask[] = [];
  let loadError: LoadError | null = null;

  try {
    ({ categories, tasks } = await loadGame());
    if (categories.length === 0) loadError = 'empty';
  } catch (error) {
    console.error('Failed to load drink tasks', error);
    loadError = 'failed';
  }

  return (
    <>
      {/* Keeps public/sw.js from replacing a working offline copy with the error screen. */}
      {loadError && <meta name="offline-copy" content="no" />}
      <DrinkClient categories={categories} tasks={tasks} loadError={loadError} />
    </>
  );
}

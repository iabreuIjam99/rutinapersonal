import { db } from './db';

export async function resetDatabase(): Promise<void> {
  await db.delete();
  await db.open();
}
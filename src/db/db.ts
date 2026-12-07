import { Dexie } from 'dexie';
import type { Table } from 'dexie';
import type { SessionRecord, SetLog } from './types';

export class MorningForgeDB extends Dexie {
  sessions!: Table<SessionRecord, string>;
  sets!: Table<SetLog, number>;
}

export const db = new MorningForgeDB('morningforge');

db.version(1).stores({
  sessions: 'id, date, phaseId, status',
  sets: '++id, sessionId, exerciseId',
});
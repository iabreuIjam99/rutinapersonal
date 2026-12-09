import { db } from './db';
import type { SessionRecord, SetLog } from './types';
import type { PhaseId } from '../data/routine';

// 1. addSession: inserta y devuelve el id
export function addSession(record: SessionRecord): Promise<string> {
  return db.sessions.add(record).then((id) => String(id));
}

// 2. patchSession: parchea un registro por id
export function patchSession(id: string, patch: Partial<Omit<SessionRecord, 'id'>>): Promise<number> {
  return db.sessions.update(id, patch);
}

// 3. addSetLog: inserta log de serie, devuelve el id autoincremental
export function addSetLog(log: SetLog): Promise<number> {
  return db.sets.add(log).then((id) => id);
}

// 4. countCompletedSessions: cuenta solo status === 'completed'
export function countCompletedSessions(): Promise<number> {
  return db.sessions.where('status').equals('completed').count();
}

// 5. listRecentSessions: completed only, startedAt desc, con límite
export function listRecentSessions(limit: number): Promise<SessionRecord[]> {
  return db.sessions
    .where('status')
    .equals('completed')
    .toArray()
    .then((records) => records.sort((a, b) => b.startedAt - a.startedAt).slice(0, limit));
}

// 6. listCompletedDates: fechas únicas ascendente
export function listCompletedDates(): Promise<string[]> {
  const dates = new Set<string>();
  return db.sessions
    .where('status')
    .equals('completed')
    .each((record) => {
      dates.add(record.date);
    })
    .then(() => [...dates].sort());
}

// 7. countCompletedByPhase: inicializa las 3 fases a 0, luego cuenta
export function countCompletedByPhase(): Promise<Record<PhaseId, number>> {
  const initial: Record<PhaseId, number> = {
    adaptacion: 0,
    progresion: 0,
    intensidad: 0,
  };
  return db.sessions
    .where('status')
    .equals('completed')
    .each(({ phaseId }) => {
      if (initial[phaseId] !== undefined) {
        initial[phaseId] = (initial[phaseId] || 0) + 1;
      }
    })
    .then(() => initial);
}

// 8. abandonOpenSessions: active -> abandoned con finishedAt = now, devuelve cuenta
export function abandonOpenSessions(now: number): Promise<number> {
  return db.sessions
    .where('status')
    .equals('active')
    .modify({ status: 'abandoned', finishedAt: now });
}

// 9. hasActiveSession: true si existe una sesión en curso
export function hasActiveSession(): Promise<boolean> {
  return db.sessions.where('status').equals('active').count().then((count) => count > 0);
}

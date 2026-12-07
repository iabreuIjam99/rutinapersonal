import type { ExerciseId, PhaseId } from '../data/routine';

export type SessionRecordStatus = 'active' | 'completed' | 'abandoned';

export interface SessionRecord {
  id: string;
  date: string;
  startedAt: number;
  finishedAt: number | null;
  phaseId: PhaseId;
  status: SessionRecordStatus;
  totalSets: number;
  completedSets: number;
  durationSeconds: number;
}

export interface SetLog {
  id?: number;
  sessionId: string;
  exerciseId: ExerciseId;
  setNumber: number;
  targetKind: 'reps' | 'time';
  targetValue: number;
  completedAt: number;
  date: string;
}
import type { ExerciseId, PhaseId, WorkoutKind } from '../data/routine';
export type { WorkoutKind } from '../data/routine';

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
  /** Opcional: los registros v1 (anteriores al constructor) no lo tienen. */
  workoutKind?: WorkoutKind;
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

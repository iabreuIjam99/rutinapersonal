import { getPhase, getPhaseProgress, resolvePhase } from '../engine/phase';
import type { PhaseProgress } from '../engine/phase';
import type { SessionRecord, SetLog } from '../db/types';
import type { ActiveSession } from '../engine/sessionReducer';
import type { PlanEntry } from '../engine/session';
import type { ExerciseId, PhaseId, WorkoutKind } from '../data/routine';
import {
  getProgramSession,
  phaseIdForProgramWeek,
} from '../data/programs';
import type { ProgramRef } from '../data/programs';
import { markProgramSessionCompleted } from '../data/programProgress';

import { localDateKey } from '../engine/format';
import { computeStreak } from '../engine/progress';
import { buildSessionPlan, estimateSessionSeconds } from '../engine/session';
import { loadRestSeconds } from './restPreferences';

import {
  addSession,
  patchSession,
  addSetLog,
  countCompletedSessions,
  listRecentSessions,
  listCompletedDates,
  countCompletedByPhase,
} from '../db/sessions.repo';

export interface DashboardData {
  completedSessions: number;
  progress: PhaseProgress;
  completedByPhase: Record<PhaseId, number>;
  streak: number;
  todayPlan: PlanEntry[];
  estimateSeconds: number;
  lastSession: SessionRecord | null;
}

export interface SessionStartOptions {
  exerciseIds: readonly ExerciseId[];
  workoutKind: WorkoutKind;
  programRef?: ProgramRef;
}

export async function startSession(
  now = Date.now(),
  options: Partial<SessionStartOptions> = {},
): Promise<{ record: SessionRecord; plan: PlanEntry[] }> {
  const completedCount = await countCompletedSessions();
  const phase = resolvePhase(completedCount);
  const preferredRest = loadRestSeconds();

  let plan: PlanEntry[];
  let phaseId: PhaseId;
  let workoutKind: WorkoutKind | undefined;

  if (options.programRef !== undefined) {
    // Sesión de programa: la semana fija la fase y el catálogo fija los ejercicios.
    const resolved = getProgramSession(
      options.programRef.programId,
      options.programRef.sessionId,
    );
    if (!resolved) {
      throw new Error('Unknown program session');
    }

    phaseId = phaseIdForProgramWeek(resolved.week.weekNumber);
    plan = buildSessionPlan(
      getPhase(phaseId),
      resolved.session.exerciseIds,
      preferredRest ?? getPhase(phaseId).restSeconds,
    );
    workoutKind = 'program';
  } else {
    // Sin selección explícita se mantiene la rutina base completa (v1).
    const selectedIds =
      options.exerciseIds !== undefined && options.exerciseIds.length > 0
        ? options.exerciseIds
        : null;
    plan = selectedIds
      ? buildSessionPlan(phase, selectedIds, preferredRest ?? phase.restSeconds)
      : buildSessionPlan(phase, undefined, preferredRest ?? phase.restSeconds);

    // Un plan elegido en el constructor es 'builder'; la base no escribe el campo.
    workoutKind = options.workoutKind ?? (selectedIds ? 'builder' : undefined);
    phaseId = phase.id;
  }

  const record: SessionRecord = {
    id: crypto.randomUUID(),
    date: localDateKey(now),
    startedAt: now,
    finishedAt: null,
    phaseId,
    status: 'active',
    totalSets: plan.length,
    completedSets: 0,
    durationSeconds: 0,
    ...(workoutKind !== undefined ? { workoutKind } : {}),
  };

  await addSession(record);

  return { record, plan };
}

export async function recordSet(sessionId: string, entry: PlanEntry, now = Date.now()): Promise<void> {
  const targetKind = entry.target.kind;
  const targetValue = entry.target.kind === 'reps' ? entry.target.reps : entry.target.seconds;

  const log: SetLog = {
    sessionId,
    exerciseId: entry.exerciseId,
    setNumber: entry.setNumber,
    targetKind,
    targetValue,
    completedAt: now,
    date: localDateKey(now),
  };

  await addSetLog(log);
}

export async function finalizeSession(session: ActiveSession, now = Date.now()): Promise<void> {
  await patchSession(session.sessionId, {
    status: 'completed',
    finishedAt: session.finishedAt ?? now,
    completedSets: session.completed.length,
    durationSeconds: Math.round(((session.finishedAt ?? now) - session.startedAt) / 1000),
  });

  // El progreso del programa es secundario: se marca solo tras persistir la
  // sesión y un fallo de almacenamiento nunca invalida la finalización.
  if (session.programRef !== undefined) {
    try {
      markProgramSessionCompleted(session.programRef.programId, session.programRef.sessionId);
    } catch {
      // Ignorado intencionadamente.
    }
  }
}

export async function abandonSession(session: ActiveSession, now = Date.now()): Promise<void> {
  await patchSession(session.sessionId, {
    status: 'abandoned',
    finishedAt: now,
  });
}

export async function loadDashboard(now = Date.now()): Promise<DashboardData> {
  // Open sessions are abandoned once at app start (SessionProvider), not on every read
  const completedCount = await countCompletedSessions();
  const progress = getPhaseProgress(completedCount);
  const completedByPhase = await countCompletedByPhase();

  const dates = await listCompletedDates();
  const streak = computeStreak(dates, localDateKey(now));

  const phase = resolvePhase(completedCount);
  const restSeconds = loadRestSeconds() ?? phase.restSeconds;
  const plan = buildSessionPlan(phase, undefined, restSeconds);
  const estimateSeconds = estimateSessionSeconds(plan);

  const recent = await listRecentSessions(1);
  const lastSession: SessionRecord | null = recent[0] ?? null;

  return {
    completedSessions: completedCount,
    progress,
    completedByPhase,
    streak,
    todayPlan: plan,
    estimateSeconds,
    lastSession,
  };
}

export async function loadHistory(limit = 30): Promise<SessionRecord[]> {
  return listRecentSessions(limit);
}

import { PHASES, SESSIONS_PER_PHASE } from '../data/routine';
import type { Phase, PhaseId } from '../data/routine';

export interface PhaseProgress {
  phase: Phase;
  sessionsInPhase: number;
  sessionsRequired: number;
  nextPhase: Phase | null;
  sessionsToNextPhase: number | null;
}

export function getPhase(phaseId: PhaseId): Phase {
  const phase = PHASES.find((p) => p.id === phaseId);
  if (!phase) {
    throw new Error(`Unknown phase ID: ${phaseId}`);
  }
  return phase;
}

export function resolvePhase(completedSessions: number): Phase {
  const phaseIndex = Math.min(
    Math.floor(Math.max(completedSessions, 0) / SESSIONS_PER_PHASE),
    PHASES.length - 1
  );
  return PHASES[phaseIndex]!;
}

export function getPhaseProgress(completedSessions: number): PhaseProgress {
  const phase = resolvePhase(completedSessions);
  const sessionsInPhase = Math.min(
    completedSessions - phase.order * SESSIONS_PER_PHASE,
    SESSIONS_PER_PHASE
  );
  const clampedSessionsInPhase = Math.max(0, Math.min(sessionsInPhase, SESSIONS_PER_PHASE));

  const nextPhase = PHASES[phase.order + 1] ?? null;
  const sessionsToNextPhase = nextPhase
    ? SESSIONS_PER_PHASE - clampedSessionsInPhase
    : null;

  return {
    phase,
    sessionsInPhase: clampedSessionsInPhase,
    sessionsRequired: SESSIONS_PER_PHASE,
    nextPhase,
    sessionsToNextPhase,
  };
}
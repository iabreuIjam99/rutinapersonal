import { describe, it, expect } from 'vitest';
import { getPhase, getPhaseProgress, resolvePhase } from './phase';
import type { PhaseId } from '../data/routine';

describe('Phase Engine', () => {
  describe('getPhase', () => {
    it('should return the phase for a valid id', () => {
      const phase = getPhase('adaptacion');
      expect(phase.id).toBe('adaptacion');
    });

    it('should return the phase for progresion id', () => {
      const phase = getPhase('progresion');
      expect(phase.id).toBe('progresion');
    });

    it('should return the phase for intensidad id', () => {
      const phase = getPhase('intensidad');
      expect(phase.id).toBe('intensidad');
    });

    it('should throw for an unknown phase id', () => {
      expect(() => getPhase('nonexistent' as PhaseId)).toThrow(
        'Unknown phase ID: nonexistent'
      );
    });
  });

  describe('resolvePhase', () => {
    it('should return adaptacion for 0 completed sessions', () => {
      expect(resolvePhase(0).id).toBe('adaptacion');
    });

    it('should return adaptacion for 7 completed sessions', () => {
      expect(resolvePhase(7).id).toBe('adaptacion');
    });

    it('should return progresion for 8 completed sessions', () => {
      expect(resolvePhase(8).id).toBe('progresion');
    });

    it('should return progresion for 15 completed sessions', () => {
      expect(resolvePhase(15).id).toBe('progresion');
    });

    it('should return intensidad for 16 completed sessions', () => {
      expect(resolvePhase(16).id).toBe('intensidad');
    });

    it('should return intensidad for 100 completed sessions', () => {
      expect(resolvePhase(100).id).toBe('intensidad');
    });

    it('should return adaptacion for negative completed sessions', () => {
      expect(resolvePhase(-1).id).toBe('adaptacion');
      expect(resolvePhase(-10).id).toBe('adaptacion');
    });
  });

  describe('getPhaseProgress', () => {
    it('getPhaseProgress(0) should have sessionsInPhase 0, nextPhase progresion, sessionsToNextPhase 8', () => {
      const progress = getPhaseProgress(0);
      expect(progress.sessionsInPhase).toBe(0);
      expect(progress.nextPhase!.id).toBe('progresion');
      expect(progress.sessionsToNextPhase).toBe(8);
    });

    it('getPhaseProgress(7) should have sessionsToNextPhase 1', () => {
      const progress = getPhaseProgress(7);
      expect(progress.sessionsToNextPhase).toBe(1);
    });

    it('getPhaseProgress(8) enters progresion with 0 sessions done', () => {
      const progress = getPhaseProgress(8);
      expect(progress.phase.id).toBe('progresion');
      expect(progress.sessionsInPhase).toBe(0);
      expect(progress.sessionsToNextPhase).toBe(8);
    });

    it('getPhaseProgress(16) enters intensidad with 0 sessions done', () => {
      const progress = getPhaseProgress(16);
      expect(progress.phase.id).toBe('intensidad');
      expect(progress.nextPhase).toBeNull();
      expect(progress.sessionsToNextPhase).toBeNull();
      expect(progress.sessionsInPhase).toBe(0);
    });

    it('getPhaseProgress(24) completes the final phase block (8 of 8)', () => {
      const progress = getPhaseProgress(24);
      expect(progress.phase.id).toBe('intensidad');
      expect(progress.sessionsInPhase).toBe(8);
    });
  });
});
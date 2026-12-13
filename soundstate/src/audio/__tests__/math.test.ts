import { describe, expect, it } from 'vitest';
import {
  clamp,
  computeAlphaThetaRampSec,
  computeBinauralPair,
  computeBreathPhase,
  createCosineCurve,
  dbToGain,
  getTuningMultiplier,
  safeTargetGain,
} from '../math';

describe('audio math helpers', () => {
  it('clamps values within bounds and guards non-finite inputs', () => {
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(Number.NaN, 0.2, 1)).toBe(0.2);
  });

  it('converts dB to linear gain accurately', () => {
    expect(dbToGain(0)).toBeCloseTo(1, 6);
    expect(dbToGain(-6)).toBeCloseTo(0.501187, 5);
    expect(dbToGain(-20)).toBeCloseTo(0.1, 6);
    expect(dbToGain(-22)).toBeCloseTo(0.079433, 5);
  });

  it('keeps safeTargetGain strictly positive for exponential ramps', () => {
    expect(safeTargetGain(0)).toBe(0.0001);
    expect(safeTargetGain(-1)).toBe(0.0001);
    expect(safeTargetGain(0.75)).toBe(0.75);
    expect(safeTargetGain(2)).toBe(1);
  });

  it('computes tuning multipliers and preserves exact binaural beat deltas', () => {
    expect(getTuningMultiplier('standard')).toBe(1);
    expect(getTuningMultiplier('432hz')).toBeCloseTo(432 / 440, 8);
    expect(getTuningMultiplier('528hz')).toBeCloseTo(528 / 523.25113, 8);

    const beatDeltas = [40, 10, 6, 2.5];
    for (const beatHz of beatDeltas) {
      for (const tuning of ['standard', '432hz', '528hz'] as const) {
        const pair = computeBinauralPair(200, beatHz, tuning);
        expect(pair.rightHz - pair.leftHz).toBeCloseTo(beatHz, 10);
      }
    }
  });

  it('caps Alpha-to-Theta ramp duration at min(300, duration * 0.25)', () => {
    expect(computeAlphaThetaRampSec(null)).toBe(300);
    expect(computeAlphaThetaRampSec(900)).toBe(225);
    expect(computeAlphaThetaRampSec(1500)).toBe(300);
    expect(computeAlphaThetaRampSec(2700)).toBe(300);
  });

  it('computes 0.1 Hz breath phase (4s inhale / 6s exhale) across cycles without drift', () => {
    expect(computeBreathPhase(0)).toEqual({
      phase: 'inhale',
      progress: 0,
      cycleProgress: 0,
    });

    const midInhale = computeBreathPhase(2);
    expect(midInhale.phase).toBe('inhale');
    expect(midInhale.progress).toBeCloseTo(0.5, 6);
    expect(midInhale.cycleProgress).toBeCloseTo(0.2, 6);

    const startExhale = computeBreathPhase(4);
    expect(startExhale.phase).toBe('exhale');
    expect(startExhale.progress).toBeCloseTo(0, 6);
    expect(startExhale.cycleProgress).toBeCloseTo(0.4, 6);

    const midExhale = computeBreathPhase(7);
    expect(midExhale.phase).toBe('exhale');
    expect(midExhale.progress).toBeCloseTo(0.5, 6);
    expect(midExhale.cycleProgress).toBeCloseTo(0.7, 6);

    // 60 minutes + 2s = 3602s -> same phase as 2s
    const afterOneHour = computeBreathPhase(3602);
    expect(afterOneHour.phase).toBe('inhale');
    expect(afterOneHour.progress).toBeCloseTo(0.5, 6);
  });

  it('generates smooth monotonic cosine easing curves', () => {
    const curve = createCosineCurve(0.25, 0.85, 33);
    expect(curve[0]).toBeCloseTo(0.25, 6);
    expect(curve[16]).toBeCloseTo(0.55, 6);
    expect(curve[32]).toBeCloseTo(0.85, 6);
  });
});

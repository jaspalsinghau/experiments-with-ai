import type { BaseTuning, BreathPhase } from './types';

/** Minimum non-zero gain used for exponential Web Audio ramps (never ramp to 0). */
export const MIN_SAFE_GAIN = 0.0001;

/** Standard time constant (seconds) for smooth interactive slider changes. */
export const SLIDER_TIME_CONSTANT_SEC = 0.03;

/** Duration of one full 0.1 Hz cardiorespiratory resonance cycle (4s in + 6s out). */
export const BREATH_CYCLE_SEC = 10;
export const BREATH_INHALE_SEC = 4;
export const BREATH_EXHALE_SEC = 6;

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function dbToGain(db: number): number {
  if (!Number.isFinite(db)) return 0;
  return Math.pow(10, db / 20);
}

/**
 * Clamps linear gain into a safe range for exponential AudioParam ramps.
 */
export function safeTargetGain(gain: number, maxGain = 1): number {
  return clamp(gain, MIN_SAFE_GAIN, maxGain);
}

export function getTuningMultiplier(baseTuning: BaseTuning): number {
  switch (baseTuning) {
    case '432hz':
      return 432 / 440;
    case '528hz':
      return 528 / 523.25113;
    case 'standard':
    default:
      return 1.0;
  }
}

/**
 * Scales only the harmonic carrier frequency by `baseTuning` while keeping
 * the binaural beat frequency delta (`beatHz`) exact.
 */
export function computeBinauralPair(
  baseCarrierHz: number,
  beatHz: number,
  baseTuning: BaseTuning
): { leftHz: number; rightHz: number } {
  const leftHz = baseCarrierHz * getTuningMultiplier(baseTuning);
  return {
    leftHz,
    rightHz: leftHz + beatHz,
  };
}

export function computeAlphaThetaRampSec(sessionDurationSec: number | null): number {
  if (sessionDurationSec === null || !Number.isFinite(sessionDurationSec) || sessionDurationSec <= 0) {
    return 300;
  }
  return Math.min(300, sessionDurationSec * 0.25);
}

/**
 * Computes the current phase of the asymmetric 10s (4s inhale / 6s exhale)
 * 0.1 Hz resonance breathing cycle from elapsed session seconds.
 */
export function computeBreathPhase(elapsedSec: number): BreathPhase {
  const safeElapsed = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const cycleSec = safeElapsed % BREATH_CYCLE_SEC;
  const cycleProgress = cycleSec / BREATH_CYCLE_SEC;

  if (cycleSec < BREATH_INHALE_SEC) {
    return {
      phase: 'inhale',
      progress: cycleSec / BREATH_INHALE_SEC,
      cycleProgress,
    };
  }

  return {
    phase: 'exhale',
    progress: (cycleSec - BREATH_INHALE_SEC) / BREATH_EXHALE_SEC,
    cycleProgress,
  };
}

/**
 * Generates a cosine-eased ramp curve between `start` and `end`
 * suitable for `AudioParam.setValueCurveAtTime`.
 */
export function createCosineCurve(start: number, end: number, samples = 64): Float32Array<ArrayBuffer> {
  const count = Math.max(2, samples);
  const curve = new Float32Array(new ArrayBuffer(count * 4));
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
    curve[i] = start + (end - start) * eased;
  }
  return curve;
}

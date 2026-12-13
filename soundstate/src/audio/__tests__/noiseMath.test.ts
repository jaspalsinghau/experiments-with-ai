import { describe, expect, it } from 'vitest';
import {
  createBrownNoiseState,
  createPinkNoiseState,
  stepBrownNoise,
  stepNoiseSample,
  stepPinkNoise,
} from '../worklets/noiseMath';

function createDeterministicWhiteRng(seed = 123456789): () => number {
  let state = seed >>> 0;
  return () => {
    // xorshift32
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 0xffffffff) * 2 - 1;
  };
}

describe('noiseMath 100,000-sample stability', () => {
  const SAMPLE_COUNT = 100_000;

  it('keeps 100k Paul Kellet pink noise samples finite and within [-1, 1] without DC runaway', () => {
    const state = createPinkNoiseState();
    const rng = createDeterministicWhiteRng(42);
    let sum = 0;
    let sumSq = 0;

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const sample = stepPinkNoise(state, rng());
      expect(Number.isFinite(sample)).toBe(true);
      expect(sample).toBeGreaterThanOrEqual(-1);
      expect(sample).toBeLessThanOrEqual(1);
      sum += sample;
      sumSq += sample * sample;
    }

    const mean = sum / SAMPLE_COUNT;
    const rms = Math.sqrt(sumSq / SAMPLE_COUNT);
    expect(Math.abs(mean)).toBeLessThan(0.05);
    expect(rms).toBeGreaterThan(0.01);
  });

  it('keeps 100k leaky brown noise samples finite and within [-1, 1] without DC runaway', () => {
    const state = createBrownNoiseState();
    const rng = createDeterministicWhiteRng(99);
    let sum = 0;
    let sumSq = 0;

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const sample = stepBrownNoise(state, rng());
      expect(Number.isFinite(sample)).toBe(true);
      expect(sample).toBeGreaterThanOrEqual(-1);
      expect(sample).toBeLessThanOrEqual(1);
      sum += sample;
      sumSq += sample * sample;
    }

    const mean = sum / SAMPLE_COUNT;
    const rms = Math.sqrt(sumSq / SAMPLE_COUNT);
    expect(Math.abs(mean)).toBeLessThan(0.1);
    expect(rms).toBeGreaterThan(0.01);
  });

  it('keeps 100k 50/50 pink+brown blend samples finite and within [-1, 1]', () => {
    const pinkState = createPinkNoiseState();
    const brownState = createBrownNoiseState();
    const rng = createDeterministicWhiteRng(777);

    for (let i = 0; i < SAMPLE_COUNT; i++) {
      const sample = stepNoiseSample(pinkState, brownState, 'blend', rng());
      expect(Number.isFinite(sample)).toBe(true);
      expect(sample).toBeGreaterThanOrEqual(-1);
      expect(sample).toBeLessThanOrEqual(1);
    }
  });
});

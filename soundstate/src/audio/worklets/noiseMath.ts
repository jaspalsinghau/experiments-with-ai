import type { NoiseType } from '../types';

export interface PinkNoiseState {
  b0: number;
  b1: number;
  b2: number;
  b3: number;
  b4: number;
  b5: number;
  b6: number;
}

export interface BrownNoiseState {
  lastOut: number;
}

export function createPinkNoiseState(): PinkNoiseState {
  return { b0: 0, b1: 0, b2: 0, b3: 0, b4: 0, b5: 0, b6: 0 };
}

export function createBrownNoiseState(): BrownNoiseState {
  return { lastOut: 0 };
}

/**
 * Paul Kellet's 7-stage pink noise filter.
 * Output is strictly bounded within [-1, 1].
 */
export function stepPinkNoise(state: PinkNoiseState, white: number): number {
  state.b0 = 0.99886 * state.b0 + white * 0.0555179;
  state.b1 = 0.99332 * state.b1 + white * 0.0750759;
  state.b2 = 0.96900 * state.b2 + white * 0.1538520;
  state.b3 = 0.86650 * state.b3 + white * 0.3104856;
  state.b4 = 0.55000 * state.b4 + white * 0.5329522;
  state.b5 = -0.7616 * state.b5 - white * 0.0168980;
  const pink = Math.max(
    -1,
    Math.min(
      1,
      (state.b0 + state.b1 + state.b2 + state.b3 + state.b4 + state.b5 + state.b6 + white * 0.5362) *
        0.05
    )
  );
  state.b6 = white * 0.115926;
  return pink;
}

/**
 * Leaky integrator brown noise generator (prevents unbounded DC drift).
 * Output is strictly bounded within [-1, 1].
 */
export function stepBrownNoise(state: BrownNoiseState, white: number): number {
  state.lastOut = (state.lastOut + 0.02 * white) / 1.02;
  return Math.max(-1, Math.min(1, state.lastOut * 2.5));
}

export function noiseTypeToNumeric(noiseType: NoiseType): number {
  switch (noiseType) {
    case 'pink':
      return 0;
    case 'brown':
      return 1;
    case 'blend':
      return 2;
  }
}

export function stepNoiseSample(
  pinkState: PinkNoiseState,
  brownState: BrownNoiseState,
  noiseType: NoiseType,
  white: number
): number {
  const pink = stepPinkNoise(pinkState, white);
  const brown = stepBrownNoise(brownState, white);

  switch (noiseType) {
    case 'pink':
      return pink;
    case 'brown':
      return brown;
    case 'blend':
      return Math.max(-1, Math.min(1, pink * 0.5 + brown * 0.5));
  }
}

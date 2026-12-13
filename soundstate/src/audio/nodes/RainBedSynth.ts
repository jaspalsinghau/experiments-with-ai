import { clamp } from '../math';
import type { MixerParams } from '../types';
import {
  createNoiseSource,
  disposeNodes,
  smoothSet,
} from './synthHelpers';

export interface RainBedController {
  updateMixer(partial: Partial<MixerParams>, mixer: MixerParams): void;
  dispose(): void;
}

/**
 * Non-repeating biophilic procedural rain soundscape:
 * Splits pink noise into two parallel filter paths modulated by
 * uncorrelated prime-ratio LFOs (0.071 Hz body swell + 0.043 Hz shimmer pan).
 */
export function createRainBedSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): RainBedController {
  const now = ctx.currentTime;
  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'pink', now);

  // Path A: distant rain body (bandpass 900 Hz, Q 0.5, +/-10% gain @ 0.071 Hz)
  const bandpassA = ctx.createBiquadFilter();
  bandpassA.type = 'bandpass';
  bandpassA.frequency.setValueAtTime(900, now);
  bandpassA.Q.setValueAtTime(0.5, now);

  const pathAGain = ctx.createGain();
  pathAGain.gain.setValueAtTime(0.75, now);

  const lfoA = ctx.createOscillator();
  lfoA.type = 'sine';
  lfoA.frequency.setValueAtTime(0.071, now);

  const lfoAGain = ctx.createGain();
  lfoAGain.gain.setValueAtTime(0.075, now);

  // Path B: soft rain shimmer (bandpass 3200 Hz, Q 0.7, pan -0.25..+0.25 @ 0.043 Hz)
  const bandpassB = ctx.createBiquadFilter();
  bandpassB.type = 'bandpass';
  bandpassB.frequency.setValueAtTime(3200, now);
  bandpassB.Q.setValueAtTime(0.7, now);

  const pannerB = ctx.createStereoPanner();
  pannerB.pan.setValueAtTime(0, now);

  const lfoB = ctx.createOscillator();
  lfoB.type = 'sine';
  lfoB.frequency.setValueAtTime(0.043, now);

  const lfoBGain = ctx.createGain();
  lfoBGain.gain.setValueAtTime(0.25, now);

  const pathBGain = ctx.createGain();
  pathBGain.gain.setValueAtTime(0.25, now);

  const masterRainGain = ctx.createGain();
  masterRainGain.gain.setValueAtTime(0.65 * clamp(initialMixer.noiseLevel, 0, 1), now);

  dcBlocker.connect(bandpassA);
  bandpassA.connect(pathAGain);
  lfoA.connect(lfoAGain);
  lfoAGain.connect(pathAGain.gain);
  pathAGain.connect(masterRainGain);

  dcBlocker.connect(bandpassB);
  bandpassB.connect(pannerB);
  lfoB.connect(lfoBGain);
  lfoBGain.connect(pannerB.pan);
  pannerB.connect(pathBGain);
  pathBGain.connect(masterRainGain);

  masterRainGain.connect(destination);

  lfoA.start(now);
  lfoB.start(now);

  return {
    updateMixer(partial, mixer) {
      if (partial.noiseLevel !== undefined) {
        smoothSet(masterRainGain.gain, 0.65 * clamp(mixer.noiseLevel, 0, 1), ctx.currentTime);
      }
    },
    dispose() {
      disposeNodes(
        [
          noiseNode,
          dcBlocker,
          bandpassA,
          pathAGain,
          lfoA,
          lfoAGain,
          bandpassB,
          pannerB,
          lfoB,
          lfoBGain,
          pathBGain,
          masterRainGain,
        ],
        [lfoA, lfoB]
      );
    },
  };
}

import { clamp, getTuningMultiplier } from '../math';
import type { MixerParams } from '../types';
import {
  type ActiveSynthGraph,
  createNoiseSource,
  disposeNodes,
  smoothSet,
} from './synthHelpers';

const DRONE_ROOT_HZ = 180;
const DRONE_FIFTH_HZ = 270;
const DRONE_DETUNE_HZ = 0.4;
const AM_RATE_HZ = 16;

/**
 * Deep Focus & Coding preset graph:
 * - Warm fifth drone (180 Hz + 270.4 Hz, lowpass 650 Hz)
 * - Subtle pink noise bed (lowpass 1800 Hz)
 * - 16 Hz sinusoidal amplitude modulation around 0.85 base offset
 */
export function createAmDroneSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): ActiveSynthGraph {
  const now = ctx.currentTime;
  const mult = getTuningMultiplier(initialMixer.baseTuning);

  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(DRONE_ROOT_HZ * mult, now);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(DRONE_FIFTH_HZ * mult + DRONE_DETUNE_HZ, now);

  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.setValueAtTime(650, now);
  droneFilter.Q.setValueAtTime(0.7, now);

  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.16 * clamp(initialMixer.entrainmentLevel, 0, 1), now);

  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'pink', now);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(1800, now);
  noiseFilter.Q.setValueAtTime(0.7, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.45 * clamp(initialMixer.noiseLevel, 0, 1), now);

  const amGain = ctx.createGain();
  amGain.gain.setValueAtTime(0.85, now);

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(AM_RATE_HZ, now);

  const modDepthGain = ctx.createGain();
  modDepthGain.gain.setValueAtTime(0.15 * clamp(initialMixer.entrainmentLevel, 0, 1), now);

  osc1.connect(droneFilter);
  osc2.connect(droneFilter);
  droneFilter.connect(droneGain);
  droneGain.connect(amGain);

  dcBlocker.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(amGain);

  lfo.connect(modDepthGain);
  modDepthGain.connect(amGain.gain);

  amGain.connect(destination);

  osc1.start(now);
  osc2.start(now);
  lfo.start(now);

  return {
    noiseType: 'pink',
    updateMixer(partial, mixer) {
      const t = ctx.currentTime;
      if (partial.entrainmentLevel !== undefined) {
        const level = clamp(mixer.entrainmentLevel, 0, 1);
        smoothSet(droneGain.gain, 0.16 * level, t);
        smoothSet(modDepthGain.gain, 0.15 * level, t);
      }
      if (partial.noiseLevel !== undefined) {
        smoothSet(noiseGain.gain, 0.45 * clamp(mixer.noiseLevel, 0, 1), t);
      }
      if (partial.baseTuning !== undefined) {
        const nextMult = getTuningMultiplier(mixer.baseTuning);
        smoothSet(osc1.frequency, DRONE_ROOT_HZ * nextMult, t);
        smoothSet(osc2.frequency, DRONE_FIFTH_HZ * nextMult + DRONE_DETUNE_HZ, t);
      }
    },
    getBreathPhase() {
      return null;
    },
    dispose() {
      disposeNodes(
        [
          osc1,
          osc2,
          lfo,
          droneFilter,
          droneGain,
          noiseNode,
          dcBlocker,
          noiseFilter,
          noiseGain,
          modDepthGain,
          amGain,
        ],
        [osc1, osc2, lfo]
      );
    },
  };
}

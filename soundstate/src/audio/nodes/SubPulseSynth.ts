import { clamp, getTuningMultiplier } from '../math';
import type { MixerParams } from '../types';
import {
  type ActiveSynthGraph,
  createNoiseSource,
  disposeNodes,
  smoothSet,
} from './synthHelpers';

const PULSE_BPM = 70;
const PULSE_INTERVAL_SEC = 60 / PULSE_BPM;
const LOOKAHEAD_SEC = 0.1;
const SCHEDULER_INTERVAL_MS = 25;
const NOISE_SWEEP_CENTER_HZ = 600;
const NOISE_SWEEP_DEPTH_HZ = 200;
const NOISE_SWEEP_RATE_HZ = 0.03;

/**
 * Restless Flow / ADHD Stimulation preset graph:
 * - Brown/Pink 50/50 blend through a 0.03 Hz swept lowpass filter (600 Hz +/- 200 Hz)
 * - 70 BPM lookahead muted sub-pulse (95 Hz -> 48 Hz sine through 180 Hz lowpass)
 */
export function createSubPulseSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): ActiveSynthGraph {
  const now = ctx.currentTime;
  let currentTuning = initialMixer.baseTuning;

  // Swept 50/50 noise bed
  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'blend', now);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(NOISE_SWEEP_CENTER_HZ, now);
  noiseFilter.Q.setValueAtTime(0.7, now);

  const sweepLfo = ctx.createOscillator();
  sweepLfo.type = 'sine';
  sweepLfo.frequency.setValueAtTime(NOISE_SWEEP_RATE_HZ, now);

  const sweepDepthGain = ctx.createGain();
  sweepDepthGain.gain.setValueAtTime(NOISE_SWEEP_DEPTH_HZ, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.55 * clamp(initialMixer.noiseLevel, 0, 1), now);

  dcBlocker.connect(noiseFilter);
  sweepLfo.connect(sweepDepthGain);
  sweepDepthGain.connect(noiseFilter.frequency);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);

  sweepLfo.start(now);

  // 70 BPM soft sub-pulse bus
  const pulseLowpass = ctx.createBiquadFilter();
  pulseLowpass.type = 'lowpass';
  pulseLowpass.frequency.setValueAtTime(180, now);
  pulseLowpass.Q.setValueAtTime(0.7, now);

  const pulseMasterGain = ctx.createGain();
  pulseMasterGain.gain.setValueAtTime(clamp(initialMixer.entrainmentLevel, 0, 1), now);

  pulseLowpass.connect(pulseMasterGain);
  pulseMasterGain.connect(destination);

  const activePulses = new Set<{ osc: OscillatorNode; env: GainNode }>();
  let nextPulseTime = now + 0.15;
  let disposed = false;

  const schedulePulseAt = (triggerTime: number) => {
    if (disposed) return;
    const mult = getTuningMultiplier(currentTuning);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95 * mult, triggerTime);
    osc.frequency.exponentialRampToValueAtTime(48 * mult, triggerTime + 0.09);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, triggerTime);
    env.gain.linearRampToValueAtTime(0.25, triggerTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, triggerTime + 0.22);

    osc.connect(env);
    env.connect(pulseLowpass);

    const entry = { osc, env };
    activePulses.add(entry);
    osc.onended = () => {
      activePulses.delete(entry);
      disposeNodes([osc, env]);
    };

    osc.start(triggerTime);
    osc.stop(triggerTime + 0.24);
  };

  const schedulerId = setInterval(() => {
    if (disposed) return;
    const horizon = ctx.currentTime + LOOKAHEAD_SEC;
    while (nextPulseTime < horizon) {
      schedulePulseAt(nextPulseTime);
      nextPulseTime += PULSE_INTERVAL_SEC;
    }
  }, SCHEDULER_INTERVAL_MS);

  return {
    noiseType: 'blend',
    updateMixer(partial, mixer) {
      const t = ctx.currentTime;
      if (partial.noiseLevel !== undefined) {
        smoothSet(noiseGain.gain, 0.55 * clamp(mixer.noiseLevel, 0, 1), t);
      }
      if (partial.entrainmentLevel !== undefined) {
        smoothSet(pulseMasterGain.gain, clamp(mixer.entrainmentLevel, 0, 1), t);
      }
      if (partial.baseTuning !== undefined) {
        currentTuning = mixer.baseTuning;
      }
    },
    getBreathPhase() {
      return null;
    },
    dispose() {
      disposed = true;
      clearInterval(schedulerId);
      for (const entry of activePulses) {
        disposeNodes([entry.osc, entry.env], [entry.osc]);
      }
      activePulses.clear();
      disposeNodes(
        [
          noiseNode,
          dcBlocker,
          noiseFilter,
          sweepLfo,
          sweepDepthGain,
          noiseGain,
          pulseLowpass,
          pulseMasterGain,
        ],
        [sweepLfo]
      );
    },
  };
}

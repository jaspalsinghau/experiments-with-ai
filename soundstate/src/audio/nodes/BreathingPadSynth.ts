import {
  BREATH_CYCLE_SEC,
  BREATH_INHALE_SEC,
  clamp,
  computeBreathPhase,
  createCosineCurve,
  getTuningMultiplier,
} from '../math';
import type { MixerParams } from '../types';
import {
  type ActiveSynthGraph,
  createNoiseSource,
  disposeNodes,
  smoothSet,
} from './synthHelpers';

const PAD_FREQS_HZ = [130.81, 196.0, 293.66] as const;
const PAD_DETUNE_HZ = [-0.5, 0, 0.5] as const;
const SCHEDULE_INTERVAL_MS = 500;

/**
 * Heart De-Stress / HRV Pacer (0.1 Hz Resonance):
 * - Csus2 / open-fifth warm pad (130.81 / 196.00 / 293.66 Hz)
 * - Asymmetric 10s cycle (4s inhale / 6s exhale) anchored to `audioContext.currentTime`
 * - Subtle pink noise ocean layer shaped by the same 4s/6s breath envelope
 */
export function createBreathingPadSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): ActiveSynthGraph {
  const now = ctx.currentTime;
  const cycleOriginTime = now;
  const mult = getTuningMultiplier(initialMixer.baseTuning);

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(PAD_FREQS_HZ[0] * mult + PAD_DETUNE_HZ[0], now);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(PAD_FREQS_HZ[1] * mult + PAD_DETUNE_HZ[1], now);

  const osc3 = ctx.createOscillator();
  osc3.type = 'sine';
  osc3.frequency.setValueAtTime(PAD_FREQS_HZ[2] * mult + PAD_DETUNE_HZ[2], now);

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(220, now);
  padFilter.Q.setValueAtTime(0.8, now);

  const breathGain = ctx.createGain();
  breathGain.gain.setValueAtTime(0.25, now);

  const padLevelGain = ctx.createGain();
  padLevelGain.gain.setValueAtTime(0.2 * clamp(initialMixer.entrainmentLevel, 0, 1), now);

  osc1.connect(padFilter);
  osc2.connect(padFilter);
  osc3.connect(padFilter);
  padFilter.connect(breathGain);
  breathGain.connect(padLevelGain);
  padLevelGain.connect(destination);

  // Subtle ocean pink noise layer
  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'pink', now);
  const oceanFilter = ctx.createBiquadFilter();
  oceanFilter.type = 'lowpass';
  oceanFilter.frequency.setValueAtTime(200, now);
  oceanFilter.Q.setValueAtTime(0.7, now);

  const oceanGain = ctx.createGain();
  oceanGain.gain.setValueAtTime(0.28 * clamp(initialMixer.noiseLevel, 0, 1), now);

  dcBlocker.connect(oceanFilter);
  oceanFilter.connect(oceanGain);
  oceanGain.connect(destination);

  // Precompute cosine-eased curves once
  const inhaleGainCurve = createCosineCurve(0.25, 0.85, 64);
  const exhaleGainCurve = createCosineCurve(0.85, 0.25, 96);
  const inhalePadCutoff = createCosineCurve(220, 950, 64);
  const exhalePadCutoff = createCosineCurve(950, 220, 96);
  const inhaleOceanCutoff = createCosineCurve(200, 600, 64);
  const exhaleOceanCutoff = createCosineCurve(600, 200, 96);

  let nextCycleIndex = 0;
  let disposed = false;

  const scheduleCycle = (cycleStart: number) => {
    if (disposed) return;
    const exhaleStart = cycleStart + BREATH_INHALE_SEC;
    const exhaleDur = BREATH_CYCLE_SEC - BREATH_INHALE_SEC;

    breathGain.gain.setValueCurveAtTime(inhaleGainCurve, cycleStart, BREATH_INHALE_SEC);
    breathGain.gain.setValueCurveAtTime(exhaleGainCurve, exhaleStart, exhaleDur);

    padFilter.frequency.setValueCurveAtTime(inhalePadCutoff, cycleStart, BREATH_INHALE_SEC);
    padFilter.frequency.setValueCurveAtTime(exhalePadCutoff, exhaleStart, exhaleDur);

    oceanFilter.frequency.setValueCurveAtTime(
      inhaleOceanCutoff,
      cycleStart,
      BREATH_INHALE_SEC
    );
    oceanFilter.frequency.setValueCurveAtTime(exhaleOceanCutoff, exhaleStart, exhaleDur);
  };

  // Schedule first 2 cycles immediately, then maintain a rolling lookahead buffer
  const scheduleAhead = () => {
    if (disposed) return;
    const horizon = ctx.currentTime + BREATH_CYCLE_SEC * 1.5;
    while (cycleOriginTime + nextCycleIndex * BREATH_CYCLE_SEC < horizon) {
      scheduleCycle(cycleOriginTime + nextCycleIndex * BREATH_CYCLE_SEC);
      nextCycleIndex += 1;
    }
  };

  scheduleAhead();
  const schedulerId = setInterval(scheduleAhead, SCHEDULE_INTERVAL_MS);

  osc1.start(now);
  osc2.start(now);
  osc3.start(now);

  return {
    noiseType: 'pink',
    updateMixer(partial, mixer) {
      const t = ctx.currentTime;
      if (partial.entrainmentLevel !== undefined) {
        smoothSet(padLevelGain.gain, 0.2 * clamp(mixer.entrainmentLevel, 0, 1), t);
      }
      if (partial.noiseLevel !== undefined) {
        smoothSet(oceanGain.gain, 0.28 * clamp(mixer.noiseLevel, 0, 1), t);
      }
      if (partial.baseTuning !== undefined) {
        const nextMult = getTuningMultiplier(mixer.baseTuning);
        smoothSet(osc1.frequency, PAD_FREQS_HZ[0] * nextMult + PAD_DETUNE_HZ[0], t);
        smoothSet(osc2.frequency, PAD_FREQS_HZ[1] * nextMult + PAD_DETUNE_HZ[1], t);
        smoothSet(osc3.frequency, PAD_FREQS_HZ[2] * nextMult + PAD_DETUNE_HZ[2], t);
      }
    },
    getBreathPhase() {
      return computeBreathPhase(ctx.currentTime - cycleOriginTime);
    },
    dispose() {
      disposed = true;
      clearInterval(schedulerId);
      disposeNodes(
        [
          osc1,
          osc2,
          osc3,
          padFilter,
          breathGain,
          padLevelGain,
          noiseNode,
          dcBlocker,
          oceanFilter,
          oceanGain,
        ],
        [osc1, osc2, osc3]
      );
    },
  };
}

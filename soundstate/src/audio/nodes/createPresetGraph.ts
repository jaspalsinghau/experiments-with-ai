import { clamp, computeAlphaThetaRampSec, getTuningMultiplier } from '../math';
import type { MixerParams, PresetId } from '../types';
import { createAmDroneSynth } from './AmDroneSynth';
import { createBinauralCarrier } from './BinauralSynth';
import { createBreathingPadSynth } from './BreathingPadSynth';
import { createRainBedSynth } from './RainBedSynth';
import { createSubPulseSynth } from './SubPulseSynth';
import {
  type ActiveSynthGraph,
  createNoiseSource,
  disposeNodes,
  smoothSet,
} from './synthHelpers';

function createActiveStudySynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): ActiveSynthGraph {
  const now = ctx.currentTime;
  const carrier = createBinauralCarrier(ctx, destination, initialMixer, {
    binauralCarrierHz: 200,
    isochronicCarrierHz: 220,
    startBeatHz: 40,
    endBeatHz: 40,
    rampSec: 0,
    binauralLevel: 0.1,
    isochronicLevel: 0.08,
    isochronicModDepth: 0.4,
  });

  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'brown', now);
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(800, now);
  lowpass.Q.setValueAtTime(0.7, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.55 * clamp(initialMixer.noiseLevel, 0, 1), now);

  dcBlocker.connect(lowpass);
  lowpass.connect(noiseGain);
  noiseGain.connect(destination);

  return {
    noiseType: 'brown',
    updateMixer(partial, mixer) {
      carrier.updateMixer(partial, mixer);
      if (partial.noiseLevel !== undefined) {
        smoothSet(noiseGain.gain, 0.55 * clamp(mixer.noiseLevel, 0, 1), ctx.currentTime);
      }
    },
    getBreathPhase() {
      return null;
    },
    dispose() {
      carrier.dispose();
      disposeNodes([noiseNode, dcBlocker, lowpass, noiseGain]);
    },
  };
}

function createCalmMeditationSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams,
  sessionDurationSec: number | null
): ActiveSynthGraph {
  const now = ctx.currentTime;
  const mult = getTuningMultiplier(initialMixer.baseTuning);
  const rampSec = computeAlphaThetaRampSec(sessionDurationSec);

  const carrier = createBinauralCarrier(ctx, destination, initialMixer, {
    binauralCarrierHz: 174,
    isochronicCarrierHz: 174,
    startBeatHz: 10,
    endBeatHz: 6,
    rampSec,
    binauralLevel: 0.11,
    isochronicLevel: 0.08,
    isochronicModDepth: 0.4,
  });

  // Soft warm drone bed (87 Hz + 174 Hz sine -> lowpass 400 Hz)
  const droneLow = ctx.createOscillator();
  droneLow.type = 'sine';
  droneLow.frequency.setValueAtTime(87 * mult, now);

  const droneHigh = ctx.createOscillator();
  droneHigh.type = 'sine';
  droneHigh.frequency.setValueAtTime(174 * mult, now);

  const droneFilter = ctx.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.setValueAtTime(400, now);
  droneFilter.Q.setValueAtTime(0.7, now);

  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.14 * clamp(initialMixer.entrainmentLevel, 0, 1), now);

  droneLow.connect(droneFilter);
  droneHigh.connect(droneFilter);
  droneFilter.connect(droneGain);
  droneGain.connect(destination);

  // Gentle pink noise floor
  const { noiseNode, dcBlocker } = createNoiseSource(ctx, 'pink', now);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'lowpass';
  noiseFilter.frequency.setValueAtTime(1200, now);
  noiseFilter.Q.setValueAtTime(0.7, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.32 * clamp(initialMixer.noiseLevel, 0, 1), now);

  dcBlocker.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(destination);

  droneLow.start(now);
  droneHigh.start(now);

  return {
    noiseType: 'pink',
    updateMixer(partial, mixer) {
      const t = ctx.currentTime;
      carrier.updateMixer(partial, mixer);
      if (partial.entrainmentLevel !== undefined) {
        smoothSet(droneGain.gain, 0.14 * clamp(mixer.entrainmentLevel, 0, 1), t);
      }
      if (partial.noiseLevel !== undefined) {
        smoothSet(noiseGain.gain, 0.32 * clamp(mixer.noiseLevel, 0, 1), t);
      }
      if (partial.baseTuning !== undefined) {
        const nextMult = getTuningMultiplier(mixer.baseTuning);
        smoothSet(droneLow.frequency, 87 * nextMult, t);
        smoothSet(droneHigh.frequency, 174 * nextMult, t);
      }
    },
    getBreathPhase() {
      return null;
    },
    dispose() {
      carrier.dispose();
      disposeNodes(
        [
          droneLow,
          droneHigh,
          droneFilter,
          droneGain,
          noiseNode,
          dcBlocker,
          noiseFilter,
          noiseGain,
        ],
        [droneLow, droneHigh]
      );
    },
  };
}

function createBrainRestSynth(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams
): ActiveSynthGraph {
  const carrier = createBinauralCarrier(ctx, destination, initialMixer, {
    binauralCarrierHz: 150,
    isochronicCarrierHz: 150,
    startBeatHz: 2.5,
    endBeatHz: 2.5,
    rampSec: 0,
    binauralLevel: 0.08, // ~ -22 dB subtle delta entrainment
    isochronicLevel: 0.06,
    isochronicModDepth: 0.35,
  });

  const rain = createRainBedSynth(ctx, destination, initialMixer);

  return {
    noiseType: 'pink',
    updateMixer(partial, mixer) {
      carrier.updateMixer(partial, mixer);
      rain.updateMixer(partial, mixer);
    },
    getBreathPhase() {
      return null;
    },
    dispose() {
      carrier.dispose();
      rain.dispose();
    },
  };
}

export function createPresetGraph(
  ctx: AudioContext,
  destination: AudioNode,
  presetId: PresetId,
  initialMixer: MixerParams,
  sessionDurationSec: number | null
): ActiveSynthGraph {
  switch (presetId) {
    case 'deep-focus':
      return createAmDroneSynth(ctx, destination, initialMixer);
    case 'active-study':
      return createActiveStudySynth(ctx, destination, initialMixer);
    case 'adhd-flow':
      return createSubPulseSynth(ctx, destination, initialMixer);
    case 'heart-destress':
      return createBreathingPadSynth(ctx, destination, initialMixer);
    case 'calm-meditation':
      return createCalmMeditationSynth(ctx, destination, initialMixer, sessionDurationSec);
    case 'brain-rest':
      return createBrainRestSynth(ctx, destination, initialMixer);
  }
}

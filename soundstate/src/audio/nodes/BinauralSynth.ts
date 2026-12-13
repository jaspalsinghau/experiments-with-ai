import { clamp, computeBinauralPair, getTuningMultiplier } from '../math';
import type { MixerParams } from '../types';
import {
  disposeNodes,
  holdAndCancelParam,
  smoothSet,
} from './synthHelpers';

export interface BinauralSynthOptions {
  binauralCarrierHz: number;
  isochronicCarrierHz: number;
  startBeatHz: number;
  endBeatHz: number;
  rampSec: number;
  binauralLevel: number;
  isochronicLevel: number;
  isochronicModDepth: number;
}

export interface BinauralCarrierController {
  updateMixer(partial: Partial<MixerParams>, mixer: MixerParams): void;
  dispose(): void;
}

/**
 * Dual-mode entrainment carrier supporting stereo Binaural Beats (via ChannelMergerNode)
 * and speaker-safe Isochronic modulation, with click-free live switching and optional
 * linear beat frequency glides (e.g., Alpha 10 Hz -> Theta 6 Hz).
 */
export function createBinauralCarrier(
  ctx: AudioContext,
  destination: AudioNode,
  initialMixer: MixerParams,
  options: BinauralSynthOptions
): BinauralCarrierController {
  const now = ctx.currentTime;
  const startedAt = now;
  const hasRamp = options.rampSec > 0 && options.startBeatHz !== options.endBeatHz;

  const pair = computeBinauralPair(
    options.binauralCarrierHz,
    options.startBeatHz,
    initialMixer.baseTuning
  );

  // Binaural branch
  const leftOsc = ctx.createOscillator();
  leftOsc.type = 'sine';
  leftOsc.frequency.setValueAtTime(pair.leftHz, now);

  const rightOsc = ctx.createOscillator();
  rightOsc.type = 'sine';
  rightOsc.frequency.setValueAtTime(pair.rightHz, now);
  if (hasRamp) {
    rightOsc.frequency.linearRampToValueAtTime(
      pair.leftHz + options.endBeatHz,
      startedAt + options.rampSec
    );
  }

  const merger = ctx.createChannelMerger(2);
  const binauralGain = ctx.createGain();
  const isBinaural = initialMixer.deliveryMode === 'binaural';
  binauralGain.gain.setValueAtTime(
    isBinaural
      ? options.binauralLevel * clamp(initialMixer.entrainmentLevel, 0, 1)
      : 0,
    now
  );

  leftOsc.connect(merger, 0, 0);
  rightOsc.connect(merger, 0, 1);
  merger.connect(binauralGain);
  binauralGain.connect(destination);

  // Isochronic fallback branch
  const mult = getTuningMultiplier(initialMixer.baseTuning);
  const isoOsc = ctx.createOscillator();
  isoOsc.type = 'sine';
  isoOsc.frequency.setValueAtTime(options.isochronicCarrierHz * mult, now);

  const isoModGain = ctx.createGain();
  isoModGain.gain.setValueAtTime(1 - options.isochronicModDepth, now);

  const isoLfo = ctx.createOscillator();
  isoLfo.type = 'sine';
  isoLfo.frequency.setValueAtTime(options.startBeatHz, now);
  if (hasRamp) {
    isoLfo.frequency.linearRampToValueAtTime(
      options.endBeatHz,
      startedAt + options.rampSec
    );
  }

  const isoDepthGain = ctx.createGain();
  isoDepthGain.gain.setValueAtTime(options.isochronicModDepth, now);

  const isoOutGain = ctx.createGain();
  isoOutGain.gain.setValueAtTime(
    !isBinaural
      ? options.isochronicLevel * clamp(initialMixer.entrainmentLevel, 0, 1)
      : 0,
    now
  );

  isoOsc.connect(isoModGain);
  isoLfo.connect(isoDepthGain);
  isoDepthGain.connect(isoModGain.gain);
  isoModGain.connect(isoOutGain);
  isoOutGain.connect(destination);

  leftOsc.start(now);
  rightOsc.start(now);
  isoOsc.start(now);
  isoLfo.start(now);

  const getCurrentBeatHz = (atTime: number): number => {
    if (!hasRamp) return options.endBeatHz;
    const progress = clamp((atTime - startedAt) / options.rampSec, 0, 1);
    return options.startBeatHz + (options.endBeatHz - options.startBeatHz) * progress;
  };

  return {
    updateMixer(partial, mixer) {
      const t = ctx.currentTime;
      const ent = clamp(mixer.entrainmentLevel, 0, 1);
      const binauralActive = mixer.deliveryMode === 'binaural';

      if (partial.entrainmentLevel !== undefined || partial.deliveryMode !== undefined) {
        smoothSet(binauralGain.gain, binauralActive ? options.binauralLevel * ent : 0, t);
        smoothSet(isoOutGain.gain, !binauralActive ? options.isochronicLevel * ent : 0, t);
      }

      if (partial.baseTuning !== undefined) {
        const nextMult = getTuningMultiplier(mixer.baseTuning);
        const currentBeat = getCurrentBeatHz(t);
        const nextLeft = options.binauralCarrierHz * nextMult;

        smoothSet(leftOsc.frequency, nextLeft, t);
        smoothSet(isoOsc.frequency, options.isochronicCarrierHz * nextMult, t);

        holdAndCancelParam(rightOsc.frequency, t);
        rightOsc.frequency.setValueAtTime(nextLeft + currentBeat, t);
        if (hasRamp && t < startedAt + options.rampSec) {
          rightOsc.frequency.linearRampToValueAtTime(
            nextLeft + options.endBeatHz,
            startedAt + options.rampSec
          );
        }
      }
    },
    dispose() {
      disposeNodes(
        [
          leftOsc,
          rightOsc,
          merger,
          binauralGain,
          isoOsc,
          isoLfo,
          isoDepthGain,
          isoModGain,
          isoOutGain,
        ],
        [leftOsc, rightOsc, isoOsc, isoLfo]
      );
    },
  };
}

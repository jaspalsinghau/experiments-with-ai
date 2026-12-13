import { SLIDER_TIME_CONSTANT_SEC } from '../math';
import type { BreathPhase, MixerParams, NoiseType } from '../types';
import { noiseTypeToNumeric } from '../worklets/noiseMath';
import { NOISE_PROCESSOR_NAME } from '../worklets/noiseWorklet';

export interface ActiveSynthGraph {
  readonly noiseType: NoiseType;
  updateMixer(partial: Partial<MixerParams>, mixer: MixerParams): void;
  getBreathPhase(): BreathPhase | null;
  dispose(): void;
}

export function holdAndCancelParam(param: AudioParam, now: number): number {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    param.cancelAndHoldAtTime(now);
    return param.value;
  }
  const currentValue = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(currentValue, now);
  return currentValue;
}

export function smoothSet(
  param: AudioParam,
  target: number,
  now: number,
  timeConstant = SLIDER_TIME_CONSTANT_SEC
): void {
  holdAndCancelParam(param, now);
  param.setTargetAtTime(target, now, timeConstant);
}

export function createNoiseSource(
  ctx: AudioContext,
  noiseType: NoiseType,
  now: number
): { noiseNode: AudioWorkletNode; dcBlocker: BiquadFilterNode } {
  const noiseNode = new AudioWorkletNode(ctx, NOISE_PROCESSOR_NAME, {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [2],
    parameterData: {
      noiseType: noiseTypeToNumeric(noiseType),
    },
  });

  const dcBlocker = ctx.createBiquadFilter();
  dcBlocker.type = 'highpass';
  dcBlocker.frequency.setValueAtTime(25, now);
  dcBlocker.Q.setValueAtTime(0.707, now);

  noiseNode.connect(dcBlocker);
  return { noiseNode, dcBlocker };
}

export function disposeNodes(nodes: AudioNode[], oscillators: OscillatorNode[] = []): void {
  for (const osc of oscillators) {
    try {
      osc.stop();
    } catch {
      // Oscillator may already be stopped
    }
  }
  for (const node of nodes) {
    try {
      node.disconnect();
    } catch {
      // Node may already be disconnected
    }
  }
}

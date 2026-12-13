import { MIN_SAFE_GAIN, getTuningMultiplier } from '../math';
import type { BaseTuning } from '../types';
import { disposeNodes } from './synthHelpers';

const CHIME_FUNDAMENTAL_HZ = 440;
const CHIME_ATTACK_SEC = 0.015;
const CHIME_DECAY_SEC = 3.5;

/**
 * Plays a soft end-of-session resonant bell (440 Hz + 880 Hz at 25% gain,
 * scaled by `baseTuning`), with a 15ms soft attack and 3.5s exponential decay.
 */
export function playChime(
  ctx: AudioContext,
  destination: AudioNode,
  baseTuning: BaseTuning,
  delaySec = 0
): void {
  const start = ctx.currentTime + Math.max(0, delaySec);
  const mult = getTuningMultiplier(baseTuning);

  const fundamental = ctx.createOscillator();
  fundamental.type = 'sine';
  fundamental.frequency.setValueAtTime(CHIME_FUNDAMENTAL_HZ * mult, start);

  const overtone = ctx.createOscillator();
  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(CHIME_FUNDAMENTAL_HZ * 2 * mult, start);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.setValueAtTime(0.25, start);

  const env = ctx.createGain();
  env.gain.setValueAtTime(MIN_SAFE_GAIN, start);
  env.gain.linearRampToValueAtTime(0.32, start + CHIME_ATTACK_SEC);
  env.gain.exponentialRampToValueAtTime(MIN_SAFE_GAIN, start + CHIME_ATTACK_SEC + CHIME_DECAY_SEC);

  fundamental.connect(env);
  overtone.connect(overtoneGain);
  overtoneGain.connect(env);
  env.connect(destination);

  const stopAt = start + CHIME_ATTACK_SEC + CHIME_DECAY_SEC + 0.05;
  fundamental.onended = () => {
    disposeNodes([fundamental, overtone, overtoneGain, env]);
  };

  fundamental.start(start);
  overtone.start(start);
  fundamental.stop(stopAt);
  overtone.stop(stopAt);
}

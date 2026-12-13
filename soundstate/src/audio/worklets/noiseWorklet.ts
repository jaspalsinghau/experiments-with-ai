export const NOISE_PROCESSOR_NAME = 'soundstate-noise-processor';

/**
 * Self-contained AudioWorkletProcessor source loaded via Blob URL so
 * relative GitHub Pages subpaths never trigger 404s or MIME errors.
 *
 * Exposes `noiseType` AudioParam:
 *   0 = Pink noise (Paul Kellet 7-stage filter)
 *   1 = Brown noise (leaky integrator)
 *   2 = 50/50 Pink + Brown blend
 *
 * Each stereo output channel maintains independent filter state (uncorrelated L/R)
 * and smooths mode changes per sample to eliminate switching clicks.
 */
const NOISE_WORKLET_SOURCE = `
class SoundStateNoiseProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      {
        name: 'noiseType',
        defaultValue: 0,
        minValue: 0,
        maxValue: 2,
        automationRate: 'k-rate',
      },
    ];
  }

  constructor() {
    super();
    this.channels = [
      this.createChannelState(),
      this.createChannelState(),
    ];
    this.pinkMix = 1.0;
    this.brownMix = 0.0;
  }

  createChannelState() {
    return {
      b0: 0,
      b1: 0,
      b2: 0,
      b3: 0,
      b4: 0,
      b5: 0,
      b6: 0,
      lastOut: 0,
    };
  }

  ensureChannels(count) {
    while (this.channels.length < count) {
      this.channels.push(this.createChannelState());
    }
  }

  process(_inputs, outputs, parameters) {
    const output = outputs[0];
    if (!output || output.length === 0) {
      return true;
    }

    this.ensureChannels(output.length);

    const modeParam = parameters.noiseType;
    const mode = Math.round(modeParam.length > 0 ? modeParam[0] : 0);
    let targetPink = 1.0;
    let targetBrown = 0.0;
    if (mode === 1) {
      targetPink = 0.0;
      targetBrown = 1.0;
    } else if (mode === 2) {
      targetPink = 0.5;
      targetBrown = 0.5;
    }

    const blockSize = output[0].length;
    const smoothingCoeff = 0.0015;

    for (let i = 0; i < blockSize; i++) {
      this.pinkMix += (targetPink - this.pinkMix) * smoothingCoeff;
      this.brownMix += (targetBrown - this.brownMix) * smoothingCoeff;

      for (let ch = 0; ch < output.length; ch++) {
        const state = this.channels[ch];
        const white = Math.random() * 2 - 1;

        state.b0 = 0.99886 * state.b0 + white * 0.0555179;
        state.b1 = 0.99332 * state.b1 + white * 0.0750759;
        state.b2 = 0.96900 * state.b2 + white * 0.1538520;
        state.b3 = 0.86650 * state.b3 + white * 0.3104856;
        state.b4 = 0.55000 * state.b4 + white * 0.5329522;
        state.b5 = -0.7616 * state.b5 - white * 0.0168980;
        const pinkRaw =
          (state.b0 +
            state.b1 +
            state.b2 +
            state.b3 +
            state.b4 +
            state.b5 +
            state.b6 +
            white * 0.5362) *
          0.05;
        state.b6 = white * 0.115926;
        const pink = pinkRaw > 1 ? 1 : pinkRaw < -1 ? -1 : pinkRaw;

        state.lastOut = (state.lastOut + 0.02 * white) / 1.02;
        const brownRaw = state.lastOut * 2.5;
        const brown = brownRaw > 1 ? 1 : brownRaw < -1 ? -1 : brownRaw;

        const mixed = pink * this.pinkMix + brown * this.brownMix;
        output[ch][i] = mixed > 1 ? 1 : mixed < -1 ? -1 : mixed;
      }
    }

    return true;
  }
}

registerProcessor('${NOISE_PROCESSOR_NAME}', SoundStateNoiseProcessor);
`;

const loadedContexts = new WeakSet<AudioContext>();
const pendingLoads = new WeakMap<AudioContext, Promise<void>>();

/**
 * Loads the procedural noise AudioWorklet into the given AudioContext via an
 * inline Blob URL and revokes the object URL immediately after registration.
 */
export async function ensureNoiseWorkletLoaded(ctx: AudioContext): Promise<void> {
  if (loadedContexts.has(ctx)) {
    return;
  }

  const existingLoad = pendingLoads.get(ctx);
  if (existingLoad) {
    return existingLoad;
  }

  const loadPromise = (async () => {
    const blob = new Blob([NOISE_WORKLET_SOURCE], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);
    try {
      await ctx.audioWorklet.addModule(blobUrl);
      loadedContexts.add(ctx);
    } finally {
      URL.revokeObjectURL(blobUrl);
      pendingLoads.delete(ctx);
    }
  })();

  pendingLoads.set(ctx, loadPromise);
  return loadPromise;
}

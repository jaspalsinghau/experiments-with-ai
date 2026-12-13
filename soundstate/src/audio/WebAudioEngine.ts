import {
  MIN_SAFE_GAIN,
  SLIDER_TIME_CONSTANT_SEC,
  clamp,
} from './math';
import { playChime } from './nodes/ChimeSynth';
import { createPresetGraph } from './nodes/createPresetGraph';
import {
  type ActiveSynthGraph,
  createNoiseSource,
  disposeNodes,
  holdAndCancelParam,
  smoothSet,
} from './nodes/synthHelpers';
import type {
  BaseTuning,
  BreathPhase,
  EngineDiagnostics,
  IAudioEngine,
  MixerParams,
  NoiseType,
  PresetId,
} from './types';
import { noiseTypeToNumeric } from './worklets/noiseMath';
import { ensureNoiseWorkletLoaded } from './worklets/noiseWorklet';

const INITIAL_FADE_IN_SEC = 3.0;
const PREVIEW_FADE_IN_SEC = 1.0;
const CROSSFADE_SEC = 1.5;
const STOP_FADE_SEC = 0.6;
const MICRO_FADE_SEC = 0.05;
const DC_BLOCKER_HZ = 25;

interface ActiveSession {
  sessionGain: GainNode;
  presetId: PresetId | null;
  noiseType: NoiseType;
  targetGain: number;
  graph: ActiveSynthGraph | null;
  previewNoiseNode: AudioWorkletNode | null;
  previewDcBlocker: BiquadFilterNode | null;
  teardownTimer: ReturnType<typeof setTimeout> | null;
}

function createAudioContext(): AudioContext {
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    throw new Error('Web Audio API is not supported in this browser.');
  }
  return new Ctor();
}

export class WebAudioEngine implements IAudioEngine {
  private ctx: AudioContext | null = null;
  private mixBus: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;

  private activeSession: ActiveSession | null = null;
  private retiringSessions = new Set<ActiveSession>();

  private currentMixer: MixerParams = {
    masterVolume: 0.7,
    entrainmentLevel: 0.7,
    noiseLevel: 0.8,
    deliveryMode: 'binaural',
    baseTuning: 'standard',
  };

  private isFadingOut = false;

  async init(): Promise<void> {
    if (!this.ctx) {
      this.ctx = createAudioContext();
      this.setupMasterBus(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    await ensureNoiseWorkletLoaded(this.ctx);
  }

  private setupMasterBus(ctx: AudioContext): void {
    const mixBus = ctx.createGain();
    mixBus.gain.value = 1.0;

    // Master safety limiter before destination per SPEC Section 4.1
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;

    const masterGain = ctx.createGain();
    masterGain.gain.value = clamp(this.currentMixer.masterVolume, 0, 1);

    mixBus.connect(limiter);
    limiter.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.mixBus = mixBus;
    this.limiter = limiter;
    this.masterGain = masterGain;
  }

  async startPreset(
    presetId: PresetId,
    mixer: MixerParams,
    sessionDurationSec: number | null
  ): Promise<void> {
    this.currentMixer = { ...mixer };
    await this.init();

    const ctx = this.ctx;
    const mixBus = this.mixBus;
    if (!ctx || !mixBus) {
      throw new Error('Audio engine failed to initialize master bus.');
    }

    const now = ctx.currentTime;
    const isCrossfade = this.activeSession !== null;
    const fadeInSec = isCrossfade ? CROSSFADE_SEC : INITIAL_FADE_IN_SEC;
    this.isFadingOut = false;

    if (this.masterGain) {
      smoothSet(this.masterGain.gain, clamp(mixer.masterVolume, 0, 1), now);
    }

    if (this.activeSession) {
      void this.retireSession(this.activeSession, CROSSFADE_SEC);
      this.activeSession = null;
    }

    const sessionGain = ctx.createGain();
    sessionGain.gain.setValueAtTime(MIN_SAFE_GAIN, now);
    sessionGain.gain.exponentialRampToValueAtTime(1.0, now + fadeInSec);
    sessionGain.connect(mixBus);

    const graph = createPresetGraph(
      ctx,
      sessionGain,
      presetId,
      this.currentMixer,
      sessionDurationSec
    );

    this.activeSession = {
      sessionGain,
      presetId,
      noiseType: graph.noiseType,
      targetGain: 1.0,
      graph,
      previewNoiseNode: null,
      previewDcBlocker: null,
      teardownTimer: null,
    };
  }

  async startNoisePreview(noiseType: NoiseType, mixer: MixerParams): Promise<void> {
    this.currentMixer = { ...mixer };
    await this.init();

    const ctx = this.ctx;
    const mixBus = this.mixBus;
    if (!ctx || !mixBus) {
      throw new Error('Audio engine failed to initialize master bus.');
    }

    const now = ctx.currentTime;
    this.isFadingOut = false;

    if (this.masterGain) {
      smoothSet(this.masterGain.gain, clamp(mixer.masterVolume, 0, 1), now);
    }

    if (this.activeSession) {
      void this.retireSession(this.activeSession, STOP_FADE_SEC);
      this.activeSession = null;
    }

    const { noiseNode, dcBlocker } = createNoiseSource(ctx, noiseType, now);
    const sessionGain = ctx.createGain();
    const targetNoise = clamp(mixer.noiseLevel, 0, 1);

    sessionGain.gain.setValueAtTime(MIN_SAFE_GAIN, now);
    if (targetNoise <= MIN_SAFE_GAIN) {
      sessionGain.gain.linearRampToValueAtTime(0, now + PREVIEW_FADE_IN_SEC);
    } else {
      sessionGain.gain.exponentialRampToValueAtTime(
        Math.max(MIN_SAFE_GAIN, targetNoise),
        now + PREVIEW_FADE_IN_SEC
      );
    }

    dcBlocker.connect(sessionGain);
    sessionGain.connect(mixBus);

    this.activeSession = {
      sessionGain,
      presetId: null,
      noiseType,
      targetGain: targetNoise,
      graph: null,
      previewNoiseNode: noiseNode,
      previewDcBlocker: dcBlocker,
      teardownTimer: null,
    };
  }

  setNoiseType(noiseType: NoiseType): void {
    if (!this.ctx || !this.activeSession?.previewNoiseNode) return;
    const param = this.activeSession.previewNoiseNode.parameters.get('noiseType');
    if (param) {
      param.setValueAtTime(noiseTypeToNumeric(noiseType), this.ctx.currentTime);
    }
    this.activeSession.noiseType = noiseType;
  }

  updateMixer(partial: Partial<MixerParams>): void {
    this.currentMixer = { ...this.currentMixer, ...partial };
    if (!this.ctx) return;

    const now = this.ctx.currentTime;

    if (partial.masterVolume !== undefined && this.masterGain) {
      smoothSet(this.masterGain.gain, clamp(this.currentMixer.masterVolume, 0, 1), now);
    }

    if (!this.activeSession) return;

    if (this.activeSession.graph) {
      this.activeSession.graph.updateMixer(partial, this.currentMixer);
      return;
    }

    if (partial.noiseLevel !== undefined) {
      const nextTarget = clamp(this.currentMixer.noiseLevel, 0, 1);
      this.activeSession.targetGain = nextTarget;
      if (!this.isFadingOut) {
        smoothSet(this.activeSession.sessionGain.gain, nextTarget, now);
      }
    }
  }

  scheduleFadeOut(fadeDurationSec: number): void {
    if (!this.ctx || !this.activeSession) return;
    const duration = Math.max(MICRO_FADE_SEC, fadeDurationSec);
    const now = this.ctx.currentTime;
    const session = this.activeSession;
    const gainParam = session.sessionGain.gain;

    const held = holdAndCancelParam(gainParam, now);
    const startVal = Math.max(MIN_SAFE_GAIN, held);
    gainParam.setValueAtTime(startVal, now);
    if (held < 0.05 && duration > 0.6) {
      // Resumed directly inside the fade-out window: swell smoothly before fading to silence.
      gainParam.exponentialRampToValueAtTime(
        Math.max(MIN_SAFE_GAIN, session.targetGain),
        now + 0.3
      );
    }
    gainParam.exponentialRampToValueAtTime(MIN_SAFE_GAIN, now + duration);

    this.isFadingOut = true;

    if (session.teardownTimer !== null) {
      clearTimeout(session.teardownTimer);
    }
    session.teardownTimer = setTimeout(() => {
      if (this.activeSession === session) {
        this.activeSession = null;
        this.isFadingOut = false;
      }
      this.disconnectSession(session);
    }, (duration + 0.05) * 1000);
  }

  cancelFadeOut(): void {
    if (!this.ctx || !this.activeSession || !this.isFadingOut) return;
    const session = this.activeSession;
    if (session.teardownTimer !== null) {
      clearTimeout(session.teardownTimer);
      session.teardownTimer = null;
    }

    const now = this.ctx.currentTime;
    const gainParam = session.sessionGain.gain;
    const held = holdAndCancelParam(gainParam, now);
    gainParam.setValueAtTime(Math.max(MIN_SAFE_GAIN, held), now);
    gainParam.setTargetAtTime(session.targetGain, now, SLIDER_TIME_CONSTANT_SEC);
    this.isFadingOut = false;
  }

  playEndChime(baseTuning: BaseTuning): void {
    if (!this.ctx || !this.mixBus) return;
    playChime(this.ctx, this.mixBus, baseTuning, 0);
  }

  async stop(immediate = false): Promise<void> {
    if (!this.ctx || !this.activeSession) {
      this.isFadingOut = false;
      return;
    }

    const fadeSec = immediate ? MICRO_FADE_SEC : STOP_FADE_SEC;
    const session = this.activeSession;
    this.activeSession = null;
    this.isFadingOut = false;

    await this.retireSession(session, fadeSec);
  }

  private retireSession(session: ActiveSession, fadeSec: number): Promise<void> {
    if (!this.ctx) {
      this.disconnectSession(session);
      return Promise.resolve();
    }

    if (session.teardownTimer !== null) {
      clearTimeout(session.teardownTimer);
      session.teardownTimer = null;
    }

    const now = this.ctx.currentTime;
    const gainParam = session.sessionGain.gain;
    const held = holdAndCancelParam(gainParam, now);
    gainParam.setValueAtTime(Math.max(MIN_SAFE_GAIN, held), now);
    gainParam.exponentialRampToValueAtTime(MIN_SAFE_GAIN, now + fadeSec);

    this.retiringSessions.add(session);

    return new Promise((resolve) => {
      session.teardownTimer = setTimeout(() => {
        this.retiringSessions.delete(session);
        this.disconnectSession(session);
        resolve();
      }, (fadeSec + 0.05) * 1000);
    });
  }

  private disconnectSession(session: ActiveSession): void {
    if (session.teardownTimer !== null) {
      clearTimeout(session.teardownTimer);
      session.teardownTimer = null;
    }
    session.graph?.dispose();
    const nodesToDisconnect: AudioNode[] = [session.sessionGain];
    if (session.previewNoiseNode) nodesToDisconnect.push(session.previewNoiseNode);
    if (session.previewDcBlocker) nodesToDisconnect.push(session.previewDcBlocker);
    disposeNodes(nodesToDisconnect);
  }

  getBreathPhase(): BreathPhase | null {
    return this.activeSession?.graph?.getBreathPhase() ?? null;
  }

  getDiagnostics(): EngineDiagnostics {
    return {
      contextState: this.ctx ? this.ctx.state : 'uninitialized',
      sampleRate: this.ctx ? this.ctx.sampleRate : null,
      isPlaying: this.activeSession !== null,
      isFadingOut: this.isFadingOut,
      activePresetId: this.activeSession ? this.activeSession.presetId : null,
      activeNoiseType: this.activeSession ? this.activeSession.noiseType : null,
      limiterActive: this.limiter !== null,
      dcBlockerHz: DC_BLOCKER_HZ,
    };
  }
}

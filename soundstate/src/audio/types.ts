export type PresetCategory = 'focus' | 'rest';

export type PresetId =
  | 'deep-focus'
  | 'active-study'
  | 'adhd-flow'
  | 'heart-destress'
  | 'calm-meditation'
  | 'brain-rest';

export type DeliveryMode = 'binaural' | 'isochronic';
export type BaseTuning = 'standard' | '432hz' | '528hz';
export type NoiseType = 'pink' | 'brown' | 'blend';

export interface MixerParams {
  masterVolume: number; // 0.0 to 1.0 (default 0.7)
  entrainmentLevel: number; // 0.0 to 1.0 (relative level of beats/AM)
  noiseLevel: number; // 0.0 to 1.0 (relative level of pink/brown/rain bed)
  deliveryMode: DeliveryMode; // Used by modes supporting speaker fallback
  baseTuning: BaseTuning; // Scales harmonic pad/drone root frequencies only
}

export interface BreathPhase {
  phase: 'inhale' | 'exhale';
  progress: number; // 0.0 to 1.0 within current phase
  cycleProgress: number; // 0.0 to 1.0 across full 10s cycle
}

export interface EngineDiagnostics {
  contextState: AudioContextState | 'uninitialized';
  sampleRate: number | null;
  isPlaying: boolean;
  isFadingOut: boolean;
  activePresetId: PresetId | null;
  activeNoiseType: NoiseType | null;
  limiterActive: boolean;
  dcBlockerHz: number;
}

export interface IAudioEngine {
  init(): Promise<void>; // Must be invoked inside a user pointer/click gesture
  startPreset(
    presetId: PresetId,
    mixer: MixerParams,
    sessionDurationSec: number | null
  ): Promise<void>;
  /** Phase 1 diagnostic preview for testing pure pink, brown, and 50/50 noise beds. */
  startNoisePreview(noiseType: NoiseType, mixer: MixerParams): Promise<void>;
  /** Smoothly switches noise color on an active noise preview without clicks. */
  setNoiseType(noiseType: NoiseType): void;
  updateMixer(partial: Partial<MixerParams>): void;
  scheduleFadeOut(fadeDurationSec: number): void;
  cancelFadeOut(): void;
  playEndChime(baseTuning: BaseTuning): void;
  stop(immediate?: boolean): Promise<void>;
  getBreathPhase(): BreathPhase | null; // Syncs 0.1 Hz UI breathing orb
  getDiagnostics(): EngineDiagnostics;
}

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MixerParams, PresetCategory, PresetId } from '../audio/types';

export interface AppState {
  activeCategory: PresetCategory;
  selectedPresetId: PresetId;
  sessionDurationSec: number | null; // null = infinite
  fadeOutSec: number;
  endChimeEnabled: boolean;
  wakeLockEnabled: boolean;
  isMuted: boolean;
  preMuteVolume: number;
  mixerDrawerOpen: boolean;
  mixer: MixerParams;
  isPlaying: boolean;
  isPaused: boolean;
  isFadingOut: boolean;
  setActiveCategory: (category: PresetCategory) => void;
  setSelectedPresetId: (id: PresetId) => void;
  setSessionDurationSec: (sec: number | null) => void;
  setFadeOutSec: (sec: number) => void;
  setEndChimeEnabled: (enabled: boolean) => void;
  setWakeLockEnabled: (enabled: boolean) => void;
  setMixerDrawerOpen: (open: boolean) => void;
  toggleMute: () => number;
  updateMixer: (partial: Partial<MixerParams>) => void;
  setPlaybackState: (
    isPlaying: boolean,
    options?: { isPaused?: boolean; isFadingOut?: boolean }
  ) => void;
  resetDefaults: () => void;
}

export const DEFAULT_MIXER: MixerParams = {
  masterVolume: 0.7,
  entrainmentLevel: 0.7,
  noiseLevel: 0.8,
  deliveryMode: 'binaural',
  baseTuning: 'standard',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      activeCategory: 'focus',
      selectedPresetId: 'deep-focus',
      sessionDurationSec: 25 * 60,
      fadeOutSec: 15,
      endChimeEnabled: true,
      wakeLockEnabled: false,
      isMuted: false,
      preMuteVolume: DEFAULT_MIXER.masterVolume,
      mixerDrawerOpen: false,
      mixer: { ...DEFAULT_MIXER },
      isPlaying: false,
      isPaused: false,
      isFadingOut: false,
      setActiveCategory: (activeCategory) => set({ activeCategory }),
      setSelectedPresetId: (selectedPresetId) => set({ selectedPresetId }),
      setSessionDurationSec: (sessionDurationSec) => set({ sessionDurationSec }),
      setFadeOutSec: (fadeOutSec) => set({ fadeOutSec }),
      setEndChimeEnabled: (endChimeEnabled) => set({ endChimeEnabled }),
      setWakeLockEnabled: (wakeLockEnabled) => set({ wakeLockEnabled }),
      setMixerDrawerOpen: (mixerDrawerOpen) => set({ mixerDrawerOpen }),
      toggleMute: () => {
        const state = get();
        if (state.isMuted || state.mixer.masterVolume === 0) {
          const restored = state.preMuteVolume > 0 ? state.preMuteVolume : DEFAULT_MIXER.masterVolume;
          set({
            isMuted: false,
            mixer: { ...state.mixer, masterVolume: restored },
          });
          return restored;
        }
        set({
          isMuted: true,
          preMuteVolume: state.mixer.masterVolume,
          mixer: { ...state.mixer, masterVolume: 0 },
        });
        return 0;
      },
      updateMixer: (partial) =>
        set((state) => {
          const nextMixer = { ...state.mixer, ...partial };
          const volumeUpdated = partial.masterVolume !== undefined;
          const nextMuted = volumeUpdated
            ? partial.masterVolume === 0
            : state.isMuted;
          const nextPreMute =
            volumeUpdated && (partial.masterVolume ?? 0) > 0
              ? (partial.masterVolume as number)
              : state.preMuteVolume;
          return {
            mixer: nextMixer,
            isMuted: nextMuted,
            preMuteVolume: nextPreMute,
          };
        }),
      setPlaybackState: (isPlaying, options) =>
        set({
          isPlaying,
          isPaused: options?.isPaused ?? false,
          isFadingOut: options?.isFadingOut ?? false,
        }),
      resetDefaults: () =>
        set({
          isMuted: false,
          preMuteVolume: DEFAULT_MIXER.masterVolume,
          mixer: { ...DEFAULT_MIXER },
        }),
    }),
    {
      name: 'soundstate_v1_state',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        activeCategory: state.activeCategory,
        selectedPresetId: state.selectedPresetId,
        sessionDurationSec: state.sessionDurationSec,
        fadeOutSec: state.fadeOutSec,
        endChimeEnabled: state.endChimeEnabled,
        wakeLockEnabled: state.wakeLockEnabled,
        isMuted: state.isMuted,
        preMuteVolume: state.preMuteVolume,
        mixer: state.mixer,
      }),
    }
  )
);

import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from './audio/engineInstance';
import type { DeliveryMode, MixerParams, PresetCategory, PresetId } from './audio/types';
import { MixerDrawer } from './components/MixerDrawer';
import { PlayerStage } from './components/PlayerStage';
import { PresetGrid } from './components/PresetGrid';
import { TimerSelector } from './components/TimerSelector';
import { TopBar } from './components/TopBar';
import { useWakeLock } from './hooks/useWakeLock';
import { getPresetById } from './presets/presets';
import { useAppStore } from './store/useAppStore';
import { SessionTimer, type TimerSnapshot } from './timer/SessionTimer';

function isInteractiveElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (
    tag === 'BUTTON' ||
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA' ||
    tag === 'A'
  ) {
    return true;
  }
  if (target.isContentEditable) return true;
  return target.closest('button, a, input, select, textarea, [role="button"]') !== null;
}

function isTextInputElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export default function App() {
  const {
    activeCategory,
    selectedPresetId,
    sessionDurationSec,
    fadeOutSec,
    endChimeEnabled,
    wakeLockEnabled,
    isMuted,
    mixerDrawerOpen,
    mixer,
    isPlaying,
    isPaused,
    isFadingOut,
    setActiveCategory,
    setSelectedPresetId,
    setSessionDurationSec,
    setFadeOutSec,
    setEndChimeEnabled,
    setWakeLockEnabled,
    setMixerDrawerOpen,
    toggleMute,
    updateMixer,
    setPlaybackState,
    resetDefaults,
  } = useAppStore();

  const [timerSnap, setTimerSnap] = useState<TimerSnapshot>({
    status: 'idle',
    durationSec: sessionDurationSec,
    remainingMs: sessionDurationSec !== null ? sessionDurationSec * 1000 : null,
    elapsedMs: 0,
    fadeOutSec,
    fadeTriggered: false,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const wakeLock = useWakeLock(wakeLockEnabled, isPlaying);

  const chimeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerRef = useRef<SessionTimer | null>(null);

  if (!timerRef.current) {
    timerRef.current = new SessionTimer({
      onTick: (snap) => setTimerSnap(snap),
      onScheduleFadeOut: (sec) => {
        audioEngine.scheduleFadeOut(sec);
        setPlaybackState(true, { isPaused: false, isFadingOut: true });
      },
      onCancelFadeOut: () => {
        audioEngine.cancelFadeOut();
        setPlaybackState(true, { isPaused: false, isFadingOut: false });
      },
      onComplete: () => {
        setPlaybackState(false, { isPaused: false, isFadingOut: false });
        const latest = useAppStore.getState();
        if (latest.endChimeEnabled) {
          chimeTimeoutRef.current = setTimeout(() => {
            audioEngine.playEndChime(useAppStore.getState().mixer.baseTuning);
          }, 500);
        }
      },
    });
  }

  useEffect(() => {
    const timer = timerRef.current;
    return () => {
      if (chimeTimeoutRef.current !== null) {
        clearTimeout(chimeTimeoutRef.current);
      }
      timer?.stop();
      void audioEngine.stop(true);
    };
  }, []);

  const clearPendingChime = () => {
    if (chimeTimeoutRef.current !== null) {
      clearTimeout(chimeTimeoutRef.current);
      chimeTimeoutRef.current = null;
    }
  };

  const handlePlayPause = useCallback(async () => {
    if (isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);
    clearPendingChime();

    try {
      const state = useAppStore.getState();
      if (state.isPlaying) {
        timerRef.current?.pause();
        await audioEngine.stop(false);
        setPlaybackState(false, { isPaused: true, isFadingOut: false });
      } else if (state.isPaused) {
        await audioEngine.startPreset(
          state.selectedPresetId,
          state.mixer,
          timerSnap.remainingMs !== null ? timerSnap.remainingMs / 1000 : null
        );
        timerRef.current?.resume();
        setPlaybackState(true, { isPaused: false, isFadingOut: false });
      } else {
        await audioEngine.startPreset(
          state.selectedPresetId,
          state.mixer,
          state.sessionDurationSec
        );
        timerRef.current?.start(state.sessionDurationSec, state.fadeOutSec);
        setPlaybackState(true, { isPaused: false, isFadingOut: false });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to start audio engine.'
      );
    } finally {
      setIsBusy(false);
    }
  }, [isBusy, setPlaybackState, timerSnap.remainingMs]);

  const handleStop = useCallback(async () => {
    if (isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);
    clearPendingChime();
    try {
      timerRef.current?.stop();
      await audioEngine.stop(false);
      setPlaybackState(false, { isPaused: false, isFadingOut: false });
    } finally {
      setIsBusy(false);
    }
  }, [isBusy, setPlaybackState]);

  const handleSelectPreset = async (presetId: PresetId) => {
    setErrorMsg(null);
    const cfg = getPresetById(presetId);
    setSelectedPresetId(presetId);
    setActiveCategory(cfg.category);
    setEndChimeEnabled(cfg.defaultEndChime);

    if (isPlaying) {
      setIsBusy(true);
      try {
        await audioEngine.startPreset(
          presetId,
          mixer,
          timerSnap.remainingMs !== null
            ? timerSnap.remainingMs / 1000
            : sessionDurationSec
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to switch preset.'
        );
      } finally {
        setIsBusy(false);
      }
    }
  };

  const handleSelectCategory = (category: PresetCategory) => {
    setActiveCategory(category);
    // When idle, align the selected preset to the chosen category if needed
    if (!isPlaying && !isPaused) {
      const current = getPresetById(selectedPresetId);
      if (current.category !== category) {
        const nextPresetId: PresetId =
          category === 'focus' ? 'deep-focus' : 'heart-destress';
        const cfg = getPresetById(nextPresetId);
        setSelectedPresetId(nextPresetId);
        setEndChimeEnabled(cfg.defaultEndChime);
      }
    }
  };

  const handleUpdateMixer = (partial: Partial<MixerParams>) => {
    updateMixer(partial);
    audioEngine.updateMixer(partial);
  };

  const handleToggleMute = useCallback(() => {
    const nextVolume = toggleMute();
    audioEngine.updateMixer({ masterVolume: nextVolume });
  }, [toggleMute]);

  const handleToggleDeliveryMode = () => {
    const nextMode: DeliveryMode =
      mixer.deliveryMode === 'binaural' ? 'isochronic' : 'binaural';
    handleUpdateMixer({ deliveryMode: nextMode });
  };

  const handleResetDefaults = () => {
    resetDefaults();
    audioEngine.updateMixer(useAppStore.getState().mixer);
  };

  // Global keyboard shortcuts: Space (Play/Pause) and M (Mute toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space') {
        if (isInteractiveElement(e.target)) return;
        e.preventDefault();
        void handlePlayPause();
      } else if (e.key === 'm' || e.key === 'M') {
        if (isTextInputElement(e.target)) return;
        e.preventDefault();
        handleToggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePlayPause, handleToggleMute]);

  const activePreset = getPresetById(selectedPresetId);
  const getBreathPhase = useCallback(() => audioEngine.getBreathPhase(), []);

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      <TopBar
        activeCategory={activeCategory}
        deliveryMode={mixer.deliveryMode}
        wakeLockEnabled={wakeLockEnabled}
        wakeLockSupported={wakeLock.isSupported}
        wakeLockActive={wakeLock.isActive}
        onSelectCategory={handleSelectCategory}
        onToggleDeliveryMode={handleToggleDeliveryMode}
        onToggleWakeLock={() => setWakeLockEnabled(!wakeLockEnabled)}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {errorMsg && (
          <div
            role="alert"
            className="mx-auto w-full max-w-2xl rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        <PlayerStage
          preset={activePreset}
          deliveryMode={mixer.deliveryMode}
          isPlaying={isPlaying}
          isPaused={isPaused}
          isFadingOut={isFadingOut}
          isBusy={isBusy}
          sessionDurationSec={sessionDurationSec}
          remainingMs={timerSnap.remainingMs}
          elapsedMs={timerSnap.elapsedMs}
          getBreathPhase={getBreathPhase}
          onPlayPause={() => void handlePlayPause()}
          onStop={() => void handleStop()}
          onAddFiveMinutes={() => timerRef.current?.addTimeSec(5 * 60)}
        />

        <div className="space-y-6">
          <TimerSelector
            category={activePreset.category}
            sessionDurationSec={sessionDurationSec}
            fadeOutSec={fadeOutSec}
            endChimeEnabled={endChimeEnabled}
            isSessionActive={isPlaying || isPaused}
            onSelectDuration={setSessionDurationSec}
            onSelectFadeOut={(sec) => {
              setFadeOutSec(sec);
              timerRef.current?.setFadeOutSec(sec);
            }}
            onToggleEndChime={() => setEndChimeEnabled(!endChimeEnabled)}
          />

          <PresetGrid
            category={activeCategory}
            selectedPresetId={selectedPresetId}
            deliveryMode={mixer.deliveryMode}
            isPlaying={isPlaying}
            onSelectPreset={(id) => void handleSelectPreset(id)}
          />

          <MixerDrawer
            isOpen={mixerDrawerOpen}
            isMuted={isMuted}
            mixer={mixer}
            onToggleOpen={() => setMixerDrawerOpen(!mixerDrawerOpen)}
            onToggleMute={handleToggleMute}
            onUpdateMixer={handleUpdateMixer}
            onResetDefaults={handleResetDefaults}
          />
        </div>
      </main>
    </div>
  );
}

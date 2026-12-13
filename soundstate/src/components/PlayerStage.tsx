import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Square } from 'lucide-react';
import type { BreathPhase, DeliveryMode } from '../audio/types';
import { type PresetConfig, getPresetFrequencyLabel } from '../presets/presets';

interface PlayerStageProps {
  preset: PresetConfig;
  deliveryMode: DeliveryMode;
  isPlaying: boolean;
  isPaused: boolean;
  isFadingOut: boolean;
  isBusy: boolean;
  sessionDurationSec: number | null;
  remainingMs: number | null;
  elapsedMs: number;
  getBreathPhase: () => BreathPhase | null;
  onPlayPause: () => void;
  onStop: () => void;
  onAddFiveMinutes: () => void;
}

const RING_SIZE = 248;
const STROKE_WIDTH = 5;
const RADIUS = (RING_SIZE - STROKE_WIDTH * 2) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatClock(ms: number | null): string {
  if (ms === null) return '∞';
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PlayerStage({
  preset,
  deliveryMode,
  isPlaying,
  isPaused,
  isFadingOut,
  isBusy,
  sessionDurationSec,
  remainingMs,
  elapsedMs,
  getBreathPhase,
  onPlayPause,
  onStop,
  onAddFiveMinutes,
}: PlayerStageProps) {
  const isRest = preset.category === 'rest';
  const isBreathingMode = preset.id === 'heart-destress' && isPlaying;

  const orbRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const [breathCue, setBreathCue] = useState<'inhale' | 'exhale' | null>(null);

  useEffect(() => {
    if (!isBreathingMode) {
      setBreathCue(null);
      return;
    }

    let rafId = 0;
    let lastPhase: 'inhale' | 'exhale' | null = null;

    const frame = () => {
      const state = getBreathPhase();
      if (state) {
        // Cosine ease matches the Web Audio breath envelope curve
        const eased = 0.5 - 0.5 * Math.cos(Math.PI * state.progress);
        const level = state.phase === 'inhale' ? eased : 1 - eased;
        const orbScale = 0.78 + 0.34 * level;
        const haloScale = 0.85 + 0.45 * level;
        const haloOpacity = 0.22 + 0.48 * level;

        if (orbRef.current) {
          orbRef.current.style.transform = `scale(${orbScale.toFixed(4)})`;
        }
        if (haloRef.current) {
          haloRef.current.style.transform = `scale(${haloScale.toFixed(4)})`;
          haloRef.current.style.opacity = haloOpacity.toFixed(3);
        }

        if (state.phase !== lastPhase) {
          lastPhase = state.phase;
          setBreathCue(state.phase);
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [isBreathingMode, getBreathPhase]);

  const totalMs = sessionDurationSec !== null ? sessionDurationSec * 1000 : null;
  const activeRemaining =
    isPlaying || isPaused ? remainingMs : totalMs;

  const progressRatio =
    totalMs && totalMs > 0 && activeRemaining !== null
      ? Math.max(0, Math.min(1, activeRemaining / totalMs))
      : 1;

  const dashOffset = CIRCUMFERENCE * (1 - progressRatio);

  const primaryClock =
    sessionDurationSec === null
      ? isPlaying || isPaused
        ? formatClock(elapsedMs)
        : '∞'
      : formatClock(activeRemaining);

  const accentStroke = isRest ? '#2dd4bf' : '#fbbf24';
  const accentGlow = isRest
    ? 'shadow-[0_0_50px_rgba(45,212,191,0.16)]'
    : 'shadow-[0_0_50px_rgba(251,191,36,0.12)]';

  return (
    <section className="flex flex-col items-center text-center py-4 sm:py-6">
      {/* Live Preset & Frequency Pill */}
      <div className="mb-5 flex flex-col items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide uppercase ${
            isRest
              ? 'border-teal-400/25 bg-teal-400/10 text-teal-300'
              : 'border-amber-400/25 bg-amber-400/10 text-amber-300'
          }`}
        >
          {getPresetFrequencyLabel(preset, deliveryMode)}
        </span>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
          {preset.title}
        </h1>
      </div>

      {/* Central Ring / Morphing Breathing Orb */}
      <div className="relative flex h-[248px] w-[248px] items-center justify-center">
        {/* Breathing Orb Layer (only visible during active Heart De-Stress) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
            isBreathingMode ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            ref={haloRef}
            className="absolute h-48 w-48 rounded-full bg-teal-400/25 blur-2xl"
            style={{ transform: 'scale(0.85)', opacity: 0.25 }}
          />
          <div
            ref={orbRef}
            className="h-44 w-44 rounded-full border border-teal-300/35 bg-gradient-to-br from-teal-400/25 via-emerald-400/15 to-slate-900/60 shadow-[0_0_48px_rgba(45,212,191,0.28)]"
            style={{ transform: 'scale(0.78)' }}
          />
        </div>

        {/* Circular Timer SVG Ring (fades softly when morphed into orb) */}
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          className={`-rotate-90 transition-opacity duration-700 ${
            isBreathingMode ? 'opacity-25' : 'opacity-100'
          }`}
        >
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth={STROKE_WIDTH}
          />
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={accentStroke}
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={sessionDurationSec === null ? 0 : dashOffset}
            className="transition-[stroke-dashoffset] duration-200 ease-linear"
            style={{
              opacity: sessionDurationSec === null && !isPlaying ? 0.35 : 0.9,
            }}
          />
        </svg>

        {/* Center Play/Pause + Clock Readout */}
        <div
          className={`absolute inset-6 flex flex-col items-center justify-center rounded-full border border-white/[0.08] bg-[#141923]/80 backdrop-blur-sm ${
            isPlaying ? accentGlow : ''
          }`}
        >
          {isBreathingMode && breathCue ? (
            <span className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">
              {breathCue === 'inhale' ? 'Inhale · 4s' : 'Exhale · 6s'}
            </span>
          ) : (
            <span className="mb-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              {isFadingOut
                ? 'Fading Out'
                : isPaused
                  ? 'Paused'
                  : isPlaying
                    ? sessionDurationSec === null
                      ? 'Elapsed'
                      : 'Remaining'
                    : 'Ready'}
            </span>
          )}

          <div className="font-mono text-3xl font-semibold tracking-tight text-white tabular-nums">
            {primaryClock}
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={onPlayPause}
            aria-label={isPlaying ? 'Pause session' : 'Start session'}
            className={`mt-3.5 inline-flex h-12 w-12 items-center justify-center rounded-full transition cursor-pointer disabled:opacity-50 ${
              isPlaying
                ? 'border border-white/15 bg-white/10 text-white hover:bg-white/15'
                : isRest
                  ? 'bg-teal-400 text-slate-950 hover:bg-teal-300'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>
        </div>
      </div>

      {/* Active Session Secondary Actions */}
      <div className="mt-4 flex min-h-8 items-center justify-center gap-2">
        {(isPlaying || isPaused) && (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={onStop}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141923] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-400/40 hover:text-rose-200 transition cursor-pointer disabled:opacity-50"
            >
              <Square className="h-3 w-3 fill-current" />
              End Session
            </button>
            {sessionDurationSec !== null && (
              <button
                type="button"
                onClick={onAddFiveMinutes}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#141923] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/20 hover:text-white transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                5m
              </button>
            )}
          </>
        )}
        {!isPlaying && !isPaused && (
          <p className="text-xs text-slate-500">
            Press <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">Space</kbd> to play/pause · <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">M</kbd> to mute
          </p>
        )}
      </div>
    </section>
  );
}

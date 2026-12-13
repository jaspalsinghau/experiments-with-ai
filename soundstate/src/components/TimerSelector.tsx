import { Bell, BellOff } from 'lucide-react';
import type { PresetCategory } from '../audio/types';

interface TimerSelectorProps {
  category: PresetCategory;
  sessionDurationSec: number | null;
  fadeOutSec: number;
  endChimeEnabled: boolean;
  isSessionActive: boolean;
  onSelectDuration: (sec: number | null) => void;
  onSelectFadeOut: (sec: number) => void;
  onToggleEndChime: () => void;
}

const DURATION_OPTIONS: { label: string; sec: number | null }[] = [
  { label: '15m', sec: 15 * 60 },
  { label: '25m', sec: 25 * 60 },
  { label: '45m', sec: 45 * 60 },
  { label: '60m', sec: 60 * 60 },
  { label: '∞', sec: null },
];

const FADE_OPTIONS = [10, 15, 20, 30];

export function TimerSelector({
  category,
  sessionDurationSec,
  fadeOutSec,
  endChimeEnabled,
  isSessionActive,
  onSelectDuration,
  onSelectFadeOut,
  onToggleEndChime,
}: TimerSelectorProps) {
  const activePillClass =
    category === 'rest'
      ? 'border-teal-400/50 bg-teal-400/15 text-teal-200'
      : 'border-amber-400/50 bg-amber-400/15 text-amber-200';

  return (
    <section
      aria-label="Session Timer Controls"
      className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#141923] px-4 py-3"
    >
      {/* Duration Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-slate-400">Session</span>
        {DURATION_OPTIONS.map((opt) => {
          const active = sessionDurationSec === opt.sec;
          return (
            <button
              key={opt.label}
              type="button"
              disabled={isSessionActive}
              onClick={() => onSelectDuration(opt.sec)}
              title={
                isSessionActive
                  ? 'End the current session to change timer duration'
                  : `Set session duration to ${opt.label}`
              }
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? activePillClass
                  : 'border-white/[0.07] bg-[#0B0E14]/60 text-slate-300 hover:border-white/20 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Fade-Out & End Chime Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <span className="mr-1 text-xs font-medium text-slate-400">Fade</span>
          {FADE_OPTIONS.map((sec) => {
            const active = fadeOutSec === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => onSelectFadeOut(sec)}
                className={`rounded-lg border px-2 py-1 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-indigo-400/50 bg-indigo-400/15 text-indigo-200'
                    : 'border-white/[0.07] bg-[#0B0E14]/60 text-slate-400 hover:border-white/20 hover:text-slate-200'
                }`}
              >
                {sec}s
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleEndChime}
          aria-pressed={endChimeEnabled}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
            endChimeEnabled
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
              : 'border-white/[0.07] bg-[#0B0E14]/60 text-slate-400 hover:border-white/20 hover:text-slate-200'
          }`}
        >
          {endChimeEnabled ? (
            <Bell className="h-3.5 w-3.5" />
          ) : (
            <BellOff className="h-3.5 w-3.5" />
          )}
          Chime
        </button>
      </div>
    </section>
  );
}

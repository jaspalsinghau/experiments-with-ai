import { ArrowLeft, Headphones, Speaker, Sun } from 'lucide-react';
import type { DeliveryMode, PresetCategory } from '../audio/types';

interface TopBarProps {
  activeCategory: PresetCategory;
  deliveryMode: DeliveryMode;
  wakeLockEnabled: boolean;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onSelectCategory: (category: PresetCategory) => void;
  onToggleDeliveryMode: () => void;
  onToggleWakeLock: () => void;
}

export function TopBar({
  activeCategory,
  deliveryMode,
  wakeLockEnabled,
  wakeLockSupported,
  wakeLockActive,
  onSelectCategory,
  onToggleDeliveryMode,
  onToggleWakeLock,
}: TopBarProps) {
  return (
    <header className="w-full border-b border-white/[0.07] bg-[#0B0E14]/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        {/* Brand + Back link */}
        <div className="flex items-center gap-3">
          <a
            href="../"
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#141923] px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:border-white/20 hover:text-slate-100 transition"
            title="Back to All Experiments"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">All Experiments</span>
          </a>
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                activeCategory === 'focus' ? 'bg-amber-400' : 'bg-teal-400'
              }`}
            />
            <span className="text-base font-semibold tracking-tight text-white">
              SoundState
            </span>
          </div>
        </div>

        {/* Category Switcher */}
        <nav
          aria-label="Audio Mode Category"
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#141923] p-1"
        >
          <button
            type="button"
            onClick={() => onSelectCategory('focus')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold tracking-wide transition cursor-pointer ${
              activeCategory === 'focus'
                ? 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Focus
          </button>
          <button
            type="button"
            onClick={() => onSelectCategory('rest')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold tracking-wide transition cursor-pointer ${
              activeCategory === 'rest'
                ? 'bg-teal-400/15 text-teal-300 border border-teal-400/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            Rest
          </button>
        </nav>

        {/* Delivery & Wake Lock Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDeliveryMode}
            title={
              deliveryMode === 'binaural'
                ? 'Binaural mode (best with headphones). Click to switch to speaker-safe Isochronic mode.'
                : 'Isochronic mode (speaker-safe). Click to switch to Binaural headphones mode.'
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#141923] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-white/20 transition cursor-pointer"
          >
            {deliveryMode === 'binaural' ? (
              <>
                <Headphones className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden md:inline">Headphones</span>
                <span className="text-slate-400 hidden lg:inline">· Binaural</span>
              </>
            ) : (
              <>
                <Speaker className="h-3.5 w-3.5 text-teal-400" />
                <span className="hidden md:inline">Speakers</span>
                <span className="text-slate-400 hidden lg:inline">· Isochronic</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!wakeLockSupported}
            onClick={onToggleWakeLock}
            aria-pressed={wakeLockEnabled}
            title={
              !wakeLockSupported
                ? 'Screen Wake Lock is not supported in this browser'
                : wakeLockEnabled
                  ? wakeLockActive
                    ? 'Screen is kept awake while playing'
                    : 'Keep screen awake enabled (activates during playback)'
                  : 'Keep screen awake during sessions'
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              wakeLockEnabled
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-white/[0.08] bg-[#141923] text-slate-400 hover:border-white/20 hover:text-slate-200'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Wake Lock</span>
          </button>
        </div>
      </div>
    </header>
  );
}

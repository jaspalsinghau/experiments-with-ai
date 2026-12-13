import { ChevronDown, ChevronUp, RotateCcw, Sliders, Volume2, VolumeX } from 'lucide-react';
import type { BaseTuning, MixerParams } from '../audio/types';

interface MixerDrawerProps {
  isOpen: boolean;
  isMuted: boolean;
  mixer: MixerParams;
  onToggleOpen: () => void;
  onToggleMute: () => void;
  onUpdateMixer: (partial: Partial<MixerParams>) => void;
  onResetDefaults: () => void;
}

const TUNING_OPTIONS: { id: BaseTuning; label: string; hint: string }[] = [
  { id: 'standard', label: '440 Hz', hint: 'Standard concert pitch' },
  { id: '432hz', label: '432 Hz', hint: 'Warm relaxed tuning' },
  { id: '528hz', label: '528 Hz', hint: 'Solfeggio C5=528 Hz' },
];

export function MixerDrawer({
  isOpen,
  isMuted,
  mixer,
  onToggleOpen,
  onToggleMute,
  onUpdateMixer,
  onResetDefaults,
}: MixerDrawerProps) {
  const effectiveMuted = isMuted || mixer.masterVolume === 0;

  return (
    <section
      aria-label="Audio Mixer"
      className="w-full rounded-2xl border border-white/[0.08] bg-[#141923] overflow-hidden"
    >
      {/* Collapsible Header Bar */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          className="flex flex-1 items-center gap-2.5 text-left cursor-pointer group"
        >
          <Sliders className="h-4 w-4 text-slate-400 group-hover:text-slate-200 transition" />
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-300 group-hover:text-white transition">
            Mixer &amp; Tuning
          </span>
          <span className="hidden sm:inline-block text-xs text-slate-500">
            · Master {Math.round(mixer.masterVolume * 100)}% ·{' '}
            {TUNING_OPTIONS.find((t) => t.id === mixer.baseTuning)?.label}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={effectiveMuted ? 'Unmute audio' : 'Mute audio'}
            title="Toggle mute (M)"
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
              effectiveMuted
                ? 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                : 'border-white/[0.08] bg-[#0B0E14]/60 text-slate-300 hover:border-white/20'
            }`}
          >
            {effectiveMuted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>{effectiveMuted ? 'Muted' : `${Math.round(mixer.masterVolume * 100)}%`}</span>
          </button>

          <button
            type="button"
            onClick={onToggleOpen}
            aria-label={isOpen ? 'Collapse mixer drawer' : 'Expand mixer drawer'}
            className="rounded-lg border border-white/[0.08] bg-[#0B0E14]/60 p-1.5 text-slate-400 hover:border-white/20 hover:text-white transition cursor-pointer"
          >
            {isOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Expandable Controls */}
      {isOpen && (
        <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5 sm:py-5 space-y-5 bg-[#0F141C]/70">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Master Volume</span>
                <span className="font-mono text-slate-400">
                  {Math.round(mixer.masterVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={mixer.masterVolume}
                onChange={(e) =>
                  onUpdateMixer({ masterVolume: Number(e.target.value) })
                }
                aria-label="Master Volume"
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Entrainment / Pad</span>
                <span className="font-mono text-slate-400">
                  {Math.round(mixer.entrainmentLevel * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={mixer.entrainmentLevel}
                onChange={(e) =>
                  onUpdateMixer({ entrainmentLevel: Number(e.target.value) })
                }
                aria-label="Entrainment Level"
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-200">Noise / Rain Bed</span>
                <span className="font-mono text-slate-400">
                  {Math.round(mixer.noiseLevel * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={mixer.noiseLevel}
                onChange={(e) =>
                  onUpdateMixer({ noiseLevel: Number(e.target.value) })
                }
                aria-label="Noise Bed Level"
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.07]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-400">
                Base Tuning:
              </span>
              {TUNING_OPTIONS.map((opt) => {
                const active = mixer.baseTuning === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.hint}
                    onClick={() => onUpdateMixer({ baseTuning: opt.id })}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border-indigo-400/50 bg-indigo-400/15 text-indigo-200'
                        : 'border-white/[0.07] bg-[#141923] text-slate-300 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#141923] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-white/20 hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

import { Headphones } from 'lucide-react';
import type { DeliveryMode, PresetCategory, PresetId } from '../audio/types';
import {
  getPresetFrequencyLabel,
  getPresetsByCategory,
} from '../presets/presets';

interface PresetGridProps {
  category: PresetCategory;
  selectedPresetId: PresetId;
  deliveryMode: DeliveryMode;
  isPlaying: boolean;
  onSelectPreset: (id: PresetId) => void;
}

export function PresetGrid({
  category,
  selectedPresetId,
  deliveryMode,
  isPlaying,
  onSelectPreset,
}: PresetGridProps) {
  const presets = getPresetsByCategory(category);
  const isRest = category === 'rest';

  return (
    <section aria-label={`${category} presets`} className="w-full">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
          {isRest ? 'Rest & Recovery Modes' : 'Cognitive Focus Modes'}
        </h2>
        <span className="text-xs text-slate-500">
          {isPlaying ? 'Click any mode to crossfade (1.5s)' : 'Select a soundscape'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {presets.map((preset) => {
          const active = preset.id === selectedPresetId;
          const showHeadphonesBadge =
            preset.headphonesRequiredWhenBinaural && deliveryMode === 'binaural';

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              aria-pressed={active}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
                active
                  ? isRest
                    ? 'border-teal-400/55 bg-teal-500/[0.08] shadow-[0_0_24px_rgba(45,212,191,0.08)]'
                    : 'border-amber-400/55 bg-amber-500/[0.08] shadow-[0_0_24px_rgba(251,191,36,0.08)]'
                  : 'border-white/[0.08] bg-[#141923] hover:border-white/20 hover:bg-[#181E2A]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ${
                      active
                        ? isRest
                          ? 'bg-teal-400/15 text-teal-300'
                          : 'bg-amber-400/15 text-amber-300'
                        : 'bg-white/[0.05] text-slate-400'
                    }`}
                  >
                    {getPresetFrequencyLabel(preset, deliveryMode)}
                  </span>

                  {showHeadphonesBadge && (
                    <span
                      title="Best with stereo headphones (binaural beats)"
                      className="inline-flex items-center gap-1 rounded-md border border-indigo-400/25 bg-indigo-400/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300"
                    >
                      <Headphones className="h-3 w-3" />
                      <span>Phones</span>
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-base font-semibold tracking-tight text-white">
                  {preset.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {preset.mechanismSubtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

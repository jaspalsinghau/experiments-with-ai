import type { DeliveryMode, PresetCategory, PresetId } from '../audio/types';

export interface PresetConfig {
  id: PresetId;
  category: PresetCategory;
  title: string;
  mechanismSubtitle: string;
  frequencyLabel: string;
  isochronicLabel?: string;
  supportsIsochronic: boolean;
  headphonesRequiredWhenBinaural: boolean;
  defaultEndChime: boolean;
}

export const PRESETS: PresetConfig[] = [
  {
    id: 'deep-focus',
    category: 'focus',
    title: 'Deep Focus & Coding',
    mechanismSubtitle: '16 Hz Beta amplitude modulation + warm fifth drone & pink noise',
    frequencyLabel: '16 Hz Beta AM',
    supportsIsochronic: false,
    headphonesRequiredWhenBinaural: false,
    defaultEndChime: true,
  },
  {
    id: 'active-study',
    category: 'focus',
    title: 'Active Study & Memory',
    mechanismSubtitle: '40 Hz Gamma neural entrainment + low-pass brown noise masking',
    frequencyLabel: '40 Hz Gamma Binaural',
    isochronicLabel: '40 Hz Gamma Isochronic',
    supportsIsochronic: true,
    headphonesRequiredWhenBinaural: true,
    defaultEndChime: true,
  },
  {
    id: 'adhd-flow',
    category: 'focus',
    title: 'Restless Flow',
    mechanismSubtitle: 'Dynamic swept noise bed + 70 BPM soft sub-pulse momentum',
    frequencyLabel: '70 BPM Pulse + Swept Noise',
    supportsIsochronic: false,
    headphonesRequiredWhenBinaural: false,
    defaultEndChime: true,
  },
  {
    id: 'heart-destress',
    category: 'rest',
    title: 'Heart De-Stress',
    mechanismSubtitle: '0.1 Hz HRV resonance pacer (4s inhale / 6s exhale) + ocean swell',
    frequencyLabel: '0.1 Hz Resonance (4s / 6s)',
    supportsIsochronic: false,
    headphonesRequiredWhenBinaural: false,
    defaultEndChime: false,
  },
  {
    id: 'calm-meditation',
    category: 'rest',
    title: 'Calm Meditation',
    mechanismSubtitle: 'Timer-linked Alpha 10 Hz → Theta 6 Hz glide + warm drone',
    frequencyLabel: '10 Hz → 6 Hz Glide',
    isochronicLabel: '10 Hz → 6 Hz Isochronic',
    supportsIsochronic: true,
    headphonesRequiredWhenBinaural: true,
    defaultEndChime: false,
  },
  {
    id: 'brain-rest',
    category: 'rest',
    title: 'Deep Brain Rest / NSDR',
    mechanismSubtitle: '2.5 Hz Delta entrainment + non-repeating procedural rain bed',
    frequencyLabel: '2.5 Hz Delta + Rain',
    isochronicLabel: '2.5 Hz Delta Isochronic + Rain',
    supportsIsochronic: true,
    headphonesRequiredWhenBinaural: true,
    defaultEndChime: false,
  },
];

export const PRESET_MAP: Record<PresetId, PresetConfig> = Object.fromEntries(
  PRESETS.map((preset) => [preset.id, preset])
) as Record<PresetId, PresetConfig>;

export function getPresetById(id: PresetId): PresetConfig {
  return PRESET_MAP[id];
}

export function getPresetsByCategory(category: PresetCategory): PresetConfig[] {
  return PRESETS.filter((preset) => preset.category === category);
}

export function getPresetFrequencyLabel(
  preset: PresetConfig,
  deliveryMode: DeliveryMode
): string {
  if (preset.supportsIsochronic && deliveryMode === 'isochronic' && preset.isochronicLabel) {
    return preset.isochronicLabel;
  }
  return preset.frequencyLabel;
}

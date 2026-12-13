# SoundState MVP — Technical Specification

## 1. Product Goal & Repository Context
A distraction-free, **100% client-side** web application that procedurally synthesizes scientifically grounded audio loops for cognitive focus and autonomic relaxation, tightly coupled to a drift-free session timer with smooth fade transitions.

### Hosting & Monorepo Context (`experiments-with-ai`)
- **Repository:** Lives as a self-contained sub-app at `experiments-with-ai/soundstate/`.
- **Deployment Target:** **GitHub Pages** (static files only, no server, no backend API, HTTPS enabled).
- **Shared Repo Safety:** `experiments-with-ai` is shared across Claude Code and Google Antigravity and hosts multiple independent client-side web apps.
  - Keep all app source files strictly inside `soundstate/`.
  - Never alter sibling project directories.
  - Before modifying any root file (landing `index.html`, root `CLAUDE.md`, `.github/workflows/*`), inspect existing conventions and request user approval.
- **Origin Isolation:** Because all apps on `https://<username>.github.io/experiments-with-ai/*` share one browser origin, namespace all `localStorage` keys with `soundstate_v1_` (e.g., `soundstate_v1_state`).

### MVP Non-Goals
- No backend, server, user accounts, database, or cloud sync.
- No external `.mp3`/`.wav` audio assets (100% procedural Web Audio API synthesis for zero-seam infinite loops and tiny bundle size).
- No iOS Safari lock-screen audio hacks (use standard Web Audio API + optional Screen Wake Lock; native lock-screen playback is deferred to the future Capacitor/native mobile phase).

---

## 2. Tech Stack & Directory Structure
- **Stack:** Vite, React 19, TypeScript (strict mode), Tailwind CSS v4, Zustand, Lucide Icons, Vitest.
- **Audio:** Native Web Audio API (`AudioContext`, `AudioWorkletNode`, `OscillatorNode`, `GainNode`, `BiquadFilterNode`, `StereoPannerNode`, `ChannelMergerNode`, `DynamicsCompressorNode`).
- **GitHub Pages Vite Config (`vite.config.ts`):**
  - MUST set `base: './'` so all bundled JS/CSS assets resolve relatively under `/experiments-with-ai/soundstate/`.
  - Do NOT use `BrowserRouter`; keep navigation state-driven so browser refreshes never hit GitHub Pages 404s.

```text
soundstate/
├── CLAUDE.md
├── ANTIGRAVITY_PROMPT.md
├── README.md
├── docs/
│   └── SPEC.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                # base: './' for GitHub Pages subpath safety
└── src/
    ├── audio/
    │   ├── types.ts              # IAudioEngine interface, PresetConfig, MixerState
    │   ├── worklets/
    │   │   ├── noiseMath.ts      # Pure testable Pink/Brown sample steppers (Vitest)
    │   │   └── noiseWorklet.ts   # Blob-URL AudioWorklet loader (zero-404 on GH Pages)
    │   ├── WebAudioEngine.ts     # Implements IAudioEngine, master limiter & lifecycle
    │   ├── nodes/
    │   │   ├── BinauralSynth.ts  # Dual-channel stereo sine generator (L/R merger)
    │   │   ├── AmDroneSynth.ts   # Harmonic drone + sinusoidal AM modulator
    │   │   ├── BreathingPadSynth.ts # 0.1 Hz asymmetric (4s in / 6s out) swell pad
    │   │   ├── SubPulseSynth.ts  # 70 BPM soft muted pulse lookahead scheduler
    │   │   ├── RainBedSynth.ts   # Procedural biophilic rain/wind filter bank
    │   │   └── ChimeSynth.ts     # Soft end-of-session resonant bell
    │   └── math.ts               # Pure functions: ramp curves, dB-to-gain, tuning math
    ├── presets/
    │   └── presets.ts            # The 6 science-backed presets + metadata
    ├── timer/
    │   └── SessionTimer.ts       # Drift-free performance.now() timer + fade scheduler
    ├── store/
    │   └── useAppStore.ts        # Zustand store persisted to localStorage (`soundstate_v1_state`)
    ├── components/
    │   ├── TopBar.tsx            # Title, Focus/Rest switch, Headphones/Speaker toggle, Wake Lock
    │   ├── PresetGrid.tsx        # Preset cards with mechanism & headphone badges
    │   ├── PlayerStage.tsx       # Central play/pause, timer ring, 0.1 Hz breath orb
    │   ├── TimerSelector.tsx     # 15m / 25m / 45m / 60m / Infinite + fade/chime controls
    │   └── MixerDrawer.tsx       # Master vol, entrainment/noise mix, Solfeggio tuning
    └── App.tsx
```

---

## 3. Core Architecture Contract (`src/audio/types.ts`)
Decouple UI and timer logic from Web Audio internals so the engine can later be swapped for a native iOS/Android audio plugin (e.g., Capacitor + Swift `AVAudioEngine` / Kotlin `Oboe`) without rewriting product logic.

```ts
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

export interface MixerParams {
  masterVolume: number;       // 0.0 to 1.0 (default 0.7)
  entrainmentLevel: number;   // 0.0 to 1.0 (relative level of beats/AM)
  noiseLevel: number;         // 0.0 to 1.0 (relative level of pink/brown/rain bed)
  deliveryMode: DeliveryMode; // Used by modes supporting speaker fallback
  baseTuning: BaseTuning;     // Scales harmonic pad/drone root frequencies only
}

export interface BreathPhase {
  phase: 'inhale' | 'exhale';
  progress: number;           // 0.0 to 1.0 within current phase
  cycleProgress: number;      // 0.0 to 1.0 across full 10s cycle
}

export interface IAudioEngine {
  init(): Promise<void>;      // Must be invoked inside a user pointer/click gesture
  startPreset(
    presetId: PresetId,
    mixer: MixerParams,
    sessionDurationSec: number | null
  ): Promise<void>;
  updateMixer(partial: Partial<MixerParams>): void;
  scheduleFadeOut(fadeDurationSec: number): void;
  cancelFadeOut(): void;
  playEndChime(baseTuning: BaseTuning): void;
  stop(immediate?: boolean): Promise<void>;
  getBreathPhase(): BreathPhase | null; // Syncs 0.1 Hz UI breathing orb
}
```

---

## 4. Non-Negotiable Web Audio Safety & DSP Rules
1. **Master Safety Bus:** Route ALL synths through:
   `MixBus (GainNode) -> DynamicsCompressorNode (threshold: -3, knee: 6, ratio: 12, attack: 0.003, release: 0.15) -> MasterGain (GainNode) -> audioContext.destination`.
2. **Zero Clicks / Pops:**
   - Never assign `param.value = x` while playing. Always use `param.setTargetAtTime(target, now, 0.03)` for interactive sliders and `linearRampToValueAtTime` / `exponentialRampToValueAtTime` for start/stop fades.
   - Never pass `0` to `exponentialRampToValueAtTime` (throws `RangeError`). Ramp to `0.0001`, then disconnect/stop nodes after `fadeTime + 0.05s`.
3. **Autoplay Compliance:** Instantiate or call `audioContext.resume()` strictly inside a user pointer/click handler. Handle `audioContext.state === 'suspended'` gracefully.
4. **Clean Teardown & Crossfades:** Track all active `AudioNode`s and scheduler timers per session; disconnect and call `.stop()` cleanly on stop or preset switch (crossfade 1.5s out / 1.5s in when switching presets live).
5. **Subpath-Safe `AudioWorklet` Procedural Noise (`noiseWorklet.ts`):**
   - Load the `AudioWorkletProcessor` via an inline JS string converted to a `Blob` (`new Blob([processorSource], { type: 'application/javascript' })`) and `URL.createObjectURL(blob)` -> `audioContext.audioWorklet.addModule(blobUrl)`. Revoke the Blob URL once loaded. This eliminates subpath 404 and MIME issues on GitHub Pages.
   - Expose two stereo channels or a `noiseType` parameter (`0 = pink`, `1 = brown`, `2 = 50/50 pink+brown blend`) generated independently per stereo channel (uncorrelated L/R noise gives natural width without harsh mono phasing).
   - **Pink Noise (Paul Kellet's 7-stage filter):**
     ```ts
     const white = Math.random() * 2 - 1;
     b0 = 0.99886 * b0 + white * 0.0555179;
     b1 = 0.99332 * b1 + white * 0.0750759;
     b2 = 0.96900 * b2 + white * 0.1538520;
     b3 = 0.86650 * b3 + white * 0.3104856;
     b4 = 0.55000 * b4 + white * 0.5329522;
     b5 = -0.7616 * b5 - white * 0.0168980;
     const pink = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05));
     b6 = white * 0.115926;
     ```
   - **Brown Noise (Leaky integrator to prevent DC drift):**
     ```ts
     const white = Math.random() * 2 - 1;
     lastOut = (lastOut + 0.02 * white) / 1.02;
     const brown = Math.max(-1, Math.min(1, lastOut * 2.5));
     ```
   - Always place a `BiquadFilterNode` (`highpass`, `25 Hz`) after the noise worklet to eliminate sub-audible DC offset.

---

## 5. Exact Signal Graphs for the 6 Presets

### Category: FOCUS

#### 1. `deep-focus` — Deep Focus & Coding (16 Hz Beta AM)
- **Mechanism:** Beta-range amplitude modulation (16 Hz) + spectral masking.
- **Headphones required:** No (works on both speakers and headphones).
- **Signal Graph:**
  - Harmonic warm drone: two sine oscillators tuned to a fifth (`180 Hz` + `270 Hz`, slight detune `+0.4 Hz` for organic warmth) -> `BiquadFilterNode` (`lowpass`, `650 Hz`).
  - **16 Hz Amplitude Modulation:** Route drone + subtle Pink Noise floor (`lowpass` at `1800 Hz`) into an `amGain` node. Modulate `amGain.gain` using a `16 Hz` sine `OscillatorNode` scaled via a `modDepthGain` (`0.15`) around a base offset of `0.85` (produces gentle ~30% peak-to-trough modulation depth so it entrains without sounding harsh).
- **Default End Chime:** On.

#### 2. `active-study` — Active Study & Memory (40 Hz Gamma)
- **Mechanism:** 40 Hz gamma entrainment + low-unease brown noise masking.
- **Headphones required:** Yes in `binaural` mode (switches to speaker-safe `isochronic` if toggled).
- **Signal Graph:**
  - **Binaural Mode:** Left sine oscillator at `200 Hz` -> `ChannelMergerNode(2)` input `0`; Right sine oscillator at `240 Hz` -> input `1`. Keep carrier tones subtle: `-20 dB` (`gain ~0.10`) relative to the noise bed.
  - **Isochronic Fallback:** Single `220 Hz` sine oscillator modulated by a `40 Hz` sine LFO (depth `0.4`).
  - **Masking Bed:** Brown noise from `AudioWorklet` -> `BiquadFilterNode` (`lowpass`, `800 Hz`).
- **Default End Chime:** On.

#### 3. `adhd-flow` — Restless Flow / ADHD Stimulation (Filtered Noise + 70 BPM Pulse)
- **Mechanism:** Optimal arousal via dynamic filtered noise + predictable 70 BPM momentum pulse.
- **Headphones required:** No.
- **Signal Graph:**
  - **Noise Bed:** Brown/Pink 50/50 blend -> `BiquadFilterNode` (`lowpass`, center `600 Hz`, `Q: 0.7`) modulated by a very slow `0.03 Hz` LFO (`+/- 200 Hz` cutoff sweep) to prevent ear fatigue.
  - **70 BPM Muted Pulse:** Lookahead Web Audio scheduler (`interval = 60 / 70 = 0.8571s`, 100ms lookahead) triggering a soft muted sub-kick (`OscillatorNode` sine pitching `95 Hz -> 48 Hz` over `0.09s`, gain envelope `0.001 -> 0.25 -> 0.0001` over `0.22s`, routed through `lowpass` at `180 Hz`). Warm, meditative momentum—never jarring.
- **Default End Chime:** On.

---

### Category: REST

#### 4. `heart-destress` — Heart De-Stress / HRV Pacer (0.1 Hz Resonance)
- **Mechanism:** 0.1 Hz cardiorespiratory resonance breathing (6 breaths/min: 4s inhale / 6s exhale).
- **Headphones required:** No.
- **Signal Graph:**
  - **Warm Pad:** 3 triangle/sine oscillators in a Csus2 / open-fifth voicing (`130.81 Hz`, `196.00 Hz`, `293.66 Hz`, gently detuned `+/- 0.5 Hz`) -> `BiquadFilterNode` (`lowpass`, `Q: 0.8`) -> `breathGain`.
  - **Asymmetric 10-Second Breathing Cycle (0.1 Hz):**
    - Driven by `audioContext.currentTime` from an anchored `cycleOriginTime` using a scheduled repeating 10.0s lookahead loop (so audio and UI orb remain drift-free over 60+ minutes):
    - **Inhale (0.0s -> 4.0s):** Smooth cosine-eased rise (`setValueCurveAtTime` or segmented ramps); `breathGain` `0.25 -> 0.85`, filter cutoff `220 Hz -> 950 Hz`.
    - **Exhale (4.0s -> 10.0s):** Smooth cosine-eased fall; `breathGain` `0.85 -> 0.25`, filter cutoff `950 Hz -> 220 Hz`.
  - **Subtle Ocean Layer:** Pink noise shaped by the same 4s/6s breath envelope (`lowpass` `200 Hz -> 600 Hz`, low mix).
  - Expose `getBreathPhase()` computed directly from `(audioContext.currentTime - cycleOriginTime) % 10` for the UI breathing orb.
- **Default End Chime:** Off.

#### 5. `calm-meditation` — Calm Meditation (Alpha 10 Hz -> Theta 6 Hz Glide)
- **Mechanism:** Timer-linked Alpha-to-Theta entrainment ramp for calm absorption.
- **Headphones required:** Yes in `binaural` mode (supports `isochronic` toggle).
- **Signal Graph:**
  - Carrier base `174 Hz` (Left: `174 Hz`, Right: `174 Hz + beatFreq`).
  - **Timer-Linked Frequency Ramp:**
    - Starts at `beatFreq = 10 Hz` (Alpha).
    - Linearly ramps (`linearRampToValueAtTime`) down to `6 Hz` (Theta) over `rampSec = sessionDurationSec ? Math.min(300, sessionDurationSec * 0.25) : 300`.
  - Soft warm drone bed (`87 Hz` + `174 Hz` sine, `lowpass` `400 Hz`) + gentle pink noise floor.
- **Default End Chime:** Off (pure fade to silence).

#### 6. `brain-rest` — Deep Brain Rest / NSDR (2.5 Hz Delta + Procedural Rain)
- **Mechanism:** 2.5 Hz delta entrainment + non-repeating biophilic rain soundscape.
- **Headphones required:** Yes in `binaural` mode (supports `isochronic` toggle).
- **Signal Graph:**
  - **Delta Binaural:** Left `150 Hz` / Right `152.5 Hz` sine oscillators at low level (`-22 dB`).
  - **Non-Repeating Procedural Rain Bed:** Split Pink Noise into two parallel filter paths with uncorrelated prime-ratio LFOs so the human ear never detects a loop:
    - Path A (distant rain body): `bandpass` at `900 Hz` (`Q: 0.5`), gain modulated by `0.071 Hz` LFO (`+/- 10%`).
    - Path B (soft rain shimmer): `bandpass` at `3200 Hz` (`Q: 0.7`), pan modulated gently by `0.043 Hz` LFO (`-0.25` to `+0.25`).
- **Default End Chime:** Off.

---

## 6. Optional Harmonic Tuning Scaling
When `baseTuning` changes in the Mixer Drawer:
- `standard`: scale multiplier `1.0` (`A4 = 440 Hz`).
- `432hz`: scale multiplier `432 / 440` (`0.981818...`) applied to harmonic pad/drone root frequencies.
- `528hz`: scale multiplier `528 / 523.25113` (`1.009075...`, aligns `C5` to `528 Hz`) applied to harmonic pad/drone root frequencies.
- **Critical Rule:** Never scale the entrainment beat frequency difference (`16 Hz`, `40 Hz`, `10 -> 6 Hz`, `2.5 Hz`, `0.1 Hz`). Only scale harmonic carriers/drones and the end chime.

---

## 7. Timer, Fade-Out & Wake Lock Rules
- **Presets:** `15m`, `25m`, `45m`, `60m`, `∞` (Infinite).
- **Drift-Free Timing:** Store `endTimeMs = performance.now() + remainingMs`. Tick UI every `200ms` computing `remainingMs = Math.max(0, endTimeMs - performance.now())`. Support Pause/Resume accurately by saving `remainingMs`.
- **Fade-In:** 3.0s smooth fade-in on session start.
- **End-of-Session Fade-Out:** Configurable (`10s`, `20s`, `30s`; default `15s`). Trigger `audioEngine.scheduleFadeOut(fadeSec)` once when `remainingMs <= fadeSec * 1000` so audio reaches silence precisely at `00:00`. If user pauses or adds time during fade-out, call `cancelFadeOut()`.
- **End Chime (`ChimeSynth`):** If enabled, play 0.5s after `00:00`: fundamental `440 Hz` (scaled by `baseTuning`) + `880 Hz` at 25% gain, 0.015s soft attack, 3.5s exponential decay to `0.0001`.
- **Screen Wake Lock:** Optional toggle ("Keep screen awake") wrapping `navigator.wakeLock?.request('screen')` with graceful feature detection and automatic re-acquisition on `visibilitychange` while playing.

---

## 8. UI/UX Design Requirements
- **Visual Direction:** Calm, tactile dark-first interface (`#0B0E14` background, `#141923` cards, subtle translucent borders). Zero marketing fluff, zero distracting animations during Focus modes.
- **Color Accents:** Focus modes use warm amber/indigo accents; Rest modes use muted teal/sage accents.
- **Layout:**
  1. **Top Bar:** App title (`SoundState`), subtle "← All Experiments" back link (optional/configurable to `../`), Category segmented switch (`Focus` | `Rest`), Delivery toggle (`Headphones / Binaural` vs `Speakers / Isochronic`), Wake Lock toggle.
  2. **Center Stage:** Circular timer ring + Play/Pause button + live active frequency label (e.g., `16 Hz Beta AM` or `10 Hz → 6 Hz Glide`). When `heart-destress` is playing, smoothly morph the central ring into a glowing breathing orb synced via `requestAnimationFrame` to `audioEngine.getBreathPhase()`, displaying subtle `"Inhale"` (4s) / `"Exhale"` (6s) cues.
  3. **Timer Strip:** `15m | 25m | 45m | 60m | ∞` pills + compact Fade-Out (`10s / 15s / 20s / 30s`) & End-Chime toggles.
  4. **Preset Grid:** 3 cards per category showing title, 1-line scientific mechanism subtitle, and a small headphones badge when binaural mode is active.
  5. **Collapsible Mixer Drawer:** Master Volume, Entrainment Level, Noise Bed Level, Base Tuning (`440 Hz` / `432 Hz` / `528 Hz`), and Reset Defaults button.
- **Keyboard Shortcuts:** `Space` (Play/Pause, ignored when focused on buttons/inputs), `M` (Mute toggle).

---

## 9. GitHub Pages Deployment Checklist
- `vite.config.ts` uses `base: './'`.
- `npm run build` generates self-contained static assets with relative `./assets/...` paths.
- Zero external runtime network calls required (use system font stack or bundled icons so it works offline/instantly).
- Verify locally with `npm run build && npx vite preview` and test loading from a nested path before pushing.

---

## 10. Verification & Acceptance Criteria
Before completing any phase, run `npm run typecheck && npm run test && npm run build`.
- **Unit Tests (Vitest):**
  1. `math.ts`: Verify dB-to-gain conversion, Alpha-to-Theta ramp duration capping (`min(300, duration * 0.25)`), `0.1 Hz` breath phase calculation (`0–4s inhale`, `4–10s exhale`), and `432hz`/`528hz` tuning multipliers preserve exact beat frequency deltas.
  2. `noiseMath.ts`: Run 100,000 samples of pink and brown noise generation and assert all outputs stay finite and strictly within `[-1, 1]` with no `NaN` or DC runaway.
  3. `SessionTimer.ts`: Verify fade-out callback fires exactly once at `remaining <= fadeDuration`, handles pause/resume without drift, and completes cleanly at `0` using fake timers.
- **Manual Audio QA Checklist:**
  - Zero clicks/pops when starting, pausing, switching presets mid-session, or dragging mixer sliders rapidly.
  - Binaural presets clearly separate L/R frequencies on headphones; switching to Isochronic produces rhythmic pulsing on laptop speakers.
  - Heart De-Stress breathing orb stays visually synchronized with the 4s inhale / 6s exhale audio swell after 5+ minutes.
  - Opening `soundstate` in a browser with another project's `localStorage` data present leaves all non-`soundstate_v1_` keys untouched.

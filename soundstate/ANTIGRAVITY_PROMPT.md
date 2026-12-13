# Ready-to-Paste Prompts for Google Antigravity & Claude Code

Use these phase-by-phase prompts after placing the `soundstate/` folder inside your `experiments-with-ai` repository.

---

## Prompt 1: Phase 0 (Repo Inspection) + Phase 1 (Audio Engine Core)
*(Run in Plan Mode first — `/plan` in Antigravity or `Shift+Tab` in Claude Code)*

```text
Read @soundstate/CLAUDE.md and @soundstate/docs/SPEC.md.

Before creating any files:
1. Inspect the root of `experiments-with-ai` (existing project folders, root `index.html`, root `CLAUDE.md`, `.github/workflows/`, and how other projects are built and published to GitHub Pages).
2. Propose an implementation plan for Phase 1 that fits cleanly into this repo's GitHub Pages setup without touching sibling projects.
3. Ask for my approval on the repo integration approach before writing files.

Phase 1 scope:
- Scaffold the Vite + React 19 + TypeScript + Tailwind CSS + Zustand + Vitest app inside `soundstate/` with `base: './'`.
- Implement `IAudioEngine`, `WebAudioEngine` with master safety limiter bus, and the Blob-URL `AudioWorklet` pink/brown noise generator (plus 25 Hz DC-blocking high-pass filter).
- Create a minimal test UI page to verify Pink Noise, Brown Noise, smooth start/stop fading, and master volume slider with zero clicks/pops.
- Run `npm run typecheck && npm run test && npm run build` when done.
```

---

## Prompt 2: Phase 2 (All 6 Presets + Drift-Free Timer + Unit Tests)

```text
Proceed to Phase 2 of @soundstate/docs/SPEC.md inside `soundstate/`.

Scope:
- Implement all 6 procedural preset signal graphs (`deep-focus`, `active-study`, `adhd-flow`, `heart-destress`, `calm-meditation`, `brain-rest`) including binaural/isochronic delivery switching and `432hz`/`528hz` base tuning scaling (preserving exact entrainment beat deltas).
- Implement `SessionTimer.ts` using drift-free `performance.now()` timing, 3s fade-in, configurable 10s/20s/30s exponential fade-out ending precisely at 00:00, and `ChimeSynth`.
- Expose `getBreathPhase()` synced to `audioContext.currentTime` for the 4s inhale / 6s exhale 0.1 Hz resonance cycle.
- Write and pass all Vitest unit tests defined in Section 10 of `soundstate/docs/SPEC.md` (`math.ts`, 100k-sample noise stability test, `SessionTimer.ts`).
- Run `npm run typecheck && npm run test && npm run build`.
```

---

## Prompt 3: Phase 3 (Distraction-Free UI + Breathing Orb + GitHub Pages Hookup)

```text
Proceed to Phase 3 of @soundstate/docs/SPEC.md inside `soundstate/`.

Scope:
- Build the complete dark-first UI: top bar (Focus/Rest switcher, Headphones/Speaker mode toggle, Screen Wake Lock toggle), central timer ring + Play/Pause stage, 0.1 Hz `requestAnimationFrame` glowing breathing orb for `heart-destress`, timer pills (`15m | 25m | 45m | 60m | ∞`), 3 preset cards per category with mechanism subtitle & headphone badges, collapsible Mixer Drawer, and `Space`/`M` keyboard shortcuts.
- Persist preferences to `localStorage` strictly under the `soundstate_v1_` prefix.
- Verify `npm run typecheck && npm run test && npm run build` and confirm the built `dist/` works cleanly when served from a subpath (`vite preview`).
- Finally, propose (and ask my approval before applying) the minimal update to link SoundState from the `experiments-with-ai` GitHub Pages landing page and workflow, plus git commit/push commands.
```

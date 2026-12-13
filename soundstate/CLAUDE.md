# SoundState Sub-App — Agent Rules

> **Scope:** These rules apply to the `soundstate/` sub-app inside the shared `experiments-with-ai` repository. Always respect any root-level `CLAUDE.md` conventions in `experiments-with-ai`.

## Project Overview
- **What:** 100% client-side procedural focus & relaxation sound web app (Vite + React 19 + TypeScript + Tailwind CSS + Native Web Audio API).
- **Hosting:** Static GitHub Pages inside the multi-project `experiments-with-ai` repo (no backend, no server, no external audio files).
- **Full Spec:** Read `soundstate/docs/SPEC.md` before writing code.

## Shared-Repo & GitHub Pages Safety Rules
1. **Inspect Before Creating:** Before scaffolding, inspect the root of `experiments-with-ai` (existing project folders, root `index.html`, root `CLAUDE.md`, `package.json`, and `.github/workflows/`) and match the repo's GitHub Pages publishing pattern.
2. **Isolate Changes:** Keep all application source code strictly inside `soundstate/`. Never modify, rename, or delete sibling project directories.
3. **Approval Gate:** Ask the user for explicit approval before modifying root-level files (`index.html`, root `CLAUDE.md`, `.github/workflows/*`), creating branches, committing, or pushing to GitHub.
4. **Subpath & Static Compatibility:**
   - Always configure Vite with `base: './'` so assets resolve cleanly under `/experiments-with-ai/soundstate/`.
   - Never use `BrowserRouter` (breaks on GitHub Pages refresh). Use React state or hash routing if needed.
   - Load `AudioWorkletProcessor` via an inline `Blob` URL (`URL.createObjectURL`) so worklet loading never fails with subpath 404s on GitHub Pages.
5. **Origin-Safe `localStorage`:** GitHub Pages shares one origin across all projects in `experiments-with-ai`. Prefix every `localStorage` key with `soundstate_v1_`.

## Strict Audio & Architecture Rules
1. **Engine Boundary:** Keep all Web Audio code inside `src/audio/` behind the `IAudioEngine` interface so it can later be replaced by a native iOS/Android plugin. UI components must never import or touch `AudioContext` directly.
2. **Zero Clicks / Pops:** Never assign `AudioParam.value` abruptly during playback. Always smooth interactive parameters with `setTargetAtTime(target, now, 0.03)` and fades with `linearRampToValueAtTime` / `exponentialRampToValueAtTime`. Never ramp exponentially to `0` (ramp to `0.0001`).
3. **Master Safety Limiter:** Route all synths through a master `DynamicsCompressorNode` limiter before `audioContext.destination`.
4. **Zero External Audio Libraries or Assets:** Do not install Tone.js, Howler.js, or add `.mp3`/`.wav` files. Use native Web Audio API + `AudioWorklet` exclusively.

## Verification Commands (Run inside `soundstate/`)
- `npm run dev` — local dev server
- `npm run typecheck` — `tsc --noEmit` (must pass)
- `npm run test` — Vitest unit suite (must pass)
- `npm run build` — production static build (verify relative paths in `dist/index.html`)

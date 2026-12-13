# SoundState (MVP) — Starter Blueprint for `experiments-with-ai`

A 100% client-side, zero-server procedural audio web app for focus, study, meditation, and autonomic relaxation, built to live as a self-contained sub-app and page inside the **`experiments-with-ai`** GitHub Pages repository.

## Folder Contents

```text
soundstate/
├── README.md                  # You are here
├── CLAUDE.md                  # Scoped agent rules (safe for shared monorepo)
├── ANTIGRAVITY_PROMPT.md      # Copy-paste prompts for Antigravity / Claude Code
├── .gitignore                 # Local ignores for this sub-app
└── docs/
    └── SPEC.md                # Full DSP recipes, architecture, & GitHub Pages spec
```

## How to Use This Starter Pack

1. **Drop into your existing repo:**
   Extract `soundstate-mvp.zip` into the root of your local `experiments-with-ai` repository so it sits at:
   `experiments-with-ai/soundstate/`
   *(None of the files inside this zip overwrite your existing root `README.md`, `CLAUDE.md`, `index.html`, or sibling projects.)*

2. **Open `experiments-with-ai` in Google Antigravity or Claude Code.**

3. **Start with Phase 0 (Repo Discovery & Plan):**
   Open `soundstate/ANTIGRAVITY_PROMPT.md` and paste the **Phase 0 + Phase 1** prompt into Antigravity (Plan Mode) or Claude Code (`Shift+Tab` Plan Mode).
   - The agent will first inspect your existing `experiments-with-ai` layout and GitHub Pages workflow so `soundstate/` matches your repo's exact conventions.
   - It is explicitly instructed to **ask for your approval** before editing root files (like a shared landing page `index.html`, root `CLAUDE.md`, or `.github/workflows/`) or pushing to GitHub.

4. **Build in 3 Vertical Slices:**
   - **Phase 1:** Scaffold + `IAudioEngine` + procedural `AudioWorklet` noise + master limiter + Play/Stop test harness.
   - **Phase 2:** All 6 science-backed presets + drift-free timer with 10–30s fade-out + Vitest tests.
   - **Phase 3:** Full distraction-free dark UI + 0.1 Hz synchronized breathing orb + mixer drawer + GitHub Pages verification & landing-page link.

## Key GitHub Pages Safeguards Built Into the Spec
- **100% client-side & static:** Zero backend, zero external MP3/WAV files (all sound synthesized in real time via Web Audio API).
- **Subpath-safe assets:** Configured with relative paths (`base: './'`) and Blob-URL `AudioWorklet` loading so audio never 404s under `https://<user>.github.io/experiments-with-ai/soundstate/`.
- **Origin-safe storage:** All `localStorage` keys are strictly prefixed with `soundstate_v1_` so they never collide with sibling apps hosted on the same GitHub Pages domain.

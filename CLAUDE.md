@AGENTS.md

# Experiments with AI

- GitHub repository: `jaspalsinghau/experiments-with-ai` (renamed from `experiments-with-claude`).
- Site: https://jaspalsinghau.github.io/experiments-with-ai/, a Next.js static export deployed by
  `.github/workflows/deploy.yml` on every push to `main`.
- Branded "Experiments with AI": site copy is model-neutral. Say "AI", not a specific tool or model,
  except where an experiment names the model it tests (e.g. the Gemini-written article at
  `src/app/experiments/maslow-infrastructure/`).
- Each homepage card shows a pill naming the AI tool used (`tool` in the `experiments` array in
  `src/app/page.tsx`). Set it on every new experiment.
- Linked from Jaspal's profile site (`jaspalsinghau/profile`) nav as "Experiments with AI ↗".

@AGENTS.md

# Experiments with AI

- GitHub repository: `jaspalsinghau/experiments-with-ai` (renamed from `experiments-with-claude`).
- Site: https://experiments.jaspalsingh.consulting/ (custom subdomain; the old
  https://jaspalsinghau.github.io/experiments-with-ai/ address redirects there), a Next.js static
  export deployed by `.github/workflows/deploy.yml` on every push to `main`.
- Branded "Experiments with AI": site copy is model-neutral. Say "AI", not a specific tool or model,
  except where an experiment names the model it tests (e.g. the Gemini-written article at
  `src/app/experiments/maslow-infrastructure/`).
- Each homepage card shows a pill naming the AI tool used (`tool` in the `experiments` array in
  `src/app/page.tsx`). Set it on every new experiment.
- Linked from Jaspal's profile site (`jaspalsinghau/profile`) nav as "Experiments with AI ↗".

## SEO / AI search
- `src/lib/site.ts` holds the canonical origin and `pageMetadata()`; every page uses it so it gets a
  canonical URL, Open Graph and Twitter tags (child `openGraph` replaces the parent's, never merges).
- Every page renders schema.org JSON-LD via `src/components/JsonLd.tsx`. Jaspal is referenced as the
  `Person` `https://jaspalsingh.consulting/#person`, defined in full on the profile site.
- `src/app/robots.ts` and `src/app/sitemap.ts` generate `robots.txt` and `sitemap.xml`; the sitemap
  reads `src/lib/experiments.ts`, so a new homepage card is listed automatically.
- `public/llms.txt` is a plain-text summary for AI assistants: add a line for each new experiment.
- Authorship in metadata must match the page: e.g. the Maslow article is written by Gemini, thesis by Jaspal.

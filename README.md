# Experiments with AI

A collection of personal experiments with AI, built with AI tools and deployed as a static site on GitHub Pages.

## Experiments

| Experiment | Description | Details |
|---|---|---|
| Markets Overview | Candlestick charts for global equity indices, gold, and AUD/USD with EMA overlays and a daily/weekly/monthly toggle | [docs/markets-overview.md](docs/markets-overview.md) |
| Maslow Infrastructure Sequencing | A writing experiment: Gemini turns a personal thesis into an academic-style article with references | `src/app/experiments/maslow-infrastructure/page.tsx` |
| Global Market Sessions | Live US 23/5, Asia, ASX, Europe and FX sessions in Melbourne time with a 7-day view and modelled activity profile | [docs/market-sessions.md](docs/market-sessions.md) |
| SoundState | 100% client-side procedural focus & relaxation audio app (Web Audio API + AudioWorklet + 0.1 Hz breathing orb) | [soundstate/docs/SPEC.md](soundstate/docs/SPEC.md) |

---

## Tech stack

- [Next.js 16](https://nextjs.org) — static export (`output: 'export'`)
- TypeScript · [Tailwind CSS v4](https://tailwindcss.com)
- [lightweight-charts v5](https://tradingview.github.io/lightweight-charts/) for charting
- [SWR](https://swr.vercel.app) for client-side data fetching
- Deployed to [GitHub Pages](https://pages.github.com) via GitHub Actions

## Local development

```bash
npm install
npm run dev   # http://localhost:3000
```

See each experiment's detail page for experiment-specific setup (API keys, data fetching scripts, etc.).

---

## Adding a new experiment

1. Create a page under `src/app/dashboards/<name>/page.tsx`
2. Add a card to the `experiments` array in `src/lib/experiments.ts` (this also adds it to the sitemap)
3. Add a nav link in `src/components/NavBar.tsx`
4. Add a row to the Experiments table above
5. Create `docs/<name>.md` with experiment-specific documentation
6. In the page, set `metadata` with `pageMetadata()` from `src/lib/site.ts` and render `<JsonLd>`
   (copy an existing experiment page), then add a line to `public/llms.txt`

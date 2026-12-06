[← Back to Experiments](../README.md)

# Global Market Sessions

A live, client-side clock for the US 23/5 trading week shown in Melbourne time, alongside the main Asian, Australian and European equity sessions and the conventional FX blocks.

**Route:** `/experiments/market-sessions`

---

## What's on the page

| Section | What it shows |
|---|---|
| Header | Live clocks for home, New York and (if different) the device time zone, plus the hour gaps. A selector switches home between Melbourne, Sydney, Brisbane, Adelaide and Perth. |
| Status + Markets today | Large US status (Open, Paused, Closed and which session), countdown to the next change, and a 24-hour lane for each market with a "now" line and next-change times. |
| Next 7 days | One row per home-time day with the US session blocks, a summary line and a relative activity bar. |
| Activity profile | Stacked 15-minute bars of modelled equity activity by region for any of the 7 days, with the peak hour, session overlaps and key open/close times. |
| US 23/5 rules | Pause, trade-date roll, order cancellation, "T" condition prints, holiday handling and the official open/close, converted to local time. |

## How it works

- **All maths is in `src/lib/marketSessions.ts`.** Every instant is classified from `Intl.DateTimeFormat` time zone data, so DST transitions in New York, London, Sydney and the home zone are handled automatically.
- **US 23/5 model.** Before the launch instant (Sun 6 Dec 2026, 21:00 ET) the US day is 04:00 to 20:00 ET. From launch: overnight 21:00 to 04:00 ET, pre 04:00 to 09:30, regular 09:30 to 16:00, post 16:00 to 20:00 and a daily pause 20:00 to 21:00. Trading after 21:00 ET belongs to the next trade date, so a holiday closes from 20:00 ET the evening before.
- **Activity is modelled, not live.** Each venue has a turnover weight, with opens and closes weighted higher. It is a relative guide to liquidity, not a volume feed.
- **Rendering.** `src/components/market-sessions/MarketSessionsClock.tsx` is a client component. A shared 1-second ticker drives the clocks; the heavier snapshot (7 days of 5-minute classification) recomputes once a minute. The static export renders a placeholder and the clock starts after hydration.

## Limitations

- Holiday calendars: US to Dec 2027; ASX, TSE, HKEX, SGX and Europe to Jan 2027. Extend the `US_HOLS` and venue `hol` maps in `src/lib/marketSessions.ts`.
- Half-days and early closes are not modelled.
- Europe is represented by London hours (LSE, Xetra and Euronext overlap closely).

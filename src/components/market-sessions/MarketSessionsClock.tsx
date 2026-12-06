'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import {
  DAYS, HOME_ZONES, MONS, NY, LAUNCH, US_S,
  abbr, computeSnapshot, ct, dayLabel, dur, heatColor, heatLabel, lp, off, pad, sameDay, usClassify, usDayOff,
  type HomeZone, type Lane, type Segment, type Snapshot, type Tick,
} from '@/lib/marketSessions';

/* ---------- Design tokens (from the design canvas) ---------- */

const C = {
  bg: '#0B0F14',
  panel: '#131922',
  border: '#232B36',
  track: '#161B22',
  inset: '#0F141B',
  rule: '#1E242D',
  text: '#E6EDF3',
  textSoft: '#C9D1D9',
  textMuted: '#B8C1CC',
  label: '#9AA4B2',
  faint: '#8B95A3',
  link: '#8AB8FF',
  gold: '#FFD166',
};
const DISPLAY = "'Space Grotesk', Inter, sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";
const LEFT_W = 480;
const GAP = 12;

const panel: CSSProperties = {
  background: C.panel,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: '18px 20px',
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};
const eyebrow: CSSProperties = {
  fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.label,
};
const h2: CSSProperties = { margin: 0, fontFamily: DISPLAY, fontSize: 20, fontWeight: 700, color: C.text };

const PROFILE_LEGEND = [
  { name: 'US regular', bg: '#4C9AFF' }, { name: 'US pre-market', bg: '#F6C344' },
  { name: 'US post-market', bg: '#F0722E' }, { name: 'US overnight', bg: '#7C3AED' },
  { name: 'Europe', bg: '#2BE36E' }, { name: 'Asia (TSE, HKEX, SGX)', bg: '#FB7185' }, { name: 'ASX', bg: '#2DD4BF' },
];
const US_LEGEND = (['regular', 'pre', 'post', 'overnight', 'pause'] as const).map((c) => ({ name: US_S[c].name, bg: US_S[c].bg }));
const STATUS_COLOR: Record<string, string> = { regular: '#4C9AFF', overnight: '#A78BFA', pre: '#F6C344', post: '#F0722E', pause: '#C9D1D9' };
const STATUS_GLOW: Record<string, string> = {
  regular: 'rgba(76,154,255,0.22)', pre: 'rgba(246,195,68,0.22)', post: 'rgba(240,114,46,0.22)', overnight: 'rgba(167,139,250,0.24)',
};

/* ---------- Hooks ---------- */

// One shared 1-second ticker. The server snapshot is null so the static
// export renders a placeholder and the live clock starts after hydration.
let clockNow = 0;
function subscribeClock(cb: () => void) {
  clockNow = Date.now();
  const id = setInterval(() => { clockNow = Date.now(); cb(); }, 1000);
  return () => clearInterval(id);
}
function getClock() {
  if (!clockNow) clockNow = Date.now();
  return clockNow;
}
function useNow(): number | null {
  return useSyncExternalStore(subscribeClock, getClock, () => null);
}

/** Width of a timeline track in px, used to decide which segment labels fit. */
function useTrackWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1000);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ---------- Small pieces ---------- */

function fitLabel(widthPct: number, trackPx: number, labels: string[]): string {
  const px = (widthPct / 100) * trackPx;
  return labels.find((l) => l.length * 7.2 + 10 <= px) ?? '';
}

function Segments({ segs, trackPx }: { segs: Segment[]; trackPx: number }) {
  return (
    <>
      {segs.map((s, i) => (
        <div
          key={i}
          title={s.title}
          style={{
            position: 'absolute', top: 0, bottom: 0, left: `${s.left}%`, width: `${s.width}%`,
            background: s.bg, color: s.fg, boxShadow: s.edge,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 13, fontWeight: 600, overflow: 'hidden', whiteSpace: 'nowrap',
          }}
        >
          {fitLabel(s.width, trackPx, s.labels)}
        </div>
      ))}
    </>
  );
}

function NowLine({ pct }: { pct: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute', top: 0, bottom: 0, left: `${pct}%`, width: 2, marginLeft: -1,
        background: '#FFFFFF', boxShadow: `0 0 0 1px ${C.bg}`,
      }}
    />
  );
}

function tickPos(t: Tick): CSSProperties {
  const edge = t.pct === 0 ? 'start' : t.pct === 100 ? 'end' : 'mid';
  return {
    position: 'absolute', top: 0, left: `${t.pct}%`,
    transform: edge === 'start' ? 'none' : edge === 'end' ? 'translateX(-100%)' : 'translateX(-50%)',
    display: 'flex', flexDirection: 'column',
    alignItems: edge === 'start' ? 'flex-start' : edge === 'end' ? 'flex-end' : 'center',
    gap: 2, fontFamily: MONO, whiteSpace: 'nowrap',
  };
}

function TickAxis({ ticks, showDev = false }: { ticks: Tick[]; showDev?: boolean }) {
  return (
    <div style={{ position: 'relative', height: showDev ? 34 : 18 }}>
      {ticks.map((t) => (
        <div key={t.label} style={tickPos(t)}>
          <span style={{ fontSize: 12, color: C.textSoft }}>{t.label}</span>
          {showDev && <span style={{ fontSize: 11, color: C.faint }}>{t.dev}</span>}
        </div>
      ))}
    </div>
  );
}

function Swatch({ bg, size = 14 }: { bg: string; size?: number }) {
  return <span aria-hidden="true" style={{ width: size, height: size, borderRadius: 4, flex: 'none', background: bg, border: '1px solid #39414D' }} />;
}

function Legend({ items, note }: { items: { name: string; bg: string }[]; note: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 18px', marginTop: 4, paddingLeft: LEFT_W + GAP }}>
      {items.map((l) => (
        <div key={l.name} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: C.textMuted }}>
          <Swatch bg={l.bg} />
          {l.name}
        </div>
      ))}
      <span style={{ fontSize: 12, color: C.faint }}>{note}</span>
    </div>
  );
}

/** Wide rows scroll sideways on narrow screens instead of crushing the timeline. */
function Scroller({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth: 1100, display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>
    </div>
  );
}

/* ---------- Main ---------- */

export default function MarketSessionsClock() {
  const now = useNow();
  const [homeZone, setHomeZone] = useState<HomeZone>('Australia/Melbourne');
  const [sel, setSel] = useState<number | null>(null);
  const [trackRef, trackPx] = useTrackWidth();

  const dev = useMemo(
    () => (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined) || homeZone,
    [homeZone],
  );

  // Heavy work runs once a minute. Every session boundary falls on a 5-minute
  // mark, so a minute-aligned snapshot never shows a stale state.
  const minute = now === null ? null : Math.floor(now / 60_000);
  const snap: Snapshot | null = useMemo(
    () => (minute === null ? null : computeSnapshot(homeZone, minute * 60_000, dev)),
    [homeZone, minute, dev],
  );

  if (now === null || snap === null) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.label, fontSize: 14 }}>
        Loading market clocks…
      </div>
    );
  }

  const tz = homeZone;
  const homeName = HOME_ZONES[tz];
  const homeAbbr = snap.homeAbbr;
  const cls = snap.usCls;
  const S = US_S[cls];
  const open = cls === 'regular' || cls === 'pre' || cls === 'post' || cls === 'overnight';
  const statusColor = STATUS_COLOR[cls] ?? C.label;

  let statusDetail = '';
  if (snap.usNext) {
    const nS = US_S[usClassify(snap.usNext)];
    const when = `${sameDay(tz, now, snap.usNext) ? '' : dayLabel(tz, snap.usNext) + ', '}${ct(tz, snap.usNext)} ${homeAbbr}`;
    const verb = open || cls === 'pause' ? (nS.blank ? 'Closes' : `Moves to ${nS.name.toLowerCase()}`) : `Opens with ${nS.name.toLowerCase()}`;
    statusDetail = `${verb} in ${dur(snap.usNext - now)}, at ${when} (${ct(NY, snap.usNext)} ET).`;
  }

  const whenTxt = (ms: number) => `${sameDay(tz, now, ms) ? '' : DAYS[lp(tz, ms).wd] + ' '}${ct(tz, ms)} (${dur(ms - now)})`;

  const laneView = (l: Lane) => {
    let pill = 'Closed', pillBg = C.rule, pillFg = C.label, next = '';
    if (l.kind === 'us') {
      const S0 = US_S[l.st as keyof typeof US_S];
      if (l.st === 'pause') { pill = 'Paused'; pillBg = '#5F6672'; pillFg = '#FFFFFF'; }
      else if (!S0.blank) { pill = S0.short; pillBg = S0.bg; pillFg = S0.fg; }
      if (l.next && l.nextSt) {
        const nS = US_S[l.nextSt as keyof typeof US_S];
        next = `${nS.blank ? 'Closes' : nS.short} ${whenTxt(l.next)}`;
      }
    } else {
      if (l.st === 'open') { pill = 'Open'; pillBg = l.swatch; pillFg = C.bg; }
      else if (l.st === 'break') { pill = 'Lunch'; pillBg = '#343A45'; pillFg = C.text; }
      if (l.next) {
        const verb = l.st === 'open' ? (l.nextSt === 'break' ? 'Lunch' : 'Closes') : l.st === 'break' ? 'Reopens' : 'Opens';
        next = `${verb} ${whenTxt(l.next)}`;
      }
    }
    return { pill, pillBg, pillFg, next };
  };

  const clockOf = (name: string, z: string, loc?: string) => {
    const p = lp(z, now);
    const o = off(z, now);
    const ao = Math.abs(o);
    return {
      name,
      time: `${pad(p.h)}:${pad(p.mi)}:${pad(p.s)}`,
      date: `${DAYS[p.wd]} ${p.d} ${MONS[p.m - 1]}`,
      zone: `${snap.abbrs[z] || abbr(z, now, loc)} · UTC${o >= 0 ? '+' : '-'}${Math.floor(ao / 60)}${ao % 60 ? ':' + pad(ao % 60) : ''}`,
    };
  };
  const showDev = dev !== tz;
  const devName = dev.split('/').pop()!.replace(/_/g, ' ');
  const clocks = [clockOf(homeName, tz), clockOf('New York', NY, 'en-US')];
  if (showDev && dev !== NY) clocks.push(clockOf(`${devName} (device)`, dev));
  const gapNY = (off(tz, now) - off(NY, now)) / 60;
  const gapDev = (off(tz, now) - off(dev, now)) / 60;

  const w0 = snap.week[0];
  const nowPct = ((now - w0.start) / (w0.end - w0.start)) * 100;
  const selected = Math.min(6, sel ?? snap.defSel);
  const selW = snap.week[selected];
  const prof = selW.prof;

  return (
    <div style={{ background: C.bg, color: C.text, fontFamily: 'Inter, system-ui, sans-serif', minHeight: '100vh' }}>
      <div style={{ maxWidth: 1920, margin: '0 auto', padding: '24px 32px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>

        {/* Header */}
        <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 24 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: C.label }}>
              Live · Next 7 days from {w0.label} · All times {homeName} ({homeAbbr})
            </div>
            <h1 style={{ margin: 0, fontFamily: DISPLAY, fontSize: 34, lineHeight: 1, fontWeight: 700 }}>Global market sessions</h1>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: 10 }}>
            {clocks.map((c) => (
              <div key={c.name} style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 12, padding: '8px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2, minWidth: 190 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12, color: C.label }}>
                  <span style={{ fontWeight: 600 }}>{c.name}</span><span>{c.zone}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <span style={{ fontFamily: MONO, fontSize: 22, fontWeight: 600 }}>{c.time}</span>
                  <span style={{ fontSize: 12, color: C.label }}>{c.date}</span>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, paddingLeft: 6, maxWidth: 240, fontSize: 13, lineHeight: 1.35, color: C.textMuted }}>
              <span>New York is {gapNY} h behind {homeName}.</span>
              <span>
                {showDev
                  ? gapDev === 0 ? `${devName} matches ${homeName}.` : `${devName} is ${Math.abs(gapDev)} h ${gapDev > 0 ? 'behind' : 'ahead of'} ${homeName}.`
                  : `Device is on ${homeName} time.`}
              </span>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.label }}>
                Home
                <select
                  value={homeZone}
                  onChange={(e) => setHomeZone(e.target.value as HomeZone)}
                  style={{ background: C.inset, color: C.text, border: `1px solid ${C.border}`, borderRadius: 6, padding: '2px 6px', fontSize: 12, fontFamily: 'inherit' }}
                >
                  {(Object.keys(HOME_ZONES) as HomeZone[]).map((z) => <option key={z} value={z}>{HOME_ZONES[z]}</option>)}
                </select>
              </label>
            </div>
          </div>
        </header>

        {/* Status + markets today */}
        <section style={panel}>
          <Scroller>
            <div style={{ display: 'flex', gap: GAP }}>
              <div style={{ width: LEFT_W, flex: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: '50%', background: statusColor, boxShadow: `0 0 0 6px ${STATUS_GLOW[cls] ?? 'rgba(154,164,178,0.14)'}` }} />
                  <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: C.label }}>
                    United States · Nasdaq &amp; NYSE Arca · your primary market
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: DISPLAY, fontSize: 56, fontWeight: 700, lineHeight: 1, color: statusColor }}>
                    {open ? 'Open' : cls === 'pause' ? 'Paused' : 'Closed'}
                  </span>
                  <span style={{ fontSize: 22, fontWeight: 600 }}>
                    {open ? S.name : cls === 'pause' ? 'Daily break between trade dates' : usDayOff(now) ? 'Weekend or US holiday' : 'Outside trading hours'}
                  </span>
                </div>
                <div style={{ fontSize: 15, lineHeight: 1.45, color: C.textMuted }}>{statusDetail}</div>
              </div>
              <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <h2 style={{ ...h2, fontSize: 22 }}>Markets today</h2>
                  <span style={{ fontSize: 13, color: C.label }}>{w0.label} · white line is now · hover any bar for exact times</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {now < LAUNCH && (
                    <div style={{ padding: '8px 12px', borderRadius: 10, background: '#1B1636', border: '1px solid #3A2F73', fontSize: 13, lineHeight: 1.4, color: '#D6CCFF' }}>
                      23/5 overnight trading starts in {dur(LAUNCH - now)}: {dayLabel(tz, LAUNCH)}, {ct(tz, LAUNCH)} {abbr(tz, LAUNCH)}. Until then the US day runs 04:00 to 20:00 ET.
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, background: C.inset, border: `1px solid ${C.border}` }}>
                    <span aria-hidden="true" style={{ width: 34, height: 14, borderRadius: 4, background: heatColor(snap.act.s), border: '1px solid #39414D' }} />
                    <span style={{ fontSize: 14, fontWeight: 600 }}>Activity now: {heatLabel(snap.act.s)}</span>
                    <span style={{ fontSize: 13, color: C.label }}>{snap.fxLine}</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: GAP, marginTop: 4 }}>
              <div style={{ ...eyebrow, width: LEFT_W, flex: 'none', display: 'grid', gridTemplateColumns: '10px 1fr 78px 196px', gap: 10, paddingBottom: 2 }}>
                <span />
                <span>Market</span>
                <span>Status</span>
                <span style={{ textAlign: 'right' }}>Next change · {homeAbbr}</span>
              </div>
              <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 11, color: C.label }}>Axis: {homeName}{showDev ? ` on top, ${devName} device time below` : ''}</div>
                <TickAxis ticks={snap.ticks} showDev={showDev} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {snap.lanes.map((l, i) => {
                const v = laneView(l);
                const isUs = l.kind === 'us';
                return (
                  <div key={`${l.kind}-${l.name}`} style={{ display: 'flex', alignItems: 'center', gap: GAP, marginTop: l.mt }}>
                    <div style={{ width: LEFT_W, flex: 'none', height: l.h, display: 'grid', gridTemplateColumns: '10px 1fr 78px 196px', alignItems: 'center', gap: 10 }}>
                      <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: l.swatch }} />
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                        <span style={{ fontSize: isUs ? 16 : 14, fontWeight: isUs ? 700 : 600 }}>{l.name}</span>
                        <span style={{ fontSize: 12, color: C.label }}>{l.sub}</span>
                      </div>
                      <span style={{ justifySelf: 'start', padding: '3px 8px', borderRadius: 999, fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', background: v.pillBg, color: v.pillFg }}>{v.pill}</span>
                      <span style={{ fontSize: 12.5, color: C.textMuted, textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden' }}>{v.next}</span>
                    </div>
                    <div ref={i === 0 ? trackRef : undefined} style={{ position: 'relative', flex: '1 1 auto', minWidth: 0, height: l.h, borderRadius: 5, overflow: 'hidden', background: C.track }}>
                      <Segments segs={l.segs} trackPx={trackPx} />
                      <NowLine pct={nowPct} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Scroller>
        </section>

        {/* Next 7 days */}
        <section style={panel}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={h2}>Next 7 days: US sessions</h2>
            <span style={{ fontSize: 13, color: C.label }}>Each row is one {homeName} day · activity compares each day&apos;s modelled total with the busiest day</span>
          </div>
          <Scroller>
            <div style={{ display: 'flex', gap: GAP }}>
              <div style={{ width: LEFT_W, flex: 'none' }} />
              <div style={{ flex: '1 1 auto' }}><TickAxis ticks={snap.ticks} /></div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {snap.week.map((row) => (
                <div key={row.start} style={{ display: 'flex', alignItems: 'center', gap: GAP }}>
                  <div style={{ width: LEFT_W, flex: 'none', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: 15, fontWeight: row.isToday ? 700 : 500, color: row.isToday ? C.text : C.textMuted }}>{row.label}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.link }}>{row.tag}</span>
                      <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: C.label }}>
                        Activity
                        <span aria-hidden="true" style={{ position: 'relative', width: 72, height: 6, borderRadius: 3, background: C.border, overflow: 'hidden' }}>
                          <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${row.actPct}%`, background: C.gold }} />
                        </span>
                        <span style={{ width: 36, textAlign: 'right', fontFamily: MONO, color: C.textSoft }}>{row.actPct}%</span>
                      </span>
                    </div>
                    <div style={{ fontSize: 12.5, color: C.label, whiteSpace: 'nowrap', overflow: 'hidden' }}>{row.summary}</div>
                  </div>
                  <div style={{ position: 'relative', flex: '1 1 auto', minWidth: 0, height: 44, borderRadius: 6, overflow: 'hidden', background: C.track }}>
                    <Segments segs={row.segs} trackPx={trackPx} />
                    {row.isToday && <NowLine pct={nowPct} />}
                  </div>
                </div>
              ))}
            </div>
            <Legend
              items={US_LEGEND}
              note="FX sessions are the conventional Sydney, Tokyo, London and New York blocks. Holidays: US to Dec 2027, other markets to Jan 2027; half-days and early closes are not modelled."
            />
          </Scroller>
        </section>

        {/* Activity profile */}
        <section style={{ ...panel, gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 12, minWidth: 0 }}>
              <h2 style={h2}>Activity profile</h2>
              <span style={{ fontSize: 13, color: C.label }}>
                {selW.label}{selected === 0 ? ' (today)' : ''} · equity markets, modelled, stacked by market · pick a day
              </span>
            </div>
            <div role="group" aria-label="Day to show" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {snap.week.map((w, i) => {
                const on = i === selected;
                return (
                  <button
                    key={w.start}
                    type="button"
                    onClick={() => setSel(i)}
                    aria-pressed={on}
                    style={{
                      height: 36, padding: '0 12px', borderRadius: 8, border: `1px solid ${on ? C.link : '#2A313C'}`,
                      background: on ? '#22324A' : C.inset, color: on ? C.text : C.textMuted,
                      fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap',
                    }}
                  >
                    {i === 0 ? 'Today' : w.label.replace(/ [A-Z][a-z]{2}$/, '')}
                  </button>
                );
              })}
            </div>
          </div>

          <Scroller>
            <div style={{ display: 'flex', gap: GAP, minHeight: 360 }}>
              <div style={{ width: LEFT_W, flex: 'none', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={eyebrow}>Peak hour</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: MONO, fontSize: 18, fontWeight: 600, color: C.gold }}>{prof.peakTime}</span>
                    <span style={{ fontSize: 13, color: C.textMuted }}>{prof.peakWho}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={eyebrow}>Session overlaps</div>
                  {prof.overlaps.map((ov) => (
                    <div key={ov.name} style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 10, alignItems: 'baseline', padding: '3px 0', borderTop: `1px solid ${C.rule}` }}>
                      <span style={{ fontSize: 13.5, fontWeight: 600 }}>{ov.name}</span>
                      <span style={{ fontFamily: MONO, fontSize: 13, color: ov.color }}>{ov.ranges}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={eyebrow}>Key times · lines on the chart</div>
                  <div style={{ display: 'grid', gridAutoFlow: 'column', gridTemplateRows: 'repeat(5, auto)', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '5px 14px' }}>
                    {prof.events.map((ev, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap', overflow: 'hidden' }}>
                        <span style={{ fontFamily: MONO, fontSize: 12.5 }}>{ev.time}</span>
                        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', flex: 'none', background: ev.color }} />
                        <span style={{ fontSize: 12.5, color: C.textMuted }}>{ev.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ position: 'relative', flex: '1 1 auto', minHeight: 300, background: C.inset, border: `1px solid ${C.rule}`, borderRadius: 8, overflow: 'hidden' }}>
                  {[25, 50, 75].map((b) => (
                    <div key={b} aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: `${b}%`, borderTop: `1px dashed ${C.border}` }} />
                  ))}
                  {prof.cols.map((col) => (
                    <div key={col.left} title={col.title} style={{ position: 'absolute', top: 0, bottom: 0, left: `${col.left}%`, width: `${col.width}%` }}>
                      {col.parts.map((pt, j) => (
                        <div key={j} style={{ position: 'absolute', left: 1, right: 1, bottom: `${pt.bottom}%`, height: `${pt.height}%`, background: pt.bg }} />
                      ))}
                    </div>
                  ))}
                  {prof.events.map((ev, i) => (
                    <div key={i} aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, left: `${ev.left}%`, width: 0, borderLeft: `1px dashed ${ev.color}`, opacity: 0.7, pointerEvents: 'none' }} />
                  ))}
                  {selected === 0 && <NowLine pct={nowPct} />}
                </div>
                <TickAxis ticks={snap.ticks} />
              </div>
            </div>
            <Legend
              items={PROFILE_LEGEND}
              note="Equity markets only (FX excluded). Modelled from typical turnover with peaks at opens and closes, not live volume. Bar heights compare across days."
            />
          </Scroller>
        </section>

        {/* Rules */}
        <section style={{ ...panel, padding: '20px 24px', gap: 10 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={h2}>US 23/5 rules to know</h2>
            <span style={{ fontSize: 12, color: C.label }}>Local times at today&apos;s offset</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 15, lineHeight: 1.45, color: C.textSoft }}>
            {snap.rules.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}

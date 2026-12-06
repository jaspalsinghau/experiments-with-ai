/**
 * Market session engine for the Global Market Sessions experiment.
 *
 * Pure, timezone-aware helpers that classify any instant into the US 23/5
 * session model (pre, regular, post, overnight, daily pause) plus the main
 * Asian, Australian and European cash equity sessions and the conventional
 * FX blocks. Everything is derived from Intl time zone data, so DST changes
 * in any region are handled without hard-coded offsets.
 *
 * Activity scores are modelled from typical turnover weights with peaks at
 * opens and closes. They are not live volume.
 */

// First 23/5 overnight session: Sun 6 Dec 2026, 21:00 ET (02:00 UTC Mon).
export const LAUNCH = Date.UTC(2026, 11, 7, 2, 0, 0);
export const NY = 'America/New_York';
export const STEP = 300_000; // 5 minutes
const QUARTER = 900_000; // 15 minutes

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const HOME_ZONES = {
  'Australia/Melbourne': 'Melbourne',
  'Australia/Sydney': 'Sydney',
  'Australia/Brisbane': 'Brisbane',
  'Australia/Adelaide': 'Adelaide',
  'Australia/Perth': 'Perth',
} as const;
export type HomeZone = keyof typeof HOME_ZONES;

// US market holidays (full closures). Half-days are not modelled.
const US_HOLS: Record<string, true> = {
  '2026-12-25': true, '2027-01-01': true, '2027-01-18': true, '2027-02-15': true,
  '2027-03-26': true, '2027-05-31': true, '2027-06-18': true, '2027-07-05': true,
  '2027-09-06': true, '2027-11-25': true, '2027-12-24': true,
};

export type UsSession = 'regular' | 'pre' | 'post' | 'overnight' | 'pause' | 'closed';
export interface SessionStyle {
  name: string;
  short: string;
  bg: string;
  fg: string;
  blank?: boolean;
}

export const US_S: Record<UsSession, SessionStyle> = {
  regular: { name: 'Regular session', short: 'Regular', bg: '#4C9AFF', fg: '#0B0F14' },
  pre: { name: 'Pre-market', short: 'Pre', bg: '#F6C344', fg: '#0B0F14' },
  post: { name: 'Post-market', short: 'Post', bg: '#F0722E', fg: '#0B0F14' },
  overnight: { name: 'Overnight session', short: 'Overnight', bg: '#7C3AED', fg: '#FFFFFF' },
  pause: { name: 'Daily pause', short: 'Pause', bg: 'repeating-linear-gradient(135deg, #6B7280 0 6px, #3F4652 6px 12px)', fg: '#FFFFFF' },
  closed: { name: 'Closed', short: '', bg: '#161B22', fg: '#9AA4B2', blank: true },
};

export interface Venue {
  name: string;
  ex?: string;
  tz: string;
  /** Sessions as [startMinute, endMinute) in local exchange time. */
  s: [number, number][];
  color: string;
  solid?: string;
  lane?: string;
  /** Relative turnover weight used by the activity model. */
  w: number;
  hol?: Record<string, true>;
}

export const EXS: Venue[] = [
  { name: 'Australia', ex: 'ASX', tz: 'Australia/Sydney', s: [[600, 960]], color: '#2DD4BF', w: 0.07, hol: { '2026-12-25': true, '2026-12-28': true, '2027-01-01': true, '2027-01-26': true } },
  { name: 'Tokyo', ex: 'TSE', tz: 'Asia/Tokyo', s: [[540, 690], [750, 930]], color: '#FB7185', w: 0.22, hol: { '2026-12-31': true, '2027-01-01': true, '2027-01-11': true } },
  { name: 'Hong Kong', ex: 'HKEX', tz: 'Asia/Hong_Kong', s: [[570, 720], [780, 960]], color: '#F472B6', w: 0.18, hol: { '2026-12-25': true, '2027-01-01': true } },
  { name: 'Singapore', ex: 'SGX', tz: 'Asia/Singapore', s: [[540, 720], [780, 1020]], color: '#F0ABFC', w: 0.04, hol: { '2026-12-25': true, '2027-01-01': true } },
  { name: 'Europe', ex: 'LSE · Xetra · Euronext', tz: 'Europe/London', s: [[480, 990]], color: '#2BE36E', lane: 'LSE · Xetra', w: 0.45, hol: { '2026-12-25': true, '2026-12-28': true, '2027-01-01': true } },
];
const EUROPE = EXS[4];
const ASX = EXS[0];

export const FXS: Venue[] = [
  { name: 'Sydney', tz: 'Australia/Sydney', s: [[420, 960]], solid: '#2DD4BF', color: 'rgba(45,212,191,0.40)', w: 0.05 },
  { name: 'Tokyo', tz: 'Asia/Tokyo', s: [[540, 1080]], solid: '#FB7185', color: 'rgba(251,113,133,0.40)', w: 0.10 },
  { name: 'London', tz: 'Europe/London', s: [[480, 1020]], solid: '#2BE36E', color: 'rgba(43,227,110,0.40)', w: 0.30 },
  { name: 'New York', tz: NY, s: [[480, 1020]], solid: '#4C9AFF', color: 'rgba(76,154,255,0.40)', w: 0.25 },
];

const HEAT: [number, [number, number, number]][] = [
  [0, [22, 27, 34]], [0.15, [42, 30, 70]], [0.35, [91, 34, 102]],
  [0.55, [163, 48, 94]], [0.75, [226, 96, 58]], [1, [255, 209, 102]],
];

export const PART_COL: Partial<Record<UsSession, string>> = {
  regular: '#4C9AFF', pre: '#F6C344', post: '#F0722E', overnight: '#7C3AED',
};

/* ---------- Time zone primitives ---------- */

const formatters: Record<string, Intl.DateTimeFormat> = {};
const abbrFormatters: Record<string, Intl.DateTimeFormat> = {};
let offsetCache: Record<string, number> = {};
let offsetCacheSize = 0;

export const pad = (n: number) => (n < 10 ? '0' : '') + n;

function intlParts(tz: string, ms: number): number {
  formatters[tz] ??= new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const o: Record<string, string> = {};
  formatters[tz].formatToParts(new Date(ms)).forEach((p) => { o[p.type] = p.value; });
  let h = +o.hour;
  if (h === 24) h = 0;
  return Date.UTC(+o.year, +o.month - 1, +o.day, h, +o.minute, +o.second);
}

/** UTC offset of `tz` at `ms`, in minutes. Cached per half hour. */
export function off(tz: string, ms: number): number {
  const b = Math.floor(ms / 1_800_000);
  const k = `${tz}|${b}`;
  let v = offsetCache[k];
  if (v === undefined) {
    if (offsetCacheSize > 20_000) { offsetCache = {}; offsetCacheSize = 0; }
    const at = b * 1_800_000;
    v = Math.round((intlParts(tz, at) - at) / 60_000);
    offsetCache[k] = v;
    offsetCacheSize++;
  }
  return v;
}

export interface LocalParts { y: number; m: number; d: number; h: number; mi: number; s: number; wd: number }
export interface DateParts { y: number; m: number; d: number; wd: number }

export function lp(tz: string, ms: number): LocalParts {
  const d = new Date(ms + off(tz, ms) * 60_000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay() };
}

const dateKey = (p: { y: number; m: number; d: number }) => `${p.y}-${pad(p.m)}-${pad(p.d)}`;

export function addDay(y: number, m: number, d: number, n: number): DateParts {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() };
}

/** UTC ms of local midnight for the given calendar date in `tz`. */
export function zMidnight(tz: string, y: number, m: number, d: number): number {
  const g = Date.UTC(y, m - 1, d);
  const r = g - off(tz, g) * 60_000;
  return g - off(tz, r) * 60_000;
}

export function abbr(tz: string, ms: number, loc = 'en-AU'): string {
  const k = tz + loc;
  abbrFormatters[k] ??= new Intl.DateTimeFormat(loc, { timeZone: tz, timeZoneName: 'short' });
  let r = '';
  abbrFormatters[k].formatToParts(new Date(ms)).forEach((p) => { if (p.type === 'timeZoneName') r = p.value; });
  return r;
}

/* ---------- Session classification ---------- */

const usTrading = (dt: DateParts) => dt.wd !== 0 && dt.wd !== 6 && !US_HOLS[dateKey(dt)];

export function usClassify(ms: number): UsSession {
  const p = lp(NY, ms);
  const t = p.h * 60 + p.mi;
  const c: DateParts = { y: p.y, m: p.m, d: p.d, wd: p.wd };
  if (ms < LAUNCH) {
    if (!usTrading(c) || t < 240 || t >= 1200) return 'closed';
    return t < 570 ? 'pre' : t < 960 ? 'regular' : 'post';
  }
  const n = addDay(p.y, p.m, p.d, 1);
  if (t >= 1200 && t < 1260) return usTrading(c) && usTrading(n) ? 'pause' : 'closed';
  const s = t >= 1260 ? n : c; // 21:00 ET onwards belongs to the next trade date
  if (!usTrading(s)) return 'closed';
  if (t >= 1260 || t < 240) return 'overnight';
  return t < 570 ? 'pre' : t < 960 ? 'regular' : 'post';
}

export function usDayOff(ms: number): boolean {
  const p = lp(NY, ms);
  const t = p.h * 60 + p.mi;
  const s = ms >= LAUNCH && t >= 1200 ? addDay(p.y, p.m, p.d, 1) : { y: p.y, m: p.m, d: p.d, wd: p.wd };
  return !usTrading(s);
}

export type VenueState = 'open' | 'break' | 'closed';

export function exState(e: Venue, ms: number): VenueState {
  const p = lp(e.tz, ms);
  if (p.wd === 0 || p.wd === 6) return 'closed';
  if (e.hol?.[dateKey(p)]) return 'closed';
  const t = p.h * 60 + p.mi;
  const S = e.s;
  for (const [a, b] of S) if (t >= a && t < b) return 'open';
  if (t >= S[0][0] && t < S[S.length - 1][1]) return 'break';
  return 'closed';
}

function exShape(e: Venue, ms: number): number {
  const p = lp(e.tz, ms);
  const t = p.h * 60 + p.mi;
  const S = e.s;
  if (t < S[0][0] + 30) return 1.4;
  if (t >= S[S.length - 1][1] - 30) return 1.45;
  return 0.9;
}

function usAct(ms: number, st: UsSession): number {
  if (st === 'closed' || st === 'pause') return 0;
  const p = lp(NY, ms);
  const t = p.h * 60 + p.mi;
  if (st === 'regular') return t < 600 ? 1.7 : t < 660 ? 1.15 : t >= 930 ? 1.9 : t >= 900 ? 1.15 : 0.8;
  if (st === 'pre') return t >= 480 ? 0.28 : 0.1;
  if (st === 'post') return t < 1020 ? 0.3 : 0.12;
  return 0.06;
}

const normScore = (total: number) => Math.pow(Math.min(1, total / 2.4), 0.75);

export function actAt(ms: number): { s: number; names: string[] } {
  let sc = 0;
  const names: string[] = [];
  const u = usClassify(ms);
  const ua = usAct(ms, u);
  if (ua > 0) { sc += ua; names.push('US ' + US_S[u].short.toLowerCase()); }
  EXS.forEach((e) => { if (exState(e, ms) === 'open') { sc += e.w * exShape(e, ms); names.push(e.ex!); } });
  FXS.forEach((f) => { if (exState(f, ms) === 'open') { sc += f.w; names.push('FX ' + f.name); } });
  return { s: normScore(sc), names };
}

export function heatColor(s: number): string {
  for (let i = 1; i < HEAT.length; i++) {
    if (s <= HEAT[i][0]) {
      const [a0, a] = HEAT[i - 1];
      const [b0, b] = HEAT[i];
      const f = (s - a0) / (b0 - a0);
      return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
    }
  }
  return 'rgb(255,209,102)';
}

export const heatLabel = (s: number) => (s < 0.12 ? 'Quiet' : s < 0.3 ? 'Light' : s < 0.55 ? 'Active' : 'Busy');

/* ---------- Formatting ---------- */

const hhmm = (p: LocalParts) => `${pad(p.h)}:${pad(p.mi)}`;
export const ct = (tz: string, ms: number) => hhmm(lp(tz, ms));

export function rngC(tz: string, a: number, b: number): string {
  let e = hhmm(lp(tz, b));
  if (e === '00:00' && b - a > 0) e = '24:00';
  return `${ct(tz, a)}–${e}`;
}
const rngF = (tz: string, a: number, b: number) => rngC(tz, a, b).replace('–', ' to ');

export function dayLabel(tz: string, ms: number): string {
  const p = lp(tz, ms);
  return `${DAYS[p.wd]} ${p.d} ${MONS[p.m - 1]}`;
}
export const sameDay = (tz: string, a: number, b: number) => dateKey(lp(tz, a)) === dateKey(lp(tz, b));

export function dur(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${mm}m`;
  return `${mm}m`;
}

/* ---------- Timeline segments ---------- */

export interface Segment {
  /** Percent of the day track. */
  left: number;
  width: number;
  bg: string;
  fg: string;
  edge: string;
  /** Label candidates, longest first; the renderer picks the first that fits. */
  labels: string[];
  title: string;
}

function buildSegs<C extends string>(
  tz: string, a: number, b: number,
  fn: (ms: number) => C,
  style: (c: C) => SessionStyle,
  extraTz?: string,
): Segment[] {
  const span = b - a;
  const raw: { c: C; from: number; to: number }[] = [];
  let cur: { c: C; from: number; to: number } | null = null;
  for (let ms = a; ms < b; ms += STEP) {
    const c = fn(ms);
    if (cur && cur.c === c) cur.to = ms + STEP;
    else { cur = { c, from: ms, to: ms + STEP }; raw.push(cur); }
  }
  return raw.map((s) => {
    const st = style(s.c);
    const r = rngC(tz, s.from, s.to);
    return {
      left: ((s.from - a) / span) * 100,
      width: ((s.to - s.from) / span) * 100,
      bg: st.bg,
      fg: st.fg,
      edge: st.blank ? 'none' : 'inset -1px 0 0 #0B0F14',
      labels: st.blank ? [] : st.short ? [`${st.short} ${r}`, r, st.short] : [r],
      title: `${st.name}: ${rngF(tz, s.from, s.to)}${extraTz ? ` (${rngF(extraTz, s.from, s.to)} ET)` : ''}`,
    };
  });
}

function exStyle(e: Venue, solid: boolean) {
  return (c: VenueState): SessionStyle => {
    if (c === 'open') return { name: `${e.name}${e.ex ? ' ' + e.ex : ' FX session'} open`, short: '', bg: e.color, fg: solid ? '#0B0F14' : '#E6EDF3' };
    if (c === 'break') return { name: `${e.name} lunch break`, short: '', bg: '#343A45', fg: '#C9D1D9' };
    return { name: 'Closed', short: '', bg: '#161B22', fg: '#9AA4B2', blank: true };
  };
}

function nextChange<C>(fn: (ms: number) => C, now: number): number | null {
  const c0 = fn(now);
  const t0 = Math.ceil((now + 1) / STEP) * STEP;
  for (let k = 0; k < 1500; k++) {
    const ms = t0 + k * STEP;
    if (fn(ms) !== c0) return ms;
  }
  return null;
}

/* ---------- Activity profile ---------- */

interface Breakdown {
  u: UsSession; us: number; eu: number; asia: number; asx: number; total: number;
  names: string[]; from: number; to: number;
}

function actBreak(ms: number): Omit<Breakdown, 'from' | 'to'> {
  const u = usClassify(ms);
  const r = { u, us: usAct(ms, u), eu: 0, asia: 0, asx: 0, total: 0, names: [] as string[] };
  if (r.us > 0) r.names.push('US ' + US_S[u].short.toLowerCase());
  EXS.forEach((e) => {
    if (exState(e, ms) !== 'open') return;
    const v = e.w * exShape(e, ms);
    if (e === ASX) r.asx += v; else if (e === EUROPE) r.eu += v; else r.asia += v;
    r.names.push(e === EUROPE ? 'Europe' : e.ex!);
  });
  r.total = r.us + r.eu + r.asia + r.asx;
  return r;
}

const anyAsia = (ms: number) => EXS.some((e) => e !== ASX && e !== EUROPE && exState(e, ms) === 'open');

function ranges(tz: string, a: number, b: number, cond: (ms: number) => boolean): string {
  const out: [number, number][] = [];
  let cur: [number, number] | null = null;
  for (let ms = a; ms < b; ms += STEP) {
    if (cond(ms)) {
      if (cur) cur[1] = ms + STEP;
      else { cur = [ms, ms + STEP]; out.push(cur); }
    } else cur = null;
  }
  return out.map((r) => rngC(tz, r[0], r[1])).join(', ');
}

export interface ProfileEvent { time: string; label: string; color: string; left: number }
export interface ProfilePart { bottom: number; height: number; bg: string }
export interface ProfileCol { left: number; width: number; parts: ProfilePart[]; title: string }
export interface DayProfile {
  a: number; b: number; raw: Breakdown[]; sum: number;
  peakTime: string; peakWho: string;
  overlaps: { name: string; ranges: string; color: string }[];
  events: ProfileEvent[];
  cols: ProfileCol[];
}

function dayProfile(tz: string, a: number, b: number): DayProfile {
  const raw: Breakdown[] = [];
  let sum = 0;
  for (let ms = a; ms < b; ms += QUARTER) {
    const x = { ...actBreak(ms + QUARTER / 2), from: ms, to: Math.min(b, ms + QUARTER) };
    raw.push(x);
    sum += x.total;
  }
  // Busiest rolling hour (4 quarter-hour buckets).
  let best = -1, bi = 0;
  for (let i = 0; i + 4 <= raw.length; i++) {
    const t = raw[i].total + raw[i + 1].total + raw[i + 2].total + raw[i + 3].total;
    if (t > best) { best = t; bi = i; }
  }
  const ev: { t: number; label: string; color: string }[] = [];
  let prevU = usClassify(a - STEP);
  const prevE = EXS.map((e) => exState(e, a - STEP));
  for (let m = a; m < b; m += STEP) {
    const u = usClassify(m);
    if (u === 'regular' && prevU !== 'regular') ev.push({ t: m, label: 'US open', color: '#4C9AFF' });
    if (u !== 'regular' && prevU === 'regular') ev.push({ t: m, label: 'US close', color: '#4C9AFF' });
    if (u === 'overnight' && prevU !== 'overnight') ev.push({ t: m, label: 'US overnight', color: '#A78BFA' });
    prevU = u;
    EXS.forEach((e, k) => {
      const st = exState(e, m);
      const nm = e === ASX ? 'ASX' : e.name;
      if (st !== 'closed' && prevE[k] === 'closed') ev.push({ t: m, label: `${nm} open`, color: e.color });
      if (st === 'closed' && prevE[k] !== 'closed') ev.push({ t: m, label: `${nm} close`, color: e.color });
      prevE[k] = st;
    });
  }
  ev.sort((p, q) => p.t - q.t);
  const span = b - a;
  const peakMid = raw[Math.min(raw.length - 1, bi + 2)];
  const pre = b <= LAUNCH;
  const overlaps = [
    { name: 'Europe + US regular', r: ranges(tz, a, b, (ms) => usClassify(ms) === 'regular' && exState(EUROPE, ms) === 'open'), pre: false },
    { name: 'Asia + US overnight', r: ranges(tz, a, b, (ms) => usClassify(ms) === 'overnight' && anyAsia(ms)), pre },
    { name: 'ASX + US overnight', r: ranges(tz, a, b, (ms) => usClassify(ms) === 'overnight' && exState(ASX, ms) === 'open'), pre },
    { name: 'Asia + Europe', r: ranges(tz, a, b, (ms) => exState(EUROPE, ms) === 'open' && anyAsia(ms)), pre: false },
  ];
  return {
    a, b, raw, sum,
    peakTime: best > 0.2 ? rngC(tz, raw[bi].from, raw[Math.min(raw.length - 1, bi + 3)].to) : 'None',
    peakWho: best > 0.2 ? `${heatLabel(normScore(peakMid.total))}: ${peakMid.names.join(', ')}` : 'No major market open',
    overlaps: overlaps.map((o) => ({
      name: o.name,
      ranges: o.r || (o.pre ? 'None (23/5 not live yet)' : 'None'),
      color: o.r ? '#E6EDF3' : '#8B95A3',
    })),
    events: ev.slice(0, 15).map((e) => ({ time: ct(tz, e.t), label: e.label, color: e.color, left: ((e.t - a) / span) * 100 })),
    cols: [],
  };
}

function profCols(tz: string, P: DayProfile, maxT: number): ProfileCol[] {
  const span = P.b - P.a;
  return P.raw.map((x) => {
    const parts: ProfilePart[] = [];
    let cum = 0;
    const add = (v: number, bg: string) => {
      if (v <= 0) return;
      const h = (v / maxT) * 92;
      parts.push({ bottom: cum, height: h, bg });
      cum += h;
    };
    add(x.us, PART_COL[x.u] ?? '#4C9AFF');
    add(x.eu, '#2BE36E');
    add(x.asia, '#FB7185');
    add(x.asx, '#2DD4BF');
    return {
      left: ((x.from - P.a) / span) * 100,
      width: ((x.to - x.from) / span) * 100,
      parts,
      title: `${rngF(tz, x.from, x.to)} · ${heatLabel(normScore(x.total))} · ${x.names.length ? x.names.join(', ') : 'nothing open'}`,
    };
  });
}

function daySummary(tz: string, a: number, b: number): string {
  let openMin = 0;
  let rs: number | null = null, re: number | null = null;
  for (let ms = a; ms < b; ms += STEP) {
    const c = usClassify(ms);
    if (c === 'regular' || c === 'pre' || c === 'post' || c === 'overnight') openMin += 5;
    if (c === 'regular') { if (rs === null) rs = ms; re = ms + STEP; }
  }
  const parts: string[] = [];
  if (openMin === 0) parts.push('US closed');
  else {
    parts.push(`US ${Math.round(openMin / 30) / 2}h`);
    parts.push(rs !== null && re !== null ? `regular ${rngC(tz, rs, re)}` : 'no regular session');
  }
  const none = EXS.filter((e) => {
    for (let ms = a; ms < b; ms += STEP) if (exState(e, ms) === 'open') return false;
    return true;
  }).map((e) => (e === ASX ? 'ASX' : e === EUROPE ? 'Europe' : e.ex!));
  if (none.length === EXS.length) parts.push('no other markets open');
  else if (none.length) parts.push(`no session: ${none.join(', ')}`);
  if (a <= LAUNCH && LAUNCH < b) parts.push('first 23/5 overnight session');
  return parts.join(' · ');
}

/* ---------- Snapshot: everything that changes at most once a minute ---------- */

export interface WeekDay {
  label: string; tag: string; isToday: boolean; start: number; end: number;
  segs: Segment[]; summary: string; prof: DayProfile; actPct: number;
}

export type LaneKind = 'us' | 'ex' | 'fx';
export interface Lane {
  kind: LaneKind; name: string; sub: string; swatch: string; h: number; mt: number;
  segs: Segment[]; st: string; next: number | null; nextSt: string | null;
}

export interface Tick { pct: number; label: string; dev: string }

export interface Snapshot {
  week: WeekDay[];
  lanes: Lane[];
  ticks: Tick[];
  rules: string[];
  defSel: number;
  usCls: UsSession;
  usNext: number | null;
  act: { s: number; names: string[] };
  fxLine: string;
  homeAbbr: string;
  abbrs: Record<string, string>;
}

export function computeSnapshot(tz: string, now: number, dev: string): Snapshot {
  const hp = lp(tz, now);
  const week: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const dd = addDay(hp.y, hp.m, hp.d, i);
    const nx = addDay(dd.y, dd.m, dd.d, 1);
    const a = zMidnight(tz, dd.y, dd.m, dd.d);
    const b = zMidnight(tz, nx.y, nx.m, nx.d);
    week.push({
      label: `${DAYS[dd.wd]} ${dd.d} ${MONS[dd.m - 1]}`,
      tag: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : '',
      isToday: i === 0,
      start: a, end: b,
      segs: buildSegs(tz, a, b, usClassify, (c) => US_S[c], NY),
      summary: daySummary(tz, a, b),
      prof: dayProfile(tz, a, b),
      actPct: 0,
    });
  }
  // Normalise profile bar heights and daily activity across the whole week.
  let maxT = 0.001, maxSum = 0.001;
  week.forEach((w) => {
    maxSum = Math.max(maxSum, w.prof.sum);
    w.prof.raw.forEach((x) => { maxT = Math.max(maxT, x.total); });
  });
  week.forEach((w) => {
    w.prof.cols = profCols(tz, w.prof, maxT);
    w.actPct = Math.round((w.prof.sum / maxSum) * 100);
  });
  const defSel = Math.max(0, week.findIndex((w) => w.actPct >= 20));

  const a0 = week[0].start, b0 = week[0].end;
  const lanes: Lane[] = [];
  const pushLane = <C extends string>(l: Omit<Lane, 'st' | 'next' | 'nextSt'>, fn: (ms: number) => C) => {
    const next = nextChange(fn, now);
    lanes.push({ ...l, st: fn(now), next, nextSt: next ? fn(next) : null });
  };
  pushLane({ kind: 'us', name: 'US', sub: 'Nasdaq · NYSE Arca', swatch: '#4C9AFF', h: 40, mt: 0, segs: week[0].segs }, usClassify);
  EXS.forEach((e) => {
    const fn = (ms: number) => exState(e, ms);
    pushLane({ kind: 'ex', name: e.name, sub: e.lane ?? e.ex!, swatch: e.color, h: 30, mt: 0, segs: buildSegs(tz, a0, b0, fn, exStyle(e, true)) }, fn);
  });
  FXS.forEach((f, j) => {
    const fn = (ms: number) => exState(f, ms);
    pushLane({ kind: 'fx', name: f.name, sub: 'FX', swatch: f.solid!, h: 24, mt: j === 0 ? 12 : 0, segs: buildSegs(tz, a0, b0, fn, exStyle(f, false)) }, fn);
  });

  const ticks: Tick[] = [];
  for (let h = 0; h <= 24; h += 3) {
    ticks.push({ pct: (h / 24) * 100, label: `${pad(h)}:00`, dev: ct(dev, a0 + h * 3_600_000) });
  }
  const fxOpen = FXS.filter((f) => exState(f, now) === 'open').map((f) => f.name);
  const homeAbbr = abbr(tz, now);
  const abbrs: Record<string, string> = { [tz]: homeAbbr, [NY]: abbr(NY, now, 'en-US'), [dev]: abbr(dev, now) };

  // Convert ET wall-clock times to home time at today's offset.
  const dMin = off(tz, now) - off(NY, now);
  const L = (hh: number, mm: number, dayIdx?: number) => {
    let tot = hh * 60 + mm + dMin;
    const sh = Math.floor(tot / 1440);
    tot = ((tot % 1440) + 1440) % 1440;
    return (dayIdx == null ? '' : DAYS[(dayIdx + sh + 7) % 7] + ' ') + `${pad(Math.floor(tot / 60))}:${pad(tot % 60)}`;
  };
  const A = ' ' + homeAbbr;
  const rules = [
    `Week runs Sun 21:00 to Fri 20:00 ET: ${L(21, 0, 0)} to ${L(20, 0, 5)}${A}. Weekends stay closed.`,
    `Daily pause 20:00 to 21:00 ET (${L(20, 0)} to ${L(21, 0)}${A}) while the market rolls to the next trade date.`,
    `Trades from 21:00 to midnight ET (${L(21, 0)} to ${L(0, 0)}${A}) carry the next day’s trade date. Settlement (T+1) follows trade date.`,
    `Nasdaq cancels orders still open at 04:00 ET (${L(4, 0)}${A}) at the end of the overnight session; re-enter them for the next session.`,
    'Overnight prints carry the extended-hours “T” condition and are not last-sale eligible, so they do not set the official last price.',
    'Holidays close trading from 20:00 ET the evening before until 21:00 ET on the day (Sunday 21:00 if the holiday is a Friday).',
    `The 09:30 to 16:00 ET regular session (${L(9, 30)} to ${L(16, 0)}${A}) still sets the official open and close through the opening and closing crosses.`,
  ];

  return {
    week, lanes, ticks, rules, defSel,
    usCls: lanes[0].st as UsSession,
    usNext: lanes[0].next,
    act: actAt(now),
    fxLine: fxOpen.length > 1 ? `FX overlap: ${fxOpen.join(' + ')}` : fxOpen.length ? `FX: ${fxOpen[0]} session only` : 'FX: between sessions',
    homeAbbr, abbrs,
  };
}

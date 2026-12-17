/** Homepage cards. Also feeds the homepage structured data and the sitemap. */
export type Experiment = {
  href: string;
  tool: string;
  toolVerb?: string;
  icon: string;
  cta?: string;
  title: string;
  description: string;
  staticApp?: boolean;
};

export const experiments: Experiment[] = [
  {
    href: '/dashboards/markets',
    tool: 'Claude Code',
    icon: '📈',
    title: 'Markets Overview',
    description: 'A dashboard of daily candlestick charts for global equity indices, commodities, and FX, built with Next.js and served as a static site on GitHub Pages. Price data is fetched from the Tiingo API via a scheduled GitHub Actions workflow and stored as CSV files — the browser never calls Tiingo directly.',
  },
  {
    href: '/experiments/particle-field',
    tool: 'Claude Code',
    icon: '✨',
    title: 'Particle Field',
    description: '12,000 particles drifting in cool aquatic tones, pulled toward your cursor and glowing red the closer they get — like a magnet through iron filings. Built with plain canvas 2D — no rendering libraries.',
  },
  {
    href: '/experiments/market-sessions',
    tool: 'Claude Code',
    icon: '🕐',
    title: 'Global Market Sessions',
    description: 'A live clock for the US 23/5 trading week, in Melbourne time: pre-market, regular, post-market, overnight and the daily pause, alongside ASX, Tokyo, Hong Kong, Singapore, Europe and the FX sessions. Includes a 7-day view, session overlaps and a modelled activity profile. DST is handled from time zone data, not hard-coded offsets.',
  },
  {
    href: '/experiments/maslow-infrastructure',
    tool: 'Gemini',
    toolVerb: 'Written with',
    icon: '📄',
    cta: 'Read',
    title: 'Sequencing Infrastructure Development: A Maslow-Grounded Strategy for Poverty Eradication',
    description: 'A writing experiment with Google Gemini. I gave it my thesis that water, healthcare, electricity and education should be built in that order, along Maslow\'s hierarchy of needs, and asked it to write an academic article grounded in published sources. Published as Gemini wrote it, references included.',
  },
  {
    href: '/soundstate/',
    staticApp: true,
    tool: 'Google Antigravity',
    icon: '🎧',
    title: 'SoundState',
    description: 'A 100% client-side procedural focus and relaxation audio app built with React, TypeScript, and the native Web Audio API. Synthesizes real-time pink/brown noise via an AudioWorklet, 16 Hz Beta AM, 40 Hz Gamma, 70 BPM sub-pulse, a 0.1 Hz breathing resonance orb, Alpha-to-Theta glide, and procedural rain — with a drift-free timer and zero external audio files.',
  },
];

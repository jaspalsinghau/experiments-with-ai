import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { PERSON_ID, WEBSITE_ID, absUrl, breadcrumbs, pageMetadata, personRef } from '@/lib/site';
import Link from 'next/link';
import MarketSessionsClock from '@/components/market-sessions/MarketSessionsClock';

const PATH = '/experiments/market-sessions/';
const NAME = 'Global Market Sessions';
const TITLE = 'Global Market Sessions | Experiments with AI';
const DESCRIPTION =
  'Live US 23/5, Asian, Australian, European and FX sessions in Melbourne time, with a 7-day view and a modelled activity profile.';
const LONG_DESCRIPTION =
  'A live clock for the US 23/5 trading week, in Melbourne time: pre-market, regular, post-market, overnight and the daily pause, alongside ASX, Tokyo, Hong Kong, Singapore, Europe and the FX sessions. Includes a 7-day view, session overlaps and a modelled activity profile. DST is handled from time zone data, not hard-coded offsets.';
const CATEGORY = 'FinanceApplication';
const KEYWORDS =
  'market hours, trading sessions, Melbourne time, US 23/5, overnight trading, ASX, Tokyo, Hong Kong, Singapore, Europe, FX sessions, session overlap';

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const jsonLd = [
  personRef,
  {
    '@type': 'WebApplication',
    '@id': `${absUrl(PATH)}#app`,
    name: NAME,
    url: absUrl(PATH),
    description: LONG_DESCRIPTION,
    applicationCategory: CATEGORY,
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'AUD' },
    author: { '@id': PERSON_ID },
    isPartOf: { '@id': WEBSITE_ID },
    keywords: KEYWORDS,
  },
  breadcrumbs(NAME, PATH),
];

export default function MarketSessionsPage() {
  return (
    <div style={{ background: '#0B0F14' }}>
      <JsonLd data={jsonLd} />
      <div style={{ maxWidth: 1920, margin: '0 auto', padding: '1.5rem 2rem 0' }}>
        <Link href="/" style={{ fontSize: '0.875rem', color: '#9AA4B2', textDecoration: 'none' }}>
          ← Back to experiments
        </Link>
      </div>
      <MarketSessionsClock />
    </div>
  );
}

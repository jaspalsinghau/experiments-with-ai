import type { Metadata } from 'next';
import JsonLd from '@/components/JsonLd';
import { PERSON_ID, WEBSITE_ID, absUrl, breadcrumbs, pageMetadata, personRef } from '@/lib/site';
import MarketsGrid from '@/components/dashboard/MarketsGrid';

const PATH = '/dashboards/markets/';
const NAME = 'Markets Overview';
const TITLE = 'Markets Overview | Experiments with AI';
const DESCRIPTION =
  'A dashboard of daily candlestick charts for global equity indices, commodities, and FX, built with Next.js and served as a static site on GitHub Pages. Price data is fetched from the Tiingo API via a scheduled GitHub Actions workflow and stored as CSV files.';
const LONG_DESCRIPTION =
  'A dashboard of daily candlestick charts for global equity indices, commodities, and FX, built with Next.js and served as a static site on GitHub Pages. Price data is fetched from the Tiingo API via a scheduled GitHub Actions workflow and stored as CSV files.';
const CATEGORY = 'FinanceApplication';
const KEYWORDS =
  'candlestick charts, EMA 50, EMA 200, S&P 500 (SPY), Nasdaq 100 (QQQ), Dow Jones (DIA), MSCI World (URTH), gold (GLD), AUD/USD, market dashboard';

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

export default function MarketsPage() {
  return (
    <div>
      <JsonLd data={jsonLd} />
      <div className="px-4 pt-6 pb-2 max-w-screen-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900">Markets Overview</h1>
        <p className="mt-1 text-sm text-gray-500">
          Daily candlestick charts · EMA 50 <span className="text-blue-500">━</span> · EMA 200 <span className="text-amber-500">━</span>
        </p>
      </div>
      <div className="max-w-screen-2xl mx-auto">
        <MarketsGrid />
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import MarketSessionsClock from '@/components/market-sessions/MarketSessionsClock';

export const metadata: Metadata = {
  title: 'Global Market Sessions | Experiments with Claude',
  description:
    'Live US 23/5, Asian, Australian, European and FX sessions in Melbourne time, with a 7-day view and a modelled activity profile.',
};

export default function MarketSessionsPage() {
  return (
    <div style={{ background: '#0B0F14' }}>
      <div style={{ maxWidth: 1920, margin: '0 auto', padding: '1.5rem 2rem 0' }}>
        <Link href="/" style={{ fontSize: '0.875rem', color: '#9AA4B2', textDecoration: 'none' }}>
          ← Back to experiments
        </Link>
      </div>
      <MarketSessionsClock />
    </div>
  );
}

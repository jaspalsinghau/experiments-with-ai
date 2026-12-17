import type { Metadata } from 'next';
import './globals.css';
import NavBar from '@/components/NavBar';
import JsonLd from '@/components/JsonLd';
import { OG_IMAGE, PERSON_ID, PROFILE_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, WEBSITE_ID } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: 'Jaspal Singh', url: PROFILE_URL }],
  creator: 'Jaspal Singh',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  alternates: {
    canonical: '/',
    types: { 'text/plain': '/llms.txt' },
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE_NAME,
    locale: 'en_AU',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESCRIPTION, images: [OG_IMAGE] },
  other: { 'theme-color': '#0d0d0f' },
};

const websiteJsonLd = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  inLanguage: 'en-AU',
  author: { '@id': PERSON_ID },
  publisher: { '@id': PERSON_ID },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="me" href="https://www.linkedin.com/in/jaspalsinghau" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full antialiased">
        <JsonLd data={websiteJsonLd} />
        <NavBar />
        <main>{children}</main>
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import HomePageClient from '@/components/HomePageClient';
import JsonLd from '@/components/JsonLd';
import { experiments } from '@/lib/experiments';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, WEBSITE_ID, PERSON_ID, absUrl, pageMetadata, personRef } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  path: '/',
});

export default function HomePage() {
  return (
    <>
      <JsonLd
        data={[
          personRef,
          {
            '@type': 'CollectionPage',
            '@id': `${SITE_URL}/#collection`,
            url: `${SITE_URL}/`,
            name: 'Personal experiments with AI',
            description:
              'A collection of real-world dashboards, tools and writing experiments with AI. Built with AI tools, shipping ideas faster than I ever could alone.',
            inLanguage: 'en-AU',
            isPartOf: { '@id': WEBSITE_ID },
            author: { '@id': PERSON_ID },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: experiments.map((exp, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                url: absUrl(exp.href.endsWith('/') ? exp.href : `${exp.href}/`),
                name: exp.title,
                description: exp.description,
              })),
            },
          },
        ]}
      />
      <HomePageClient />
    </>
  );
}

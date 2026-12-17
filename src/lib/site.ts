import type { Metadata } from 'next';

/** Canonical origin of this site (custom subdomain served by GitHub Pages). */
export const SITE_URL = 'https://experiments.jaspalsingh.consulting';
export const SITE_NAME = 'Experiments with AI';
export const SITE_DESCRIPTION = 'Personal experiments with AI: dashboards, tools and writing.';
export const OG_IMAGE = '/og-image.png';

/** Jaspal's profile site holds the full Person entity; reference it by @id. */
export const PROFILE_URL = 'https://jaspalsingh.consulting/';
export const PERSON_ID = `${PROFILE_URL}#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const personRef = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Jaspal Singh',
  url: PROFILE_URL,
  sameAs: ['https://www.linkedin.com/in/jaspalsinghau', 'https://github.com/jaspalsinghau'],
};

/** Absolute URL for a site path; keeps the trailing slash used by the static export. */
export function absUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * Per-page metadata. Child `openGraph`/`twitter` objects replace the parent's
 * rather than merging, so every page sets them in full here.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  publishedTime,
}: {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  publishedTime?: string;
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: SITE_NAME,
      locale: 'en_AU',
      title,
      description,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
      ...(type === 'article' && publishedTime
        ? { publishedTime, authors: [PROFILE_URL] }
        : {}),
    },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE] },
  };
}

/** Breadcrumb list for an experiment page. */
export function breadcrumbs(name: string, path: string) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name, item: absUrl(path) },
    ],
  };
}

import type { MetadataRoute } from 'next';
import { experiments } from '@/lib/experiments';
import { absUrl } from '@/lib/site';

export const dynamic = 'force-static';

/**
 * Home plus every experiment card, so new experiments are picked up automatically.
 * Only dashboards get a lastModified: their data refreshes on each scheduled build.
 * Stamping static pages with the build time would make every date untrustworthy.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: absUrl('/'), changeFrequency: 'weekly', priority: 1 },
    ...experiments.map((exp) => {
      const isDashboard = exp.href.startsWith('/dashboards/');
      return {
        url: absUrl(exp.href.endsWith('/') ? exp.href : `${exp.href}/`),
        ...(isDashboard ? { lastModified: now } : {}),
        changeFrequency: isDashboard ? ('daily' as const) : ('monthly' as const),
        priority: 0.8,
      };
    }),
  ];
}

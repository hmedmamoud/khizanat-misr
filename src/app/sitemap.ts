import type { MetadataRoute } from 'next';
import { getAllBookIds } from '@/lib/catalog';

export const revalidate = 3600;

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://khizanat-misr.vercel.app').replace(
  /\/$/,
  ''
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bookIds = await getAllBookIds();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/dmca`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  const bookRoutes: MetadataRoute.Sitemap = bookIds.map((id) => ({
    url: `${SITE_URL}/books/${encodeURIComponent(id)}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticRoutes, ...bookRoutes];
}

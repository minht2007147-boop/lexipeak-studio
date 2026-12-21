import type { MetadataRoute } from 'next';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { adminDb } from '@/lib/firebase-admin';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lexipeak-studio.cloud.run';
  let slugs = ALL_SEED_SUMMARIES.map((e) => e.slug);

  if (process.env.K_SERVICE) {
    try {
      const snap = await adminDb.collection('exams').where('isPublic', '==', true).limit(200).get();
      if (!snap.empty) {
        slugs = snap.docs.map((d) => d.id);
      }
    } catch {
      // Fallback to seed summaries
    }
  }

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/pricing`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/vocab`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/history`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 },
  ];

  const examRoutes: MetadataRoute.Sitemap = slugs.map((slug) => ({
    url: `${baseUrl}/exam/${slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: slug === 'de-chon-dtqg-an-giang-2026-2027-vong-2' ? 0.95 : 0.8,
  }));

  return [...staticRoutes, ...examRoutes];
}

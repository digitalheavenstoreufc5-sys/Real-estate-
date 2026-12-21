import type { MetadataRoute } from 'next';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://real-estate-pro-three.vercel.app';
  return [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/properties`, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${base}/properties?listing_type=sale`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${base}/properties?listing_type=rent`, changeFrequency: 'daily', priority: 0.7 },
    { url: `${base}/properties?listing_type=lease`, changeFrequency: 'daily', priority: 0.7 },
  ];
}

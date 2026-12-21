import { fetchPublicProperties } from '@/lib/public-properties';
import { parsePublicFilters } from '@/lib/filters';

export const dynamic = 'force-dynamic';

/**
 * Public JSON view of available, published inventory.
 * Uses the same cookie-less public query and RLS as the HTML catalogue.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get('limit') || '50');
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 100) : 50;
  const filters = parsePublicFilters(url.searchParams);
  const page = Number(url.searchParams.get('page') || '1');
  filters.page = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;

  const result = await fetchPublicProperties(filters, limit);
  return Response.json(
    {
      count: result.count,
      error: result.error,
      properties: result.properties.map((p) => ({
        id: p.id,
        property_code: p.property_code,
        slug: p.slug,
        title: p.title,
        listing_type: p.listing_type,
        category: p.category,
        property_type: p.property_type,
        bhk: p.bhk,
        status: p.status,
        is_published: p.is_published,
        price: p.price,
        area_sqft: p.area_sqft,
        locality: p.locality,
        city: p.city,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

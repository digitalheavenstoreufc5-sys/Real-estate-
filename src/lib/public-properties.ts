import { cache } from 'react';
import { createPublicClient } from './supabase/public';
import { sanitizeSearchTerm, type PublicFilters } from './filters';
import type { Property, SiteSettings } from './types';

export const PUBLIC_PAGE_SIZE = 12;

const PUBLIC_COLUMNS = '*, property_images(*)';

/**
 * Public catalogue query — ALWAYS forces is_published = true AND status = 'available'
 * on a cookie-less public client (which itself is limited by RLS). URL params can
 * never override `status` or `is_published`.
 */
export async function fetchPublicProperties(filters: PublicFilters, pageSize = PUBLIC_PAGE_SIZE) {
  const supabase = createPublicClient();
  const from = (filters.page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    let query = supabase
      .from('properties')
      .select(PUBLIC_COLUMNS, { count: 'exact' })
      .eq('is_published', true)
      .eq('status', 'available');

    const orGroups: string[][] = [];

    const q = sanitizeSearchTerm(filters.q);
    if (q) {
      orGroups.push(
        ['title', 'locality', 'city', 'property_code'].map((col) => `${col}.ilike.%${q}%`),
      );
    }

    const loc = sanitizeSearchTerm(filters.location);
    if (loc) {
      orGroups.push([`city.ilike.%${loc}%`, `locality.ilike.%${loc}%`]);
    }

    if (orGroups.length === 1) {
      query = query.or(orGroups[0].join(','));
    } else if (orGroups.length > 1) {
      // Combine multiple OR groups with AND via PostgREST's nested logical syntax.
      const url = (query as unknown as { url: URL }).url;
      const andExpr = `(${orGroups.map((group) => `or(${group.join(',')})`).join(',')})`;
      url.searchParams.append('and', andExpr);
    }

    if (filters.listing_type) query = query.eq('listing_type', filters.listing_type);
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.property_type) query = query.eq('property_type', filters.property_type);

    if (filters.bhk) {
      if (filters.bhk === '5') query = query.gte('bhk', 5);
      else query = query.eq('bhk', Number(filters.bhk));
    }

    const specificLocality = sanitizeSearchTerm(filters.locality);
    if (specificLocality) {
      query = query.ilike('locality', `%${specificLocality}%`);
    }

    if (filters.min_price) query = query.gte('price', Number(filters.min_price));
    if (filters.max_price) query = query.lte('price', Number(filters.max_price));
    if (filters.min_area) query = query.gte('area_sqft', Number(filters.min_area));
    if (filters.max_area) query = query.lte('area_sqft', Number(filters.max_area));
    if (filters.furnishing) query = query.eq('furnishing', filters.furnishing);
    if (filters.availability) query = query.eq('possession_status', filters.availability);

    switch (filters.sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true, nullsFirst: false });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false, nullsFirst: false });
        break;
      case 'area_desc':
        query = query.order('area_sqft', { ascending: false, nullsFirst: false });
        break;
      default:
        query = query.order('featured', { ascending: false }).order('created_at', { ascending: false });
        break;
    }

    query = query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(from, to);
    const { data, count, error } = await query;

    if (error) {
      console.error('Public properties query failed:', error.message);
      return { properties: [] as Property[], count: 0, error: 'Could not load properties right now. Please try again shortly.' };
    }

    return { properties: (data ?? []) as Property[], count: count ?? 0, error: null };
  } catch (err) {
    console.error('Public properties fetch exception:', err);
    return { properties: [] as Property[], count: 0, error: 'Connection to the property database timed out. Please refresh.' };
  }
}

export async function fetchPublicPropertyByParam(param: string): Promise<Property | null> {
  // Allow slugs, property codes like REP-1001, or UUIDs; reject anything unusual.
  if (!/^[A-Za-z0-9-]{1,120}$/.test(param)) return null;
  const safe = param.toLowerCase().replace(/,/g, '');
  const upperCode = safe.startsWith('rep-') ? param.toUpperCase() : safe;

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('properties')
      .select(PUBLIC_COLUMNS)
      .eq('is_published', true)
      .eq('status', 'available')
      .or(`slug.eq.${safe},property_code.eq.${upperCode}`)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Public detail query failed:', error.message);
      return null;
    }
    return (data as Property | null) ?? null;
  } catch (err) {
    console.error('Public detail fetch exception:', err);
    return null;
  }
}

export const getPublicSiteSettings = cache(async (): Promise<SiteSettings> => {
  const fallback: SiteSettings = {
    id: 1,
    site_name: 'Real Estate Pro',
    tagline: 'Homes, shops, offices and industrial spaces — directly on WhatsApp',
    whatsapp_number: '',
    contact_email: null,
    contact_address: null,
    business_hours: null,
    hero_title: null,
    hero_subtitle: null,
  };

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (error || !data) return fallback;
    return data as SiteSettings;
  } catch {
    return fallback;
  }
});

export async function fetchPublicCounts() {
  const supabase = createPublicClient();
  const countQuery = (category?: string) => {
    let q = supabase
      .from('properties')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true)
      .eq('status', 'available');
    if (category) q = q.eq('category', category);
    return q;
  };

  try {
    const [total, residential, commercial, industrial] = await Promise.all([
      countQuery(),
      countQuery('residential'),
      countQuery('commercial'),
      countQuery('industrial'),
    ]);
    return {
      total: total.count ?? 0,
      residential: residential.count ?? 0,
      commercial: commercial.count ?? 0,
      industrial: industrial.count ?? 0,
    };
  } catch {
    return { total: 0, residential: 0, commercial: 0, industrial: 0 };
  }
}

export async function fetchPublicLocationSuggestions() {
  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('properties')
      .select('locality, city')
      .eq('is_published', true)
      .eq('status', 'available')
      .limit(1000);

    const localities = new Set<string>();
    const cities = new Set<string>();
    for (const row of data ?? []) {
      if (row.locality) localities.add(String(row.locality));
      if (row.city) cities.add(String(row.city));
    }
    return {
      localities: Array.from(localities).sort(),
      cities: Array.from(cities).sort(),
    };
  } catch {
    return { localities: [] as string[], cities: [] as string[] };
  }
}

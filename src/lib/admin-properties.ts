import { createClient } from './supabase/server';
import { sanitizeSearchTerm, type AdminFilters } from './filters';
import type { Property } from './types';

export const ADMIN_PAGE_SIZE = 10;

export async function fetchAdminStats() {
  const supabase = await createClient();
  const base = () => supabase.from('properties').select('id', { count: 'exact', head: true });

  const [total, available, sold, rented, reserved, unavailable, unpublished] = await Promise.all([
    base(),
    base().eq('status', 'available'),
    base().eq('status', 'sold'),
    base().eq('status', 'rented'),
    base().eq('status', 'reserved'),
    base().eq('status', 'unavailable'),
    base().eq('is_published', false),
  ]);

  return {
    total: total.count ?? 0,
    available: available.count ?? 0,
    sold: sold.count ?? 0,
    rented: rented.count ?? 0,
    reserved: reserved.count ?? 0,
    unavailable: unavailable.count ?? 0,
    unpublished: unpublished.count ?? 0,
  };
}

export async function fetchAdminProperties(filters: AdminFilters) {
  const supabase = await createClient();
  const from = (filters.page - 1) * ADMIN_PAGE_SIZE;
  const to = from + ADMIN_PAGE_SIZE - 1;

  let query = supabase
    .from('properties')
    .select('*, property_images(*)', { count: 'exact' });

  const q = sanitizeSearchTerm(filters.q);
  if (q) {
    query = query.or(
      ['title', 'locality', 'city', 'property_code'].map((c) => `${c}.ilike.%${q}%`).join(','),
    );
  }

  if (filters.status) query = query.eq('status', filters.status);
  if (filters.listing_type) query = query.eq('listing_type', filters.listing_type);
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.property_type) query = query.eq('property_type', filters.property_type);
  if (filters.published === 'published') query = query.eq('is_published', true);
  if (filters.published === 'unpublished') query = query.eq('is_published', false);

  if (filters.sort === 'price_asc') {
    query = query.order('price', { ascending: true, nullsFirst: false });
  } else if (filters.sort === 'price_desc') {
    query = query.order('price', { ascending: false, nullsFirst: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  query = query.order('id', { ascending: false }).range(from, to);
  const { data, count, error } = await query;
  if (error) {
    console.error('Admin properties query error:', error.message);
    return { properties: [] as Property[], count: 0, error: error.message };
  }
  return { properties: (data ?? []) as Property[], count: count ?? 0, error: null };
}

export async function fetchAdminPropertyById(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('properties')
    .select('*, property_images(*), property_private_details(*)')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    console.error('Admin edit fetch error:', error.message);
    return null;
  }
  return (data as Property | null) ?? null;
}

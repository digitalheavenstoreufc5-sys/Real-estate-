import { describe, expect, it } from 'vitest';
import { parsePublicFilters, serializePublicFilters, sanitizeSearchTerm, type PublicFilters } from '../../src/lib/filters';

describe('Public filter parameter parsing', () => {
  it('parses valid filters and ignores status/sold tricks on public query', () => {
    const f = parsePublicFilters({
      listing_type: 'rent',
      category: 'residential',
      bhk: '2',
      status: 'sold', // never exposed publicly!
      min_price: '10000',
      max_price: '50000',
      availability: 'garbage-value',
      sort: 'price_asc',
      view: 'list',
      page: '3',
    });
    expect(f.listing_type).toBe('rent');
    expect(f.category).toBe('residential');
    expect(f.bhk).toBe('2');
    expect(f.min_price).toBe('10000');
    expect(f.max_price).toBe('50000');
    expect((f as unknown as Record<string, unknown>).status).toBeUndefined();
    expect(f.availability).toBe('');
    expect(f.view).toBe('list');
    expect(f.page).toBe(3);
  });

  it('round-trips cleanly to URLs', () => {
    const base: PublicFilters = {
      q: 'Mira Road', listing_type: 'sale', category: '', property_type: 'apartment', bhk: '2',
      location: '', locality: '', min_price: '5000000', max_price: '', min_area: '', max_area: '',
      furnishing: '', availability: '', sort: 'newest', view: 'grid', page: 1,
    };
    const url = serializePublicFilters(base);
    expect(url).toContain('listing_type=sale');
    expect(url).toContain('property_type=apartment');
    const roundTrip = parsePublicFilters(Object.fromEntries(new URLSearchParams(url)));
    expect(roundTrip.listing_type).toBe('sale');
    expect(roundTrip.bhk).toBe('2');
  });

  it('strips PostgREST special characters in search', () => {
    expect(sanitizeSearchTerm('abc%25,def(')).toBe('abc 25 def');
  });
});

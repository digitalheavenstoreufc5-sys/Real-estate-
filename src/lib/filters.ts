import {
  BHK_FILTER_OPTIONS,
  FURNISHING_OPTIONS,
  LISTING_TYPES,
  PROPERTY_CATEGORIES,
  PROPERTY_TYPES,
} from './constants';
import type { ListingType, PropertyCategory, PropertyStatus } from './constants';

export interface PublicFilters {
  q: string;
  listing_type: '' | ListingType;
  category: '' | PropertyCategory;
  property_type: string;
  bhk: string;
  location: string;
  locality: string;
  min_price: string;
  max_price: string;
  min_area: string;
  max_area: string;
  furnishing: string;
  /** '' = all currently available; possession availability values refine further. */
  availability: '' | 'ready_to_move' | 'immediate' | 'under_construction';
  sort: 'newest' | 'price_asc' | 'price_desc' | 'area_desc';
  view: 'grid' | 'list';
  page: number;
}

export interface AdminFilters {
  q: string;
  status: '' | PropertyStatus;
  listing_type: '' | ListingType;
  category: string;
  property_type: string;
  published: '' | 'published' | 'unpublished';
  sort: 'newest' | 'price_asc' | 'price_desc';
  page: number;
}

type SearchInput = URLSearchParams | Record<string, string | string[] | undefined>;

function getParam(input: SearchInput, key: string): string {
  if (input instanceof URLSearchParams) return (input.get(key) ?? '').trim();
  const val = input[key];
  if (Array.isArray(val)) return (val[0] ?? '').trim();
  return (val ?? '').trim();
}

function cleanDigitsParam(v: string): string {
  return /^\d+(\.\d+)?$/.test(v) ? v : '';
}

const VALID_PROPERTY_TYPES = new Set<string>(PROPERTY_TYPES.map((t) => t.value));
const VALID_BHK = new Set<string>(BHK_FILTER_OPTIONS.map((b) => b.value));
const VALID_FURNISHING = new Set<string>(FURNISHING_OPTIONS.map((f) => f.value));

export function parsePublicFilters(searchParams: SearchInput): PublicFilters {
  const lt = getParam(searchParams, 'listing_type');
  const cat = getParam(searchParams, 'category');
  const pt = getParam(searchParams, 'property_type');
  const bhk = getParam(searchParams, 'bhk');
  const furn = getParam(searchParams, 'furnishing');
  const avail = getParam(searchParams, 'availability');
  const sort = getParam(searchParams, 'sort');
  const view = getParam(searchParams, 'view');
  const rawPage = Number(getParam(searchParams, 'page'));

  return {
    q: getParam(searchParams, 'q').slice(0, 120),
    listing_type: (LISTING_TYPES as readonly string[]).includes(lt) ? (lt as ListingType) : '',
    category: (PROPERTY_CATEGORIES as readonly string[]).includes(cat) ? (cat as PropertyCategory) : '',
    property_type: VALID_PROPERTY_TYPES.has(pt) ? pt : '',
    bhk: VALID_BHK.has(bhk) ? bhk : '',
    location: getParam(searchParams, 'location').slice(0, 80),
    locality: getParam(searchParams, 'locality').slice(0, 80),
    min_price: cleanDigitsParam(getParam(searchParams, 'min_price')),
    max_price: cleanDigitsParam(getParam(searchParams, 'max_price')),
    min_area: cleanDigitsParam(getParam(searchParams, 'min_area')),
    max_area: cleanDigitsParam(getParam(searchParams, 'max_area')),
    furnishing: VALID_FURNISHING.has(furn) ? furn : '',
    availability: avail === 'ready_to_move' || avail === 'immediate' || avail === 'under_construction' ? avail : '',
    sort: sort === 'price_asc' || sort === 'price_desc' || sort === 'area_desc' ? sort : 'newest',
    view: view === 'list' ? 'list' : 'grid',
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
  };
}

export function serializePublicFilters(f: PublicFilters): string {
  const params = new URLSearchParams();
  const setIf = (key: string, value: string) => {
    if (value) params.set(key, value);
  };
  setIf('q', f.q.trim());
  setIf('listing_type', f.listing_type);
  setIf('category', f.category);
  setIf('property_type', f.property_type);
  setIf('bhk', f.bhk);
  setIf('location', f.location.trim());
  setIf('locality', f.locality.trim());
  setIf('min_price', f.min_price);
  setIf('max_price', f.max_price);
  setIf('min_area', f.min_area);
  setIf('max_area', f.max_area);
  setIf('furnishing', f.furnishing);
  setIf('availability', f.availability);
  if (f.sort !== 'newest') setIf('sort', f.sort);
  if (f.view !== 'grid') setIf('view', f.view);
  if (f.page > 1) params.set('page', String(f.page));
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function publicHref(params: PublicFilters, overrides?: Partial<PublicFilters>, includeView = true): string {
  const next: PublicFilters = { ...params, ...(overrides || {}) };
  if (!includeView) next.view = 'grid';
  return `/properties${serializePublicFilters(next)}`;
}

export function parseAdminFilters(searchParams: SearchInput): AdminFilters {
  const st = getParam(searchParams, 'status');
  const lt = getParam(searchParams, 'listing_type');
  const pub = getParam(searchParams, 'published');
  const sort = getParam(searchParams, 'sort');
  const rawPage = Number(getParam(searchParams, 'page'));
  return {
    q: getParam(searchParams, 'q').slice(0, 120),
    status: st === 'available' || st === 'sold' || st === 'rented' || st === 'reserved' || st === 'unavailable' ? st : '',
    listing_type: (LISTING_TYPES as readonly string[]).includes(lt) ? (lt as ListingType) : '',
    category: getParam(searchParams, 'category'),
    property_type: VALID_PROPERTY_TYPES.has(getParam(searchParams, 'property_type')) ? getParam(searchParams, 'property_type') : '',
    published: pub === 'published' || pub === 'unpublished' ? pub : '',
    sort: sort === 'price_asc' || sort === 'price_desc' ? sort : 'newest',
    page: Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1,
  };
}

export function adminPropertiesHref(filters: AdminFilters, overrides?: Partial<AdminFilters>): string {
  const f = { ...filters, ...overrides };
  const params = new URLSearchParams();
  if (f.q.trim()) params.set('q', f.q.trim());
  if (f.status) params.set('status', f.status);
  if (f.listing_type) params.set('listing_type', f.listing_type);
  if (f.category) params.set('category', f.category);
  if (f.property_type) params.set('property_type', f.property_type);
  if (f.published) params.set('published', f.published);
  if (f.sort !== 'newest') params.set('sort', f.sort);
  if (f.page > 1) params.set('page', String(f.page));
  const s = params.toString();
  return `/admin/properties${s ? `?${s}` : ''}`;
}

/** Escapes characters special in PostgREST filter strings or wildcards. */
export function sanitizeSearchTerm(value: string): string {
  return value
    .replace(/[%,().\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

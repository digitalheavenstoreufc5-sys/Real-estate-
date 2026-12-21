import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import PropertyCard from '@/components/PropertyCard';
import { SortSelect } from '@/components/FilterControls';
import {
  BHK_FILTER_OPTIONS,
  CATEGORY_LABELS,
  FURNISHING_OPTIONS,
  LISTING_TYPE_LABELS,
  POSSESSION_OPTIONS,
  PROPERTY_TYPES,
  PROPERTY_CATEGORIES,
  LISTING_TYPES,
} from '@/lib/constants';
import { publicHref, parsePublicFilters, serializePublicFilters, type PublicFilters } from '@/lib/filters';
import {
  PUBLIC_PAGE_SIZE,
  fetchPublicLocationSuggestions,
  fetchPublicProperties,
  getPublicSiteSettings,
} from '@/lib/public-properties';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Available Properties for Sale, Rent & Lease',
  description: 'Browse all currently available residential, commercial and industrial properties.',
};

export default async function PublicPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    // Never allow URL params to control public property status — catalogue is always 'available'.
    if (k === 'status' || k === 'is_published') continue;
    const val = Array.isArray(v) ? v[0] : v;
    if (val) params.set(k, val);
  }
  const filters = parsePublicFilters(params);

  const [result, settings, suggestions] = await Promise.all([
    fetchPublicProperties(filters, PUBLIC_PAGE_SIZE),
    getPublicSiteSettings(),
    fetchPublicLocationSuggestions(),
  ]);

  const totalPages = Math.max(1, Math.ceil(result.count / PUBLIC_PAGE_SIZE));
  const detailFilters: PublicFilters = { ...filters };

  const activeChips: { label: string; href: string }[] = [];
  if (filters.listing_type) activeChips.push({ label: LISTING_TYPE_LABELS[filters.listing_type], href: publicHref(filters, { listing_type: '', page: 1 }) });
  if (filters.category) activeChips.push({ label: CATEGORY_LABELS[filters.category], href: publicHref(filters, { category: '', page: 1 }) });
  if (filters.property_type) {
    const pt = PROPERTY_TYPES.find((t) => t.value === filters.property_type);
    activeChips.push({ label: pt?.label || filters.property_type, href: publicHref(filters, { property_type: '', page: 1 }) });
  }
  if (filters.bhk) activeChips.push({ label: filters.bhk === '5' ? '5+ BHK' : `${filters.bhk} BHK`, href: publicHref(filters, { bhk: '', page: 1 }) });
  if (filters.location) activeChips.push({ label: `Area: ${filters.location}`, href: publicHref(filters, { location: '', page: 1 }) });
  if (filters.locality) activeChips.push({ label: `Locality: ${filters.locality}`, href: publicHref(filters, { locality: '', page: 1 }) });
  if (filters.min_price) activeChips.push({ label: `Min ₹${Number(filters.min_price).toLocaleString('en-IN')}`, href: publicHref(filters, { min_price: '', page: 1 }) });
  if (filters.max_price) activeChips.push({ label: `Max ₹${Number(filters.max_price).toLocaleString('en-IN')}`, href: publicHref(filters, { max_price: '', page: 1 }) });
  if (filters.min_area) activeChips.push({ label: `Min ${filters.min_area} sq.ft.`, href: publicHref(filters, { min_area: '', page: 1 }) });
  if (filters.max_area) activeChips.push({ label: `Max ${filters.max_area} sq.ft.`, href: publicHref(filters, { max_area: '', page: 1 }) });
  if (filters.furnishing) {
    const f = FURNISHING_OPTIONS.find((o) => o.value === filters.furnishing);
    activeChips.push({ label: f?.label || filters.furnishing, href: publicHref(filters, { furnishing: '', page: 1 }) });
  }
  if (filters.availability) {
    const a = POSSESSION_OPTIONS.find((o) => o.value === filters.availability);
    activeChips.push({ label: a?.label || filters.availability, href: publicHref(filters, { availability: '', page: 1 }) });
  }
  if (filters.q) activeChips.push({ label: `"${filters.q}"`, href: publicHref(filters, { q: '', page: 1 }) });

  return (
    <div className="container-site py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl" data-testid="catalogue-title">
          Available Properties
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Showing published listings currently marked Available. Sold, rented, reserved and unpublished listings are never shown here.
        </p>

        {/* Quick purpose & category chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href={publicHref(filters, { listing_type: '', page: 1 })}
            className={`chip px-3 py-1.5 ${!filters.listing_type ? 'bg-brand-800 text-white' : 'bg-white text-stone-700 ring-1 ring-sand-200'}`}
            data-testid="quick-lt-all"
          >
            All Purposes
          </Link>
          {LISTING_TYPES.map((lt) => (
            <Link
              key={lt}
              href={publicHref(filters, { listing_type: lt, page: 1 })}
              className={`chip px-3 py-1.5 ${filters.listing_type === lt ? 'bg-brand-800 text-white' : 'bg-white text-stone-700 ring-1 ring-sand-200 hover:bg-sand-100'}`}
              data-testid={`quick-lt-${lt}`}
            >
              {LISTING_TYPE_LABELS[lt]}
            </Link>
          ))}
          <span className="mx-1 hidden h-4 w-px bg-sand-200 sm:inline-block" />
          {PROPERTY_CATEGORIES.map((c) => (
            <Link
              key={c}
              href={publicHref(filters, { category: filters.category === c ? '' : c, page: 1 })}
              className={`chip px-3 py-1.5 ${filters.category === c ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 ring-1 ring-sand-200 hover:bg-sand-100'}`}
              data-testid={`quick-cat-${c}`}
            >
              {CATEGORY_LABELS[c]}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <details open className="card overflow-hidden">
            <summary className="flex cursor-pointer items-center justify-between bg-sand-100 px-4 py-3 text-sm font-bold text-stone-900 [&::-webkit-details-marker]:hidden">
              Filter Properties
              <Link href="/properties" className="text-xs font-semibold text-brand-700 hover:underline" data-testid="reset-filters">
                Reset all
              </Link>
            </summary>

            <form action="/properties" method="get" className="space-y-4 p-4" data-testid="filters-form">
              <input type="hidden" name="view" value={filters.view} />
              {filters.sort !== 'newest' ? <input type="hidden" name="sort" value={filters.sort} /> : null}

              <div>
                <label className="label" htmlFor="filter-q">Search</label>
                <input
                  id="filter-q"
                  type="search"
                  name="q"
                  defaultValue={filters.q}
                  className="input"
                  placeholder="BHK, society, title, ID..."
                />
              </div>

              <div>
                <label className="label" htmlFor="filter-lt">Sale / Rent / Lease</label>
                <select id="filter-lt" name="listing_type" defaultValue={filters.listing_type} className="input">
                  <option value="">All purposes</option>
                  {LISTING_TYPES.map((lt) => (
                    <option key={lt} value={lt}>{LISTING_TYPE_LABELS[lt]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="filter-cat">Category</label>
                <select id="filter-cat" name="category" defaultValue={filters.category} className="input">
                  <option value="">All categories</option>
                  {PROPERTY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="filter-pt">Property Type</label>
                <select id="filter-pt" name="property_type" defaultValue={filters.property_type} className="input">
                  <option value="">All property types</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="filter-bhk">BHK</label>
                <select id="filter-bhk" name="bhk" defaultValue={filters.bhk} className="input">
                  <option value="">Any BHK</option>
                  {BHK_FILTER_OPTIONS.map((b) => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="filter-location">Location (City / Area)</label>
                <input
                  id="filter-location"
                  type="text"
                  name="location"
                  defaultValue={filters.location}
                  list="location-suggestions"
                  className="input"
                  placeholder="e.g. Pune, Mumbai, Thane"
                />
              </div>

              <div>
                <label className="label" htmlFor="filter-locality">Locality</label>
                <input
                  id="filter-locality"
                  type="text"
                  name="locality"
                  defaultValue={filters.locality}
                  list="locality-suggestions"
                  className="input"
                  placeholder="e.g. Baner, Andheri West"
                />
              </div>

              <datalist id="location-suggestions">
                {suggestions.cities.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <datalist id="locality-suggestions">
                {suggestions.localities.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>

              <div>
                <span className="label">Price Range (₹)</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    name="min_price"
                    aria-label="Minimum price"
                    placeholder="Min"
                    defaultValue={filters.min_price}
                    className="input"
                    min={0}
                  />
                  <input
                    type="number"
                    name="max_price"
                    aria-label="Maximum price"
                    placeholder="Max"
                    defaultValue={filters.max_price}
                    className="input"
                    min={0}
                  />
                </div>
              </div>

              <div>
                <span className="label">Area (sq.ft.)</span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    name="min_area"
                    aria-label="Minimum area"
                    placeholder="Min"
                    defaultValue={filters.min_area}
                    className="input"
                    min={0}
                  />
                  <input
                    type="number"
                    name="max_area"
                    aria-label="Maximum area"
                    placeholder="Max"
                    defaultValue={filters.max_area}
                    className="input"
                    min={0}
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="filter-furnishing">Furnishing</label>
                <select id="filter-furnishing" name="furnishing" defaultValue={filters.furnishing} className="input">
                  <option value="">Any furnishing</option>
                  {FURNISHING_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label" htmlFor="filter-availability">Possession Availability</label>
                <select id="filter-availability" name="availability" defaultValue={filters.availability} className="input">
                  <option value="">All available listings</option>
                  {POSSESSION_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <button type="submit" className="btn-primary btn-md w-full" data-testid="apply-filters">
                Apply Filters
              </button>
            </form>
          </details>
        </aside>

        <div className="lg:col-span-9">
          <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-sm font-bold text-stone-900" data-testid="results-count">
                {result.count.toLocaleString('en-IN')} {result.count === 1 ? 'property' : 'properties'} available
              </p>
              <p className="text-xs text-stone-500">
                Page {Math.min(filters.page, totalPages)} of {totalPages}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SortSelect filters={detailFilters} />
              <div className="flex rounded-xl border border-stone-200 p-1" role="group" aria-label="View mode">
                <Link
                  href={publicHref(filters, { view: 'grid', page: 1 })}
                  aria-label="Grid view"
                  title="Grid view"
                  data-testid="view-grid"
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${filters.view === 'grid' ? 'bg-brand-700 text-white' : 'text-stone-600 hover:bg-sand-100'}`}
                >
                  Grid
                </Link>
                <Link
                  href={publicHref(filters, { view: 'list', page: 1 })}
                  aria-label="List view"
                  title="List view"
                  data-testid="view-list"
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${filters.view === 'list' ? 'bg-brand-700 text-white' : 'text-stone-600 hover:bg-sand-100'}`}
                >
                  List
                </Link>
              </div>
            </div>
          </div>

          {activeChips.length > 0 ? (
            <div className="mb-5 flex flex-wrap items-center gap-2" data-testid="active-filters">
              {activeChips.map((chip) => (
                <Link
                  key={chip.label}
                  href={chip.href}
                  className="chip bg-brand-50 text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
                >
                  {chip.label} ✕
                </Link>
              ))}
            </div>
          ) : null}

          {result.error ? (
            <div className="card border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800" role="alert">
              {result.error}
            </div>
          ) : result.properties.length === 0 ? (
            <div className="card flex flex-col items-center justify-center p-12 text-center" data-testid="empty-results">
              <Home className="h-12 w-12 text-brand-300" />
              <h2 className="mt-4 text-lg font-bold text-stone-900">No properties match your filters</h2>
              <p className="mt-1 max-w-md text-sm text-stone-600">
                Try widening your budget, area or locality — only properties currently available appear here.
              </p>
              <Link href="/properties" className="btn-primary btn-md mt-6">Clear filters & view all</Link>
            </div>
          ) : (
            <div
              data-testid="property-results"
              data-view={filters.view}
              className={filters.view === 'list' ? 'space-y-4' : 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3'}
            >
              {result.properties.map((p) => (
                <PropertyCard key={p.id} property={p} whatsappNumber={settings.whatsapp_number} view={filters.view} />
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {filters.page > 1 ? (
                <Link href={publicHref(filters, { page: filters.page - 1 })} className="btn-secondary btn-sm">
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Link>
              ) : null}
              {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 10).map((num) => (
                <Link
                  key={num}
                  href={`/properties${serializePublicFilters({ ...filters, page: num })}`}
                  className={`rounded-lg px-3 py-2 text-xs font-bold ${num === filters.page ? 'bg-brand-700 text-white' : 'bg-white text-stone-700 ring-1 ring-sand-200'}`}
                >
                  {num}
                </Link>
              ))}
              {filters.page < totalPages ? (
                <Link href={publicHref(filters, { page: filters.page + 1 })} className="btn-secondary btn-sm">
                  Next <ChevronRight className="h-4 w-4" />
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

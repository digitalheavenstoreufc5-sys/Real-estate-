import Link from 'next/link';
import { Plus } from 'lucide-react';
import { ADMIN_PAGE_SIZE, fetchAdminProperties } from '@/lib/admin-properties';
import { adminPropertiesHref, parseAdminFilters } from '@/lib/filters';
import {
  CATEGORY_LABELS,
  LISTING_TYPE_LABELS,
  LISTING_TYPES,
  PROPERTY_CATEGORIES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  STATUS_LABELS,
} from '@/lib/constants';
import AdminPropertiesTable from '@/components/admin/AdminPropertiesTable';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Manage All Properties — Admin' };

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(raw)) {
    const val = Array.isArray(v) ? v[0] : v;
    if (val !== undefined) params.set(k, val);
  }
  const filters = parseAdminFilters(params);
  const result = await fetchAdminProperties(filters);
  const totalPages = Math.max(1, Math.ceil(result.count / ADMIN_PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">All Properties</h1>
          <p className="mt-1 text-sm text-stone-600">
            Search and filter across <strong>all statuses</strong> (Available, Sold, Rented, Reserved, Unavailable) and <strong>published/unpublished</strong> listings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/import" className="btn-secondary btn-md">WhatsApp Import</Link>
          <Link href="/admin/properties/new" className="btn-primary btn-md" data-testid="admin-add-property">
            <Plus className="h-4 w-4" /> Add Property
          </Link>
        </div>
      </div>

      <form action="/admin/properties" method="get" className="card p-4 sm:p-5" data-testid="admin-filters-form">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="admin-q">Search title, locality, city or Property ID</label>
            <input id="admin-q" type="search" name="q" defaultValue={filters.q} className="input" placeholder="e.g. Baner, REP-1005, Shop..." />
          </div>
          <div>
            <label className="label" htmlFor="admin-status">Status</label>
            <select id="admin-status" name="status" defaultValue={filters.status} className="input" data-testid="admin-filter-status">
              <option value="">All statuses</option>
              {PROPERTY_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="admin-published">Published State</label>
            <select id="admin-published" name="published" defaultValue={filters.published} className="input" data-testid="admin-filter-published">
              <option value="">All (published & unpublished)</option>
              <option value="published">Published only</option>
              <option value="unpublished">Unpublished / Drafts only</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="admin-lt">Sale / Rent / Lease</label>
            <select id="admin-lt" name="listing_type" defaultValue={filters.listing_type} className="input">
              <option value="">All purposes</option>
              {LISTING_TYPES.map((lt) => (
                <option key={lt} value={lt}>{LISTING_TYPE_LABELS[lt]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="admin-cat">Category</label>
            <select id="admin-cat" name="category" defaultValue={filters.category} className="input">
              <option value="">All categories</option>
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="admin-pt">Property Type</label>
            <select id="admin-pt" name="property_type" defaultValue={filters.property_type} className="input">
              <option value="">All types</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="admin-sort">Sort</label>
            <select id="admin-sort" name="sort" defaultValue={filters.sort} className="input">
              <option value="newest">Newest first</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone-600" data-testid="admin-count">
            Found <strong>{result.count}</strong> matching properties
          </p>
          <div className="flex gap-2">
            <Link href="/admin/properties" className="btn-secondary btn-sm">Clear filters</Link>
            <button type="submit" className="btn-primary btn-sm" data-testid="admin-apply-filters">Apply Filters</button>
          </div>
        </div>
      </form>

      {result.error ? (
        <div className="card border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">{result.error}</div>
      ) : null}

      <AdminPropertiesTable properties={result.properties} />

      {totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-3" aria-label="Admin pagination">
          {filters.page > 1 ? (
            <Link href={adminPropertiesHref(filters, { page: filters.page - 1 })} className="btn-secondary btn-sm">← Previous</Link>
          ) : null}
          <span className="text-xs font-semibold text-stone-600">Page {filters.page} of {totalPages}</span>
          {filters.page < totalPages ? (
            <Link href={adminPropertiesHref(filters, { page: filters.page + 1 })} className="btn-secondary btn-sm">Next →</Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

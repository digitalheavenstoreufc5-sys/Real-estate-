import Link from 'next/link';
import { ExternalLink, MessageSquare, Plus, Settings } from 'lucide-react';
import { fetchAdminProperties, fetchAdminStats } from '@/lib/admin-properties';
import { formatPrice, listingTypeLabel, statusLabel } from '@/lib/format';
import { STATUS_BADGE_CLASSES, type PropertyStatus } from '@/lib/constants';
import type { AdminFilters } from '@/lib/filters';

export const dynamic = 'force-dynamic';

const ADMIN_DEFAULTS: AdminFilters = {
  q: '',
  status: '',
  listing_type: '',
  category: '',
  property_type: '',
  published: '',
  sort: 'newest',
  page: 1,
};

export default async function AdminDashboardPage() {
  const [stats, recent] = await Promise.all([fetchAdminStats(), fetchAdminProperties(ADMIN_DEFAULTS)]);

  const cards = [
    { label: 'Total Properties', value: stats.total, href: '/admin/properties', cls: 'bg-brand-800 text-white', testid: 'stat-total' },
    { label: 'Available', value: stats.available, href: '/admin/properties?status=available', cls: 'bg-emerald-600 text-white', testid: 'stat-available' },
    { label: 'Sold', value: stats.sold, href: '/admin/properties?status=sold', cls: 'bg-rose-700 text-white', testid: 'stat-sold' },
    { label: 'Rented', value: stats.rented, href: '/admin/properties?status=rented', cls: 'bg-indigo-700 text-white', testid: 'stat-rented' },
    { label: 'Reserved', value: stats.reserved, href: '/admin/properties?status=reserved', cls: 'bg-amber-500 text-stone-950', testid: 'stat-reserved' },
    { label: 'Unavailable', value: stats.unavailable, href: '/admin/properties?status=unavailable', cls: 'bg-stone-600 text-white', testid: 'stat-unavailable' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-stone-600">
            Full inventory overview — all statuses and published/unpublished listings appear below.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/properties/new" className="btn-primary btn-md" data-testid="dash-add-property">
            <Plus className="h-4 w-4" /> Add Property
          </Link>
          <Link href="/admin/import" className="btn-secondary btn-md" data-testid="dash-import">
            <MessageSquare className="h-4 w-4 text-brand-700" /> WhatsApp Import
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6" data-testid="stats-grid">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className={`rounded-2xl p-4 shadow-sm transition hover:scale-[1.02] sm:p-5 ${c.cls}`} data-testid={c.testid}>
            <p className="text-xs font-semibold opacity-90">{c.label}</p>
            <p className="mt-2 text-3xl font-extrabold" data-testid={`${c.testid}-value`}>{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link href="/admin/import" className="card flex items-start gap-3 p-5 transition hover:border-brand-300 hover:shadow">
          <span className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800"><MessageSquare className="h-5 w-5" /></span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">WhatsApp Importer</h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">Paste English, हिन्दी or Hinglish broker messages and import multiple listings in seconds.</p>
          </div>
        </Link>
        <Link href="/admin/properties" className="card flex items-start gap-3 p-5 transition hover:border-brand-300 hover:shadow">
          <span className="rounded-xl bg-brand-100 p-2.5 text-brand-800"><ExternalLink className="h-5 w-5" /></span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">Manage Inventory ({stats.unpublished} unpublished)</h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">Search & filter every property, change status, publish/unpublish or add photos.</p>
          </div>
        </Link>
        <Link href="/admin/settings" className="card flex items-start gap-3 p-5 transition hover:border-brand-300 hover:shadow">
          <span className="rounded-xl bg-amber-100 p-2.5 text-amber-900"><Settings className="h-5 w-5" /></span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">WhatsApp & Site Settings</h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">Set the WhatsApp number used in enquiry buttons and edit homepage headlines.</p>
          </div>
        </Link>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-sand-200 px-5 py-4">
          <h2 className="text-base font-bold text-stone-900">Recently Added Properties</h2>
          <Link href="/admin/properties" className="text-xs font-bold text-brand-700 hover:underline">View all →</Link>
        </div>
        {recent.properties.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-600">
            No properties added yet. Start with <Link href="/admin/import" className="font-bold text-brand-700 underline">WhatsApp Import</Link> or <Link href="/admin/properties/new" className="font-bold text-brand-700 underline">Add Property</Link>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand-50 text-xs font-semibold text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Property</th>
                  <th className="px-4 py-3">Purpose</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Visibility</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {recent.properties.slice(0, 8).map((p) => {
                  const loc = [p.locality, p.city].filter(Boolean).join(', ');
                  return (
                    <tr key={p.id} className="hover:bg-sand-50/60">
                      <td className="px-5 py-3.5">
                        <Link href={`/admin/properties/${p.id}/edit`} className="font-bold text-stone-900 hover:text-brand-700">{p.title}</Link>
                        <p className="mt-0.5 text-xs text-stone-500">{p.property_code}{loc ? ` · ${loc}` : ''}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-700">{listingTypeLabel(p.listing_type) || '—'}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-stone-900">{formatPrice(p)}</td>
                      <td className="px-4 py-3">
                        <span className={`chip ${STATUS_BADGE_CLASSES[p.status as PropertyStatus] || ''}`}>{statusLabel(p.status)}</span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {p.is_published ? (
                          <span className="font-semibold text-emerald-700">Published</span>
                        ) : (
                          <span className="text-stone-500">Draft</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link href={`/admin/properties/${p.id}/edit`} className="text-xs font-bold text-brand-700 hover:underline">Edit</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

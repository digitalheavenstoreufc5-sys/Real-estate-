'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import {
  PROPERTY_STATUSES,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  type PropertyStatus,
} from '@/lib/constants';
import { formatPrice, listingTypeLabel, statusLabel } from '@/lib/format';
import { sortedImages, type Property } from '@/lib/types';
import {
  bulkUpdatePropertiesAction,
  deletePropertyAction,
  togglePropertyPublishedAction,
  updatePropertyStatusAction,
} from '@/app/admin/actions';

export default function AdminPropertiesTable({ properties }: { properties: Property[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bulkStatus, setBulkStatus] = useState<string>('available');
  const [busyRow, setBusyRow] = useState<string | null>(null);

  function toggleSelect(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAll() {
    if (selected.length === properties.length) setSelected([]);
    else setSelected(properties.map((p) => p.id));
  }

  async function changeStatus(p: Property, status: string) {
    setBusyRow(p.id);
    setFeedback(null);
    const res = await updatePropertyStatusAction(p.id, status);
    setBusyRow(null);
    if (!res.ok) setFeedback({ type: 'err', text: res.error || 'Status update failed' });
    else setFeedback({ type: 'ok', text: `${p.property_code} marked ${statusLabel(status)}` });
    router.refresh();
  }

  async function togglePublish(p: Property) {
    setBusyRow(p.id);
    setFeedback(null);
    const res = await togglePropertyPublishedAction(p.id, !p.is_published);
    setBusyRow(null);
    if (!res.ok) setFeedback({ type: 'err', text: res.error || 'Could not update publish state' });
    else setFeedback({ type: 'ok', text: `${p.property_code} ${!p.is_published ? (p.status === 'available' ? 'published and visible publicly' : 'published but hidden until status is Available') : 'unpublished and hidden from the public'}` });
    router.refresh();
  }

  async function doDelete(p: Property) {
    setBusyRow(p.id);
    const res = await deletePropertyAction(p.id);
    setBusyRow(null);
    setConfirmDeleteId(null);
    if (!res.ok) setFeedback({ type: 'err', text: res.error || 'Delete failed' });
    else setFeedback({ type: 'ok', text: `Deleted ${p.property_code}` });
    router.refresh();
  }

  async function applyBulk(mode: 'status' | 'publish' | 'unpublish') {
    if (!selected.length) {
      setFeedback({ type: 'err', text: 'Select at least one property first.' });
      return;
    }
    const patch =
      mode === 'status'
        ? { status: bulkStatus }
        : { is_published: mode === 'publish' };
    const res = await bulkUpdatePropertiesAction(selected, patch);
    if (!res.ok) setFeedback({ type: 'err', text: res.error || 'Bulk update failed' });
    else {
      setFeedback({ type: 'ok', text: `Updated ${res.updated} properties` });
      setSelected([]);
    }
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {feedback ? (
        <div
          role="status"
          data-testid="admin-feedback"
          className={`rounded-xl px-4 py-3 text-xs font-semibold ${
            feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {selected.length > 0 ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 border-brand-200 bg-brand-50/80 p-3" data-testid="bulk-bar">
          <span className="text-xs font-bold text-brand-900">{selected.length} selected</span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="input w-auto py-1.5 text-xs"
              aria-label="Bulk status"
              data-testid="bulk-status-select"
            >
              {PROPERTY_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            <button type="button" onClick={() => applyBulk('status')} className="btn-primary btn-sm" data-testid="bulk-status-apply">
              Set Status
            </button>
            <button type="button" onClick={() => applyBulk('publish')} className="btn-secondary btn-sm" data-testid="bulk-publish">
              Publish
            </button>
            <button type="button" onClick={() => applyBulk('unpublish')} className="btn-secondary btn-sm" data-testid="bulk-unpublish">
              Unpublish
            </button>
          </div>
        </div>
      ) : null}

      {properties.length === 0 ? (
        <div className="card p-10 text-center text-sm text-stone-600" data-testid="admin-properties-empty">
          No properties found for these filters. <Link href="/admin/properties" className="font-bold text-brand-700 underline">Clear filters</Link>
        </div>
      ) : (
        <div className="card overflow-x-auto" data-testid="admin-properties-table-wrap">
          <table className="w-full min-w-[980px] text-left text-sm" data-testid="admin-properties-table">
            <thead className="bg-sand-50 text-[11px] font-bold tracking-wide text-stone-500 uppercase">
              <tr>
                <th className="px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={selected.length === properties.length && properties.length > 0}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded text-brand-700"
                  />
                </th>
                <th className="px-3 py-3">Property</th>
                <th className="px-3 py-3">Purpose</th>
                <th className="px-3 py-3">Price</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Published</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {properties.map((p) => {
                const imgs = sortedImages(p);
                const loc = [p.locality, p.city].filter(Boolean).join(', ');
                const publicPath = `/properties/${encodeURIComponent(p.slug || p.property_code)}`;
                return (
                  <tr
                    key={p.id}
                    className={`align-middle hover:bg-sand-50/70 ${busyRow === p.id ? 'opacity-60' : ''}`}
                    data-property-code={p.property_code}
                    data-row-id={p.id}
                  >
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.property_code}`}
                        checked={selected.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        className="h-4 w-4 rounded text-brand-700"
                        data-testid={`select-${p.property_code}`}
                      />
                    </td>
                    <td className="max-w-xs px-3 py-3">
                      <div className="flex items-start gap-3">
                        {imgs[0]?.url ? (
                          <img src={imgs[0].url} alt="" className="h-12 w-14 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg bg-sand-100 text-[10px] font-semibold text-stone-400">
                            No photo
                          </div>
                        )}
                        <div className="min-w-0">
                          <Link href={`/admin/properties/${p.id}/edit`} className="line-clamp-2 font-bold text-stone-900 hover:text-brand-700">
                            {p.title}
                          </Link>
                          <p className="mt-0.5 text-[11px] font-semibold text-stone-500">
                            <span className="font-mono">{p.property_code}</span>
                            {loc ? ` · ${loc}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs font-medium text-stone-700">{listingTypeLabel(p.listing_type) || '—'}</td>
                    <td className="px-3 py-3 text-xs font-bold text-stone-900">{formatPrice(p)}</td>
                    <td className="px-3 py-3">
                      <span className={`chip mb-1.5 ${STATUS_BADGE_CLASSES[p.status as PropertyStatus] || ''}`}>
                        {statusLabel(p.status)}
                      </span>
                      <select
                        aria-label={`Status for ${p.property_code}`}
                        value={p.status}
                        onChange={(e) => changeStatus(p, e.target.value)}
                        className="block w-32 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-semibold"
                        data-testid={`status-select-${p.property_code}`}
                      >
                        {PROPERTY_STATUSES.map((s) => (
                          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => togglePublish(p)}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          p.is_published ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200' : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                        data-testid={`publish-btn-${p.property_code}`}
                        title="Click to toggle public publication"
                      >
                        {p.is_published ? 'Published ✓' : 'Publish'}
                      </button>
                      <p className="mt-1 text-[11px] text-stone-600">{!p.is_published ? 'Hidden · click to publish' : p.status === 'available' ? 'Visible publicly' : 'Hidden · not Available'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/properties/${p.id}/edit`}
                          className="btn-secondary btn-sm inline-flex items-center gap-1"
                          data-testid={`edit-${p.property_code}`}
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </Link>
                        <Link
                          href={publicPath}
                          target="_blank"
                          className="btn-secondary btn-sm"
                          title="Open public URL (only loads if published & available)"
                          data-testid={`public-link-${p.property_code}`}
                        >
                          Public ↗
                        </Link>
                        {confirmDeleteId === p.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => doDelete(p)}
                              className="btn-danger btn-sm"
                              data-testid={`confirm-delete-${p.property_code}`}
                            >
                              Confirm
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="btn-secondary btn-sm">
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(p.id);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Delete ${p.property_code}`}
                            title="Delete property"
                            data-testid={`delete-${p.property_code}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

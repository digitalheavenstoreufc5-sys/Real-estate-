'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle2, FileText, Sparkles, Wand2 } from 'lucide-react';
import PropertyFieldsForm from '@/components/PropertyFieldsForm';
import { parseWhatsAppMessage } from '@/lib/importer/parser';
import type { ImporterSample } from '@/lib/importer/samples';
import type { ImportBatch, ImportDraft, PrivateDraftFields, PropertyFieldsData } from '@/lib/types';
import { importDraftsAction, type ImportActionResult } from '@/app/admin/actions';
import { formatDate } from '@/lib/format';

const FIELD_LABELS: Record<string, string> = {
  listing_type: 'Sale/Rent/Lease',
  category: 'Category',
  property_type: 'Property type',
  bhk: 'BHK',
  area_sqft: 'Area',
  area_type: 'Area type',
  price: 'Price',
  price_on_request: 'Price on request',
  deposit: 'Deposit',
  deposit_terms: 'Deposit terms',
  maintenance: 'Maintenance',
  furnishing: 'Furnishing',
  floor_number: 'Floor',
  total_floors: 'Total floors',
  parking: 'Parking',
  facing: 'Facing',
  possession_status: 'Availability',
  locality: 'Locality',
  city: 'City',
  state: 'State',
  pincode: 'Pincode',
  landmark: 'Landmark',
  address: 'Address',
  amenities: 'Amenities',
  tenant_preference: 'Tenant preference',
  brokerage: 'Brokerage',
  other_details: 'Other details',
};

const TRACKED_FIELDS = [
  'listing_type', 'property_type', 'bhk', 'price', 'deposit', 'area_sqft',
  'furnishing', 'floor_number', 'parking', 'locality', 'city', 'facing', 'amenities',
];

export default function ImporterClient({
  samples,
  recentBatches,
}: {
  samples: ImporterSample[];
  recentBatches: ImportBatch[];
}) {
  const [rawText, setRawText] = useState('');
  const [drafts, setDrafts] = useState<ImportDraft[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [parseNote, setParseNote] = useState('');
  const [result, setResult] = useState<ImportActionResult | null>(null);

  function runParse(text: string) {
    setResult(null);
    if (!text.trim()) {
      setDrafts([]);
      setSelectedIds([]);
      setParseNote('Paste at least one WhatsApp message to parse.');
      return;
    }
    const parsed = parseWhatsAppMessage(text);
    setDrafts(parsed);
    setSelectedIds(parsed.map((d) => d.localId));
    setParseNote(
      parsed.length
        ? `Detected ${parsed.length} propert${parsed.length === 1 ? 'y' : 'ies'}. Review and edit fields below before importing. Fields not mentioned in the message are left blank.`
        : 'No property details could be recognised in that text. You can still type details manually below.',
    );
    if (parsed.length === 0) {
      // Keep manual entry possible when user pastes unstructured text without keywords.
    }
  }

  function updateDraft(localId: string, data: PropertyFieldsData) {
    setDrafts((prev) => prev.map((d) => (d.localId === localId ? { ...d, data } : d)));
  }

  function updatePrivate(localId: string, privateData: PrivateDraftFields) {
    setDrafts((prev) => prev.map((d) => (d.localId === localId ? { ...d, privateData } : d)));
  }

  function toggleSelect(localId: string) {
    setSelectedIds((prev) =>
      prev.includes(localId) ? prev.filter((id) => id !== localId) : [...prev, localId],
    );
  }

  function setPublishForSelected(val: boolean) {
    setDrafts((prev) =>
      prev.map((d) => (selectedIds.includes(d.localId) ? { ...d, data: { ...d.data, is_published: val } } : d)),
    );
  }

  async function handleImport() {
    const chosen = drafts.filter((d) => selectedIds.includes(d.localId));
    if (!chosen.length || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await importDraftsAction({ drafts: chosen, rawText });
      setResult(res);
      const doneLocalIds = new Set(res.imported.map((i) => i.localId));
      setDrafts((prev) => prev.filter((d) => !doneLocalIds.has(d.localId)));
      setSelectedIds((prev) => prev.filter((id) => !doneLocalIds.has(id)));
    } catch (err) {
      setResult({
        ok: false,
        importedCount: 0,
        imported: [],
        errors: {},
        error: (err as Error)?.message || 'Import failed unexpectedly.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">WhatsApp Property Importer</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-stone-600">
          Paste one or many broker messages in <strong>English</strong>, <strong>हिन्दी (Devanagari)</strong> or <strong>Hinglish</strong>.
          Our parser pulls out property type, BHK, Sale/Rent/Lease, location, price, deposit, area, furnishing, floor, parking, amenities and private broker contact details.
          <strong> Nothing is guessed:</strong> fields missing from the message stay empty for you to fill or leave blank.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <strong>Imported listings are drafts by default.</strong> Review each listing, select Sale / Rent / Lease where known, and choose “Publish on public website” before importing, or publish it later from All Properties. Only published listings marked Available appear publicly.
      </div>

      {/* Input card */}
      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="wa-raw-input" className="text-base font-bold text-stone-900">Paste WhatsApp Message(s)</label>
          <div className="flex flex-wrap gap-2" data-testid="sample-buttons">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setRawText(s.text);
                  runParse(s.text);
                }}
                className="btn-secondary btn-sm"
                data-testid={`sample-${s.id}`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          id="wa-raw-input"
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          rows={9}
          className="input mt-3 font-mono text-xs leading-relaxed sm:text-sm"
          placeholder={"Paste WhatsApp chat export or broker messages here...\nExample:\n1) 2 BHK Flat for Rent in Baner, Pune — ₹32,000/month, deposit 2 months, 1100 sqft carpet, semi furnished, 5th floor, covered parking.\n2) Office space for sale in Andheri East, 1200 sq.ft, 1.4 Cr"}
          data-testid="whatsapp-input"
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone-500">
            Supports: BHK/RK, cr / lakh / lac / L / k, sqft / sq.ft, FL / GF / FF, semi-furn / unfurn, kiraya, bikri, लीज, लाख, करोड़. Multiple images can be added after importing.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setRawText('');
                setDrafts([]);
                setSelectedIds([]);
                setParseNote('');
                setResult(null);
              }}
              className="btn-secondary btn-md"
              data-testid="importer-clear"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => runParse(rawText)}
              className="btn-primary btn-md"
              data-testid="parse-whatsapp-btn"
            >
              <Wand2 className="h-4 w-4" /> Parse & Preview Properties
            </button>
          </div>
        </div>

        {parseNote ? (
          <p className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-900" data-testid="parse-note">
            {parseNote}
          </p>
        ) : null}
      </section>

      {/* Import result summary */}
      {result ? (
        <section
          className={`rounded-2xl border p-5 shadow-sm ${result.ok ? 'border-emerald-300 bg-emerald-50' : 'border-rose-300 bg-rose-50'}`}
          role="status"
          data-testid="import-result"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className={`h-5 w-5 ${result.ok ? 'text-emerald-700' : 'text-rose-600'}`} />
            <h2 className="text-base font-extrabold text-stone-900">
              {result.ok
                ? `Imported ${result.importedCount} propert${result.importedCount === 1 ? 'y' : 'ies'} successfully!`
                : 'Import failed'}
            </h2>
          </div>
          {result.error ? <p className="mt-1 text-sm text-rose-800">{result.error}</p> : null}
          {result.imported.length ? (
            <ul className="mt-3 space-y-1.5 text-xs text-stone-800">
              {result.imported.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-white px-2 py-0.5 font-mono font-bold text-brand-800">{item.property_code}</span>
                  <span className="font-semibold">{item.title}</span>
                  <Link href={`/admin/properties/${item.id}/edit`} className="font-bold text-brand-700 underline" data-testid={`imported-link-${item.property_code}`}>
                    Edit / Upload Photos →
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          {Object.keys(result.errors).length ? (
            <div className="mt-3 rounded-xl bg-white/80 p-3 text-xs text-rose-800">
              <p className="font-bold">Some selected drafts could not be imported (fix fields below and import again):</p>
              <ul className="mt-1 list-disc pl-4">
                {Object.entries(result.errors).map(([id, msg]) => (
                  <li key={id}>{msg}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/admin/properties" className="btn-primary btn-sm" data-testid="import-go-properties">
              Open All Properties →
            </Link>
          </div>
        </section>
      ) : null}

      {/* Drafts preview */}
      {drafts.length > 0 ? (
        <section className="space-y-6" data-testid="drafts-preview-section">
          <div className="card flex flex-wrap items-center justify-between gap-3 bg-brand-950 p-4 text-white sm:p-5">
            <div>
              <h2 className="text-lg font-extrabold">
                Preview — {drafts.filter((d) => selectedIds.includes(d.localId)).length} of {drafts.length} selected
              </h2>
              <p className="text-xs text-brand-100/80">
                Every card is editable. Private broker/owner numbers stay in the private table and are never displayed publicly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(drafts.map((d) => d.localId))}
                className="btn-secondary btn-sm"
                data-testid="select-all-drafts"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="btn-secondary btn-sm"
                data-testid="unselect-all-drafts"
              >
                Select None
              </button>
              <button
                type="button"
                onClick={() => setPublishForSelected(true)}
                className="btn-secondary btn-sm text-brand-800"
              >
                Mark Selected Published
              </button>
              <button
                type="button"
                onClick={() => setPublishForSelected(false)}
                className="btn-secondary btn-sm text-brand-800"
              >
                Mark Selected Draft
              </button>
              <button
                type="button"
                onClick={handleImport}
                disabled={busy || selectedIds.length === 0}
                className="btn bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-stone-950 hover:bg-emerald-400"
                data-testid="import-selected-btn"
              >
                <Sparkles className="h-4 w-4" /> {busy ? 'Importing…' : `Import ${selectedIds.length} Selected`}
              </button>
            </div>
          </div>

          {drafts.map((draft, idx) => {
            const isChecked = selectedIds.includes(draft.localId);
            const extractedLabels = draft.extractedFields.map((k) => FIELD_LABELS[k] || k);
            const missingCore = TRACKED_FIELDS.filter((k) => {
              const v = draft.data[k as keyof PropertyFieldsData];
              return Array.isArray(v) ? v.length === 0 : !v;
            }).map((k) => FIELD_LABELS[k] || k);

            return (
              <article
                key={draft.localId}
                className={`card overflow-visible border-2 transition ${isChecked ? 'border-brand-200' : 'border-sand-200 opacity-75'}`}
                data-draft-id={draft.localId}
                data-testid={`draft-card-${idx}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl bg-sand-100 px-5 py-4">
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleSelect(draft.localId)}
                      className="h-5 w-5 rounded border-stone-300 text-brand-700"
                      data-testid={`draft-select-${idx}`}
                    />
                    <span className="text-base font-extrabold text-stone-900">Property #{idx + 1}</span>
                  </label>
                  <span className="text-xs font-semibold text-stone-500">
                    {draft.extractedFields.length} fields extracted automatically
                  </span>
                </div>

                <div className="space-y-5 p-4 sm:p-6">
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className="rounded-xl bg-emerald-50/80 p-3 ring-1 ring-emerald-100">
                      <p className="text-xs font-bold text-emerald-900">Extracted from message ({extractedLabels.length}):</p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-800" data-testid={`draft-extracted-${idx}`}>
                        {extractedLabels.length ? extractedLabels.join(', ') : 'None yet — fill manually below'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50/90 p-3 ring-1 ring-amber-100">
                      <p className="text-xs font-bold text-amber-900">Left blank / not stated ({missingCore.length}):</p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-800" data-testid={`draft-missing-${idx}`}>
                        {missingCore.length ? missingCore.join(', ') : 'All core fields were mentioned'}
                      </p>
                    </div>
                  </div>

                  {draft.warnings.length ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950" data-testid={`draft-warnings-${idx}`}>
                      <p className="font-bold">Heads-up from parser:</p>
                      <ul className="mt-1 list-disc pl-4">
                        {draft.warnings.map((w, wi) => (
                          <li key={wi}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <PropertyFieldsForm
                    value={draft.data}
                    onChange={(next) => updateDraft(draft.localId, next)}
                    idPrefix={`draft-${idx}`}
                    privateValue={draft.privateData}
                    onPrivateChange={(next) => updatePrivate(draft.localId, next)}
                    showPrivate
                    showStatus
                    defaultOpenExtras
                  />

                  <details className="rounded-xl bg-stone-50 p-3 text-xs">
                    <summary className="flex cursor-pointer items-center gap-1.5 font-semibold text-stone-600">
                      <FileText className="h-3.5 w-3.5" /> View original source message for this draft (stored privately)
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-lg bg-white p-3 whitespace-pre-wrap text-stone-700 ring-1 ring-sand-200">{draft.sourceText}</pre>
                  </details>
                </div>
              </article>
            );
          })}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleImport}
              disabled={busy || selectedIds.length === 0}
              className="btn-primary btn-lg"
              data-testid="import-selected-bottom"
            >
              {busy ? 'Importing…' : `Import ${selectedIds.length} Selected Properties`}
            </button>
          </div>
        </section>
      ) : null}

      {/* Recent import batches */}
      {recentBatches.length > 0 ? (
        <section className="card overflow-hidden">
          <div className="border-b border-sand-200 px-5 py-4">
            <h2 className="text-sm font-bold text-stone-900">Recent WhatsApp Import Batches</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-sand-50 text-stone-500">
                <tr>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Properties Saved</th>
                  <th className="px-4 py-2.5">Source Snippet (Admin Only)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {recentBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3 font-semibold text-stone-700">{formatDate(b.created_at)}</td>
                    <td className="px-4 py-3 font-bold text-brand-700">{b.property_count}</td>
                    <td className="max-w-md truncate px-4 py-3 text-stone-600">{b.raw_text.slice(0, 140)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

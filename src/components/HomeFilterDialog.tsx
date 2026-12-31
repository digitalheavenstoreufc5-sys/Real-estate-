'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { BHK_FILTER_OPTIONS, CATEGORY_LABELS, PROPERTY_CATEGORIES, PROPERTY_TYPES, FURNISHING_OPTIONS, POSSESSION_OPTIONS } from '@/lib/constants';

export default function HomeFilterDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className="btn-primary btn-md" data-testid="open-home-filters">
        <SlidersHorizontal className="h-4 w-4" /> Open filters
      </button>
      <dialog ref={dialog} aria-labelledby="home-filter-title" className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-sand-200 bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-black/60" data-testid="home-filter-dialog">
        <div className="flex items-center justify-between border-b border-sand-200 p-5">
          <h2 id="home-filter-title" className="text-xl font-extrabold">Find a property</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close filters" className="btn-secondary p-2"><X className="h-5 w-5" /></button>
        </div>
        <form action="/properties" method="get" className="space-y-4 p-5">
          <div><label className="label" htmlFor="home-q">Search</label><input id="home-q" name="q" type="search" className="input" placeholder="Locality, city, title or property ID" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="home-purpose">Purpose</label><select id="home-purpose" name="listing_type" className="input" defaultValue=""><option value="">Buy / Rent / Lease</option><option value="sale">Sale</option><option value="rent">Rent</option><option value="lease">Lease</option></select></div>
            <div><label className="label" htmlFor="home-category">Category</label><select id="home-category" name="category" className="input" defaultValue=""><option value="">All categories</option>{PROPERTY_CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}</select></div>
            <div><label className="label" htmlFor="home-type">Property type</label><select id="home-type" name="property_type" className="input" defaultValue=""><option value="">All types</option>{PROPERTY_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
            <div><label className="label" htmlFor="home-bhk">Bedrooms</label><select id="home-bhk" name="bhk" className="input" defaultValue=""><option value="">Any BHK</option>{BHK_FILTER_OPTIONS.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}</select></div>
            <div><label className="label" htmlFor="home-location">City / area</label><input id="home-location" name="location" className="input" /></div>
            <div><label className="label" htmlFor="home-locality">Locality</label><input id="home-locality" name="locality" className="input" /></div>
            <div><label className="label" htmlFor="home-min-price">Minimum price (₹)</label><input id="home-min-price" name="min_price" type="number" min="0" className="input" /></div>
            <div><label className="label" htmlFor="home-max-price">Maximum price (₹)</label><input id="home-max-price" name="max_price" type="number" min="0" className="input" /></div>
            <div><label className="label" htmlFor="home-min-area">Minimum area (sq.ft.)</label><input id="home-min-area" name="min_area" type="number" min="0" className="input" /></div>
            <div><label className="label" htmlFor="home-max-area">Maximum area (sq.ft.)</label><input id="home-max-area" name="max_area" type="number" min="0" className="input" /></div>
            <div><label className="label" htmlFor="home-furnishing">Furnishing</label><select id="home-furnishing" name="furnishing" className="input" defaultValue=""><option value="">Any furnishing</option>{FURNISHING_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
            <div><label className="label" htmlFor="home-availability">Possession</label><select id="home-availability" name="availability" className="input" defaultValue=""><option value="">Any possession</option>{POSSESSION_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2"><button type="submit" className="btn-primary btn-md" data-testid="hero-search-submit"><Search className="h-4 w-4" /> Show properties</button><button type="reset" className="btn-secondary btn-md">Clear</button><Link href="/properties" className="text-sm font-semibold text-brand-700 underline">Browse all</Link></div>
        </form>
      </dialog>
    </>
  );
}

'use client';

import {
  AMENITY_OPTIONS,
  AREA_TYPE_OPTIONS,
  FACING_OPTIONS,
  FURNISHING_OPTIONS,
  INDIAN_STATES,
  LISTING_TYPES,
  LISTING_TYPE_LABELS,
  POSSESSION_OPTIONS,
  PROPERTY_CATEGORIES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  CATEGORY_LABELS,
  STATUS_LABELS,
  type ListingType,
  type PropertyCategory,
  type PropertyTypeValue,
} from '@/lib/constants';
import { PROPERTY_TYPE_MAP } from '@/lib/constants';
import type { PrivateDraftFields, PropertyFieldsData } from '@/lib/types';

interface Props {
  value: PropertyFieldsData;
  onChange: (next: PropertyFieldsData) => void;
  idPrefix: string;
  privateValue?: PrivateDraftFields;
  onPrivateChange?: (next: PrivateDraftFields) => void;
  showPrivate?: boolean;
  showStatus?: boolean;
  defaultOpenExtras?: boolean;
}

export default function PropertyFieldsForm({
  value,
  onChange,
  idPrefix,
  privateValue,
  onPrivateChange,
  showPrivate = false,
  showStatus = true,
  defaultOpenExtras = true,
}: Props) {
  const set = <K extends keyof PropertyFieldsData>(key: K, v: PropertyFieldsData[K]) =>
    onChange({ ...value, [key]: v });

  const handleTypeChange = (pt: string) => {
    const meta = PROPERTY_TYPE_MAP[pt];
    const nextCategory =
      meta?.category && (value.category === '' || (value.property_type && PROPERTY_TYPE_MAP[value.property_type]?.category === value.category))
        ? meta.category
        : value.category;
    onChange({ ...value, property_type: pt as PropertyTypeValue | '', category: (nextCategory || meta?.category || value.category) as PropertyCategory | '' });
  };

  const filteredTypes =
    value.category === 'residential'
      ? PROPERTY_TYPES.filter((t) => t.category === 'residential' || t.category === null)
      : value.category === 'commercial'
        ? PROPERTY_TYPES.filter((t) => t.category === 'commercial' || t.category === null)
        : value.category === 'industrial'
          ? PROPERTY_TYPES.filter((t) => t.category === 'industrial' || t.category === null)
          : PROPERTY_TYPES;

  const toggleAmenity = (amenity: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...value.amenities, amenity]))
      : value.amenities.filter((a) => a !== amenity);
    set('amenities', next);
  };

  const id = (key: string) => `${idPrefix}-${key}`;

  return (
    <div className="space-y-6">
      {/* Core listing group */}
      <section>
        <h3 className="mb-3 text-sm font-bold tracking-wide text-stone-900 uppercase">Core Listing Details</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="label" htmlFor={id('title')}>
              Title / Headline <span className="text-rose-600">*</span>
            </label>
            <input
              id={id('title')}
              name="title"
              type="text"
              className="input"
              value={value.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="e.g. 2 BHK Apartment for Sale in Andheri West"
            />
          </div>

          <div>
            <label className="label" htmlFor={id('listing_type')}>Sale / Rent / Lease</label>
            <select
              id={id('listing_type')}
              name="listing_type"
              className="input"
              value={value.listing_type}
              onChange={(e) => set('listing_type', e.target.value as ListingType | '')}
            >
              <option value="">Not specified</option>
              {LISTING_TYPES.map((lt) => (
                <option key={lt} value={lt}>{LISTING_TYPE_LABELS[lt]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor={id('category')}>Category</label>
            <select
              id={id('category')}
              name="category"
              className="input"
              value={value.category}
              onChange={(e) => {
                const cat = e.target.value as PropertyCategory | '';
                const typeCat = PROPERTY_TYPE_MAP[value.property_type]?.category;
                const keepType = !value.property_type || cat === '' || typeCat === cat || typeCat === null;
                onChange({ ...value, category: cat, property_type: keepType ? value.property_type : '' });
              }}
            >
              <option value="">Not specified</option>
              {PROPERTY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor={id('property_type')}>Property Type</label>
            <select
              id={id('property_type')}
              name="property_type"
              className="input"
              value={value.property_type}
              onChange={(e) => handleTypeChange(e.target.value)}
            >
              <option value="">Not specified</option>
              {filteredTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {showStatus && (
            <div>
              <label className="label" htmlFor={id('status')}>Status</label>
              <select
                id={id('status')}
                name="status"
                className="input"
                value={value.status}
                onChange={(e) => set('status', e.target.value as PropertyFieldsData['status'])}
              >
                {PROPERTY_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="label" htmlFor={id('bhk')}>BHK / Configuration</label>
            <input
              id={id('bhk')}
              name="bhk"
              type="number"
              min="0"
              max="50"
              step="0.5"
              className="input"
              value={value.bhk}
              onChange={(e) => set('bhk', e.target.value)}
              placeholder="e.g. 2 or 1.5 (blank if NA)"
            />
          </div>

          <div>
            <label className="label" htmlFor={id('bathrooms')}>Bathrooms</label>
            <input
              id={id('bathrooms')}
              name="bathrooms"
              type="number"
              min="0"
              step="1"
              className="input"
              value={value.bathrooms}
              onChange={(e) => set('bathrooms', e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor={id('area_sqft')}>Area (sq.ft.)</label>
            <input
              id={id('area_sqft')}
              name="area_sqft"
              type="number"
              min="1"
              step="any"
              className="input"
              value={value.area_sqft}
              onChange={(e) => set('area_sqft', e.target.value)}
              placeholder="Area in square feet"
            />
          </div>

          <div>
            <label className="label" htmlFor={id('area_type')}>Area Type</label>
            <select
              id={id('area_type')}
              name="area_type"
              className="input"
              value={value.area_type}
              onChange={(e) => set('area_type', e.target.value)}
            >
              <option value="">Not specified</option>
              {AREA_TYPE_OPTIONS.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor={id('furnishing')}>Furnishing</label>
            <select
              id={id('furnishing')}
              name="furnishing"
              className="input"
              value={value.furnishing}
              onChange={(e) => set('furnishing', e.target.value)}
            >
              <option value="">Not specified</option>
              {FURNISHING_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor={id('possession_status')}>Possession / Availability</label>
            <select
              id={id('possession_status')}
              name="possession_status"
              className="input"
              value={value.possession_status}
              onChange={(e) => set('possession_status', e.target.value)}
            >
              <option value="">Not specified</option>
              {POSSESSION_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Pricing group */}
      <section>
        <h3 className="mb-3 text-sm font-bold tracking-wide text-stone-900 uppercase">Price, Deposit & Charges</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor={id('price')}>
              Price (₹) {value.listing_type === 'rent' ? '/ month' : ''}
            </label>
            <input
              id={id('price')}
              name="price"
              type="text"
              inputMode="numeric"
              className="input"
              value={value.price}
              disabled={value.price_on_request}
              onChange={(e) => set('price', e.target.value)}
              placeholder={value.listing_type === 'rent' ? 'e.g. 22000' : 'e.g. 8500000'}
            />
          </div>
          <div className="flex items-end gap-4 pb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                name="price_on_request"
                checked={value.price_on_request}
                onChange={(e) => onChange({ ...value, price_on_request: e.target.checked, price: e.target.checked ? '' : value.price })}
                className="h-4 w-4 rounded border-stone-300 text-brand-700"
              />
              Price on request
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                name="price_negotiable"
                checked={value.price_negotiable}
                onChange={(e) => set('price_negotiable', e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 text-brand-700"
              />
              Negotiable
            </label>
          </div>
          <div>
            <label className="label" htmlFor={id('deposit')}>Deposit Amount (₹)</label>
            <input
              id={id('deposit')}
              name="deposit"
              type="text"
              inputMode="numeric"
              className="input"
              value={value.deposit}
              onChange={(e) => set('deposit', e.target.value)}
              placeholder="e.g. 44000"
            />
          </div>
          <div>
            <label className="label" htmlFor={id('deposit_terms')}>Deposit Terms</label>
            <input
              id={id('deposit_terms')}
              name="deposit_terms"
              type="text"
              className="input"
              value={value.deposit_terms}
              onChange={(e) => set('deposit_terms', e.target.value)}
              placeholder="e.g. 2 months rent"
            />
          </div>
          <div>
            <label className="label" htmlFor={id('maintenance')}>Maintenance (₹)</label>
            <input
              id={id('maintenance')}
              name="maintenance"
              type="text"
              inputMode="numeric"
              className="input"
              value={value.maintenance}
              onChange={(e) => set('maintenance', e.target.value)}
              placeholder="Monthly maintenance"
            />
          </div>
        </div>
      </section>

      {/* Location group */}
      <section>
        <h3 className="mb-3 text-sm font-bold tracking-wide text-stone-900 uppercase">Location</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor={id('locality')}>Locality / Area</label>
            <input
              id={id('locality')}
              name="locality"
              type="text"
              className="input"
              value={value.locality}
              onChange={(e) => set('locality', e.target.value)}
              placeholder="e.g. Baner, Andheri West"
            />
          </div>
          <div>
            <label className="label" htmlFor={id('city')}>City</label>
            <input
              id={id('city')}
              name="city"
              type="text"
              className="input"
              value={value.city}
              onChange={(e) => set('city', e.target.value)}
              placeholder="e.g. Pune, Mumbai"
            />
          </div>
          <div>
            <label className="label" htmlFor={id('state')}>State</label>
            <input
              id={id('state')}
              name="state"
              list={`${idPrefix}-states-list`}
              type="text"
              className="input"
              value={value.state}
              onChange={(e) => set('state', e.target.value)}
              placeholder="e.g. Maharashtra"
            />
            <datalist id={`${idPrefix}-states-list`}>
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor={id('pincode')}>Pincode</label>
            <input
              id={id('pincode')}
              name="pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="input"
              value={value.pincode}
              onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="6-digit PIN"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor={id('landmark')}>Landmark / Nearby</label>
            <input
              id={id('landmark')}
              name="landmark"
              type="text"
              className="input"
              value={value.landmark}
              onChange={(e) => set('landmark', e.target.value)}
              placeholder="Near metro, station, highway..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor={id('address')}>Address / Project / Society</label>
            <input
              id={id('address')}
              name="address"
              type="text"
              className="input"
              value={value.address}
              onChange={(e) => set('address', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* Extra details */}
      <details open={defaultOpenExtras} className="group rounded-xl border border-sand-200 bg-sand-50/60 p-4">
        <summary className="cursor-pointer text-sm font-bold text-stone-800">
          Floor, Parking, Amenities & Description
          <span className="ml-2 text-xs font-normal text-stone-500">({value.amenities.length} amenities selected)</span>
        </summary>
        <div className="mt-4 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor={id('floor_number')}>Floor No. (0 = Ground)</label>
              <input
                id={id('floor_number')}
                name="floor_number"
                type="number"
                min="-10"
                max="500"
                className="input"
                value={value.floor_number}
                onChange={(e) => set('floor_number', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('total_floors')}>Total Floors</label>
              <input
                id={id('total_floors')}
                name="total_floors"
                type="number"
                min="1"
                max="500"
                className="input"
                value={value.total_floors}
                onChange={(e) => set('total_floors', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('parking')}>Parking</label>
              <input
                id={id('parking')}
                name="parking"
                type="text"
                className="input"
                value={value.parking}
                onChange={(e) => set('parking', e.target.value)}
                placeholder="e.g. 1 covered, 2 open"
              />
            </div>
            <div>
              <label className="label" htmlFor={id('facing')}>Facing</label>
              <input
                id={id('facing')}
                name="facing"
                list={`${idPrefix}-facing-list`}
                type="text"
                className="input"
                value={value.facing}
                onChange={(e) => set('facing', e.target.value)}
                placeholder="East, North-East..."
              />
              <datalist id={`${idPrefix}-facing-list`}>
                {FACING_OPTIONS.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="label" htmlFor={id('balconies')}>Balconies</label>
              <input
                id={id('balconies')}
                name="balconies"
                type="number"
                min="0"
                max="50"
                className="input"
                value={value.balconies}
                onChange={(e) => set('balconies', e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('property_age')}>Property Age</label>
              <input
                id={id('property_age')}
                name="property_age"
                type="text"
                className="input"
                value={value.property_age}
                onChange={(e) => set('property_age', e.target.value)}
                placeholder="e.g. 3 years, New"
              />
            </div>
            <div>
              <label className="label" htmlFor={id('tenant_preference')}>Tenant Preference</label>
              <input
                id={id('tenant_preference')}
                name="tenant_preference"
                type="text"
                className="input"
                value={value.tenant_preference}
                onChange={(e) => set('tenant_preference', e.target.value)}
                placeholder="e.g. Family, Bachelors, Company"
              />
            </div>
            <div>
              <label className="label" htmlFor={id('brokerage')}>Brokerage</label>
              <input
                id={id('brokerage')}
                name="brokerage"
                type="text"
                className="input"
                value={value.brokerage}
                onChange={(e) => set('brokerage', e.target.value)}
                placeholder="e.g. 1 month rent, Nil"
              />
            </div>
          </div>

          <div>
            <span className="label">Amenities</span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {AMENITY_OPTIONS.map((a) => (
                <label
                  key={a}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer transition ${
                    value.amenities.includes(a)
                      ? 'border-brand-500 bg-brand-50 text-brand-900'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-sand-100'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={value.amenities.includes(a)}
                    onChange={(e) => toggleAmenity(a, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-stone-300 text-brand-700"
                  />
                  {a}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="label" htmlFor={id('description')}>Description</label>
              <textarea
                id={id('description')}
                name="description"
                rows={4}
                className="input"
                value={value.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Public-facing property description"
              />
            </div>
            <div>
              <label className="label" htmlFor={id('other_details')}>Other Details / Highlights</label>
              <textarea
                id={id('other_details')}
                name="other_details"
                rows={4}
                className="input"
                value={value.other_details}
                onChange={(e) => set('other_details', e.target.value)}
                placeholder="Quoted rates, society notes, non-standard highlights..."
              />
            </div>
          </div>
        </div>
      </details>

      <section className="card p-4 sm:p-5">
        <label className="label" htmlFor={id('reel_url')}>Property reel / video link (optional)</label>
        <input id={id('reel_url')} name="reel_url" type="url" className="input" value={value.reel_url} onChange={(e) => set('reel_url', e.target.value)} placeholder="https://www.instagram.com/reel/..." />
        <p className="mt-2 text-xs text-stone-600">Add a public HTTPS link to show a Watch reel button. The reel uses the same unique property code shown on the listing and in WhatsApp enquiries.</p>
      </section>

      {/* Publication flags */}
      <section className="flex flex-wrap items-center gap-6 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-3">
        <label className="flex items-center gap-2.5 text-sm font-semibold text-brand-900 cursor-pointer">
          <input
            type="checkbox"
            name="is_published"
            checked={value.is_published}
            onChange={(e) => set('is_published', e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-brand-700"
          />
          Publish on public website
        </label>
        <label className="flex items-center gap-2.5 text-sm font-semibold text-brand-900 cursor-pointer">
          <input
            type="checkbox"
            name="featured"
            checked={value.featured}
            onChange={(e) => set('featured', e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 text-brand-700"
          />
          Featured listing
        </label>
        <p className="text-xs text-stone-600">
          Only <strong>published</strong> properties with status <strong>Available</strong> appear on the public catalogue.
        </p>
      </section>

      {showPrivate && privateValue && onPrivateChange && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-amber-950">Private Broker / Owner Details — Never Shown Publicly</h3>
            <span className="chip bg-amber-200 text-amber-950">RLS Protected</span>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor={id('broker_name')}>Broker Name</label>
              <input
                id={id('broker_name')}
                name="broker_name"
                type="text"
                className="input"
                value={privateValue.broker_name}
                onChange={(e) => onPrivateChange({ ...privateValue, broker_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('broker_phone')}>Broker Phone</label>
              <input
                id={id('broker_phone')}
                name="broker_phone"
                type="text"
                className="input"
                value={privateValue.broker_phone}
                onChange={(e) => onPrivateChange({ ...privateValue, broker_phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('owner_name')}>Owner Name</label>
              <input
                id={id('owner_name')}
                name="owner_name"
                type="text"
                className="input"
                value={privateValue.owner_name}
                onChange={(e) => onPrivateChange({ ...privateValue, owner_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label" htmlFor={id('owner_phone')}>Owner Phone</label>
              <input
                id={id('owner_phone')}
                name="owner_phone"
                type="text"
                className="input"
                value={privateValue.owner_phone}
                onChange={(e) => onPrivateChange({ ...privateValue, owner_phone: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="label" htmlFor={id('internal_notes')}>Internal Notes</label>
              <textarea
                id={id('internal_notes')}
                name="internal_notes"
                rows={2}
                className="input"
                value={privateValue.internal_notes}
                onChange={(e) => onPrivateChange({ ...privateValue, internal_notes: e.target.value })}
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

import Link from 'next/link';
import { MapPin, Maximize2, Sparkles } from 'lucide-react';
import { buildEnquiryMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { safeReelUrl } from '@/lib/reel';
import {
  areaTypeLabel,
  categoryLabel,
  formatBhk,
  formatCompactINR,
  formatFloor,
  formatPrice,
  furnishingLabel,
  possessionLabel,
  propertyTypeLabel,
} from '@/lib/format';
import {
  LISTING_TYPE_BADGES,
  type ListingType,
} from '@/lib/constants';
import { sortedImages, type Property } from '@/lib/types';
import { toNumber } from '@/lib/format';

function PurposeBadge({ type }: { type: ListingType | null }) {
  if (!type) return null;
  const styles: Record<ListingType, string> = {
    sale: 'bg-brand-700 text-white',
    rent: 'bg-sky-600 text-white',
    lease: 'bg-violet-700 text-white',
  };
  return <span className={`chip ${styles[type]} shadow-sm`}>{LISTING_TYPE_BADGES[type]}</span>;
}

export default function PropertyCard({
  property,
  whatsappNumber,
  view = 'grid',
}: {
  property: Property;
  whatsappNumber: string;
  view?: 'grid' | 'list';
}) {
  const imgs = sortedImages(property);
  const cover = imgs[0]?.url;
  const detailUrl = `/properties/${encodeURIComponent(property.slug || property.property_code)}`;
  const waUrl = buildWhatsAppUrl(whatsappNumber, buildEnquiryMessage(property));
  const callNumber = normalizeWhatsAppNumber(whatsappNumber);
  const reelUrl = safeReelUrl(property.reel_url);
  const bhk = formatBhk(property.bhk);
  const typeLabel = propertyTypeLabel(property.property_type);
  const areaText = property.area_sqft !== null && property.area_sqft !== undefined && property.area_sqft !== ''
    ? `${Number(toNumber(property.area_sqft) ?? 0).toLocaleString('en-IN')} sq.ft.`
    : '';
  const loc = [property.locality, property.city].filter(Boolean).join(', ');
  const deposit = toNumber(property.deposit);
  const floorText = formatFloor(property.floor_number, property.total_floors);
  const isList = view === 'list';

  return (
    <article
      className={`card group overflow-hidden transition hover:shadow-md ${isList ? 'flex flex-col sm:flex-row' : 'flex flex-col'}`}
      data-property-code={property.property_code}
      data-status={property.status}
      data-price={toNumber(property.price) ?? ""}
    >
      <Link
        href={detailUrl}
        className={`relative block overflow-hidden bg-sand-100 ${isList ? 'aspect-[4/3] sm:aspect-auto sm:w-64 sm:shrink-0 lg:w-72' : 'aspect-[4/3]'}`}
      >
        {cover ? (
          <img
            src={cover}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-brand-50 via-sand-100 to-brand-100 p-4 text-brand-700/70">
            <svg viewBox="0 0 64 64" className="h-14 w-14 opacity-70" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 28 L32 12 L54 28" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M16 26 V50 H48 V26" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="26" y="34" width="12" height="16" rx="1" />
            </svg>
            <span className="mt-2 text-xs font-medium">Photos not added yet</span>
          </div>
        )}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <PurposeBadge type={property.listing_type} />
          {property.category ? (
            <span className="chip bg-white/90 text-stone-800 backdrop-blur-sm">{categoryLabel(property.category)}</span>
          ) : null}
        </div>
        {property.featured ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950 shadow">
            <Sparkles className="h-3 w-3" /> Featured
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xl font-extrabold tracking-tight text-brand-800 sm:text-2xl" data-testid="card-price">
              {formatPrice(property)}
            </p>
            {property.price_negotiable ? <span className="text-xs font-semibold text-brand-700">Negotiable</span> : null}
          </div>

          {(property.listing_type === 'rent' || property.listing_type === 'lease') && (deposit !== null || property.deposit_terms) ? (
            <p className="mt-0.5 text-xs text-stone-600">
              Deposit: {deposit !== null ? formatCompactINR(deposit) : property.deposit_terms}
              {property.deposit_terms && deposit !== null ? ` (${property.deposit_terms})` : ''}
            </p>
          ) : null}

          <h3 className="mt-2 text-base font-bold leading-snug text-stone-900 sm:text-lg">
            <Link href={detailUrl} className="transition hover:text-brand-700">
              {property.title}
            </Link>
          </h3>

          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-stone-600 sm:text-sm">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
            <span>{loc || property.address || 'Location not specified'}</span>
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-stone-700">
            {bhk ? <span className="rounded-md bg-sand-100 px-2 py-1">{bhk}</span> : null}
            {typeLabel ? <span className="rounded-md bg-sand-100 px-2 py-1">{typeLabel}</span> : null}
            {areaText ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-sand-100 px-2 py-1">
                <Maximize2 className="h-3 w-3" /> {areaText}
              </span>
            ) : null}
            {property.furnishing ? <span className="rounded-md bg-sand-100 px-2 py-1">{furnishingLabel(property.furnishing)}</span> : null}
            {floorText ? <span className="rounded-md bg-sand-100 px-2 py-1">{floorText}</span> : null}
            {property.possession_status && isList ? (
              <span className="rounded-md bg-sand-100 px-2 py-1">{possessionLabel(property.possession_status)}</span>
            ) : null}
            {property.area_type && isList ? (
              <span className="rounded-md bg-sand-100 px-2 py-1">{areaTypeLabel(property.area_type)}</span>
            ) : null}
          </div>

          {isList && property.description ? (
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-stone-600">{property.description}</p>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-2.5 border-t border-sand-100 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold tracking-wide text-stone-500">ID: {property.property_code}</span>
            <Link href={detailUrl} className="text-xs font-bold text-brand-700 hover:text-brand-900 sm:hidden">
              View Details →
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href={detailUrl} className="btn-secondary btn-sm hidden flex-1 sm:inline-flex sm:flex-none">
              View Details
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sm inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] font-bold text-white shadow-sm transition hover:bg-[#1fb857] sm:flex-none"
              data-testid={`whatsapp-${property.property_code}`}
              data-property-code={property.property_code}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm.01 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.264 8.264 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.183 8.183 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.05-.1-.23-.16-.48-.29z" />
              </svg>
              WhatsApp
            </a>
          </div>
        </div>
        {(callNumber.length >= 8 && callNumber.length <= 15 || reelUrl) ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {callNumber.length >= 8 && callNumber.length <= 15 ? <a href={`tel:+${callNumber}`} className="btn-secondary btn-sm" data-testid={`call-${property.property_code}`}>Call</a> : null}
            {reelUrl ? <a href={reelUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm" data-testid={`reel-${property.property_code}`}>▶ Watch reel · {property.property_code}</a> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

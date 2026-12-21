import {
  AREA_TYPE_LABELS,
  CATEGORY_LABELS,
  FURNISHING_LABELS,
  LISTING_TYPE_BADGES,
  LISTING_TYPE_LABELS,
  POSSESSION_LABELS,
  PROPERTY_TYPE_MAP,
  STATUS_LABELS,
} from './constants';
import type { Property } from './types';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function formatINR(amount: number | string | null | undefined): string {
  const n = toNumber(amount);
  if (n === null) return '';
  return `₹${inrFormatter.format(n)}`;
}

function trimDecimal(n: number, decimals: number): string {
  return Number(n.toFixed(decimals)).toLocaleString('en-IN');
}

/** Indian compact notation: ₹85 Lakh, ₹1.25 Cr, ₹22,000. */
export function formatCompactINR(amount: number | string | null | undefined): string {
  const n = toNumber(amount);
  if (n === null) return '';
  if (n >= 10_000_000) return `₹${trimDecimal(n / 10_000_000, 2)} Cr`;
  if (n >= 100_000) return `₹${trimDecimal(n / 100_000, 2)} Lakh`;
  return formatINR(n);
}

export function formatPrice(property: Pick<Property, 'price' | 'price_on_request' | 'listing_type' | 'price_negotiable'>): string {
  if (property.price_on_request) return 'Price on request';
  const p = toNumber(property.price);
  if (p === null) return 'Contact for price';
  const compact = formatCompactINR(p);
  if (property.listing_type === 'rent') return `${compact}/month`;
  return compact;
}

export function formatWhatsAppPrice(property: Pick<Property, 'price' | 'price_on_request' | 'listing_type'>): string {
  if (property.price_on_request) return 'Price on request';
  const p = toNumber(property.price);
  if (p === null) return 'Price on enquiry';
  const base = formatINR(p);
  if (property.listing_type === 'rent') return `${base} / month`;
  return base;
}

export function propertyTypeLabel(value: string | null | undefined): string {
  if (!value) return '';
  return PROPERTY_TYPE_MAP[value]?.label ?? value;
}

export function furnishingLabel(value: string | null | undefined): string {
  return value ? FURNISHING_LABELS[value] ?? value : '';
}

export function categoryLabel(value: string | null | undefined): string {
  return value ? CATEGORY_LABELS[value as keyof typeof CATEGORY_LABELS] ?? value : '';
}

export function listingTypeBadge(value: string | null | undefined): string {
  return value ? LISTING_TYPE_BADGES[value as keyof typeof LISTING_TYPE_BADGES] ?? value : '';
}

export function listingTypeLabel(value: string | null | undefined): string {
  return value ? LISTING_TYPE_LABELS[value as keyof typeof LISTING_TYPE_LABELS] ?? value : '';
}

export function statusLabel(value: string | null | undefined): string {
  return value ? STATUS_LABELS[value as keyof typeof STATUS_LABELS] ?? value : '';
}

export function areaTypeLabel(value: string | null | undefined): string {
  return value ? AREA_TYPE_LABELS[value] ?? value : '';
}

export function possessionLabel(value: string | null | undefined): string {
  return value ? POSSESSION_LABELS[value] ?? value : '';
}

export function formatBhk(bhk: number | string | null | undefined): string {
  const n = toNumber(bhk);
  if (n === null) return '';
  return `${Number(n.toString())} BHK`;
}

export function formatArea(area: number | string | null | undefined, areaType?: string | null): string {
  const n = toNumber(area);
  if (n === null) return '';
  const base = `${Number(n.toString()).toLocaleString('en-IN')} sq.ft.`;
  const type = areaTypeLabel(areaType);
  return type ? `${base} (${type})` : base;
}

export function formatFloor(floor: number | null | undefined, total?: number | null): string {
  if (floor === null || floor === undefined) return '';
  let label: string;
  if (floor === 0) label = 'Ground Floor';
  else if (floor === -1) label = 'Basement / Lower Ground';
  else if (floor < -1) label = `${Math.abs(floor)}${ordinalSuffix(Math.abs(floor))} Basement`;
  else label = `${floor}${ordinalSuffix(floor)} Floor`;
  if (total !== null && total !== undefined && total > 0) return `${label} of ${total}`;
  return label;
}

function ordinalSuffix(n: number): string {
  const abs = Math.abs(n) % 100;
  if (abs >= 11 && abs <= 13) return 'th';
  switch (Math.abs(n) % 10) {
    case 1: return 'st';
    case 2: return 'nd';
    case 3: return 'rd';
    default: return 'th';
  }
}

export function formatLocation(property: Pick<Property, 'locality' | 'city' | 'state' | 'pincode'>): string {
  const main = [property.locality, property.city].filter(Boolean).join(', ');
  const extras = [property.state, property.pincode].filter(Boolean).join(' ');
  return [main, extras].filter(Boolean).join(' — ');
}

export function locationForMessage(property: Pick<Property, 'locality' | 'city' | 'address' | 'state'>): string {
  const localityCity = [property.locality, property.city].filter(Boolean).join(', ');
  if (localityCity) return localityCity;
  if (property.address) return property.address;
  if (property.state) return property.state;
  return 'Not specified in listing';
}

export function formatPropertyTypeForMessage(property: Pick<Property, 'property_type' | 'bhk'>): string {
  const base = propertyTypeLabel(property.property_type);
  const bhk = formatBhk(property.bhk);
  if (base && bhk) return `${base} (${bhk})`;
  return base || bhk || 'Property';
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

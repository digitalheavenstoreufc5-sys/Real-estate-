import {
  AMENITY_OPTIONS,
  LISTING_TYPE_BADGES,
  PROPERTY_TYPES,
  type ListingType,
} from './constants';
import type { Property, PropertyFieldsData, PropertyPrivateDetails } from './types';

export function emptyPropertyFields(defaults?: { published?: boolean }): PropertyFieldsData {
  return {
    title: '',
    description: '',
    reel_url: '',
    listing_type: '',
    category: '',
    property_type: '',
    bhk: '',
    bathrooms: '',
    balconies: '',
    status: 'available',
    is_published: defaults?.published ?? false,
    featured: false,
    price: '',
    price_on_request: false,
    price_negotiable: false,
    deposit: '',
    deposit_terms: '',
    maintenance: '',
    area_sqft: '',
    area_type: '',
    furnishing: '',
    floor_number: '',
    total_floors: '',
    parking: '',
    facing: '',
    possession_status: '',
    property_age: '',
    locality: '',
    city: '',
    state: '',
    pincode: '',
    address: '',
    landmark: '',
    other_details: '',
    amenities: [],
    tenant_preference: '',
    brokerage: '',
  };
}

export function emptyPrivateFields() {
  return {
    broker_name: '',
    broker_phone: '',
    owner_name: '',
    owner_phone: '',
    internal_notes: '',
  };
}

const s = (v: unknown): string =>
  v === null || v === undefined ? '' : String(v);

export function propertyToFields(p: Property): PropertyFieldsData {
  return {
    title: s(p.title),
    description: s(p.description),
    reel_url: s(p.reel_url),
    listing_type: (p.listing_type as ListingType | null) ?? '',
    category: (p.category as PropertyFieldsData['category']) ?? '',
    property_type: (p.property_type as PropertyFieldsData['property_type']) ?? '',
    bhk: s(p.bhk),
    bathrooms: s(p.bathrooms),
    balconies: s(p.balconies),
    status: p.status,
    is_published: Boolean(p.is_published),
    featured: Boolean(p.featured),
    price: s(p.price),
    price_on_request: Boolean(p.price_on_request),
    price_negotiable: Boolean(p.price_negotiable),
    deposit: s(p.deposit),
    deposit_terms: s(p.deposit_terms),
    maintenance: s(p.maintenance),
    area_sqft: s(p.area_sqft),
    area_type: s(p.area_type),
    furnishing: s(p.furnishing),
    floor_number: s(p.floor_number),
    total_floors: s(p.total_floors),
    parking: s(p.parking),
    facing: s(p.facing),
    possession_status: s(p.possession_status),
    property_age: s(p.property_age),
    locality: s(p.locality),
    city: s(p.city),
    state: s(p.state),
    pincode: s(p.pincode),
    address: s(p.address),
    landmark: s(p.landmark),
    other_details: s(p.other_details),
    amenities: Array.isArray(p.amenities) ? [...p.amenities] : [],
    tenant_preference: s(p.tenant_preference),
    brokerage: s(p.brokerage),
  };
}

export function privateDetailsToFields(pd: PropertyPrivateDetails | null | undefined) {
  return {
    broker_name: s(pd?.broker_name),
    broker_phone: s(pd?.broker_phone),
    owner_name: s(pd?.owner_name),
    owner_phone: s(pd?.owner_phone),
    internal_notes: s(pd?.internal_notes),
  };
}

function strOrNull(value: string): string | null {
  const v = value.trim();
  return v.length ? v : null;
}

function numOrNull(value: string): number | null {
  const trimmed = value.trim().replace(/,/g, '');
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

/** Converts form strings into a row safe for `properties` (null = not stated, never invented). */
export function fieldsToPropertyRow(fields: PropertyFieldsData): Record<string, unknown> {
  return {
    title: fields.title.trim(),
    description: strOrNull(fields.description),
    reel_url: strOrNull(fields.reel_url),
    listing_type: fields.listing_type || null,
    category: fields.category || null,
    property_type: fields.property_type || null,
    bhk: numOrNull(fields.bhk),
    bathrooms: numOrNull(fields.bathrooms),
    balconies: numOrNull(fields.balconies),
    status: fields.status,
    is_published: Boolean(fields.is_published),
    featured: Boolean(fields.featured),
    price: fields.price_on_request ? null : numOrNull(fields.price),
    price_on_request: Boolean(fields.price_on_request),
    price_negotiable: Boolean(fields.price_negotiable),
    deposit: numOrNull(fields.deposit),
    deposit_terms: strOrNull(fields.deposit_terms),
    maintenance: numOrNull(fields.maintenance),
    area_sqft: numOrNull(fields.area_sqft),
    area_type: fields.area_type || null,
    furnishing: fields.furnishing || null,
    floor_number: numOrNull(fields.floor_number),
    total_floors: numOrNull(fields.total_floors),
    parking: strOrNull(fields.parking),
    facing: strOrNull(fields.facing),
    possession_status: fields.possession_status || null,
    property_age: strOrNull(fields.property_age),
    locality: strOrNull(fields.locality),
    city: strOrNull(fields.city),
    state: strOrNull(fields.state),
    pincode: strOrNull(fields.pincode),
    address: strOrNull(fields.address),
    landmark: strOrNull(fields.landmark),
    other_details: strOrNull(fields.other_details),
    amenities: fields.amenities.filter((a) => AMENITY_OPTIONS.includes(a as (typeof AMENITY_OPTIONS)[number])),
    tenant_preference: strOrNull(fields.tenant_preference),
    brokerage: strOrNull(fields.brokerage),
  };
}

const SHORT_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  PROPERTY_TYPES.map((t) => [t.value, t.label.split(' / ')[0]]),
);

/** Builds a descriptive title strictly from values already extracted/entered. */
export function composeDraftTitle(fields: PropertyFieldsData): string {
  const bhk = fields.bhk.trim();
  const bhkPart = bhk ? `${Number(bhk) || bhk} BHK` : '';
  const typePart = fields.property_type ? SHORT_TYPE_LABELS[fields.property_type] || fields.property_type : '';
  const lead = [bhkPart, typePart].filter(Boolean).join(' ');

  const purposeInline: Record<ListingType, string> = {
    sale: 'for Sale',
    rent: 'for Rent',
    lease: 'for Lease',
  };

  const purpose = fields.listing_type ? purposeInline[fields.listing_type] : '';
  let core = [lead || (purpose ? 'Property' : ''), purpose].filter(Boolean).join(' ');

  const loc = [fields.locality.trim(), fields.city.trim()].filter(Boolean).join(', ');
  if (loc) {
    core = core ? `${core} in ${loc}` : loc;
  }
  if (!core && LISTING_TYPE_BADGES[fields.listing_type as ListingType]) {
    core = LISTING_TYPE_BADGES[fields.listing_type as ListingType];
  }
  return core.trim();
}

export function privateFieldsToRow(priv: {
  broker_name: string;
  broker_phone: string;
  owner_name: string;
  owner_phone: string;
  internal_notes: string;
}, sourceMessage?: string): Record<string, unknown> {
  return {
    broker_name: strOrNull(priv.broker_name),
    broker_phone: strOrNull(priv.broker_phone.replace(/[^\d+]/g, '')),
    owner_name: strOrNull(priv.owner_name),
    owner_phone: strOrNull(priv.owner_phone.replace(/[^\d+]/g, '')),
    internal_notes: strOrNull(priv.internal_notes),
    ...(sourceMessage !== undefined ? { source_message: sourceMessage || null } : {}),
  };
}

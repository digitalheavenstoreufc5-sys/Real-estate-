import type {
  FurnishingValue,
  ListingType,
  PropertyCategory,
  PropertyStatus,
  PropertyTypeValue,
} from './constants';

export interface PropertyImage {
  id: string;
  property_id: string;
  storage_path: string;
  url: string;
  alt_text: string | null;
  sort_order: number;
  created_at: string;
}

export interface PropertyPrivateDetails {
  property_id: string;
  broker_name: string | null;
  broker_phone: string | null;
  owner_name: string | null;
  owner_phone: string | null;
  internal_notes: string | null;
  source_message: string | null;
  updated_at?: string;
}

export interface Property {
  id: string;
  property_code: string;
  slug: string | null;
  title: string;
  description: string | null;
  reel_url: string | null;
  listing_type: ListingType | null;
  category: PropertyCategory | null;
  property_type: PropertyTypeValue | string | null;
  bhk: number | string | null;
  bathrooms: number | string | null;
  balconies: number | null;
  status: PropertyStatus;
  is_published: boolean;
  featured: boolean;
  is_demo: boolean;
  price: number | string | null;
  price_on_request: boolean;
  price_negotiable: boolean;
  deposit: number | string | null;
  deposit_terms: string | null;
  maintenance: number | string | null;
  area_sqft: number | string | null;
  area_type: string | null;
  furnishing: FurnishingValue | string | null;
  floor_number: number | null;
  total_floors: number | null;
  parking: string | null;
  facing: string | null;
  possession_status: string | null;
  property_age: string | null;
  locality: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  address: string | null;
  landmark: string | null;
  other_details: string | null;
  amenities: string[];
  tenant_preference: string | null;
  brokerage: string | null;
  import_batch_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  property_images?: PropertyImage[];
  property_private_details?: PropertyPrivateDetails | PropertyPrivateDetails[] | null;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string | null;
  whatsapp_number: string;
  contact_email: string | null;
  contact_address: string | null;
  business_hours: string | null;
  hero_title: string | null;
  hero_subtitle: string | null;
  updated_at?: string;
}

export interface ImportBatch {
  id: string;
  created_by: string | null;
  raw_text: string;
  property_count: number;
  created_at: string;
}

export interface PrivateDraftFields {
  broker_name: string;
  broker_phone: string;
  owner_name: string;
  owner_phone: string;
  internal_notes: string;
}

/** Editable property fields used by forms and the WhatsApp importer. */
export interface PropertyFieldsData {
  title: string;
  description: string;
  reel_url: string;
  listing_type: ListingType | '';
  category: PropertyCategory | '';
  property_type: PropertyTypeValue | '';
  bhk: string;
  bathrooms: string;
  balconies: string;
  status: PropertyStatus;
  is_published: boolean;
  featured: boolean;
  price: string;
  price_on_request: boolean;
  price_negotiable: boolean;
  deposit: string;
  deposit_terms: string;
  maintenance: string;
  area_sqft: string;
  area_type: string;
  furnishing: string;
  floor_number: string;
  total_floors: string;
  parking: string;
  facing: string;
  possession_status: string;
  property_age: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  landmark: string;
  other_details: string;
  amenities: string[];
  tenant_preference: string;
  brokerage: string;
}

export interface ImportDraft {
  localId: string;
  sourceText: string;
  extractedFields: string[];
  warnings: string[];
  data: PropertyFieldsData;
  privateData: PrivateDraftFields;
}

export function getPrivateDetails(property: Property): PropertyPrivateDetails | null {
  const pd = property.property_private_details;
  if (!pd) return null;
  return Array.isArray(pd) ? (pd[0] ?? null) : pd;
}

export function sortedImages(property: Property): PropertyImage[] {
  return [...(property.property_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
}

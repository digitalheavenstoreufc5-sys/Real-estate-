export const LISTING_TYPES = ['sale', 'rent', 'lease'] as const;
export type ListingType = (typeof LISTING_TYPES)[number];

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  sale: 'Sale',
  rent: 'Rent',
  lease: 'Lease',
};

export const LISTING_TYPE_BADGES: Record<ListingType, string> = {
  sale: 'For Sale',
  rent: 'For Rent',
  lease: 'For Lease',
};

export const PROPERTY_STATUSES = ['available', 'sold', 'rented', 'reserved', 'unavailable'] as const;
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export const STATUS_LABELS: Record<PropertyStatus, string> = {
  available: 'Available',
  sold: 'Sold',
  rented: 'Rented',
  reserved: 'Reserved',
  unavailable: 'Unavailable',
};

export const STATUS_BADGE_CLASSES: Record<PropertyStatus, string> = {
  available: 'bg-emerald-600 text-white',
  sold: 'bg-rose-700 text-white',
  rented: 'bg-indigo-700 text-white',
  reserved: 'bg-amber-500 text-stone-950',
  unavailable: 'bg-stone-600 text-white',
};

export const PROPERTY_CATEGORIES = ['residential', 'commercial', 'industrial'] as const;
export type PropertyCategory = (typeof PROPERTY_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<PropertyCategory, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  industrial: 'Industrial',
};

export type PropertyTypeValue =
  | 'apartment'
  | 'builder_floor'
  | 'independent_house'
  | 'villa'
  | 'bungalow'
  | 'penthouse'
  | 'studio'
  | 'plot'
  | 'office'
  | 'shop'
  | 'showroom'
  | 'commercial_building'
  | 'coworking'
  | 'warehouse'
  | 'industrial_shed'
  | 'factory'
  | 'other';

export const PROPERTY_TYPES: {
  value: PropertyTypeValue;
  label: string;
  category: PropertyCategory | null;
}[] = [
  { value: 'apartment', label: 'Apartment / Flat', category: 'residential' },
  { value: 'builder_floor', label: 'Builder Floor', category: 'residential' },
  { value: 'independent_house', label: 'Independent House', category: 'residential' },
  { value: 'villa', label: 'Villa', category: 'residential' },
  { value: 'bungalow', label: 'Bungalow', category: 'residential' },
  { value: 'penthouse', label: 'Penthouse', category: 'residential' },
  { value: 'studio', label: 'Studio / RK', category: 'residential' },
  { value: 'plot', label: 'Plot / Land', category: null },
  { value: 'office', label: 'Office Space', category: 'commercial' },
  { value: 'shop', label: 'Shop / Retail', category: 'commercial' },
  { value: 'showroom', label: 'Showroom', category: 'commercial' },
  { value: 'commercial_building', label: 'Commercial Building', category: 'commercial' },
  { value: 'coworking', label: 'Co-working Space', category: 'commercial' },
  { value: 'warehouse', label: 'Warehouse / Godown', category: 'industrial' },
  { value: 'industrial_shed', label: 'Industrial Shed', category: 'industrial' },
  { value: 'factory', label: 'Factory', category: 'industrial' },
  { value: 'other', label: 'Other', category: null },
];

export const PROPERTY_TYPE_MAP: Record<string, (typeof PROPERTY_TYPES)[number]> = Object.fromEntries(
  PROPERTY_TYPES.map((t) => [t.value, t]),
);

export const FURNISHING_OPTIONS = [
  { value: 'unfurnished', label: 'Unfurnished' },
  { value: 'semi_furnished', label: 'Semi-Furnished' },
  { value: 'fully_furnished', label: 'Fully Furnished' },
] as const;
export type FurnishingValue = (typeof FURNISHING_OPTIONS)[number]['value'];

export const FURNISHING_LABELS: Record<string, string> = Object.fromEntries(
  FURNISHING_OPTIONS.map((f) => [f.value, f.label]),
);

export const AREA_TYPE_OPTIONS = [
  { value: 'carpet', label: 'Carpet Area' },
  { value: 'built_up', label: 'Built-up Area' },
  { value: 'super_built_up', label: 'Super Built-up Area' },
  { value: 'plot', label: 'Plot Area' },
] as const;

export const AREA_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  AREA_TYPE_OPTIONS.map((a) => [a.value, a.label]),
);

export const POSSESSION_OPTIONS = [
  { value: 'ready_to_move', label: 'Ready to Move' },
  { value: 'immediate', label: 'Immediate Possession' },
  { value: 'under_construction', label: 'Under Construction' },
] as const;

export const POSSESSION_LABELS: Record<string, string> = Object.fromEntries(
  POSSESSION_OPTIONS.map((p) => [p.value, p.label]),
);

export const BHK_FILTER_OPTIONS = [
  { value: '1', label: '1 BHK' },
  { value: '1.5', label: '1.5 BHK' },
  { value: '2', label: '2 BHK' },
  { value: '2.5', label: '2.5 BHK' },
  { value: '3', label: '3 BHK' },
  { value: '3.5', label: '3.5 BHK' },
  { value: '4', label: '4 BHK' },
  { value: '5', label: '5+ BHK' },
] as const;

export const AMENITY_OPTIONS = [
  'Lift / Elevator',
  'Power Backup',
  'Modular Kitchen',
  'Gym',
  'Swimming Pool',
  'Clubhouse',
  'Garden / Park',
  'Kids Play Area',
  '24x7 Security',
  'CCTV',
  'Gated Community',
  'Gas Pipeline',
  'Rainwater Harvesting',
  'Visitor Parking',
  'Intercom',
  'Water Supply',
  'Vaastu Compliant',
  'Fire Safety',
] as const;

export const FACING_OPTIONS = [
  'East',
  'West',
  'North',
  'South',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
] as const;

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Jammu and Kashmir', 'Puducherry', 'Chandigarh',
] as const;

export const STORAGE_BUCKET = 'property-images';
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const;

export const DEFAULT_CUSTOMER_ENQUIRY =
  'Hello, I am interested in this property. Please share availability, exact location and site visit details.';

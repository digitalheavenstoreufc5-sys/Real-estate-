import { z } from 'zod';
import { LISTING_TYPES, PROPERTY_STATUSES } from './constants';
import { isValidWhatsAppNumber } from './whatsapp';
import { safeReelUrl } from './reel';

const optionalNonNegativeNumber = z
  .string()
  .refine((v) => v.trim() === '' || (/^\d+(\.\d+)?$/.test(v.trim().replace(/,/g, '')) && Number(v.replace(/,/g, '')) >= 0), {
    message: 'Enter a valid non-negative number or leave blank',
  });

const optionalPositiveNumber = z
  .string()
  .refine((v) => v.trim() === '' || (/^\d+(\.\d+)?$/.test(v.trim().replace(/,/g, '')) && Number(v.replace(/,/g, '')) > 0), {
    message: 'Enter a positive number or leave blank',
  });

const optionalIntegerRange = (min: number, max: number, label: string) =>
  z.string().refine((v) => v.trim() === '' || (/^-?\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max), {
    message: label,
  });

export const propertyFormSchema = z.object({
  title: z.string().trim().min(2, 'Title is required (at least 2 characters)'),
  description: z.string().max(5000),
  reel_url: z.string().refine((v) => !v.trim() || Boolean(safeReelUrl(v)), 'Enter a valid HTTPS reel or video link'),
  listing_type: z
    .string()
    .refine((v) => v === '' || (LISTING_TYPES as readonly string[]).includes(v), 'Choose Sale, Rent, Lease, or leave blank if not stated'),
  category: z.string(),
  property_type: z.string(),
  bhk: optionalPositiveNumber,
  bathrooms: optionalNonNegativeNumber,
  balconies: optionalIntegerRange(0, 50, 'Balconies must be a whole number between 0 and 50'),
  status: z.string().refine((v) => (PROPERTY_STATUSES as readonly string[]).includes(v), 'Choose a valid status'),
  is_published: z.boolean(),
  featured: z.boolean(),
  price: optionalNonNegativeNumber,
  price_on_request: z.boolean(),
  price_negotiable: z.boolean(),
  deposit: optionalNonNegativeNumber,
  deposit_terms: z.string().max(120),
  maintenance: optionalNonNegativeNumber,
  area_sqft: optionalPositiveNumber,
  area_type: z.string(),
  furnishing: z.string(),
  floor_number: optionalIntegerRange(-10, 500, 'Floor must be a whole number (use 0 for Ground Floor, -1 for basement)'),
  total_floors: optionalIntegerRange(1, 500, 'Total floors must be a whole number between 1 and 500'),
  parking: z.string().max(120),
  facing: z.string().max(60),
  possession_status: z.string(),
  property_age: z.string().max(80),
  locality: z.string().max(100),
  city: z.string().max(100),
  state: z.string().max(100),
  pincode: z.string().refine((v) => v.trim() === '' || /^[1-9]\d{5}$/.test(v.trim()), 'Pincode must be a 6-digit Indian pincode'),
  address: z.string().max(200),
  landmark: z.string().max(200),
  other_details: z.string().max(2000),
  amenities: z.array(z.string()),
  tenant_preference: z.string().max(120),
  brokerage: z.string().max(120),
});

export const siteSettingsFormSchema = z.object({
  site_name: z.string().trim().min(2, 'Site name is required'),
  tagline: z.string().max(200),
  whatsapp_number: z
    .string()
    .refine((v) => v.trim() === '' || isValidWhatsAppNumber(v), 'Enter a valid WhatsApp number with country code (e.g. 919876543210) or leave blank'),
  contact_email: z.string().trim().refine((v) => v === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Enter a valid email or leave blank'),
  contact_address: z.string().max(300),
  business_hours: z.string().max(120),
  hero_title: z.string().max(160),
  hero_subtitle: z.string().max(300),
});

export const passwordUpdateSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'Passwords do not match',
    path: ['confirm'],
  });

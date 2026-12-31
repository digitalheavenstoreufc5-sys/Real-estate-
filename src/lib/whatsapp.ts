import { DEFAULT_CUSTOMER_ENQUIRY } from './constants';
import {
  formatArea,
  formatPropertyTypeForMessage,
  formatWhatsAppPrice,
  listingTypeBadge,
  locationForMessage,
} from './format';
import type { Property } from './types';
import { safeReelUrl } from './reel';

/**
 * Normalizes an Indian phone number for wa.me links.
 * 10-digit numbers automatically get country code 91.
 */
export function normalizeWhatsAppNumber(raw: string | null | undefined): string {
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `91${digits}`;
  return digits;
}

export function isValidWhatsAppNumber(raw: string): boolean {
  const digits = normalizeWhatsAppNumber(raw);
  return digits === '' || /^[0-9]{8,15}$/.test(digits);
}

export type MessageProperty = Pick<
  Property,
  'property_code' | 'property_type' | 'bhk' | 'listing_type' | 'locality' | 'city' | 'address' | 'state' | 'price' | 'price_on_request' | 'area_sqft' | 'area_type'
> & { reel_url?: string | null };

export function buildEnquiryMessage(property: MessageProperty, customerNote?: string): string {
  const typeLine = formatPropertyTypeForMessage(property);
  const location = locationForMessage(property);
  const price = formatWhatsAppPrice(property);
  const area = formatArea(property.area_sqft, property.area_type) || 'Not specified in listing';
  const purpose = listingTypeBadge(property.listing_type);
  const note = (customerNote ?? '').trim() || DEFAULT_CUSTOMER_ENQUIRY;

  return [
    `Hello, I found this property on Real Estate Pro and would like to enquire.`,
    '',
    `Property ID: ${property.property_code}`,
    ...(safeReelUrl(property.reel_url) ? [`Reel code: ${property.property_code}`, `Reel: ${safeReelUrl(property.reel_url)}`] : []),
    `Property Type: ${typeLine}`,
    ...(purpose ? [`Listing: ${purpose}`] : []),
    `Location: ${location}`,
    `Price: ${price}`,
    `Area: ${area}`,
    '',
    `Customer Enquiry: ${note}`,
  ].join('\n');
}

/**
 * Returns a wa.me link. If the admin has not yet configured a WhatsApp number,
 * falls back to WhatsApp's share picker URL so customers are never sent to a broken link.
 */
export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = normalizeWhatsAppNumber(whatsappNumber);
  const encoded = encodeURIComponent(message);
  if (digits.length >= 8 && digits.length <= 15) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

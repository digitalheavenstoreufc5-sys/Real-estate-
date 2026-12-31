import { describe, expect, it } from 'vitest';
import { buildEnquiryMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from '../../src/lib/whatsapp';
import { formatCompactINR, formatINR, formatFloor } from '../../src/lib/format';

describe('WhatsApp enquiry message & URLs', () => {
  const property = {
    property_code: 'REP-1042',
    property_type: 'apartment',
    bhk: '2',
    listing_type: 'rent' as const,
    locality: 'Mira Road East',
    city: 'Mumbai',
    address: null,
    state: null,
    price: 22000,
    price_on_request: false,
    area_sqft: 650,
    area_type: 'carpet',
  };

  it('builds prefilled message with all 6 required details', () => {
    const msg = buildEnquiryMessage(property, 'Please share photos and visit timing');
    expect(msg).toContain('Property ID: REP-1042');
    expect(msg).toContain('Property Type: Apartment / Flat (2 BHK)');
    expect(msg).toContain('Location: Mira Road East, Mumbai');
    expect(msg).toContain('Price: ₹22,000 / month');
    expect(msg).toContain('Area: 650 sq.ft. (Carpet Area)');
    expect(msg).toContain('Customer Enquiry: Please share photos and visit timing');
  });

  it('uses the same unique code for the property and its reel', () => {
    const msg = buildEnquiryMessage({ ...property, reel_url: 'https://www.instagram.com/reel/abc/' });
    expect(msg).toContain('Property ID: REP-1042');
    expect(msg).toContain('Reel code: REP-1042');
    expect(msg).toContain('Reel: https://www.instagram.com/reel/abc/');
    expect(buildEnquiryMessage(property)).not.toContain('Reel code:');
    expect(buildEnquiryMessage({ ...property, reel_url: 'javascript:alert(1)' })).not.toContain('Reel:');
  });

  it('creates wa.me URLs for 10-digit Indian and full international numbers', () => {
    expect(normalizeWhatsAppNumber('98765 43210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('+91-9876543210')).toBe('919876543210');
    const url = buildWhatsAppUrl('9876543210', 'Hello & welcome 123');
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe('Hello & welcome 123');
  });

  it('falls back to share URL when admin number not yet configured', () => {
    expect(buildWhatsAppUrl('', 'Enquiry')).toBe('https://wa.me/?text=Enquiry');
  });

  it('formats Indian currency and floors correctly', () => {
    expect(formatINR(8500000)).toBe('₹85,00,000');
    expect(formatCompactINR(8500000)).toBe('₹85 Lakh');
    expect(formatCompactINR(12500000)).toBe('₹1.25 Cr');
    expect(formatCompactINR(22000)).toBe('₹22,000');
    expect(formatFloor(0, 12)).toBe('Ground Floor of 12');
    expect(formatFloor(3, 12)).toBe('3rd Floor of 12');
  });
});

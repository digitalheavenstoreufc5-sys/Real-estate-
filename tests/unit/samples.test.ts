import { describe, expect, it } from 'vitest';
import { IMPORTER_SAMPLES } from '@/lib/importer/samples';
import { parseWhatsAppMessage } from '@/lib/importer/parser';
import type { PropertyFieldsData } from '@/lib/types';

describe('built-in importer sample presets', () => {
  it('Hinglish mixed batch splits into 3 properties with private broker phones and exact facts', () => {
    const d = parseWhatsAppMessage(IMPORTER_SAMPLES.find((s) => s.id === 'hinglish-mixed')!.text);
    expect(d).toHaveLength(3);
    expect(d[0].data.bhk).toBe('2');
    expect(d[0].data.listing_type).toBe('rent');
    expect(d[0].data.price).toBe('22000');
    expect(d[0].data.deposit).toBe('44000');
    expect(d[0].data.locality).toBe('Mira Road East');
    expect(d[0].privateData.broker_phone).toContain('9876543210');
    expect(d[1].data.listing_type).toBe('sale');
    expect(d[1].data.price).toBe('24000000');
    expect(d[1].privateData.broker_phone).toContain('9820112233');
    expect(d[2].data.listing_type).toBe('lease');
    expect(d[2].data.property_type).toBe('warehouse');
    expect(d[2].data.price).toBe('350000');
  });

  it('English commercial batch splits into 2 listings (rent shop ₹35,000, sale office ₹1.85 Cr)', () => {
    const d = parseWhatsAppMessage(IMPORTER_SAMPLES.find((s) => s.id === 'english-multi')!.text);
    expect(d).toHaveLength(2);
    expect(d[0].data.listing_type).toBe('rent');
    expect(d[0].data.property_type).toBe('shop');
    expect(d[0].data.price).toBe('35000'); // must NOT grab 450 from "450 sq.ft"
    expect(d[0].data.area_sqft).toBe('450');
    expect(d[0].data.deposit).toBe('70000');
    expect(d[1].data.listing_type).toBe('sale');
    expect(d[1].data.property_type).toBe('office');
    expect(d[1].data.price).toBe('18500000');
    expect(d[1].data.area_sqft).toBe('1200');
  });

  it('Devanagari Hindi batch extracts Devanagari BHK, prices, areas, floors, inline लोकेशन and phone', () => {
    const d = parseWhatsAppMessage(IMPORTER_SAMPLES.find((s) => s.id === 'hindi-devanagari')!.text);
    expect(d).toHaveLength(2);
    expect(d[0].data.bhk).toBe('2');
    expect(d[0].data.listing_type).toBe('rent');
    expect(d[0].data.locality).toBe('मीरा रोड पूर्व');
    expect(d[0].data.price).toBe('22000');
    expect(d[0].data.deposit).toBe('44000');
    expect(d[0].data.area_sqft).toBe('950');
    expect(d[0].data.floor_number).toBe('2');
    expect(d[1].data.bhk).toBe('3');
    expect(d[1].data.listing_type).toBe('sale');
    expect(d[1].data.locality).toBe('भायंदर पश्चिम');
    expect(Number(d[1].data.price)).toBe(8500000);
    expect(d[1].data.area_sqft).toBe('1150');
    expect(d[1].data.floor_number).toBe('4');
    expect(d[1].privateData.broker_phone.replace(/\D/g, '')).toContain('9876543210');
  });

  it('Incomplete listing never invents listing type, BHK, furnishing or numeric price when price on request', () => {
    const d = parseWhatsAppMessage(IMPORTER_SAMPLES.find((s) => s.id === 'minimal-partial')!.text);
    expect(d).toHaveLength(1);
    expect(d[0].data.listing_type).toBe('');
    expect(d[0].data.bhk).toBe('');
    expect(d[0].data.furnishing).toBe('');
    expect(d[0].data.price_on_request).toBe(true);
    expect(d[0].data.price).toBe('');
    expect(d[0].data.deposit).toBe('');
    expect(d[0].data.is_published).toBe(false);
  });

  it('Across all presets, default is unpublished and broker phones never appear in public fields', () => {
    const publicKeys: (keyof PropertyFieldsData)[] = ['title', 'description', 'locality', 'city', 'address', 'other_details'];
    for (const sample of IMPORTER_SAMPLES) {
      const drafts = parseWhatsAppMessage(sample.text);
      for (const draft of drafts) {
        expect(draft.data.is_published).toBe(false);
        expect(draft.data.status).toBe('available');
        const ph = draft.privateData.broker_phone.replace(/\D/g, '').slice(-10);
        for (const k of publicKeys) {
          const v = String(draft.data[k] ?? '');
          if (ph.length >= 8) expect(v).not.toContain(ph);
          expect(v).not.toContain(sample.text.includes('Ramesh Broker') && k === 'title' ? 'Ramesh Broker' : '__never__');
        }
      }
    }
  });
});

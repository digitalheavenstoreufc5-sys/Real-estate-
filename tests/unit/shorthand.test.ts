import { describe, expect, it } from 'vitest';
import { parseWhatsAppMessage } from '@/lib/importer/parser';

describe('extra abbreviations (GF, FF, FL, unfurn, semi-furn)', () => {
  it('parses GF and unfurn shorthand without inventing listing type', () => {
    const d = parseWhatsAppMessage('1 BHK flat on GF, 550 sqft, unfurn, Ghaziabad, 14000 per month rent')[0];
    expect(d.data.floor_number).toBe('0');
    expect(d.data.furnishing).toBe('unfurnished');
    expect(d.data.bhk).toBe('1');
  });

  it('parses FF, FL, semi-furn and never mistakes furniture word for furnishing', () => {
    const a = parseWhatsAppMessage('Shop on FF in Pune, 320 sqft, semi-furn, sale price 45L')[0];
    expect(a.data.floor_number).toBe('1');
    expect(a.data.furnishing).toBe('semi_furnished');
    expect(a.data.price).toBe('4500000');

    const b = parseWhatsAppMessage('2 BHK flat for sale in Pune, 1050 sqft, furniture available on request, 65 lakh')[0];
    expect(b.data.furnishing).toBe('');
  });
});

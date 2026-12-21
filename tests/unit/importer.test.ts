import { describe, expect, it } from 'vitest';
import { parseWhatsAppMessage } from '../../src/lib/importer/parser';
import { composeDraftTitle, emptyPropertyFields } from '../../src/lib/property-form-data';

describe('WhatsApp property importer — English & abbreviations', () => {
  it('extracts multiple numbered properties and keeps broker phone private', () => {
    const msg = `Hi team, following options available today:
1) 2 BHK Flat for Sale in Mira Road East, ₹85 Lakh, 650 sq.ft carpet area, semi furnished, 3rd floor of 12, 1 covered parking, East facing, modular kitchen, lift, contact Ramesh 9876543210, pincode 401107
2) Office Space for Lease in Sector 18 Noida, monthly rent 85000, deposit 2,55,000, 1800 sq.ft., fully furnished, 4th floor`;

    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(2);

    const d0 = drafts[0].data;
    expect(d0.listing_type).toBe('sale');
    expect(d0.bhk).toBe('2');
    expect(d0.property_type).toBe('apartment');
    expect(d0.category).toBe('residential');
    expect(d0.price).toBe('8500000');
    expect(d0.area_sqft).toBe('650');
    expect(d0.area_type).toBe('carpet');
    expect(d0.furnishing).toBe('semi_furnished');
    expect(d0.floor_number).toBe('3');
    expect(d0.total_floors).toBe('12');
    expect(d0.parking.toLowerCase()).toContain('parking');
    expect(d0.facing).toBe('East');
    expect(d0.pincode).toBe('401107');
    expect(d0.amenities).toContain('Modular Kitchen');
    expect(d0.amenities).toContain('Lift / Elevator');
    expect(drafts[0].privateData.broker_phone).toContain('9876543210');

    // Never leak broker phone into public fields
    expect(d0.description).not.toContain('9876543210');
    expect(d0.other_details).not.toContain('9876543210');
    expect(d0.title).not.toContain('9876543210');

    const d1 = drafts[1].data;
    expect(d1.listing_type).toBe('lease'); // lease purpose wins over "rent" used as payment term
    expect(d1.property_type).toBe('office');
    expect(d1.category).toBe('commercial');
    expect(d1.price).toBe('85000');
    expect(d1.deposit).toBe('255000');
    expect(d1.area_sqft).toBe('1800');
  });

  it('parses rent, deposit and short money units (k, L, Cr)', () => {
    const drafts = parseWhatsAppMessage(
      '2BHK flat for rent in Bhayandar West, rent 22000, deposit 44k, 950 sq.ft, semi-furnished, ground floor',
    );
    expect(drafts).toHaveLength(1);
    const d = drafts[0].data;
    expect(d.listing_type).toBe('rent');
    expect(d.price).toBe('22000');
    expect(d.deposit).toBe('44000');
    expect(d.area_sqft).toBe('950');
    expect(d.furnishing).toBe('semi_furnished');
    expect(d.floor_number).toBe('0');
    expect(d.bhk).toBe('2');
    expect(d.locality.toLowerCase()).toContain('bhayandar');
  });

  it('never invents missing listing type, price or type from vague text', () => {
    const drafts = parseWhatsAppMessage('Office space available in Andheri');
    expect(drafts).toHaveLength(1);
    const d = drafts[0].data;
    expect(d.property_type).toBe('office');
    expect(d.listing_type).toBe(''); // not guessed as rent or sale!
    expect(d.price).toBe('');
    expect(d.bhk).toBe('');
    expect(d.area_sqft).toBe('');
    expect(drafts[0].warnings.length).toBe(0); // warning shown by form for required listing_type
  });

  it('never multiplies per-sqft rates or converts month-deposit into rupees', () => {
    const rateOnly = parseWhatsAppMessage('2BHK in Mira Road, rate 12,500 per sq.ft.')[0];
    expect(rateOnly.data.bhk).toBe('2');
    expect(rateOnly.data.price).toBe(''); // not multiplied!
    expect(rateOnly.data.property_type).toBe(''); // only BHK said, not flat!
    expect(rateOnly.data.category).toBe('residential');

    const monthsDep = parseWhatsAppMessage(
      '1BHK for rent in Borivali West, rent ₹18000, deposit 2 months, 420 sqft unfurnished',
    )[0];
    expect(monthsDep.data.price).toBe('18000');
    expect(monthsDep.data.deposit).toBe(''); // NOT 36000!
    expect(monthsDep.data.deposit_terms).toContain('2');
    expect(monthsDep.data.area_sqft).toBe('420');
  });

  it('handles price on request without guessing a number', () => {
    const drafts = parseWhatsAppMessage('Shop for sale in Vasai West, 400 sqft, price on request');
    expect(drafts).toHaveLength(1);
    expect(drafts[0].data.price).toBe('');
    expect(drafts[0].data.price_on_request).toBe(true);
    expect(drafts[0].data.area_sqft).toBe('400');
  });

  it('handles bare plot vs residential/commercial/industrial plot categories', () => {
    const barePlot = parseWhatsAppMessage('Plot for sale in Vasai, 2500 sq.ft')[0].data;
    expect(barePlot.property_type).toBe('plot');
    expect(barePlot.category).toBe('');

    const indPlot = parseWhatsAppMessage('Industrial NA plot for sale in Chakan, 1 acre, 1.2 Cr')[0].data;
    expect(indPlot.property_type).toBe('plot');
    expect(indPlot.category).toBe('industrial');
    expect(indPlot.area_sqft).toBe('43560');
    expect(indPlot.price).toBe('12000000');
  });

  it('merges continuation paragraphs of one listing and splits new property paragraphs', () => {
    const msg = `2BHK Flat for Rent in Malad West, rent 32000, deposit 64000, area 750 sqft

Deposit refundable, 2nd floor, semi furnished

3BHK Villa for Sale in Lonavala, price 2.4 Cr, 2200 sqft, 3 bathrooms, 2 balconies`;
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(2);

    const d0 = drafts[0].data;
    expect(d0.price).toBe('32000');
    expect(d0.deposit).toBe('64000');
    expect(d0.floor_number).toBe('2');
    expect(d0.area_sqft).toBe('750');

    const d1 = drafts[1].data;
    expect(d1.property_type).toBe('villa');
    expect(d1.price).toBe('24000000');
    expect(d1.bathrooms).toBe('3');
    expect(d1.balconies).toBe('2');
    expect(d1.locality).toBe('Lonavala');
    expect(drafts[1].data.title).toBe('3 BHK Villa for Sale in Lonavala');
  });

  it('does not split amenity bullet lists or numbered amenity lists into properties', () => {
    const msg = `2 BHK Apartment for Rent in Baner, Pune. Rent ₹25,000
Features:
• Modular Kitchen
• Lift
• Gym
Amenities numbered:
1) Clubhouse
2) Swimming Pool`;
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].data.amenities).toEqual(
      expect.arrayContaining(['Modular Kitchen', 'Lift / Elevator', 'Gym', 'Clubhouse', 'Swimming Pool']),
    );
  });

  it('splits bullet BHK lines back to back', () => {
    const msg = `Options in Mira Road:
• 1 BHK for sale, 380 sqft, 38 Lakh
• 2 BHK for sale, 620 sqft, 72 Lakh`;
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(2);
    expect(drafts[0].data.bhk).toBe('1');
    expect(drafts[0].data.price).toBe('3800000');
    expect(drafts[1].data.bhk).toBe('2');
    expect(drafts[1].data.price).toBe('7200000');
  });
});

describe('WhatsApp importer — Hindi & Hinglish', () => {
  it('parses Devanagari Hindi with Devanagari numerals', () => {
    const msg = '2 बीएचके फ्लैट किराया के लिए, लोकेशन: मीरा रोड पूर्व, कीमत ₹२२,०००, डिपॉजिट ₹४४,०००, ९५० वर्ग फीट, सेमी फर्निश्ड, दूसरी मंजिल, पार्किंग उपलब्ध';
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(1);
    const d = drafts[0].data;
    expect(d.listing_type).toBe('rent');
    expect(d.bhk).toBe('2');
    expect(d.property_type).toBe('apartment');
    expect(d.price).toBe('22000');
    expect(d.deposit).toBe('44000');
    expect(d.area_sqft).toBe('950');
    expect(d.furnishing).toBe('semi_furnished');
    expect(d.floor_number).toBe('2');
    expect(d.parking.length).toBeGreaterThan(0);
  });

  it('parses Hindi numerals in Devanagari word form for BHK and lakh/crore', () => {
    const drafts = parseWhatsAppMessage('दो बीएचके फ्लैट बिक्री के लिए ठाणे में, दाम ८५ लाख, ७५० वर्ग फीट');
    // Note ठाणे isn't in Roman city list; locality extracted via में or remains — assert core facts we support deterministically:
    expect(drafts.length).toBe(1);
    expect(drafts[0].data.bhk).toBe('2');
    expect(drafts[0].data.listing_type).toBe('sale');
    expect(drafts[0].data.price).toBe('8500000');
    expect(drafts[0].data.area_sqft).toBe('750');
  });

  it('parses Hinglish message with city & local details', () => {
    const msg = '3 BHK flat bikri ke liye in Baner, Pune, demand 1.25 Cr, 1450 sqft built up, fully furnished, 7th floor of 21 floors, 2 car parking, lift, power backup';
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(1);
    const d = drafts[0].data;
    expect(d.listing_type).toBe('sale');
    expect(d.bhk).toBe('3');
    expect(d.price).toBe('12500000');
    expect(d.area_type).toBe('built_up');
    expect(d.furnishing).toBe('fully_furnished');
    expect(d.floor_number).toBe('7');
    expect(d.total_floors).toBe('21');
    expect(d.parking).toContain('2');
    expect(d.city).toBe('Pune');
  });

  it('strips WhatsApp group export timestamps and captures sender privately', () => {
    const msg = `[21/12/2026, 10:32 AM] Vikas Sharma: 2BHK for rent in Kandivali East, 28000 rent, 56000 deposit
[21/12/2026, 10:33 AM] Vikas Sharma: <Media omitted>`;
    const drafts = parseWhatsAppMessage(msg);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].data.price).toBe('28000');
    expect(drafts[0].data.deposit).toBe('56000');
    expect(drafts[0].data.title).not.toContain('Vikas');
    expect(drafts[0].privateData.broker_name).toContain('Vikas Sharma');
  });
});

describe('composeDraftTitle', () => {
  it('combines only present fields cleanly', () => {
    const titles = composeDraftTitle({
      ...emptyPropertyFields(),
      ...{
        title: '', description: '', listing_type: 'rent', category: 'residential', property_type: 'apartment',
        bhk: '2', bathrooms: '', balconies: '', status: 'available', is_published: false, featured: false,
        price: '', price_on_request: false, price_negotiable: false, deposit: '', deposit_terms: '', maintenance: '',
        area_sqft: '', area_type: '', furnishing: '', floor_number: '', total_floors: '', parking: '', facing: '',
        possession_status: '', property_age: '', locality: 'Mira Road East', city: 'Mumbai', state: '', pincode: '',
        address: '', landmark: '', other_details: '', amenities: [], tenant_preference: '', brokerage: '',
      },
    });
    expect(titles).toBe('2 BHK Apartment for Rent in Mira Road East, Mumbai');
  });
});

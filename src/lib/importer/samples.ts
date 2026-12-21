export interface ImporterSample {
  id: string;
  label: string;
  language: string;
  text: string;
}

export const IMPORTER_SAMPLES: ImporterSample[] = [
  {
    id: 'hinglish-mixed',
    label: 'Mixed batch (Hinglish · 3 properties)',
    language: 'Hinglish',
    text: `1) 2 BHK Flat for Rent in Mira Road East, rent 22,000, deposit 44k, 650 sq.ft carpet, semi furnished, 4th floor of 14, 1 covered parking, east facing, near station. Call Ramesh Broker 9876543210
2) 3BHK Builder Floor for Sale in Andheri West, demand 2.4 Cr, 1450 sq.ft carpet, fully furnished, 3rd floor of 8, lift, power backup, modular kitchen, price negotiable. Contact 9820112233
3) Warehouse / Godown for Lease in Bhiwandi, 12500 sq ft, deposit 5 lakh, rent 3.5 lakh per month, ground floor, ample truck parking, 24x7 security`,
  },
  {
    id: 'english-multi',
    label: 'Commercial batch (English · 2 properties)',
    language: 'English',
    text: `Shop for Rent: 450 sq.ft on Ground Floor in Sector 19 Noida, ₹35,000 per month, security deposit ₹70,000, unfurnished, main road facing, no brokerage.

-------------------------------

Office Space for Sale in Andheri East — 1,200 sq.ft built up, asking price ₹1.85 Cr, fully furnished, 8th floor of 20, lift and CCTV, gated building, bank loan available.`,
  },
  {
    id: 'hindi-devanagari',
    label: 'Hindi batch (देवनागरी · 2 properties)',
    language: 'Hindi',
    text: `1. २ बीएचके फ्लैट किराया के लिए, लोकेशन: मीरा रोड पूर्व, कीमत ₹२२,०००, डिपॉजिट ₹४४,०००, क्षेत्रफल ९५० वर्ग फीट, सेमी फर्निश्ड, दूसरी मंजिल, पार्किंग उपलब्ध, लिफ्ट
2. ३ बीएचके फ्लैट बिक्री के लिए, लोकेशन: भायंदर पश्चिम, दाम ८५ लाख, क्षेत्रफल ११५० वर्ग फीट, अनफर्निश्ड, चौथी मंजिल, संपर्क ९८७६५४३२१०`,
  },
  {
    id: 'minimal-partial',
    label: 'Incomplete listing (shows missing values stay blank)',
    language: 'English',
    text: `Shop in Vasai West — size 400 sq.ft, price on request, just off the main highway, ground floor.`,
  },
];

/**
 * Deterministic, rule-based WhatsApp property message extractor.
 *
 * Principles:
 * - Never invent missing values. Anything not explicitly stated stays '' (stored as NULL).
 * - Never turn rate-per-sqft into total price or multiply months of deposit into rupees.
 * - Extract broker/owner phone numbers into PRIVATE fields only (never public text).
 * - Supports English, Hindi (Devanagari script and digits) and Hinglish + abbreviations.
 */
import { INDIAN_STATES, PROPERTY_TYPES } from '../constants';
import {
  composeDraftTitle,
  emptyPrivateFields,
  emptyPropertyFields,
} from '../property-form-data';
import type { ImportDraft, PropertyFieldsData } from '../types';

const VALID_TYPE_VALUES = new Set(PROPERTY_TYPES.map((t) => t.value));

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const HINDI_NUMBER_WORDS: Record<string, number> = {
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
};

const ORDINAL_WORDS: Record<string, number> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5,
  sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
};

const KNOWN_CITIES = [
  'New Delhi', 'Delhi', 'Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Bengaluru', 'Bangalore',
  'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat', 'Lucknow', 'Kanpur', 'Nagpur',
  'Indore', 'Bhopal', 'Visakhapatnam', 'Vizag', 'Patna', 'Vadodara', 'Ghaziabad', 'Ludhiana', 'Agra',
  'Nashik', 'Faridabad', 'Meerut', 'Rajkot', 'Varanasi', 'Aurangabad', 'Amritsar', 'Allahabad',
  'Prayagraj', 'Ranchi', 'Howrah', 'Coimbatore', 'Jabalpur', 'Gwalior', 'Vijayawada', 'Jodhpur',
  'Madurai', 'Raipur', 'Kota', 'Guwahati', 'Chandigarh', 'Solapur', 'Hubli', 'Hubballi', 'Mysore',
  'Mysuru', 'Bareilly', 'Moradabad', 'Gurgaon', 'Gurugram', 'Noida', 'Greater Noida', 'Bhubaneswar',
  'Kochi', 'Cochin', 'Gandhinagar', 'Dehradun', 'Haridwar', 'Jammu', 'Shimla', 'Goa', 'Panaji',
  'Udaipur', 'Jalandhar', 'Kolhapur', 'Latur', 'Nanded', 'Akola', 'Jalgaon', 'Dhule',
  'Kalyan', 'Dombivli', 'Ulhasnagar', 'Bhiwandi', 'Panvel', 'Vasai', 'Virar', 'Pimpri',
  'Bhopal', 'Patna', 'Kanpur', 'Nagpur', 'Surat', 'Vadodara',
];

// Longest names first so "Navi Mumbai" is preferred over "Mumbai", etc.
const SORTED_CITIES = Array.from(new Set(KNOWN_CITIES)).sort((a, b) => b.length - a.length);

export interface ParseOutput {
  drafts: ImportDraft[];
}

function normalizeDigits(text: string): string {
  return text.replace(/[०-९]/g, (ch) => DEVANAGARI_DIGITS[ch] ?? ch);
}

function stripEmojis(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\uFE0E\uFE0F\u20E3]/gu, ' ')
    .replace(/[\u200d\u00a0]/g, ' ');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const KNOWN_FIELD_LABEL_RE = /^(?:rent|price|deposit|area|location|city|state|society|building|project|floor|furnishing|parking|bhk|config|configuration|contact|broker|owner|address|locality|phone|mobile|call|size|plot|rate|type|purpose|avail|availability)\b/i;

interface NormalizedMessage {
  text: string;
  senders: string[];
}

function normalizeMessage(raw: string): NormalizedMessage {
  const senders: string[] = [];
  const lines = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((originalLine) => {
      let line = originalLine;
      // Match WhatsApp export prefixes like "[12/05/2026, 10:32 AM] Rahul Sharma: "
      // or "12/05/2026, 10:32 - Rahul Sharma: "
      const waMatch = line.match(
        /^\s*\[?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?\s*m\.?)?\]?\s*(?:[-–—]\s*)?(?:(.{1,50}?):\s*)?/i,
      );
      if (waMatch) {
        const sender = (waMatch[1] || '').trim();
        if (sender && !KNOWN_FIELD_LABEL_RE.test(sender)) senders.push(sender);
        line = line.slice(waMatch[0].length);
      }
      return normalizeDigits(stripEmojis(line))
        .replace(/[ \t]+/g, ' ')
        .trimEnd();
    });

  // Remove "<Media omitted>" placeholder lines, collapse 3+ newlines to 2.
  const cleaned = lines
    .filter((l) => !/^\s*<?\s*media\s+omitted\s*>?/i.test(l))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');

  return { text: cleaned.trim(), senders };
}

/** Property keywords that prove a numbered line is a property entry rather than an amenity bullet. */
const PROPERTY_ANCHOR_RE =
  /\b(?:\d{1,2}(?:\.\d)?\s*(?:b\.?\s*h\.?\s*k|bhk)|bhk|flat|apartment|shop|office|villa|bungalow|row\s*house|builder\s*floor|penthouse|studio|plot|land|warehouse|godown|shed|factory|showroom|room|house)\b|बीएचके|बेडरूम|फ्लैट|दुकान|दफ्तर|मकान|प्लाट|ज़मीन|गोदाम|बंगला/i;

interface NumberedStart {
  lineIndex: number;
  number: number;
  markerLength: number;
}

const NUMBERED_LINE_RE =
  /^\s*(?:\((\d{1,2})\)|(\d{1,2})[.)]|#\s*(\d{1,2})|(?:option|property)\s*[:#-]?\s*(\d{1,2})[.):-]?)\s*(.*)$/i;

function isNumberedListingLine(line: string): { number: number; body: string } | null {
  const m = line.match(NUMBERED_LINE_RE);
  if (!m) return null;
  const numStr = m[1] ?? m[2] ?? m[3] ?? m[4];
  const body = (m[5] ?? '').trim();
  // Body must have a property anchor either on this line (strong) — checked by caller with nearby lines too.
  return { number: Number(numStr), body };
}

/** Line that clearly starts a new BHK property entry even inside one continuous paste. */
function isBhkLineStart(line: string): boolean {
  const stripped = line.replace(/^\s*(?:[•*\-–—]|\d{1,2}[.)])\s*/, '').trim();
  return /^\d{1,2}(?:\.\d+)?\s*(?:b\.?\s*h\.?\s*k\.?|bhk|बीएचके|बी\s*एच\s*के)(?![a-zA-Z])/i.test(stripped) ||
    /^studio\b/i.test(stripped);
}

function hasStrongListingAnchor(block: string): boolean {
  if (/(?:^|[^\d])\d{1,2}(?:\.\d+)?\s*(?:bhk|b\.?\s*h\.?\s*k)(?![a-zA-Z])|बीएचके/i.test(block)) return true;
  const firstLines = block.split('\n').slice(0, 3).join(' ');
  // Property type word at beginning of a paragraph (not continuation like "Parking available").
  return /^\s*(?:[•*-]\s*)?(?:flat|apartment|shop|office|villa|bungalow|row\s*house|independent\s*house|penthouse|studio|plot|land|warehouse|godown|factory|industrial\s*shed|showroom|commercial\s*building|दुकान|फ्लैट|मकान|घर|बंगला|प्लाट|ज़मीन|गोदाम)\b/i.test(
    firstLines.trim(),
  );
}

function looksLikeDetailOnlyFragment(block: string): boolean {
  const trimmed = block.trim();
  if (!trimmed || trimmed.length > 220) return false;
  if (hasStrongListingAnchor(trimmed)) return false;
  if (PROPERTY_ANCHOR_RE.test(trimmed) && /\b(?:in|at)\s+[A-Za-z\u0900-\u097F]/i.test(trimmed)) return false;
  // Continuation fragments usually start with field labels or size/floor/furnishing details.
  return /^(?:deposit|dep\.?|security|adv\.?|advance|maint\.?|maintenance|area|carpet|built[- ]?up|super\s*built|size|floor|\d+(?:st|nd|rd|th)?\s*floor|total\s*floor|furnishing|fully\s*furnished|semi[\s-]*furnished|unfurnished|parking|available\s*floor|near\b|opposite\b|opp\.?|contact|call|rent\s*[:=-]|price\s*[:=-])/i.test(
    trimmed,
  ) || (trimmed.length < 55 && !/for\s+(?:sale|rent|lease)/i.test(trimmed));
}

export function splitPropertyBlocks(normalizedText: string): string[] {
  if (!normalizedText.trim()) return [];

  // 1. Hard separators (----- / ==== / *****) split into chunks.
  const roughChunks = normalizedText
    .split(/^\s*(?:[-–—=_*#~]){3,}\s*$/m)
    .map((c) => c.trim())
    .filter(Boolean);

  const candidates: string[] = [];

  for (const chunk of roughChunks) {
    const lines = chunk.split('\n');

    // 2. Numbered property items: split only when at least 2 numbered lines carry property content
    //    (so "1) Lift 2) Parking 3) CCTV" is NEVER treated as 3 properties).
    const numberedStarts: NumberedStart[] = [];
    lines.forEach((line, lineIndex) => {
      const parsed = isNumberedListingLine(line);
      if (parsed) {
        numberedStarts.push({
          lineIndex,
          number: parsed.number,
          markerLength: line.length - parsed.body.length,
        });
      }
    });

    const richNumbered = numberedStarts.filter((n) => {
      const windowLines = lines.slice(n.lineIndex, n.lineIndex + 4).join(' ');
      return PROPERTY_ANCHOR_RE.test(windowLines);
    });

    if (richNumbered.length >= 2) {
      // Ensure numbering is increasing (or starts at 1..n) — avoids matching dimensions like "2. 600 sqft"? Those lack anchor.
      let current: string[] = [];
      const groups: string[] = [];
      const boundarySet = new Set(richNumbered.map((n) => n.lineIndex));

      lines.forEach((line, idx) => {
        if (boundarySet.has(idx) && current.length > 0) {
          groups.push(current.join('\n').trim());
          current = [];
        }
        current.push(line);
      });
      if (current.length) groups.push(current.join('\n').trim());

      for (const g of groups) {
        if (g) splitChunkByParagraphs(g, candidates);
      }
      continue;
    }

    splitChunkByParagraphs(chunk, candidates);
  }

  // Remove pure greeting / intro lines with zero property signal.
  return candidates.filter((block) => hasAnyPropertySignal(block));
}

function splitChunkByParagraphs(chunk: string, out: string[]): void {
  const paragraphs = chunk
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  for (const p of paragraphs) {
    // Also split single-newline lines when two different BHK headers appear back to back.
    const subPieces = splitByInlineBhkHeaders(p);
    pieces.push(...subPieces);
  }

  // Merge detail-only fragments (like "Deposit: 20k\nParking available") back into the prior listing.
  for (const piece of pieces) {
    const clean = piece.trim();
    if (!clean) continue;
    const prev = out[out.length - 1];
    if (prev && looksLikeDetailOnlyFragment(clean)) {
      out[out.length - 1] = `${prev}\n\n${clean}`.trim();
    } else {
      out.push(clean);
    }
  }
}

function splitByInlineBhkHeaders(paragraph: string): string[] {
  const lines = paragraph.split('\n');
  const groups: string[] = [];
  let current: string[] = [];

  for (const line of lines) {
    const hasHeaderInCurrent = current.some((l) => isBhkLineStart(l)) || /\bfor\s+(?:sale|rent|lease)\b/i.test(current.join(' '));
    if (current.length > 0 && isBhkLineStart(line) && hasHeaderInCurrent) {
      groups.push(current.join('\n').trim());
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.length) groups.push(current.join('\n').trim());
  return groups.filter(Boolean);
}

function hasAnyPropertySignal(text: string): boolean {
  if (text.trim().length < 6) return false;
  return (
    /\d{1,2}(?:\.\d+)?\s*(?:bhk|b\.?\s*h\.?\s*k)|बीएचके|\b(?:flat|apartment|shop|office|villa|bungalow|plot|land|warehouse|godown|shed|factory|showroom|studio|penthouse|building)\b|फ्लैट|दुकान|मकान|प्लाट|गोदाम|दफ्तर|\b(?:price|rent|sale|lease|sqft|sq\.?\s*ft|carpet|furnished)\b|किराया|बिक्री|₹/i.test(
      text,
    )
  );
}

// ---------------------------------------------------------------------------
// Money & unit helpers
// ---------------------------------------------------------------------------

function convertNumberWithSuffix(rawNum: string, suffix: string): number | null {
  const cleanNum = rawNum.replace(/,/g, '').trim();
  const n = Number(cleanNum);
  if (!Number.isFinite(n)) return null;
  const s = suffix.trim().toLowerCase().replace(/\.$/, '');
  if (!s) return n >= 1 ? n : null; // avoid turning "0.5" into price unless explicit currency/multiplier

  if (['cr', 'crore', 'crores', 'करोड़', 'करोड'].includes(s)) return Math.round(n * 10_000_000);
  if (['lakh', 'lakhs', 'lac', 'lacs', 'l', 'लाख', 'लाखों'].includes(s)) return Math.round(n * 100_000);
  if (['k', 'thousand', 'thousands', 'हजार'].includes(s)) return Math.round(n * 1_000);
  return null;
}

/**
 * Extracts a money expression starting at `start` in text.
 * Handles ₹, Rs, lakh/lac/L, crore/cr, thousand/k, हजार, लाख, करोड़ and comma groups.
 */
function extractMoneyAt(
  text: string,
  start: number,
  allowLabeledPlain = false,
): { value: number; end: number } | null {
  const slice = text.slice(start, start + 70);
  const re = new RegExp(
    String.raw`^(?:[₹]\s*|(?:rs\.?|inr)\s*)?([0-9][0-9,]*(?:\.[0-9]+)?)\s*(crores?|cr\.?|करोड़?|lakhs?|lacs?|लाख(?:ों)?|thousands?|हजार|[lL](?![a-zA-Z])|[kK](?![a-zA-Z]))?`,
    'i',
  );
  const m = slice.match(re);
  if (!m) return null;

  const head = m[0];
  const suffix = (m[2] || '').trim();
  const hasCurrency = /₹|\b(?:rs|inr)\b\.?/i.test(head);
  const hasCommas = m[1].includes(',');
  const integerDigits = m[1].split('.')[0].replace(/,/g, '').length;
  const plainAllowedByLabel = allowLabeledPlain && integerDigits >= 3;

  if (!suffix && !hasCurrency && !hasCommas && !plainAllowedByLabel) {
    return null;
  }

  // Guard: a number directly followed by area/floor config units (450 sq.ft, 950 sqft, 2 bhk) is a
  // physical dimension, NEVER a rupee price even when it appears after words like "Rent:".
  const afterUnits = slice.slice(m[0].length, m[0].length + 24);
  if (/^\s*(?:sq\.?\s*(?:ft\.?|m\b|yards?)|sqft|sft|वर्ग\s*(?:फीट|मीटर)|bhk|बीएचके)(?![a-zA-Zऀ-ॿ])/i.test(afterUnits)) {
    return null;
  }

  const value = convertNumberWithSuffix(m[1], suffix);
  if (value === null || value <= 0) return null;
  return { value, end: start + m[0].length };
}

function isPerSqftContext(text: string, endIndex: number): boolean {
  const after = text.slice(endIndex, endIndex + 28).toLowerCase();
  return /^\s*(?:\/\s*(?:sq\.?\s*(?:ft|sft)?|sqft|sft|gaj|yard)\b|per\s+sq\b|per\s+sqft\b|\bpsf\b)/i.test(after);
}

function maskSpans(text: string, spans: [number, number][]): string {
  const chars = text.split('');
  for (const [start, end] of spans) {
    for (let i = start; i < end && i < chars.length; i++) {
      // Preserve newlines so line-based splitting still works.
      if (chars[i] !== '\n') chars[i] = ' ';
    }
  }
  return chars.join('');
}

function cleanLabelValue(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/^[\s:,\-|–—-]+/, '')
    .replace(/[\s,.\-|–—]+$/, '')
    .trim();
}

function truncateAtKeywords(input: string, keywords: string[]): string {
  let cut = input.length;
  const lower = input.toLowerCase();
  for (const kw of keywords) {
    const idx = lower.indexOf(kw.toLowerCase());
    if (idx > 0 && idx < cut) cut = idx;
  }
  // Also cut at inline prices (₹, Rs + number, 50k, 1.5L lakh units)
  const priceCut = input.search(/₹|\b(?:rs\.?|price|rent|deposit)\b|\d+(?:\.\d+)?\s*(?:k\b|lakh\b|lac\b|cr\b)/i);
  if (priceCut > 0 && priceCut < cut) cut = priceCut;
  return input.slice(0, cut).replace(/\s*[—–\-:|,/]+\s*$/, '').trim();
}

// ---------------------------------------------------------------------------
// Field extractors
// ---------------------------------------------------------------------------

function detectPurpose(text: string): { value: PropertyFieldsData['listing_type']; warnings: string[] } {
  const explicitSale =
    /\bfor\s+sale\b|\bsale\b|\bresale\b|\bsell(?:ing)?\b|\bbikri\b|बिक्री|बेचना/i.test(text);
  const explicitForRent =
    /\bfor\s+rent\b|\brental\b|\bto\s+let\b|\blet\s*out\b|\bkiraya\b|\bkiraye\b|किराया|किराये|किराए/i.test(text);
  const hasLease = /\bfor\s+lease\b|\blease\b|\bleasing\b|\bliz\b|लीज़|लीज/i.test(text);

  const purposeKinds: ('sale' | 'rent' | 'lease')[] = [];
  if (explicitSale) purposeKinds.push('sale');
  if (explicitForRent) purposeKinds.push('rent');
  if (hasLease) purposeKinds.push('lease');

  // Strong conflicting purposes (e.g. "for sale or rent") -> never guess.
  if (purposeKinds.length > 1) {
    return {
      value: '',
      warnings: [
        `Message mentions ${purposeKinds.join(' and ')} — select one listing type manually before importing.`,
      ],
    };
  }
  if (purposeKinds.length === 1) return { value: purposeKinds[0], warnings: [] };

  // Fallback: explicit monthly payment pattern implies rental listing when no stronger signal exists.
  const monthlyPayment =
    /(?:₹\s*|\b(?:rs\.?)\s*)?\d[\d,]{3,}\s*(?:k)?\s*(?:\/\s*(?:month|mo)\b|per\s+month\b|\bpm\b)/i.test(text) ||
    /\d+(?:\.\d+)?\s*[kK]\s*(?:\/\s*(?:month|mo)\b|per\s+month\b|\bpm\b)/i.test(text) ||
    /\brent\b/i.test(text);

  if (monthlyPayment) return { value: 'rent', warnings: [] };
  return { value: '', warnings: [] };
}

function extractBhk(text: string): string {
  const bhkMatch = text.match(/(?:^|[^\d])((?:\d{1,2}(?:\.\d)?)|एक|दो|तीन|चार|पाँच|पांच)\s*(?:b\.?\s*h\.?\s*k\.?|bhk|बी\s*एच\s*के)/i);
  if (bhkMatch) {
    const token = bhkMatch[1];
    const val = HINDI_NUMBER_WORDS[token] ?? Number(token);
    if (Number.isFinite(val) && val > 0 && val <= 20) return String(val);
  }

  const bedMatch = text.match(/\b(\d{1,2}(?:\.\d)?)\s*(?:bed\s*room|bedroom|bedrooms|bed\s*rooms|br)s?\b/i);
  if (bedMatch) {
    const val = Number(bedMatch[1]);
    if (val > 0 && val <= 20) return String(val);
  }

  const hindiBed = text.match(/(एक|दो|तीन|चार|पाँच|पांच)\s*(?:बेडरूम|बेड\s*रूम|कमरा)/);
  if (hindiBed) return String(HINDI_NUMBER_WORDS[hindiBed[1]]);

  return '';
}

function extractPropertyAndCategory(text: string, bhk: string): {
  property_type: PropertyFieldsData['property_type'];
  category: PropertyFieldsData['category'];
} {
  let category: PropertyFieldsData['category'] = '';
  if (/\bresidential\b|रेसिडेंशियल/i.test(text)) category = 'residential';
  else if (/\bcommercial\b|कमर्शियल/i.test(text)) category = 'commercial';
  else if (/\bindustrial\b|इंडस्ट्रियल/i.test(text)) category = 'industrial';

  let property_type: PropertyFieldsData['property_type'] = '';

  if (/\bwarehouse\b|\bgodown\b|\bgo\s*down\b|\bstoreroom\b|गोदाम/i.test(text)) {
    property_type = 'warehouse';
    if (!category) category = 'industrial';
  } else if (/\bindustrial\s*shed\b|\bshed\b/i.test(text)) {
    property_type = 'industrial_shed';
    if (!category) category = 'industrial';
  } else if (/\bfactory\b|\bmanufacturing\s*(?:unit|facility)?\b/i.test(text)) {
    property_type = 'factory';
    if (!category) category = 'industrial';
  } else if (/\bco-?working\b|\bcoworking\b/i.test(text)) {
    property_type = 'coworking';
    if (!category) category = 'commercial';
  } else if (/\bshowroom\b/i.test(text)) {
    property_type = 'showroom';
    if (!category) category = 'commercial';
  } else if (/\bshop\b|\bshops\b|\bretail\b|\bdoda\b|दुकान/i.test(text) || /\bgala\b/i.test(text)) {
    property_type = 'shop';
    if (!category) category = 'commercial';
  } else if (/\bcommercial\s+(?:building|complex)\b/i.test(text)) {
    property_type = 'commercial_building';
    if (!category) category = 'commercial';
  } else if (/\boffice\s+space\b|\boffice\b|\boffices\b|दफ्तर|कार्यालय/i.test(text)) {
    property_type = 'office';
    if (!category) category = 'commercial';
  } else if (/\bbungalow\b|बंगला/i.test(text)) {
    property_type = 'bungalow';
    if (!category) category = 'residential';
  } else if (/\brow\s*house\b|\browhouse\b/i.test(text)) {
    property_type = 'bungalow';
    if (!category) category = 'residential';
  } else if (/\bvilla\b/i.test(text)) {
    property_type = 'villa';
    if (!category) category = 'residential';
  } else if (/\bbuilder\s*(?:floor|fl)\b|\bbuilder\s*floor\b/i.test(text)) {
    property_type = 'builder_floor';
    if (!category) category = 'residential';
  } else if (/\bpent\s*house\b|\bpenthouse\b/i.test(text)) {
    property_type = 'penthouse';
    if (!category) category = 'residential';
  } else if (/\bstudio\b|\b(?:1|one)\s*rk\b|\brk\b/i.test(text) && !/\bbhk\b/i.test(text)) {
    property_type = 'studio';
    if (!category) category = 'residential';
  } else if (/\bindependent\s+(?:house|home)\b|\bindividual\s*house\b|\bfarm\s*house\b|\bfarmhouse\b|\bhouse\b|मकान|घर/i.test(text) && !/\brow\s*house\b/i.test(text)) {
    property_type = 'independent_house';
    if (!category) category = 'residential';
  } else if (/\bplot\b|\bland\b|\bna\s*plot\b|\bn\.?a\.?\s*plot\b|प्लाट|ज़मीन|जमीन/i.test(text)) {
    property_type = 'plot';
    // Category stays '' for bare "plot/land" unless explicitly stated as residential/commercial/industrial.
    if (/\bresidential\s+(?:plot|land)\b|resi\.?\s*plot/i.test(text)) category = 'residential';
    else if (/\bcommercial\s+(?:plot|land)\b|comm\.?\s*plot/i.test(text)) category = 'commercial';
    else if (/\bindustrial\s+(?:plot|land)\b/i.test(text)) category = 'industrial';
  } else if (/\bapartment\b|\bappartment\b|\bflats?\b|\bflat\b|\bfl\b|फ्लैट/i.test(text)) {
    property_type = 'apartment';
    if (!category) category = 'residential';
  }

  // Explicit category words override derived category (e.g. "commercial office" already commercial).
  if (/\bresidential\s+(?:flat|apartment|property)\b/i.test(text)) category = 'residential';

  // BHK unambiguously means residential, even if broker only wrote "2BHK".
  if (bhk && !category) category = 'residential';

  if (property_type && !VALID_TYPE_VALUES.has(property_type)) {
    property_type = '';
  }
  return { property_type, category };
}

interface LocationResult {
  locality: string;
  city: string;
  state: string;
  pincode: string;
  address: string;
  landmark: string;
}

const RESERVED_LOCALITY_PHRASES_RE =
  /^(?:rent|sale|lease|for rent|for sale|for lease|immediate|ready|available|good|prime|best|new|nice|only|urgent|direct|owner|broker|price|project|loan|bank|company)$/i;

function extractPincode(text: string, spansToMask: [number, number][]): string {
  // 1. Explicit label
  const labeled = text.match(/\bpin\s*code\b\s*[:\-]?\s*([1-9][0-9]{5})\b|\bpin\b\s*[-:]\s*([1-9][0-9]{5})\b/i);
  if (labeled) {
    const code = labeled[1] || labeled[2];
    const idx = text.indexOf(code, labeled.index ?? 0);
    if (idx >= 0) spansToMask.push([idx, idx + code.length]);
    return code;
  }
  // 2. Standalone pincode attached to locality/address context (after comma or locality label),
  //    excluding ₹450000 prices.
  const general = /\b([1-9][0-9]{5})\b/g;
  let m: RegExpExecArray | null;
  while ((m = general.exec(text)) !== null) {
    const idx = m.index;
    const before = text.slice(Math.max(0, idx - 20), idx);
    const after = text.slice(idx + 6, idx + 20);
    if (/[₹]|\b(?:rs|price|rent|cost)\b/i.test(before)) continue;
    if (/^\s*(?:k\b|lakh|lac\b|cr\b|\/-)/i.test(after)) continue;
    if (/,/.test(before) || /\b(?:locality|location|address)\b/i.test(before) || /[A-Za-z\u0900-\u097F]\s*$/i.test(before)) {
      spansToMask.push([idx, idx + 6]);
      return m[1];
    }
  }
  return '';
}

function extractLocation(text: string, spansToMask: [number, number][]): LocationResult {
  let locality = '';
  let city = '';
  let state = '';
  let pincode = extractPincode(text, spansToMask);
  let address = '';
  let landmark = '';

  const cleanLocationSegment = (seg: string) =>
    cleanLabelValue(
      truncateAtKeywords(seg, [
        'near ', 'nearby', 'opp ', 'opposite', 'close to', 'walk', 'min ', 'mins ',
        'for rent', 'for sale', 'for lease', 'rent ', 'rent:', 'rent-', 'price', 'deposit',
        'contact', 'call', 'available', 'furnished', 'carpet', 'built up', ' sqft', 'sq.ft',
        'कीमत', 'दाम', 'किराया', 'डिपॉजिट', 'जमा', 'मंजिल', 'संपर्क', 'फर्निश्ड', 'क्षेत्रफल', 'वर्ग',
      ]),
    );

  const assignSegments = (raw: string) => {
    const segments = raw
      .split(/[,|–—\n]/)
      .map((s) => cleanLabelValue(s))
      .filter(Boolean);

    for (const seg of segments) {
      const cleanSeg = cleanLabelValue(
        seg.replace(/^\d+(?:\.\d+)?\s*(?:bhk|b\.?\s*h\.?\s*k)\s*/i, ''),
      );
      if (!cleanSeg || cleanSeg.length > 60) continue;
      if (/^\d+(?:\.\d+)?\s*(?:sq|sqft|sft|yard|gaj)/i.test(cleanSeg)) continue;
      if (RESERVED_LOCALITY_PHRASES_RE.test(cleanSeg)) continue;

      // Pincode inside segment
      if (/^[1-9]\d{5}$/.test(cleanSeg)) {
        if (!pincode) pincode = cleanSeg;
        continue;
      }
      // State?
      const matchedState = INDIAN_STATES.find(
        (st) => st.toLowerCase() === cleanSeg.toLowerCase() || new RegExp(`^${escapeRegExp(st)}$`, 'i').test(cleanSeg),
      );
      if (matchedState) {
        if (!state) state = matchedState;
        continue;
      }
      // City?
      const matchedCity = SORTED_CITIES.find((c) => c.toLowerCase() === cleanSeg.toLowerCase());
      if (matchedCity) {
        if (!city) city = matchedCity === 'Bangalore' ? 'Bengaluru' : matchedCity === 'Gurgaon' ? 'Gurugram' : matchedCity;
        continue;
      }
      // Locality (first non-city, non-state segment)
      if (!locality) {
        locality = cleanSeg;
      }
    }
  };

  // 1. Explicit Location / Locality label — NOT bare "Area:" when Area means area measurement!
  const locLabelRe = /(?:^|[\n,;•|।])\s*(?:location|locality|लोकेशन|इलाका|मोहल्ला)\s*[:\-–]\s*(.+)$/gim;
  const locMatches = [...text.matchAll(locLabelRe)];
  if (locMatches.length) {
    const rawVal = locMatches[0][1];
    const cleanedVal = cleanLocationSegment(rawVal);
    assignSegments(cleanedVal);
    const idx = (locMatches[0].index ?? 0) + locMatches[0][0].indexOf(locMatches[0][1]);
    spansToMask.push([idx, idx + locMatches[0][1].length]);
  } else {
    // Explicit "Area:" label only when value is NOT a measurement like "650 sqft".
    const areaLabel = text.match(/(?:^|\n)\s*(?:area|एरिया)\s*[:\-]\s*([^\n]+)$/im);
    if (areaLabel) {
      const val = cleanLabelValue(truncateAtKeywords(areaLabel[1], ['rent', 'price', 'deposit', 'near', 'contact']));
      if (val && !/^\d/.test(val) && !/sq\.?\s*(?:ft|yard|m)|sqft/i.test(val)) {
        assignSegments(val);
        const start = (areaLabel.index ?? 0) + areaLabel[0].lastIndexOf(areaLabel[1]);
        spansToMask.push([start, start + areaLabel[1].length]);
      }
    }
  }

  // 2. Explicit Address / Society / Building / Project label
  const addressLabel = text.match(/\b(?:address|society|building|project(?:\s*name)?|complex)\s*[:\-]\s*([^\n]+)/i);
  if (addressLabel) {
    const raw = cleanLabelValue(addressLabel[1]);
    // Extract unit/flat numbers into private notes later via internal pattern; remove "Flat No X" from public address.
    const unitStripped = raw
      .replace(/\b(?:flat|shop|office|unit|plot|block|wing)\s*(?:no\.?\s*)?[:\-]?\s*[a-z0-9-]+\b.*?(?=,|\s*-\s*[A-Z][a-z]+|,|$)/i, '')
      .trim();
    address = cleanLabelValue(truncateAtKeywords(raw.replace(/\bflat\s*(?:no\.?|number)?\s*#?\s*[a-z0-9-]+\s*/i, ''), ['phone', 'contact', 'rent', 'price'])) || cleanLabelValue(unitStripped);
  }

  // 3. If still no locality, extract after "in " / "at " / Hindi "में".
  if (!locality) {
    const inMatch = text.match(/\b(?:in|at)\s+([^\n]+)/i);
    if (inMatch) {
      const tail = cleanLocationSegment(inMatch[1]);
      // Handle tail like "Sector 15 Noida" or "Mira Road East, Mumbai"
      assignSegments(tail);
    }
  }

  // Hindi "<place> में" pattern when locality still empty or segment was Hindi.
  if (!locality) {
    const hindiMein = text.match(/([\u0900-\u097F][\u0900-\u097F\s]{1,35}?)\s*में(?:\s|$|[,।])/);
    if (hindiMein) {
      const place = cleanLabelValue(hindiMein[1].replace(/.*(?:फ्लैट|दुकान|मकान|प्लाट)\s+/, ''));
      if (place && place.length >= 2) locality = place;
    }
  }

  // 4. Scan remaining text for known city names if city still unknown (explicitly mentioned in message).
  if (!city) {
    for (const candidate of SORTED_CITIES) {
      const re = new RegExp(`(?:^|[^a-zA-Z])(${escapeRegExp(candidate)})(?=$|[^a-zA-Z])`, 'i');
      if (re.test(text)) {
        city = candidate === 'Bangalore' ? 'Bengaluru' : candidate === 'Gurgaon' ? 'Gurugram' : candidate;
        break;
      }
    }
  }

  // If locality happens to BE the city and city was only filled from the same single token (e.g. "in Pune"),
  // move it to city so filters stay natural (Location filter searches both anyway).
  if (locality && city && locality.toLowerCase() === city.toLowerCase()) {
    locality = '';
  }

  // 5. State from explicit name anywhere if not yet set
  if (!state) {
    for (const st of INDIAN_STATES) {
      const re = new RegExp(`\\b${escapeRegExp(st)}\\b`, 'i');
      if (re.test(text)) {
        state = st;
        break;
      }
    }
  }

  // 6. Landmark from "near" / "opposite" / "opp" / Hindi "के पास".
  const nearMatch = text.match(/\b(?:near(?:by)?|close\s+to|opposite|opp\.?)\s+([^\n,|]+)/i);
  if (nearMatch) {
    const lm = truncateAtKeywords(nearMatch[1], ['rent', 'price', 'deposit', 'contact', 'call', 'furnished', 'sqft', 'floor']);
    if (lm && lm.length >= 2 && lm.length <= 70) landmark = lm;
  } else {
    const hindiNear = text.match(/([^\n,।]{2,45}?)\s*के\s*(?:पास|नज़दीक|नजदीक|समीप)/);
    if (hindiNear) {
      const lm = cleanLabelValue(hindiNear[1]);
      if (lm && !/\d+\s*bhk/i.test(lm)) landmark = lm;
    }
  }

  return { locality, city, state, pincode, address, landmark };
}

function extractArea(text: string, spansToMask: [number, number][]): { area_sqft: string; area_type: string } {
  let area_sqft = '';
  let area_type = '';

  if (/\bsuper\s*built[- ]?up\b|\bsbua\b/i.test(text)) area_type = 'super_built_up';
  else if (/\bbuilt[- ]?up\b|\bbua\b/i.test(text)) area_type = 'built_up';
  else if (/\bcarpet\b|\bca\s*[:\-]?\s*\d/i.test(text)) area_type = 'carpet';
  else if (/\bplot\s*area\b/i.test(text)) area_type = 'plot';

  // 1. Sq.ft variants
  const sqftMatch = text.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:sq\.?\s*(?:ft\.?|feet)\b\.?|sqft\b|sft\b|वर्ग\s*फीट)/i) ||
    text.match(/\bCA\s*[:\-]\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i);
  if (sqftMatch) {
    const rawNum = sqftMatch[1].replace(/,/g, '');
    area_sqft = String(Number(rawNum));
    const idx = sqftMatch.index ?? 0;
    spansToMask.push([idx, idx + sqftMatch[0].length]);
  } else {
    // 2. Sq yard / gaj -> sq.ft (exact 1 sq.yd = 9 sq.ft)
    const sqyd = text.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:sq\.?\s*(?:yard|yards|yd|yds)\b\.?|sq\.?\s*yards?\b|gaj\b|गज\b)/i);
    // 3. Sq meter -> sq.ft
    const sqm = text.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:sq\.?\s*m(?:eters?)?\b\.?|sqm\b)/i);
    // 4. Acres
    const acre = text.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:acres?\b)/i);

    if (sqyd) {
      const n = Number(sqyd[1].replace(/,/g, ''));
      area_sqft = String(Math.round(n * 9 * 100) / 100);
      spansToMask.push([sqyd.index ?? 0, (sqyd.index ?? 0) + sqyd[0].length]);
    } else if (sqm) {
      const n = Number(sqm[1].replace(/,/g, ''));
      area_sqft = String(Math.round(n * 10.7639104167 * 100) / 100);
      spansToMask.push([sqm.index ?? 0, (sqm.index ?? 0) + sqm[0].length]);
    } else if (acre) {
      const n = Number(acre[1].replace(/,/g, ''));
      area_sqft = String(Math.round(n * 43560));
      spansToMask.push([acre.index ?? 0, (acre.index ?? 0) + acre[0].length]);
    }
  }

  // If area number found and still no area_type, check context right before match (e.g., "650 carpet sqft").
  if (area_sqft && !area_type) {
    if (/\bcarpet\s*(?:area)?\b/i.test(text)) area_type = 'carpet';
  }

  return { area_sqft, area_type };
}

function extractPricing(text: string, listingType: PropertyFieldsData['listing_type'], maskedAfterOther: string) {
  const warnings: string[] = [];
  const spansToMask: [number, number][] = [];

  let price = '';
  let deposit = '';
  let deposit_terms = '';
  let maintenance = '';
  let price_on_request = false;
  let price_negotiable = false;
  const otherDetailsExtra: string[] = [];

  // Price on request phrases
  if (/\bprice\s+on\s+(?:request|demand)\b|\bprice\s*on\s*demand\b|\bp\.?\s*o\.?\s*r\.?\b|\bpor\b|call\s+for\s+(?:price|rate)|contact\s+for\s+(?:price|rate)|\bon\s+request\s+only\b/i.test(text)) {
    price_on_request = true;
  }

  if (/\bnegotiable\b/i.test(text) && !/\bnon[\s-]*negotiable\b|\bnot\s+negotiable\b|\bfixed\b/i.test(text)) {
    price_negotiable = true;
  }

  // Deposit extraction — run on original text so labels can precede money on same segment.
  const depositRegex = /\b(?:refundable\s+)?(?:security\s+)?deposit\b|\bsec\.?\s*dep(?:osit)?\b|\badvance\s*deposit\b|\bdep\.?\b|\badv\.?\b|डिपॉजिट|डिपाजिट|सिक्योरिटी|जमा\s*राशि/gi;
  let dm: RegExpExecArray | null;
  const depositSpans: [number, number][] = [];
  while ((dm = depositRegex.exec(text)) !== null) {
    // Skip "security" when it's security deposit? depositRegex includes optional security so ok;
    // exclude security amenity? Only matches sec dep/adv words.
    const labelEnd = dm.index + dm[0].length;
    // Check explicit separator segment after label (up to 25 chars) before scanning for money
    const tail = text.slice(labelEnd, labelEnd + 40);
    const monthsMatch = tail.match(/^\s*[:\-=]?\s*(?:₹\s*)?(\d{1,2})\s*(?:months?|महीने|महीना)\s*(?:rent|किराया)?/i);
    const money = extractMoneyAt(text, skipSeparators(text, labelEnd), true);

    if (monthsMatch && (!money || text.indexOf(monthsMatch[0], labelEnd) < money.end - 25 && monthsMatch[0].length < 14)) {
      if (!deposit && !deposit_terms) {
        deposit_terms = cleanLabelValue(monthsMatch[0]);
      }
      depositSpans.push([dm.index, labelEnd + monthsMatch[0].length]);
    } else if (money) {
      if (!deposit) deposit = String(money.value);
      depositSpans.push([dm.index, money.end]);
    } else {
      depositSpans.push([dm.index, labelEnd]);
    }
  }

  // Also reverse pattern: "40k deposit" or "44000 deposit"
  const reverseDep = /(\d[\d,]*\d|\d)\s*(k|lakh|lac|cr)?\s+(?:refundable\s+)?deposit\b/gi;
  let rm: RegExpExecArray | null;
  while ((rm = reverseDep.exec(text)) !== null) {
    const plainDigits = rm[1].replace(/,/g, '');
    const val = rm[2]
      ? convertNumberWithSuffix(rm[1], rm[2])
      : (plainDigits.length >= 4 ? Number(plainDigits) : null);
    if (val && !deposit) deposit = String(val);
    if (!depositSpans.some(([s]) => s === rm!.index)) {
      depositSpans.push([rm.index, rm.index + rm[0].length]);
    }
  }

  // Maintenance extraction
  const maintRe = /\bmaint(?:enance)?\b/gi;
  let mm: RegExpExecArray | null;
  while ((mm = maintRe.exec(text)) !== null) {
    const pos = skipSeparators(text, mm.index + mm[0].length);
    const money = extractMoneyAt(text, pos, true);
    if (money) {
      if (!maintenance) maintenance = String(money.value);
      spansToMask.push([mm.index, money.end]);
    } else {
      const tail = text.slice(pos, pos + 25).toLowerCase();
      if (tail.startsWith('extra')) {
        otherDetailsExtra.push('Maintenance extra');
        spansToMask.push([mm.index, pos + 5]);
      } else if (tail.startsWith('included') || tail.startsWith('inclusive')) {
        otherDetailsExtra.push('Maintenance included');
        spansToMask.push([mm.index, pos + 9]);
      }
    }
  }

  const maskedBase = maskSpans(text, [...spansToMask, ...depositSpans]);
  void maskedAfterOther;

  // Explicit price labels (incl. rent amount since listing price for rent = monthly rent)
  const priceLabelRe =
    /\b(?:expected\s*price|asking\s*price|total\s*price|price|demand|value|budget|monthly\s+rent|rental|rent)\b|कीमत|दाम|किराया|किराये/gi;
  let pm: RegExpExecArray | null;
  while ((pm = priceLabelRe.exec(maskedBase)) !== null) {
    if (price) break;
    // Skip rent word if inside "rent agreement" or followed by "agreement"
    const afterWord = maskedBase.slice(pm.index + pm[0].length, pm.index + pm[0].length + 20).toLowerCase();
    if (/^\s*(?:agreement|income|yield)/.test(afterWord)) continue;
    const moneyPos = skipSeparators(maskedBase, pm.index + pm[0].length);
    // Guard against per-sqft rates right after label: "rate ... per sqft" handled separately
    const money = extractMoneyAt(maskedBase, moneyPos, true);
    if (money && !isPerSqftContext(maskedBase, money.end)) {
      price = String(money.value);
      spansToMask.push([pm.index, money.end]);
      break;
    }
  }

  // Also rent abbreviation like "22k/month" or "₹22000 pm" anywhere in text when listing is rent or explicit
  if (!price) {
    const monthlyRe = /(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lac)?\s*(?:\/\s*(?:month|mo)\b|per\s+month\b|\bpm\b)/gi;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = monthlyRe.exec(maskedBase)) !== null) {
      const val = convertNumberWithSuffix(mMatch[1], mMatch[2] || '') ??
        (mMatch[1].length >= 4 || mMatch[1].includes(',') ? Number(mMatch[1].replace(/,/g, '')) : null);
      if (val && val >= 1000 && !isPerSqftContext(maskedBase, (mMatch.index ?? 0) + mMatch[0].length)) {
        price = String(val);
        if (!listingType) {
          // explicit "/month" sets rent purpose (handled by detectPurpose too)
        }
        spansToMask.push([mMatch.index ?? 0, (mMatch.index ?? 0) + mMatch[0].length]);
        break;
      }
    }
  }

  // Reverse pattern: "28000 rent", "22k rent", "28000/- rent" (number stated before word rent)
  if (!price) {
    const revRent = /(\d[\d,]*\d|\d)\s*(k|lakh|lac)?\s*(?:\/-)?\s*(?:per\s*month\s+)?rent\b/gi;
    let rr: RegExpExecArray | null;
    while ((rr = revRent.exec(maskedBase)) !== null) {
      const plain = rr[1].replace(/,/g, '');
      const val = rr[2] ? convertNumberWithSuffix(rr[1], rr[2]) : plain.length >= 4 ? Number(plain) : null;
      const end = (rr.index ?? 0) + rr[0].length;
      if (val && !isPerSqftContext(maskedBase, end)) {
        price = String(val);
        spansToMask.push([rr.index ?? 0, end]);
        break;
      }
    }
  }

  // Fallback: standalone unambiguous money on remaining text (e.g., "85L", "₹85,00,000", "1.25 Cr", "Rs 25,000").
  if (!price) {
    const moneyCandidateRe = /(?:[₹]\s*(?:rs\.?\s*)?|(?:\bRs\.?\s*|\bINR\s*))?[0-9][0-9,]*(?:\.[0-9]+)?\s*(?:crores?|cr\.?|lakhs?|lacs?|लाख(?:ों)?|करोड़?|thousands?|[lL](?![a-zA-Z])|[kK](?![a-zA-Z])|हजार)/gi;
    const rupeePlainRe = /(?:₹\s*|\bRs\.?\s+|\bINR\s+)[0-9][0-9,]*/gi;
    const candidates: { start: number; end: number; value: number }[] = [];

    for (const re of [moneyCandidateRe, rupeePlainRe]) {
      let m: RegExpExecArray | null;
      while ((m = re.exec(maskedBase)) !== null) {
        const start = m.index;
        const parsed = extractMoneyAt(maskedBase, start);
        if (parsed && !isPerSqftContext(maskedBase, parsed.end)) {
          candidates.push({ start, end: parsed.end, value: parsed.value });
        } else if (parsed && isPerSqftContext(maskedBase, parsed.end)) {
          otherDetailsExtra.push(`Quoted rate: ₹${parsed.value.toLocaleString('en-IN')} per sq.ft.`);
          warnings.push('Only a per sq.ft. rate was mentioned — total price was left blank instead of multiplying.');
          spansToMask.push([start, parsed.end]);
        }
      }
    }
    candidates.sort((a, b) => a.start - b.start);
    if (candidates.length) {
      const chosen = candidates.find((c) => c.value >= 1000) ?? candidates[0];
      price = String(chosen.value);
      spansToMask.push([chosen.start, chosen.end]);
    }
  }

  // Extra per-sqft rate preservation if price also present or not yet recorded
  if (!otherDetailsExtra.some((d) => d.startsWith('Quoted rate:'))) {
    const psf = maskedBase.match(/(?:₹\s*|\bRs\.?\s*)?(\d[\d,]*)\s*(?:\/\s*(?:sq\.?\s*ft\.?|sqft)|per\s*sq\.?\s*(?:ft\.?))/i);
    if (psf) {
      otherDetailsExtra.push(`Quoted rate: ${psf[0].trim()}`);
      if (!price) {
        warnings.push('Message gives price rate per sq.ft. only — total price was not guessed.');
      }
    }
  }

  const priceOnRequest = price_on_request && !price;
  return {
    price,
    price_on_request: priceOnRequest,
    price_negotiable,
    deposit,
    deposit_terms,
    maintenance,
    otherDetailsExtra,
    warnings,
    spansToMask,
    allPriceSpans: [...spansToMask, ...depositSpans],
  };
}

function skipSeparators(text: string, fromIndex: number): number {
  let i = fromIndex;
  while (i < text.length && /[\s:\-=|–—]/.test(text[i])) {
    // Do not skip newlines to attach next listing's number on a new line — allow spaces only if next non-space is currency/suffix?
    // Safer: only cross ONE newline if next chars include currency (₹ or Rs) on immediately next line? Keep same-line strict:
    if (text[i] === '\n') break;
    i++;
  }
  return i;
}

function extractFloors(text: string): { floor_number: string; total_floors: string } {
  let floor_number = '';
  let total_floors = '';

  // Combined pattern: "3rd floor of 12", "5 floor in 10 storey", "7th floor out of 20 floors"
  const combo = text.match(/\b(\d{1,3})\s*(?:st|nd|rd|th)?\s*(?:floor|flr|fl)\b\s*(?:of|in|out\s*of)\s*(\d{1,3})\b/i);
  if (combo) {
    floor_number = String(Number(combo[1]));
    total_floors = String(Number(combo[2]));
  } else {
    // Hindi ordinal words before मंजिल
    const hindiFloor = text.match(/(पहली|पहला|पहले|दूसरी|दूसरा|तीसरी|तीसरा|चौथी|चौथा|पाँचवी|पांचवी|छठी|सातवीं|आठवीं)\s*मंजिल/);
    const hindiMap: Record<string, number> = {
      पहली: 1, पहला: 1, पहले: 1, दूसरी: 2, दूसरा: 2, तीसरी: 3, तीसरा: 3,
      चौथी: 4, चौथा: 4, पाँचवी: 5, पांचवी: 5, छठी: 6, सातवीं: 7, आठवीं: 8,
    };
    if (hindiFloor) {
      floor_number = String(hindiMap[hindiFloor[1]] ?? '');
    } else if (/\bground\s*floor\b|\bgrd\.?\s*floor\b|\bGF\b|ग्राउंड\s*फ्लोर/i.test(text)) {
      floor_number = '0';
    } else if (/\bFF\b/.test(text)) {
      floor_number = '1';
    } else if (/\bbasement\b|\bl\.?g\.?\s*(?:floor)?\b|बेसमेंट/i.test(text)) {
      floor_number = '-1';
    } else {
      const ord = text.match(new RegExp(`\\b(${Object.keys(ORDINAL_WORDS).join('|')})\\s*(?:floor|fl)\\b`, 'i'));
      if (ord) {
        floor_number = String(ORDINAL_WORDS[ord[1].toLowerCase()]);
      } else {
        const numFloor =
          text.match(/(?:^|[^\d])(\d{1,2})\s*(?:st|nd|rd|th)\s*(?:floor|flr)\b/i) ||
          text.match(/(?:floor\s*(?:no\.?|number)?\s*[:\-]?\s*)(\d{1,2})\b/i) ||
          text.match(/(?:^|[^\d])(\d{1,2})\s*(?:floor|fl)\b(?!\s+(?:of|in|out))/i);
        if (numFloor) floor_number = String(Number(numFloor[1]));
      }
    }

    const totMatch =
      text.match(/\btotal\s*floors?\s*[:\-]?\s*(\d{1,3})\b/i) ||
      text.match(/\b(\d{1,3})\s*(?:storeys?|storeys?|stories)\b/i) ||
      text.match(/\b(\d{1,3})\s*floors\b/i);
    if (totMatch) total_floors = String(Number(totMatch[1]));
  }

  return { floor_number, total_floors };
}

function extractParking(text: string): string {
  const noParking = text.match(/\bno\s+parking\b/i);
  if (noParking) return 'No parking';

  // Match phrases like "2 covered parking", "1 car parking", "2 parking spaces", avoiding "visitor parking".
  const re = /(\d{1,2}\s+(?:covered\s+|open\s+)?(?:car\s+|two[-\s]wheeler\s+)?parking(?:\s+(?:spaces?|slots?))?|covered\s+parking|open\s+parking|parking\s+(?:available|space)|car\s+parking)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if (before.includes('visitor ')) continue;
    const phrase = cleanLabelValue(m[1]).replace(/\bspaces\b/i, 'spaces');
    return phrase.length > 40 ? phrase.slice(0, 40) : phrase;
  }

  const hiPark = text.match(/(?:[\u0900-\u097F]+\s+)?पार्किंग(?:\s+उपलब्ध)?/);
  return hiPark ? hiPark[0] : '';
}

function extractFurnishing(text: string): string {
  if (/\bun[\s-]*furnished\b|\bun[\s-]*furnish\b|\bun[\s-]*furn\b|\bnon[\s-]*furnished\b|\bbina\s+furniture\b|बिना\s*फर्नीचर|अनफर्निश्ड/i.test(text)) {
    return 'unfurnished';
  }
  if (/\bsemi[\s-]*furnish\w*\b|\bsemi[\s-]*furn\b|सेमी\s*फर्निश/i.test(text)) {
    return 'semi_furnished';
  }
  if (/\bfully[\s-]*furnish\w*\b|\bfull[\s-]*furnish\w*\b|\bfully[\s-]*furn\b|फुल\s*फर्निश|पूर्ण\s*फर्निश/i.test(text)) {
    return 'fully_furnished';
  }
  // Bare "furnished" — only if not preceded by un/semi/non.
  const bareRe = /furnished/gi;
  let m: RegExpExecArray | null;
  while ((m = bareRe.exec(text)) !== null) {
    const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if (!/(?:un|non|semi)[\s-]*$/.test(before)) return 'fully_furnished';
  }
  return '';
}

function extractFacing(text: string): string {
  const pairs: [string, string][] = [
    ['North-East', 'North-East'],
    ['North-West', 'North-West'],
    ['South-East', 'South-East'],
    ['South-West', 'South-West'],
    ['East', 'East'],
    ['West', 'West'],
    ['North', 'North'],
    ['South', 'South'],
  ];
  for (const [value, word] of pairs) {
    const flex = word.replace('-', '[\\s-]*');
    const re1 = new RegExp(`\\b${flex}\\s*(?:facing|side|direction)\\b`, 'i');
    const re2 = new RegExp(`\\bfacing\\s*${flex}\\b`, 'i');
    if (re1.test(text) || re2.test(text)) return value;
  }
  if (/पूर्व\s*(?:फेसिंग|दिशा|मुख)|पूर्वमुखी/.test(text)) return 'East';
  if (/पश्चिम\s*(?:फेसिंग|दिशा|मुख)|पश्चिममुखी/.test(text)) return 'West';
  if (/उत्तर\s*(?:फेसिंग|दिशा|मुख)|उत्तरमुखी/.test(text)) return 'North';
  if (/दक्षिण\s*(?:फेसिंग|दिशा|मुख)|दक्षिणमुखी/.test(text)) return 'South';
  return '';
}

function extractPossession(text: string): string {
  if (/\bunder[\s-]*construction\b|\bconstruction\s+(?:mein|in)\b/i.test(text)) return 'under_construction';
  if (/\bready[\s-]+to[\s-]+move\b|\bready\s*possession\b|\btaiyar\b|तैयार\s*(?:फ्लैट|पजेशन|पोजेशन)/i.test(text)) return 'ready_to_move';
  if (/\bimmediate\s+possession\b|\bimmediate\b|\bvacant\s+possession\b|खाली\s+पजेशन|तुरंत\s+पजेशन/i.test(text)) return 'immediate';
  return '';
}

function extractPropertyAge(text: string): string {
  const m = text.match(/(?:\bage\b|\baged\b)\s*[:\-]?\s*(\d+(?:\s*[-–]\s*\d+)?\s*(?:years?|yrs?)\s*(?:old)?)/i) ||
    text.match(/\b(\d+(?:\s*[-–]\s*\d+)?\s*(?:years?|yrs?)\s*old)\b/i);
  if (m) return cleanLabelValue(m[1]);
  if (/\bbrand\s*new\b|\bnewly\s*(?:built|constructed)\b/i.test(text)) return 'Brand new';
  return '';
}

function extractTenantPreference(text: string): string {
  if (/\b(?:bachelors?|bachelor)\s+not\s+allowed\b|\bno\s+bachelors?\b/i.test(text)) return 'Bachelors not allowed';
  if (/\bbachelors?\s+only\b|\bonly\s+bachelors?\b/i.test(text)) return 'Bachelors only';
  if (/\bbachelors?\s+allowed\b/i.test(text)) return 'Bachelors allowed';
  if (/\bfamil(?:y|ies)\s+only\b|\bonly\s+famil(?:y|ies)\b|सिर्फ\s*फैमिली/i.test(text)) return 'Family only';
  if (/\bfamily\s+preferred\b/i.test(text)) return 'Family preferred';
  if (/\bcompany\s+lease\b/i.test(text)) return 'Company lease';
  if (/\bgirls\s+only\b/i.test(text)) return 'Girls only';
  if (/\bboys\s+only\b/i.test(text)) return 'Boys only';
  return '';
}

function extractBrokerage(text: string): string {
  if (/\bno\s+brokerage\b|\bwithout\s+brokerage\b|\bzero\s+brokerage\b|ब्रोकरेज\s*नहीं/i.test(text)) return 'No brokerage';
  const line = text.split('\n').find((l) => /brokerage/i.test(l));
  if (line) {
    const cleaned = truncateAtKeywords(line.replace(/^.*?\bbrokerage\b/i, (m0) => m0).trim(), ['contact', 'call']);
    if (cleaned.length <= 60 && !/\d{10}/.test(cleaned)) return cleaned;
  }
  return '';
}

const AMENITY_RULES: [string, RegExp][] = [
  ['Lift / Elevator', /\blifts?\b|\belevators?\b|लिफ्ट/i],
  ['Power Backup', /power\s*backup|\bdg\s*backup\b|पावर\s*बैकअप/i],
  ['Modular Kitchen', /modular\s*kitchen|मॉड्यूलर\s*किचन/i],
  ['Gym', /\bgym\b|जिम/i],
  ['Swimming Pool', /swimming\s*pool|\bswimming\b/i],
  ['Clubhouse', /club[\s-]*house/i],
  ['Garden / Park', /\bgarden\b|\bbagicha\b|बगीचा/i],
  ['Kids Play Area', /kids?\s*play|play\s*area|children'?s?\s*play/i],
  ['24x7 Security', /24\s*[*x×]?\s*7\s*security|\bsecurity\s*guard|\bgated\s*security|\bcctv\s*security|\bsecurity\s*available|\bsecurity\s+staff\b/i],
  ['CCTV', /\bcctv\b/i],
  ['Gated Community', /gated\s*(?:community|society|complex)/i],
  ['Gas Pipeline', /gas\s*(?:pipeline|connection|line|pipe)\b|\bpng\b|\bpiped\s*gas\b/i],
  ['Rainwater Harvesting', /rain\s*water\s*harvesting/i],
  ['Visitor Parking', /visitor\s*parking/i],
  ['Intercom', /\bintercom\b/i],
  ['Water Supply', /24\s*(?:hours?|hrs?)\s*water|water\s*supply|24\s*घंटे\s*पानी/i],
  ['Vaastu Compliant', /\bvaastu\b|\bvastu\b|वास्तु/i],
  ['Fire Safety', /fire\s*(?:safety|fighting|system)/i],
];

function extractAmenities(text: string): string[] {
  // Prevent "security deposit" from being mistaken for security amenity (already mostly avoided by phrases above).
  const safeText = text.replace(/security\s+deposit/gi, 'deposit');
  return AMENITY_RULES.filter(([, re]) => re.test(safeText)).map(([label]) => label);
}

function extractOtherDetails(text: string, extrasFromPricing: string[]): string {
  const found = [...extrasFromPricing];
  const curated: [string, RegExp][] = [
    ['Bank loan available', /bank\s*loan\s*(?:available)?|loan\s*available/i],
    ['Corner property', /\bcorner\s*(?:flat|plot|property|office|shop)\b/i],
    ['Two side open', /\b(?:2|two)\s*side\s*open\b/i],
    ['Three side open', /\b(?:3|three)\s*side\s*open\b/i],
    ['Road touch', /\broad\s*touch\b/i],
    ['Row House', /\brow\s*house\b/i],
    ['Ventilation', /\bgood\s*ventilation\b|\bventilation\b/i],
    ['Balcony', /\bbalcony\b/i],
  ];
  for (const [label, re] of curated) {
    // Do not duplicate balcony into other_details if explicit numeric balconies exist (handled in caller? keep simple: balcony label ok, or skip)
    if (label === 'Balcony' && /\b\d+\s*balcon(?:y|ies)\b/i.test(text)) continue;
    if (re.test(text)) found.push(label);
  }
  return Array.from(new Set(found)).join(', ');
}

function extractExtras(text: string): {
  bathrooms: string;
  balconies: string;
  facing: string;
  possession_status: string;
  property_age: string;
  tenant_preference: string;
  brokerage: string;
  amenities: string[];
  other_details: string;
} {
  const bath = text.match(/(?:^|[^\d])(\d(?:\.5)?)\s*(?:bath\s*rooms?|bathrooms?|baths?|wash\s*rooms?|washrooms?)\b/i);
  const balc = text.match(/(?:^|[^\d])(\d+)\s*balcon(?:y|ies)\b/i);
  const possession_status = extractPossession(text);

  // Other details built from all curated phrases + pricing-specific strings appended by caller later
  const baseOther = extractOtherDetails(text, []);

  return {
    bathrooms: bath ? String(bath[1]) : '',
    balconies: balc ? String(balc[1]) : '',
    facing: extractFacing(text),
    possession_status,
    property_age: extractPropertyAge(text),
    tenant_preference: extractTenantPreference(text),
    brokerage: extractBrokerage(text),
    amenities: extractAmenities(text),
    other_details: baseOther,
  };
}

function extractPrivateData(text: string, senders: string[]) {
  const priv = emptyPrivateFields();
  const internalNotes: string[] = [];

  if (senders.length) priv.broker_name = senders[0];

  // Labeled broker/agent name on normal message text
  const brokerLabel = text.match(/\b(?:broker|agent|broker\s*name|agent\s*name|contact\s*person)\s*[:\-]\s*([A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F .]{1,40})(?=$|[\n,])/i);
  if (brokerLabel && !/\d{7,}/.test(brokerLabel[1])) {
    priv.broker_name = cleanLabelValue(brokerLabel[1]);
  }

  // Phone numbers: 10-digit Indian mobile numbers starting 6-9, with optional +91 / 91 prefix.
  const phoneRegex = /(?:\+?91[\s\-]?)?([6-9]\d{9})(?!\d)/g;
  const phones: string[] = [];
  let pm: RegExpExecArray | null;
  while ((pm = phoneRegex.exec(text)) !== null) {
    // Guard against digits embedded in longer numeric string (like prices 9876543210 rupees rare, still count as phone)
    const before = text.slice(Math.max(0, pm.index - 2), pm.index);
    if (/^\d\d$/.test(before)) continue;
    const num = pm[1];
    if (!phones.includes(num)) phones.push(num);
  }

  if (phones.length > 0) {
    priv.broker_phone = phones[0];
    // Check if an owner-specific phone is explicitly labeled
    const ownerPhoneMatch = text.match(/owner\s*(?:phone|contact|no\.?|number)?\s*[:\-]?\s*(?:\+?91[\s\-]?)?([6-9]\d{9})/i);
    if (ownerPhoneMatch) priv.owner_phone = ownerPhoneMatch[1];
    if (phones.length > 1) {
      const extras = phones.slice(1).filter((n) => n !== priv.owner_phone);
      if (extras.length) internalNotes.push(`Additional contact number(s) in source message: ${extras.join(', ')}`);
    }
  }

  const ownerLabel = text.match(/(?:^|\n)\s*owner\s*(?:name)?\s*[:\-]\s*([^\n,]+)/i);
  if (ownerLabel && !/\d{7,}/.test(ownerLabel[1])) {
    priv.owner_name = cleanLabelValue(ownerLabel[1]);
  }

  // Exact unit/flat references are kept private (admins need them, public does not need door numbers).
  const unitMatches = [...text.matchAll(/\b(?:flat|shop|office|unit)\s*(?:no\.?|number)?\s*[:#\-]?\s*([A-Za-z0-9-]{1,10})\b/gi)];
  if (unitMatches.length) {
    const refs = unitMatches.map((m) => m[0].trim()).filter((v) => !/sqft|bhk/i.test(v));
    const unique = Array.from(new Set(refs));
    if (unique.length) internalNotes.push(`Unit reference from source: ${unique.join(', ')}`);
  }

  priv.internal_notes = internalNotes.join('\n');
  return priv;
}

const SINGLE_EXTRACTOR_FIELDS: (keyof PropertyFieldsData)[] = [
  'listing_type', 'category', 'property_type', 'bhk', 'bathrooms', 'balconies', 'price',
  'price_on_request', 'price_negotiable', 'deposit', 'deposit_terms', 'maintenance',
  'area_sqft', 'area_type', 'furnishing', 'floor_number', 'total_floors', 'parking',
  'facing', 'possession_status', 'property_age', 'locality', 'city', 'state', 'pincode',
  'address', 'landmark', 'other_details', 'amenities', 'tenant_preference', 'brokerage',
];

export function parseSinglePropertyBlock(
  sourceBlock: string,
  index: number,
  senderNames: string[] = [],
): ImportDraft | null {
  const { text: blockText, senders } = normalizeMessage(sourceBlock);
  if (!blockText.trim() || !hasAnyPropertySignal(blockText)) return null;
  const mergedSenders = Array.from(new Set([...senderNames, ...senders]));

  const privateData = extractPrivateData(blockText, mergedSenders);
  const purposeResult = detectPurpose(blockText);
  const bhk = extractBhk(blockText);
  const { property_type, category } = extractPropertyAndCategory(blockText, bhk);

  const spans: [number, number][] = [];
  const location = extractLocation(blockText, spans);
  const area = extractArea(blockText, spans);
  const pricing = extractPricing(blockText, purposeResult.value, blockText);

  const furn = extractFurnishing(blockText);
  const floors = extractFloors(blockText);
  const parking = extractParking(blockText);
  const extras = extractExtras(blockText);

  // Append maintenance terms extracted during pricing to other details cleanly
  const mergedOtherDetails = Array.from(
    new Set(
      [...extras.other_details.split(', '), ...pricing.otherDetailsExtra]
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ).join(', ');

  const data: PropertyFieldsData = {
    ...emptyPropertyFields({ published: false }),
    listing_type: purposeResult.value,
    category,
    property_type,
    bhk,
    bathrooms: extras.bathrooms,
    balconies: extras.balconies,
    price: pricing.price,
    price_on_request: pricing.price_on_request,
    price_negotiable: pricing.price_negotiable,
    deposit: pricing.deposit,
    deposit_terms: pricing.deposit_terms,
    maintenance: pricing.maintenance,
    area_sqft: area.area_sqft,
    area_type: area.area_type,
    furnishing: furn,
    floor_number: floors.floor_number,
    total_floors: floors.total_floors,
    parking,
    facing: extras.facing,
    possession_status: extras.possession_status,
    property_age: extras.property_age,
    locality: location.locality,
    city: location.city,
    state: location.state,
    pincode: location.pincode,
    address: location.address,
    landmark: location.landmark,
    other_details: mergedOtherDetails || extras.other_details,
    amenities: extras.amenities,
    tenant_preference: extras.tenant_preference,
    brokerage: extras.brokerage,
    // Operational status defaults to available (visible in form & editable), unpublished by default for safe review.
    status: 'available',
    is_published: false,
  };

  data.title = composeDraftTitle(data);

  const extractedFields = SINGLE_EXTRACTOR_FIELDS.filter((key) => {
    const val = data[key];
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'boolean') return val === true;
    return val !== '' && val !== null && val !== undefined;
  });

  const warnings = [...purposeResult.warnings, ...pricing.warnings];

  return {
    localId: `draft-${index}`,
    sourceText: sourceBlock.trim(),
    extractedFields,
    warnings,
    data,
    privateData: {
      ...privateData,
      // Keep the exact source message snippet privately for traceability
      internal_notes: privateData.internal_notes,
    },
  };
}

export function parseWhatsAppMessage(raw: string): ImportDraft[] {
  if (!raw || !raw.trim()) return [];
  const normalized = normalizeMessage(raw);
  const blocks = splitPropertyBlocks(normalized.text);
  const drafts: ImportDraft[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const draft = parseSinglePropertyBlock(blocks[i], drafts.length, normalized.senders);
    if (draft) drafts.push(draft);
  }
  return drafts;
}

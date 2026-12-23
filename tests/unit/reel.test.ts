import { describe, expect, it } from 'vitest';
import { safeReelUrl } from '../../src/lib/reel';
import { emptyPropertyFields, fieldsToPropertyRow } from '../../src/lib/property-form-data';
import { propertyFormSchema } from '../../src/lib/validation';

describe('property reel links', () => {
  it('allows HTTPS links and rejects unsafe or malformed links', () => {
    expect(safeReelUrl('https://www.instagram.com/reel/abc/')).toBe('https://www.instagram.com/reel/abc/');
    expect(safeReelUrl('javascript:alert(1)')).toBeNull();
    expect(safeReelUrl('http://example.com/reel')).toBeNull();
    expect(safeReelUrl('https://user:pass@example.com')).toBeNull();
    expect(safeReelUrl('')).toBeNull();
  });
  it('persists an optional reel and rejects an unsafe one in the form', () => {
    const fields = { ...emptyPropertyFields(), title: 'Test home', reel_url: 'https://example.com/reel' };
    expect(propertyFormSchema.safeParse(fields).success).toBe(true);
    expect(fieldsToPropertyRow(fields).reel_url).toBe('https://example.com/reel');
    expect(propertyFormSchema.safeParse({ ...fields, reel_url: 'javascript:alert(1)' }).success).toBe(false);
    expect(fieldsToPropertyRow({ ...fields, reel_url: '' }).reel_url).toBeNull();
  });
});

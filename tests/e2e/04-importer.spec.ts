import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  fillStable,
  getCiAdminClient,
  gotoInteractive,
  loginAsCiAdmin,
  randomToken,
} from './helpers';

test.describe.serial('WhatsApp Importer — English, हिन्दी & Hinglish, preview/edit, never-invented fields, private contacts', () => {
  let admin: SupabaseClient;
  let context: BrowserContext;
  let page: Page;
  let pubContext: BrowserContext;
  let pubPage: Page;

  const importedCodes = new Set<string>();
  const runToken = randomToken('ImpRun');
  const title0 = `[CI] ${runToken} English Sale Baner Flat`;
  const title1 = `[CI] ${runToken} हिन्दी Kiraya Flat`;
  const title2Excluded = `[CI] ${runToken} Excluded Hinglish NotImported`;
  const enLocality = randomToken('ImpBaner');

  test.beforeAll(async ({ browser }: { browser: Browser }) => {
    admin = await getCiAdminClient();
    context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    page = await context.newPage();
    await loginAsCiAdmin(page);

    pubContext = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    pubPage = await pubContext.newPage();
  });

  test.afterAll(async () => {
    if (admin) {
      if (importedCodes.size) {
        const codes = Array.from(importedCodes);
        await admin.from('properties').delete().in('property_code', codes);
      }
      // Extra safety: delete any properties we imported carrying our run token
      await admin.from('properties').delete().ilike('title', `%${runToken}%`);
      await admin.from('properties').delete().in('title', [title0, title1, title2Excluded]);
      const { data: u } = await admin.auth.getUser();
      if (u?.user?.id) {
        await admin.from('import_batches').delete().eq('created_by', u.user.id);
      }
    }
    await admin.from('import_batches').delete().ilike('raw_text', '%Andheri East, 1500 sqft%');
    await admin.from('import_batches').delete().ilike('raw_text', '%Baner, Pune, price 1.45 Cr%');
    await pubContext?.close();
    await context?.close();
  });

  test('Preset: Hinglish mixed batch (3 properties) auto-parses on sample click, phone private, unpublished default', async () => {
    await gotoInteractive(page, '/admin/import');
    await expect(page.getByText('Imported listings are drafts by default.')).toBeVisible();
    await page.getByTestId('sample-hinglish-mixed').click();

    await expect(page.getByTestId('draft-card-0')).toBeVisible();
    await expect(page.getByTestId('draft-card-1')).toBeVisible();
    await expect(page.getByTestId('draft-card-2')).toBeVisible();
    await expect(page.getByTestId('draft-card-3')).toHaveCount(0);
    await expect(page.getByTestId('parse-note')).toContainText('Detected 3 properties');

    await expect(page.locator('#draft-0-listing_type')).toHaveValue('rent');
    await expect(page.locator('#draft-0-bhk')).toHaveValue('2');
    await expect(page.locator('#draft-0-price')).toHaveValue('22000');
    await expect(page.locator('#draft-0-deposit')).toHaveValue('44000');
    await expect(page.locator('#draft-0-locality')).toHaveValue('Mira Road East');
    await expect(page.locator('#draft-0-broker_phone')).toHaveValue('9876543210');
    await expect(page.locator('#draft-0-title')).not.toHaveValue(/9876543210/);

    await expect(page.locator('#draft-1-listing_type')).toHaveValue('sale');
    await expect(page.locator('#draft-1-price')).toHaveValue('24000000'); // 2.4 Cr
    await expect(page.locator('#draft-1-broker_phone')).toHaveValue('9820112233');

    await expect(page.locator('#draft-2-listing_type')).toHaveValue('lease');
    await expect(page.locator('#draft-2-property_type')).toHaveValue('warehouse');
    await expect(page.locator('#draft-2-price')).toHaveValue('350000');

    // All unpublished by default
    for (let i = 0; i < 3; i++) {
      await expect(page.getByTestId(`draft-card-${i}`).locator('input[name="is_published"]')).not.toBeChecked();
      await expect(page.getByTestId(`draft-extracted-${i}`)).toBeVisible();
    }
  });

  test('Preset: English commercial batch (2 properties) parses rent 35000 (not 450 sq.ft) and sale ₹1.85 Cr', async () => {
    await gotoInteractive(page, '/admin/import');
    await page.getByTestId('sample-english-multi').click();

    await expect(page.getByTestId('draft-card-1')).toBeVisible();
    await expect(page.getByTestId('draft-card-2')).toHaveCount(0);
    await expect(page.locator('#draft-0-listing_type')).toHaveValue('rent');
    await expect(page.locator('#draft-0-property_type')).toHaveValue('shop');
    await expect(page.locator('#draft-0-price')).toHaveValue('35000');
    await expect(page.locator('#draft-0-area_sqft')).toHaveValue('450');
    await expect(page.locator('#draft-0-deposit')).toHaveValue('70000');

    await expect(page.locator('#draft-1-listing_type')).toHaveValue('sale');
    await expect(page.locator('#draft-1-property_type')).toHaveValue('office');
    await expect(page.locator('#draft-1-price')).toHaveValue('18500000');
    await expect(page.locator('#draft-1-area_sqft')).toHaveValue('1200');
    await expect(page.getByTestId('draft-missing-0')).toBeVisible();
  });

  test('Preset: Devanagari हिन्दी batch (2 properties) extracts Hindi numerals, लोकेशन and private phone', async () => {
    await gotoInteractive(page, '/admin/import');
    await page.getByTestId('sample-hindi-devanagari').click();

    await expect(page.getByTestId('draft-card-1')).toBeVisible();
    await expect(page.locator('#draft-0-bhk')).toHaveValue('2');
    await expect(page.locator('#draft-0-listing_type')).toHaveValue('rent');
    await expect(page.locator('#draft-0-locality')).toHaveValue('मीरा रोड पूर्व');
    await expect(page.locator('#draft-0-price')).toHaveValue('22000');
    await expect(page.locator('#draft-0-deposit')).toHaveValue('44000');
    await expect(page.locator('#draft-0-area_sqft')).toHaveValue('950');
    await expect(page.locator('#draft-0-furnishing')).toHaveValue('semi_furnished');

    await expect(page.locator('#draft-1-bhk')).toHaveValue('3');
    await expect(page.locator('#draft-1-listing_type')).toHaveValue('sale');
    await expect(page.locator('#draft-1-locality')).toHaveValue('भायंदर पश्चिम');
    await expect(page.locator('#draft-1-price')).toHaveValue('8500000');
    await expect(page.locator('#draft-1-broker_phone')).toHaveValue('9876543210');
  });

  test('Preset: minimal incomplete listing never invents listing_type, BHK, furnishing, numeric price or deposit; missing & extracted shown', async () => {
    await gotoInteractive(page, '/admin/import');
    await page.getByTestId('sample-minimal-partial').click();

    await expect(page.getByTestId('draft-card-0')).toBeVisible();
    await expect(page.getByTestId('draft-card-1')).toHaveCount(0);

    await expect(page.locator('#draft-0-listing_type')).toHaveValue('');
    await expect(page.locator('#draft-0-bhk')).toHaveValue('');
    await expect(page.locator('#draft-0-furnishing')).toHaveValue('');
    await expect(page.locator('#draft-0-price')).toHaveValue('');
    await expect(page.locator('#draft-0-deposit')).toHaveValue('');
    await expect(page.locator('#draft-0-area_sqft')).toHaveValue('400');
    await expect(page.getByTestId('draft-card-0').locator('input[name="price_on_request"]')).toBeChecked();

    await expect(page.getByTestId('draft-extracted-0')).toBeVisible();
    await expect(page.getByTestId('draft-extracted-0')).not.toContainText('None yet');
    await expect(page.getByTestId('draft-missing-0')).toBeVisible();
    expect(((await page.getByTestId('draft-missing-0').textContent()) || '').trim().length).toBeGreaterThan(5);
  });

  test('Per-sqft rate only (120/sqft) is never multiplied into total price, shown in warnings', async () => {
    await gotoInteractive(page, '/admin/import');
    await fillStable(page.getByTestId('whatsapp-input'), 'Office space for Lease in Andheri East, 1500 sqft, rate 120 per sqft, deposit 10 lakh');
    await page.getByTestId('parse-whatsapp-btn').click();

    await expect(page.getByTestId('draft-card-0')).toBeVisible();
    await expect(page.locator('#draft-0-price')).toHaveValue('');
    await expect(page.locator('#draft-0-area_sqft')).toHaveValue('1500');
    await expect(page.locator('#draft-0-deposit')).toHaveValue('1000000');
    await expect(page.getByTestId('draft-warnings-0')).toBeVisible();
    await expect(page.getByTestId('draft-warnings-0')).toContainText('per sq.ft');

    // Clear button resets preview cleanly
    await page.getByTestId('importer-clear').click();
    await expect(page.getByTestId('whatsapp-input')).toHaveValue('');
    await expect(page.getByTestId('draft-card-0')).toHaveCount(0);
  });

  test('Composite English + हिन्दी (Devanagari) + Hinglish pasted message previews 3 accurate drafts', async () => {
    const composite = [
      '3 BHK Apartment for Sale in Baner, Pune, price 1.45 Cr, 1250 sq.ft carpet, fully furnished, 6th floor of 12, parking 2, east facing, call 9871122334',
      '2 बीएचके फ्लैट किराया के लिए, लोकेशन: मीरा रोड पूर्व, कीमत ₹२२,०००, डिपॉजिट ₹४४,०००, क्षेत्रफल ९५० वर्ग फीट, सेमी फर्निश्ड, दूसरी मंजिल',
      '2 BHK flat bikri ke liye in Wakad Pune, demand 68 lakh, 980 sqft carpet, semi furnished, 3rd floor, call 9887700123',
    ].join('\n\n---------------------------------\n\n');

    await gotoInteractive(page, '/admin/import');
    await fillStable(page.getByTestId('whatsapp-input'), composite);
    await page.getByTestId('parse-whatsapp-btn').click();

    await expect(page.getByTestId('parse-note')).toContainText('Detected 3 properties');
    for (let i = 0; i < 3; i++) {
      await expect(page.getByTestId(`draft-card-${i}`)).toBeVisible();
    }
    await expect(page.locator('#draft-0-bhk')).toHaveValue('3');
    await expect(page.locator('#draft-0-price')).toHaveValue('14500000');
    await expect(page.locator('#draft-0-area_sqft')).toHaveValue('1250');
    await expect(page.locator('#draft-0-city')).toHaveValue('Pune');
    await expect(page.locator('#draft-0-broker_phone')).toHaveValue('9871122334');

    await expect(page.locator('#draft-1-bhk')).toHaveValue('2');
    await expect(page.locator('#draft-1-listing_type')).toHaveValue('rent');
    await expect(page.locator('#draft-1-price')).toHaveValue('22000');
    await expect(page.locator('#draft-1-deposit')).toHaveValue('44000');
    await expect(page.locator('#draft-1-locality')).toHaveValue('मीरा रोड पूर्व');
    await expect(page.locator('#draft-1-area_sqft')).toHaveValue('950');
    await expect(page.locator('#draft-1-floor_number')).toHaveValue('2');

    await expect(page.locator('#draft-2-listing_type')).toHaveValue('sale'); // bikri ke liye
    await expect(page.locator('#draft-2-price')).toHaveValue('6800000'); // 68 lakh
    await expect(page.locator('#draft-2-broker_phone')).toHaveValue('9887700123');
  });

  test('User edits drafts in preview, selects only 2 of 3 (one published, one unpublished), imports — excluded draft not created, private phone stays private', async () => {
    // Continue from previous test's open page state — but be resilient and re-parse if cards missing
    if ((await page.getByTestId('draft-card-2').count()) === 0) {
      await gotoInteractive(page, '/admin/import');
      const composite = [
        '3 BHK Apartment for Sale in Baner, Pune, price 1.45 Cr, 1250 sq.ft carpet, fully furnished, 6th floor of 12, parking 2, east facing, call 9871122334',
        '2 बीएचके फ्लैट किराया के लिए, लोकेशन: मीरा रोड पूर्व, कीमत ₹२२,०००, डिपॉजिट ₹४४,०००, क्षेत्रफल ९५० वर्ग फीट, सेमी फर्निश्ड, दूसरी मंजिल',
        '2 BHK flat bikri ke liye in Wakad Pune, demand 68 lakh, 980 sqft carpet, semi furnished, 3rd floor, call 9887700123',
      ].join('\n\n---------------------------------\n\n');
      await fillStable(page.getByTestId('whatsapp-input'), composite);
      await page.getByTestId('parse-whatsapp-btn').click();
      await expect(page.getByTestId('draft-card-2')).toBeVisible();
    }

    // Edit titles & locality of draft 0 (published sale)
    await fillStable(page.locator('#draft-0-title'), title0);
    await fillStable(page.locator('#draft-0-locality'), enLocality);
    await expect(page.getByTestId('draft-card-0').locator('input[name="is_published"]')).not.toBeChecked();
    await page.getByTestId('draft-card-0').locator('input[name="is_published"]').check();
    await expect(page.getByTestId('draft-card-0').locator('input[name="is_published"]')).toBeChecked();

    // Edit title of draft 1 (stays unpublished draft)
    await fillStable(page.locator('#draft-1-title'), title1);
    await expect(page.getByTestId('draft-card-1').locator('input[name="is_published"]')).not.toBeChecked();

    // Mark excluded draft 2 title and UNCHECK selection for draft 2
    await fillStable(page.locator('#draft-2-title'), title2Excluded);
    await page.getByTestId('draft-select-2').uncheck();

    await expect(page.getByTestId('drafts-preview-section')).toContainText('2 of 3 selected');
    await expect(page.getByTestId('import-selected-btn')).toContainText('Import 2 Selected');
    await page.getByTestId('import-selected-btn').click();

    await expect(page.getByTestId('import-result')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByTestId('import-result')).toContainText('Imported 2 properties successfully!');

    const links = page.getByTestId('import-result').locator('a[data-testid^="imported-link-"]');
    await expect(links).toHaveCount(2);
    for (const l of await links.all()) {
      const dt = (await l.getAttribute('data-testid')) || '';
      const code = dt.replace('imported-link-', '');
      if (code) importedCodes.add(code);
    }

    // Verify DB truth via admin client
    const { data: db0 } = await admin
      .from('properties')
      .select('id, property_code, slug, bhk, price, listing_type, is_published')
      .eq('title', title0)
      .single();
    expect(db0).toBeTruthy();
    expect(db0!.is_published).toBe(true);
    expect(Number(db0!.bhk)).toBe(3);
    expect(Number(db0!.price)).toBe(14500000);

    const { data: priv0 } = await admin
      .from('property_private_details')
      .select('broker_phone')
      .eq('property_id', db0!.id)
      .single();
    expect(priv0?.broker_phone).toContain('9871122334');

    const { data: db1 } = await admin
      .from('properties')
      .select('id, property_code, slug, bhk, price, deposit, listing_type, is_published, locality')
      .eq('title', title1)
      .single();
    expect(db1).toBeTruthy();
    expect(db1!.is_published).toBe(false);
    expect(db1!.listing_type).toBe('rent');
    expect(Number(db1!.price)).toBe(22000);
    expect(Number(db1!.deposit)).toBe(44000);
    expect(db1!.locality).toBe('मीरा रोड पूर्व');

    const { data: excl } = await admin.from('properties').select('id').eq('title', title2Excluded);
    expect(excl?.length || 0).toBe(0);

    // Public visitor sees published draft 0 (title & facts, NOT broker phone), and 404 for unpublished draft 1
    const r0 = await pubPage.goto(`/properties/${db0!.slug}`, { waitUntil: 'domcontentloaded' });
    expect(r0?.status()).toBe(200);
    await expect(pubPage.getByTestId('detail-title')).toHaveText(title0);
    expect((await pubPage.content())).not.toContain('9871122334');
    const wa0 = await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href');
    expect(decodeURIComponent(wa0 || '')).not.toContain('9871122334');

    const r1 = await pubPage.goto(`/properties/${db1!.slug}`, { waitUntil: 'domcontentloaded' });
    expect(r1?.status()).toBe(404);

    // Admin edit page via imported-link shows the stored private broker phone
    await gotoInteractive(page, `/admin/import`);
    await gotoInteractive(page, `/admin/properties/${db0!.id}/edit`);
    await expect(page.locator('#editor-broker_phone')).toHaveValue(/9871122334/);
  });

  test('Importing minimal incomplete preset into DB preserves null/blank fields (never invented) and unpublished', async () => {
    await gotoInteractive(page, '/admin/import');
    await page.getByTestId('sample-minimal-partial').click();
    await expect(page.getByTestId('draft-card-0')).toBeVisible();

    const minTitle = `[CI] ${runToken} Minimal Only Shop`;
    await fillStable(page.locator('#draft-0-title'), minTitle);
    // Only draft is selected by default; keep unpublished & import
    await expect(page.getByTestId('draft-card-0').locator('input[name="is_published"]')).not.toBeChecked();
    await page.getByTestId('import-selected-btn').click();
    await expect(page.getByTestId('import-result')).toContainText('Imported 1 property successfully!', { timeout: 45_000 });

    const link = page.getByTestId('import-result').locator('a[data-testid^="imported-link-"]').first();
    const dt = (await link.getAttribute('data-testid')) || '';
    const code = dt.replace('imported-link-', '');
    importedCodes.add(code);

    const { data: m } = await admin
      .from('properties')
      .select('id, slug, listing_type, bhk, furnishing, price, deposit, area_sqft, is_published, property_type')
      .eq('title', minTitle)
      .single();
    expect(m).toBeTruthy();
    expect(m!.listing_type).toBeNull();
    expect(m!.bhk).toBeNull();
    expect(m!.furnishing).toBeNull();
    expect(m!.price).toBeNull();
    expect(m!.deposit).toBeNull();
    expect(Number(m!.area_sqft)).toBe(400);
    expect(m!.is_published).toBe(false);
    expect(m!.property_type).toBe('shop');

    // Admin edit page shows blanks (empty string), not invented values
    await gotoInteractive(page, `/admin/properties/${m!.id}/edit`);
    await expect(page.locator('#editor-listing_type')).toHaveValue('');
    await expect(page.locator('#editor-bhk')).toHaveValue('');
    await expect(page.locator('#editor-price')).toHaveValue('');
    await expect(page.locator('#editor-price')).not.toHaveValue('400');
  });
});

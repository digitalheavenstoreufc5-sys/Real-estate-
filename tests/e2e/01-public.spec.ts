import { expect, test } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  cleanupRowsByIds,
  expectImageLoads,
  fillStable,
  getCiAdminClient,
  gotoInteractive,
  loginAsCiAdmin,
  randomToken,
  seedProperty,
  solidPng,
} from './helpers';

interface SeedRow {
  id: string;
  property_code: string;
  slug: string;
  title: string;
  price: number;
  area_sqft: number;
  listing_type: string;
  category: string;
  property_type: string;
  bhk?: number | null;
  furnishing: string;
}

test.describe.serial('Public catalogue, filters, detail, WhatsApp & RLS visibility', () => {
  let admin: SupabaseClient;
  const locality = randomToken('CiLoc');
  const minimalLocality = randomToken('MinLoc');
  const createdIds: string[] = [];
  const storagePaths: string[] = [];
  let rows: SeedRow[] = [];
  let hidden: { code: string; slug: string; title: string; status: string }[] = [];
  let minimalSlug = '';
  let minimalCode = '';

  test.beforeAll(async () => {
    admin = await getCiAdminClient();

    const priceList = [2500000, 1800000, 4200000, 950000, 3100000, 7600000, 540000, 8900000, 6200000, 1250000, 45000, 72000, 28000, 16500, 98000];
    const fixture: Record<string, unknown>[] = [];
    for (let i = 1; i <= 15; i++) {
      const isSale = i <= 10;
      const bhk = isSale ? (i % 2 === 1 ? 2 : 3) : null;
      fixture.push({
        title: `[CI] ${locality} Prop${i}`,
        listing_type: isSale ? 'sale' : 'rent',
        category: isSale ? 'residential' : 'commercial',
        property_type: isSale ? 'apartment' : i <= 13 ? 'shop' : 'office',
        bhk,
        price: priceList[i - 1],
        price_on_request: false,
        area_sqft: 800 + i * 37,
        area_type: 'carpet',
        furnishing: i % 3 === 1 ? 'unfurnished' : i % 3 === 2 ? 'semi_furnished' : 'fully_furnished',
        floor_number: i,
        total_floors: 20,
        bathrooms: i === 1 ? 2 : 1,
        parking: i === 1 ? '2 Covered' : null,
        facing: i === 1 ? 'East' : null,
        locality,
        city: 'Mumbai',
        state: 'Maharashtra',
        status: 'available',
        is_published: true,
        description: i === 1 ? 'Beautiful sunlit home with verified private owner coordinates.' : null,
      });
    }

    const { data: inserted, error } = await admin
      .from('properties')
      .insert(fixture)
      .select('id, property_code, slug, title, price, area_sqft, listing_type, category, property_type, bhk, furnishing');
    if (error || !inserted || inserted.length !== 15) throw new Error(`Fixture insert failed: ${error?.message}`);

    rows = (inserted as unknown as (SeedRow & { property_type: string })[]).map((r) => ({
      ...r,
      price: Number(r.price),
      area_sqft: Number(r.area_sqft),
    })) as SeedRow[];
    createdIds.push(...rows.map((r) => r.id));

    // Upload 2 real PNG images to property-images storage for the first row
    const firstId = rows[0].id;
    const p1 = `${firstId}/public-seed-1.png`;
    const p2 = `${firstId}/public-seed-2.png`;
    const up1 = await admin.storage.from('property-images').upload(p1, solidPng(640, 400, [210, 60, 45]), { contentType: 'image/png' });
    const up2 = await admin.storage.from('property-images').upload(p2, solidPng(640, 400, [35, 110, 200]), { contentType: 'image/png' });
    if (up1.error || up2.error) throw new Error(`Seed storage upload failed: ${up1.error?.message || up2.error?.message}`);
    storagePaths.push(p1, p2);
    const url1 = admin.storage.from('property-images').getPublicUrl(p1).data.publicUrl;
    const url2 = admin.storage.from('property-images').getPublicUrl(p2).data.publicUrl;
    const { error: imgErr } = await admin.from('property_images').insert([
      { property_id: firstId, storage_path: p1, url: url1, sort_order: 0, alt_text: 'Front facade CI' },
      { property_id: firstId, storage_path: p2, url: url2, sort_order: 1, alt_text: 'Interior CI' },
    ]);
    if (imgErr) throw new Error(`Seed images metadata failed: ${imgErr.message}`);

    // Private broker/owner details for row 0 — must NEVER leak publicly
    const { error: privErr } = await admin.from('property_private_details').insert({
      property_id: firstId,
      broker_name: 'SecretBrokerXYZ',
      broker_phone: '9000099999',
      owner_name: 'HiddenOwnerName',
      owner_phone: '9000088888',
      internal_notes: 'ConfidentialInternalNote',
      source_message: 'TOPSECRETWHATSAPPXYZ 9000099999',
    });
    if (privErr) throw new Error(`Seed private details failed: ${privErr.message}`);

    // Hidden / non-available rows sharing the SAME locality
    const hiddenSpecs = [
      { status: 'sold', is_published: true, listing_type: 'sale' },
      { status: 'rented', is_published: true, listing_type: 'rent' },
      { status: 'reserved', is_published: true, listing_type: 'sale' },
      { status: 'unavailable', is_published: true, listing_type: 'sale' },
      { status: 'available', is_published: false, listing_type: 'sale' },
    ];
    const hiddenRows: { code: string; slug: string; title: string; status: string }[] = [];
    for (let i = 0; i < hiddenSpecs.length; i++) {
      const s = hiddenSpecs[i];
      const r = await seedProperty(admin, {
        title: `[CI] ${locality} Hidden${s.status}${s.is_published ? '' : 'Draft'}`,
        locality,
        city: 'Mumbai',
        status: s.status,
        is_published: s.is_published,
        listing_type: s.listing_type,
        property_type: 'apartment',
        category: 'residential',
        price: 7770000 + i,
      });
      createdIds.push(r.id);
      hiddenRows.push({ code: r.property_code, slug: r.slug, title: `[CI] ${locality} Hidden${s.status}${s.is_published ? '' : 'Draft'}`, status: s.status });
    }
    hidden = hiddenRows;

    // Minimal published+available listing with mostly null fields (separate locality so counts stay exact)
    const min = await seedProperty(admin, {
      title: `[CI] ${minimalLocality} Bare Plot Only`,
      listing_type: 'sale',
      property_type: 'plot',
      category: 'residential',
      area_sqft: 2000,
      area_type: 'plot',
      price: null,
      price_on_request: true,
      bhk: null,
      furnishing: null,
      floor_number: null,
      total_floors: null,
      deposit: null,
      locality: minimalLocality,
      city: 'Nashik',
      status: 'available',
      is_published: true,
    });
    createdIds.push(min.id);
    minimalSlug = min.slug;
    minimalCode = min.property_code;
    await admin.from('property_private_details').insert({
      property_id: min.id,
      broker_phone: '9111100000',
      source_message: 'Only plot, call 9111100000',
    });
  });

  test.afterAll(async () => {
    if (admin) {
      await cleanupRowsByIds(admin, createdIds);
      if (storagePaths.length) await admin.storage.from('property-images').remove(storagePaths);
    }
  });

  const catalogueCards = (page: import('@playwright/test').Page) =>
    page.getByTestId('property-results').locator('article[data-property-code]');

  async function cardCodes(page: import('@playwright/test').Page) {
    return page.getByTestId('property-results').locator('article[data-property-code]').evaluateAll((els) =>
      els.map((e) => e.getAttribute('data-property-code') || ''),
    );
  }

  test('Homepage renders hero, navigation and available-only catalogue sections', async ({ page }) => {
    const res = await page.goto('/', { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId('hero-title')).toBeVisible();
    await expect(page.getByTestId('hero-title')).not.toBeEmpty();
    await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('catalogue-title')).toBeVisible();
  });

  test('Public catalogue pagination (12 per page) shows ONLY our 15 available+published rows and none of sold/rented/reserved/unavailable/unpublished', async ({ page }) => {
    await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('property-results')).toHaveAttribute('data-view', 'grid');
    await expect(catalogueCards(page)).toHaveCount(12);
    const page1Codes = await cardCodes(page);

    await page.getByRole('link', { name: /Next/ }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(catalogueCards(page)).toHaveCount(3);
    const page2Codes = await cardCodes(page);

    const allCodes = [...page1Codes, ...page2Codes];
    expect(new Set(allCodes).size).toBe(15);
    expect(new Set(allCodes)).toEqual(new Set(rows.map((r) => r.property_code)));

    for (const h of hidden) {
      expect(allCodes).not.toContain(h.code);
    }
    const bodyHtml = await page.content();
    for (const h of hidden) expect(bodyHtml).not.toContain(h.title);
  });

  test('Non-available and unpublished slugs & codes return HTTP 404 on public detail URLs', async ({ page }) => {
    for (const h of hidden) {
      const r1 = await page.goto(`/properties/${h.slug}`, { waitUntil: 'domcontentloaded' });
      expect(r1?.status()).toBe(404);
      await expect(page.getByTestId('property-detail')).toHaveCount(0);
      await expect(page.locator('body')).toContainText('not available');

      const r2 = await page.goto(`/properties/${h.code}`, { waitUntil: 'domcontentloaded' });
      expect(r2?.status()).toBe(404);
    }
    const r404 = await page.goto('/properties/does-not-exist-ci-xyz-98765', { waitUntil: 'domcontentloaded' });
    expect(r404?.status()).toBe(404);
  });

  test('URL spoofing with status=sold and is_published=false cannot override public visibility', async ({ page }) => {
    await page.goto(`/properties?locality=${locality}&status=sold&is_published=false&listing_type=rent`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(5);
    const codes = await cardCodes(page);
    const expectedRentVisible = rows.filter((r) => r.listing_type === 'rent').map((r) => r.property_code);
    expect(new Set(codes)).toEqual(new Set(expectedRentVisible));
  });

  test('Filters: purpose, category, property_type, BHK, furnishing, price range, area range', async ({ page }) => {
    // Sale = 10
    await page.goto(`/properties?locality=${locality}&listing_type=sale`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(10);
    expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.listing_type === 'sale').map((r) => r.property_code)));

    // Commercial category = 5
    await page.goto(`/properties?locality=${locality}&category=commercial`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(5);

    // Office property type = 2
    await page.goto(`/properties?locality=${locality}&property_type=office`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(2);
    expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.property_type === 'office').map((r) => r.property_code)));

    // BHK = 3 → 5 (apartments with bhk 3)
    await page.goto(`/properties?locality=${locality}&bhk=3`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(5);
    expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.bhk === 3).map((r) => r.property_code)));

    // Furnishing = fully_furnished
    await page.goto(`/properties?locality=${locality}&furnishing=fully_furnished`, { waitUntil: 'domcontentloaded' });
    const furnCount = rows.filter((r) => r.furnishing === 'fully_furnished').length;
    await expect(catalogueCards(page)).toHaveCount(furnCount);
    expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.furnishing === 'fully_furnished').map((r) => r.property_code)));

    // Price range
    await page.goto(`/properties?locality=${locality}&min_price=1000000&max_price=4000000`, { waitUntil: 'domcontentloaded' });
    const expectedPriceIds = rows.filter((r) => r.price >= 1000000 && r.price <= 4000000).map((r) => r.property_code);
    await expect(catalogueCards(page)).toHaveCount(expectedPriceIds.length);
    expect(new Set(await cardCodes(page))).toEqual(new Set(expectedPriceIds));

    // Area range
    await page.goto(`/properties?locality=${locality}&min_area=1000&max_area=1200`, { waitUntil: 'domcontentloaded' });
    const expectedAreaIds = rows.filter((r) => r.area_sqft >= 1000 && r.area_sqft <= 1200).map((r) => r.property_code);
    await expect(catalogueCards(page)).toHaveCount(expectedAreaIds.length);
    expect(new Set(await cardCodes(page))).toEqual(new Set(expectedAreaIds));

    // Impossible BHK filter shows empty state
    await page.goto(`/properties?locality=${locality}&bhk=5`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(0);
    await expect(page.getByTestId('empty-results')).toBeVisible();
  });

  test('Interactive filter form UI and quick purpose pills work end-to-end', async ({ page }) => {
    await gotoInteractive(page, `/properties?locality=${locality}`);
    await page.getByTestId('filters-form').locator('select[name="listing_type"]').selectOption('rent');
    await page.getByTestId('apply-filters').click();
    await page.waitForURL(/listing_type=rent/);
    expect(new URL(page.url()).searchParams.get('locality')).toBe(locality);
    await expect(catalogueCards(page)).toHaveCount(5);

    await gotoInteractive(page, `/properties?locality=${locality}`);
    await page.getByTestId('quick-lt-sale').click();
    await page.waitForURL(/listing_type=sale/);
    await expect(catalogueCards(page)).toHaveCount(10);
  });

  test('Search by exact property_code returns 1 exact match; gibberish search shows empty state', async ({ page }) => {
    const target = rows[6];
    await page.goto(`/properties?q=${target.property_code}`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(1);
    expect(await cardCodes(page)).toEqual([target.property_code]);

    await page.goto(`/properties?q=zzzznonexistent_${locality}_qqq`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(0);
    await expect(page.getByTestId('empty-results')).toBeVisible();
  });

  test('Sort by price ascending, price descending and area descending orders results accurately', async ({ page }) => {
    const sortedPriceAscCodes = [...rows].sort((a, b) => a.price - b.price).map((r) => r.property_code);
    const sortedPriceDescCodes = [...rows].sort((a, b) => b.price - a.price).map((r) => r.property_code);
    const sortedAreaDescCodes = [...rows].sort((a, b) => b.area_sqft - a.area_sqft).map((r) => r.property_code);

    await gotoInteractive(page, `/properties?locality=${locality}`);
    await expect(async () => {
      await Promise.all([
        page.waitForURL(/sort=price_asc/, { timeout: 10_000 }),
        page.getByTestId('sort-select').selectOption('price_asc'),
      ]);
    }).toPass({ timeout: 30_000 });
    await expect.poll(() => cardCodes(page)).toEqual(sortedPriceAscCodes.slice(0, 12));

    await expect(async () => {
      await Promise.all([
        page.waitForURL(/sort=price_desc/, { timeout: 10_000 }),
        page.getByTestId('sort-select').selectOption('price_desc'),
      ]);
    }).toPass({ timeout: 30_000 });
    await expect.poll(() => cardCodes(page)).toEqual(sortedPriceDescCodes.slice(0, 12));

    await page.goto(`/properties?locality=${locality}&sort=area_desc`, { waitUntil: 'domcontentloaded' });
    expect(await cardCodes(page)).toEqual(sortedAreaDescCodes.slice(0, 12));
  });

  test('Grid and List view toggle changes layout while keeping results', async ({ page }) => {
    await gotoInteractive(page, `/properties?locality=${locality}`);
    await page.getByTestId('view-list').click();
    await page.waitForURL(/view=list/);
    await expect(page.getByTestId('property-results')).toHaveAttribute('data-view', 'list');
    await expect(catalogueCards(page)).toHaveCount(12);

    await page.getByTestId('view-grid').click();
    await page.waitForURL(/view=grid|properties\?locality=/);
    await expect(page.getByTestId('property-results')).toHaveAttribute('data-view', 'grid');
  });

  test('Detail page shows non-null facts only, renders uploaded gallery photos and WhatsApp deep link with Property ID/type/location/price/area, never broker phone or source_message', async ({ page }) => {
    const r0 = rows.find((r) => r.title.endsWith('Prop1'))!;
    await gotoInteractive(page, `/properties/${r0.slug}`);
    await expect(page.getByTestId('property-detail')).toBeVisible();
    await expect(page.getByTestId('detail-title')).toHaveText(r0.title);
    await expect(page.getByTestId('detail-code')).toHaveText(r0.property_code);
    await expect(page.getByTestId('detail-status')).toContainText('Available');
    await expect(page.getByTestId('detail-price')).not.toBeEmpty();

    const factsText = (await page.getByTestId('detail-facts').textContent()) || '';
    expect(factsText).toContain('Configuration');
    expect(factsText).toContain('BHK');
    expect(factsText).toContain('Area');
    expect(factsText).toContain('Furnishing');
    expect(factsText).toContain('Floor');
    expect(factsText).toContain('Bathrooms');
    expect(factsText).toContain('Parking');
    expect(factsText).not.toContain('null');
    expect(factsText).not.toContain('undefined');

    // Gallery loads real Supabase Storage images and switches on thumbnail click
    await expectImageLoads(page, 'gallery-main');
    await page.getByRole('button', { name: 'Show photo 2' }).click();
    await expect(page.getByTestId('gallery-main').locator('img').first()).toHaveAttribute('src', /public-seed-2\.png/);
    await expectImageLoads(page, 'gallery-main');

    // WhatsApp deep link checks
    const waHref = await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href');
    expect(waHref).toBeTruthy();
    expect(waHref!).toMatch(/^https:\/\/wa\.me\//);
    const decoded = decodeURIComponent(waHref!);
    expect(decoded).toContain(`Property ID: ${r0.property_code}`);
    expect(decoded).toContain('Property Type:');
    expect(decoded).toContain('Location:');
    expect(decoded).toContain('Price:');
    expect(decoded).toContain('Area:');
    expect(decoded).not.toContain('9000099999');

    // Custom note updates WhatsApp link dynamically
    await fillStable(page.locator('#customer-note'), 'Please arrange Sunday visit');
    await expect
      .poll(async () => decodeURIComponent((await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || ''))
      .toContain('Please arrange Sunday visit');
    expect(decodeURIComponent((await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '')).toContain(`Property ID: ${r0.property_code}`);

    // Broker/owner/private strings never appear anywhere on public page
    const fullHtml = await page.content();
    for (const secret of ['9000099999', '9000088888', 'SecretBrokerXYZ', 'HiddenOwnerName', 'TOPSECRETWHATSAPPXYZ', 'ConfidentialInternalNote']) {
      expect(fullHtml).not.toContain(secret);
    }
  });

  test('Minimal listing detail omits null facts cleanly (no invented BHK/price/floor/furnishing)', async ({ page }) => {
    await page.goto(`/properties/${minimalSlug}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('detail-title')).toContainText('Bare Plot Only');
    await expect(page.getByTestId('property-detail')).toHaveAttribute('data-property-code', minimalCode);
    await expect(page.getByTestId('detail-facts')).not.toContainText('Configuration');
    await expect(page.getByTestId('detail-facts')).not.toContainText('Furnishing');
    await expect(page.getByTestId('detail-facts')).not.toContainText('Floor');
    await expect(page.getByTestId('detail-facts')).not.toContainText('Bathrooms');
    await expect(page.getByTestId('detail-facts')).toContainText('Area');
    const html = await page.content();
    expect(html).not.toContain('9111100000');
    expect(html).not.toContain('Only plot, call');
    const priceText = (await page.getByTestId('detail-price').textContent()) || '';
    expect(priceText.length).toBeGreaterThan(0);
    expect(priceText).not.toMatch(/undefined|null|NaN/);
  });

  test('Even when an admin is signed into the same browser, public pages stay restricted to published+available', async ({ page }) => {
    await loginAsCiAdmin(page);
    await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
    await expect(catalogueCards(page)).toHaveCount(12);
    for (const h of hidden) {
      const res = await page.goto(`/properties/${h.slug}`, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(404);
    }
  });

  test('Mobile viewport (390x844) renders homepage, catalogue and detail without horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/', `/properties?locality=${locality}`, `/properties/${minimalSlug}`]) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
      expect(fits).toBe(true);
    }
  });
});

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  PUB_KEY,
  SUPABASE_URL,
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

async function fetchPublicAsAnon(path: string): Promise<number> {
  const url = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
  const res = await fetch(`${url.replace(/\/$/, '')}${path}`, { redirect: 'follow', cache: 'no-store' });
  return res.status;
}

test.describe.serial('Protected admin CRUD, multi-image storage, statuses, bulk ops & public privacy', () => {
  let admin: SupabaseClient;
  let context: BrowserContext;
  let page: Page;
  let pubContext: BrowserContext;
  let pubPage: Page;

  const createdIds: string[] = [];
  const trackedStoragePaths: string[] = [];

  const crudLocality = randomToken('CrudLoc');
  const dashToken = randomToken('DashStat');
  const bulkToken = randomToken('BulkQ');
  const pagerToken = randomToken('PageQ');
  let mainPropertyId = '';
  let mainSlug = '';
  let mainCode = '';
  let mainPrivateExtra = '';

  test.beforeAll(async ({ browser }: { browser: Browser }) => {
    admin = await getCiAdminClient();
    context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    page = await context.newPage();
    await loginAsCiAdmin(page);

    pubContext = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    pubPage = await pubContext.newPage();
  });

  test.afterAll(async () => {
    await cleanupRowsByIds(admin, createdIds);
    // Clean any storage objects in folders belonging to deleted properties
    if (mainPropertyId) {
      const { data } = await admin.storage.from('property-images').list(mainPropertyId);
      const extra = (data || []).map((f) => `${mainPropertyId}/${f.name}`);
      if (extra.length) await admin.storage.from('property-images').remove(extra);
    }
    if (trackedStoragePaths.length) {
      await admin.storage.from('property-images').remove(trackedStoragePaths);
    }
    await pubContext?.close();
    await context?.close();
  });

  test('Dashboard renders all six status metric cards', async () => {
    await gotoInteractive(page, '/admin');
    for (const k of ['total', 'available', 'sold', 'rented', 'reserved', 'unavailable']) {
      await expect(page.getByTestId(`stat-${k}-value`)).toBeVisible();
      const n = Number((await page.getByTestId(`stat-${k}-value`).textContent())?.trim());
      expect(Number.isFinite(n)).toBe(true);
    }
  });

  test('Dashboard status counters increase when properties with specific statuses are inserted', async () => {
    await gotoInteractive(page, '/admin');
    const readVal = async (k: string) => Number((await page.getByTestId(`stat-${k}-value`).textContent())?.trim() || 0);
    const before = {
      total: await readVal('total'),
      sold: await readVal('sold'),
      reserved: await readVal('reserved'),
      unavailable: await readVal('unavailable'),
    };

    const addRes = await admin.from('properties').insert([
      { title: `[CI] ${dashToken} S1`, status: 'sold', is_published: true, listing_type: 'sale' },
      { title: `[CI] ${dashToken} R1`, status: 'reserved', is_published: true, listing_type: 'sale' },
      { title: `[CI] ${dashToken} U1`, status: 'unavailable', is_published: false, listing_type: 'sale' },
    ]).select('id');
    expect(addRes.error).toBeNull();
    createdIds.push(...(addRes.data || []).map((d) => d.id));

    await gotoInteractive(page, '/admin');
    await expect.poll(() => readVal('sold')).toBe(before.sold + 1);
    expect(await readVal('reserved')).toBe(before.reserved + 1);
    expect(await readVal('unavailable')).toBe(before.unavailable + 1);
    expect(await readVal('total')).toBe(before.total + 3);
  });

  test('Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank', async () => {
    await gotoInteractive(page, '/admin/properties/new');
    await expect(page.getByTestId('property-editor-form')).toHaveAttribute('data-mode', 'create');
    await fillStable(page.locator('#editor-title'), `[CI] ${crudLocality} NoPurpose ShouldFail`);
    await expect(page.locator('#editor-listing_type')).toHaveValue('');
    await page.locator('input[name="is_published"]').check();
    await page.getByTestId('save-property-btn').click();
    await expect(page.getByTestId('editor-error')).toBeVisible();
    await expect(page.getByTestId('editor-error')).toContainText('choose Sale, Rent or Lease');
    expect(page.url()).toContain('/admin/properties/new');

    const { data } = await admin.from('properties').select('id').like('title', `%${crudLocality} NoPurpose ShouldFail%`);
    expect(data?.length || 0).toBe(0);
  });

  test('Manual create saves unpublished row with blank optional fields left null and private broker fields isolated', async () => {
    await gotoInteractive(page, '/admin/properties/new');
    await fillStable(page.locator('#editor-title'), `[CI] ${crudLocality} Main Manual Villa`);
    await page.locator('#editor-listing_type').selectOption('sale');
    await page.locator('#editor-property_type').selectOption('villa');
    // Deliberately leave bhk, furnishing, area, deposit blank to prove nothing is invented!
    await fillStable(page.locator('#editor-price'), '4500000');
    await fillStable(page.locator('#editor-broker_name'), 'PrivateBrokerAbc');
    await fillStable(page.locator('#editor-broker_phone'), '9222233333');
    await fillStable(page.locator('#editor-owner_name'), 'OwnerPrivXyz');
    await fillStable(page.locator('#editor-owner_phone'), '9333344444');
    await fillStable(page.locator('#editor-internal_notes'), 'InternalSecretNote123');
    await expect(page.locator('input[name="is_published"]')).not.toBeChecked();

    await page.getByTestId('save-property-btn').click();
    await page.waitForURL(/\/admin\/properties\/[0-9a-f-]+\/edit/, { timeout: 45_000 });
    await expect(page).toHaveURL(/\/admin\/properties\/[0-9a-f-]+\/edit/);
    mainPropertyId = new URL(page.url()).pathname.split('/')[3];

    const { data: dbRow, error } = await admin
      .from('properties')
      .select('id, property_code, slug, bhk, furnishing, area_sqft, deposit, is_published, status, title')
      .eq('id', mainPropertyId)
      .single();
    expect(error).toBeNull();
    expect(dbRow).toBeTruthy();
    mainCode = dbRow!.property_code;
    mainSlug = dbRow!.slug;
    createdIds.push(mainPropertyId);

    expect(dbRow!.bhk).toBeNull();
    expect(dbRow!.furnishing).toBeNull();
    expect(dbRow!.area_sqft).toBeNull();
    expect(dbRow!.deposit).toBeNull();
    expect(dbRow!.is_published).toBe(false);
    expect(dbRow!.property_code).toMatch(/^REP-\d+$/);

    const { data: priv } = await admin
      .from('property_private_details')
      .select('broker_name, broker_phone, owner_phone, internal_notes')
      .eq('property_id', mainPropertyId)
      .single();
    expect(priv?.broker_phone).toContain('9222233333');
    expect(priv?.owner_phone).toContain('9333344444');
    expect(priv?.broker_name).toBe('PrivateBrokerAbc');

    // Unpublished listing returns 404 publicly right after creation
    const pubStatus = await fetchPublicAsAnon(`/properties/${mainSlug}`);
    expect(pubStatus).toBe(404);
  });

  test('Multi-image upload to Supabase Storage property-images works and published listing shows photos & non-null facts publicly', async () => {
    await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
    await expect(page.locator('#editor-title')).toHaveValue(`[CI] ${crudLocality} Main Manual Villa`);
    await expect(page.locator('#editor-broker_phone')).toHaveValue('9222233333');

    await fillStable(page.locator('#editor-bhk'), '4');
    await fillStable(page.locator('#editor-area_sqft'), '1650');
    await page.locator('#editor-furnishing').selectOption('semi_furnished');
    await fillStable(page.locator('#editor-locality'), crudLocality);
    await fillStable(page.locator('#editor-city'), 'Nagpur');

    await page.getByTestId('image-file-input').setInputFiles([
      { name: 'ci-front.png', mimeType: 'image/png', buffer: solidPng(800, 520, [210, 70, 55]) },
      { name: 'ci-hall.png', mimeType: 'image/png', buffer: solidPng(800, 520, [45, 130, 80]) },
      { name: 'ci-terrace.png', mimeType: 'image/png', buffer: solidPng(800, 520, [50, 90, 220]) },
    ]);
    await expect(page.locator('[data-testid^="pending-image-"]')).toHaveCount(3);

    await page.locator('input[name="is_published"]').check();
    await page.getByTestId('save-property-btn').click();
    await expect(page.getByTestId('editor-success')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByTestId('editor-success')).toContainText('Saved successfully');

    const { data: imgs, error: imgErr } = await admin
      .from('property_images')
      .select('id, storage_path, url, sort_order')
      .eq('property_id', mainPropertyId)
      .order('sort_order');
    expect(imgErr).toBeNull();
    expect(imgs?.length).toBe(3);
    for (const im of imgs || []) {
      expect(im.storage_path.startsWith(`${mainPropertyId}/`)).toBe(true);
      expect(im.url).toContain('/storage/v1/object/public/property-images/');
      trackedStoragePaths.push(im.storage_path);
      const r = await fetch(im.url);
      expect(r.status).toBe(200);
      expect(r.headers.get('content-type') || '').toContain('image/');
    }

    // Refresh admin edit page: 3 existing image cards now rendered
    await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
    await expect(page.locator('[data-testid^="existing-image-"]')).toHaveCount(3);

    // Verify on anonymous public detail page
    const res = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);
    await expect(pubPage.getByTestId('detail-title')).toHaveText(`[CI] ${crudLocality} Main Manual Villa`);
    await expect(pubPage.getByTestId('detail-facts')).toContainText('BHK');
    await expectImageLoads(pubPage, 'gallery-main');
    await expect(pubPage.getByRole('button', { name: /^Show photo \d+$/ })).toHaveCount(3);

    // Appears in public catalogue filtered by locality, with WhatsApp button
    await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
    await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(1);
    const cardWa = await pubPage.getByTestId(`whatsapp-${mainCode}`).getAttribute('href');
    expect(cardWa).toContain('wa.me/');
    expect(decodeURIComponent(cardWa || '')).toContain(`Property ID: ${mainCode}`);

    // Broker & owner private details NOT on public page (HTML or wa.me link)
    const html = await pubPage.content();
    for (const secret of ['9222233333', '9333344444', 'PrivateBrokerAbc', 'OwnerPrivXyz', 'InternalSecretNote123']) {
      expect(html).not.toContain(secret);
      expect(cardWa || '').not.toContain(secret);
    }
  });

  test('Edit listing updates title and price publicly; private phone edited in admin stays hidden publicly', async () => {
    await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
    await fillStable(page.locator('#editor-title'), `[CI] ${crudLocality} Updated Luxury Villa`);
    await fillStable(page.locator('#editor-price'), '5200000');
    mainPrivateExtra = '9444455555';
    await fillStable(page.locator('#editor-broker_phone'), mainPrivateExtra);
    await page.getByTestId('save-property-btn').click();
    await expect(page.getByTestId('editor-success')).toBeVisible({ timeout: 30_000 });

    await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
    await expect(pubPage.getByTestId('detail-title')).toHaveText(`[CI] ${crudLocality} Updated Luxury Villa`);
    await expect(pubPage.getByTestId('detail-price')).toContainText('52');
    const html = await pubPage.content();
    expect(html).not.toContain('9222233333');
    expect(html).not.toContain(mainPrivateExtra);
  });

  test('Admin search by locality/token filters properties list correctly', async () => {
    await gotoInteractive(page, `/admin/properties?q=${crudLocality}`);
    const trs = page.getByTestId('admin-properties-table').locator('tbody tr');
    await expect(trs).toHaveCount(1);
    await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toContainText('Updated Luxury Villa');

    // Open edit via edit button from row
    await page.getByTestId(`edit-${mainCode}`).click();
    await page.waitForURL(new RegExp(`/admin/properties/${mainPropertyId}/edit`));
    await expect(page.locator('#editor-title')).toHaveValue(`[CI] ${crudLocality} Updated Luxury Villa`);
  });

  test('Status changes to sold, rented, reserved, unavailable from admin table hide listing publicly (RLS + 404) while staying in admin & DB; reverting to available restores it', async () => {
    const dbStatus = async () => {
      const { data } = await admin.from('properties').select('status').eq('id', mainPropertyId).single();
      return data?.status;
    };

    for (const st of ['sold', 'rented', 'reserved', 'unavailable']) {
      await gotoInteractive(page, `/admin/properties?q=${crudLocality}`);
      await page.getByTestId(`status-select-${mainCode}`).selectOption(st);
      await expect(page.getByTestId('admin-feedback')).toContainText('marked', { timeout: 25_000 });
      await expect.poll(dbStatus, { timeout: 20_000 }).toBe(st);

      // Still in admin table and DB
      await gotoInteractive(page, `/admin/properties?q=${crudLocality}&status=${st}`);
      await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();

      // Hidden from public catalogue
      await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
      await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(0);

      // Direct public URL returns 404
      const stSlug = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
      expect(stSlug?.status()).toBe(404);

      // Direct PostgREST query as anon returns [] (RLS blocks!)
      const rlsRes = await fetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${mainPropertyId}&select=id,status`, {
        headers: { apikey: PUB_KEY, Authorization: `Bearer ${PUB_KEY}` },
      });
      const rlsJson = await rlsRes.json();
      expect(Array.isArray(rlsJson)).toBe(true);
      expect(rlsJson.length).toBe(0);
    }

    // Revert to available → publicly visible again
    await gotoInteractive(page, `/admin/properties?q=${crudLocality}&status=unavailable`);
    await page.getByTestId(`status-select-${mainCode}`).selectOption('available');
    await expect(page.getByTestId('admin-feedback')).toContainText('marked', { timeout: 25_000 });
    await expect.poll(dbStatus, { timeout: 20_000 }).toBe('available');

    const okRes = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
    expect(okRes?.status()).toBe(200);
  });

  test('Publish / unpublish toggle from admin table controls public visibility independently', async () => {
    const dbPub = async () => {
      const { data } = await admin.from('properties').select('is_published').eq('id', mainPropertyId).single();
      return data?.is_published;
    };

    await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=published`);
    await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();
    await page.getByTestId(`publish-btn-${mainCode}`).click();
    await expect(page.getByTestId('admin-feedback')).toBeVisible({ timeout: 25_000 });
    await expect.poll(dbPub).toBe(false);

    // Filter admin table by published=unpublished → row still present there
    await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=unpublished`);
    await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();

    // Hidden on public detail & catalogue
    const r404 = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
    expect(r404?.status()).toBe(404);
    await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
    await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(0);

    // Republish (reload clean list state first so publish-btn is fresh)
    await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=unpublished`);
    await page.getByTestId(`publish-btn-${mainCode}`).click();
    await expect(page.getByTestId('admin-feedback')).toBeVisible({ timeout: 25_000 });
    await expect.poll(dbPub).toBe(true);
    const r200 = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
    expect(r200?.status()).toBe(200);
  });

  test('Bulk actions (status change, publish, unpublish) update selected rows, and published reserved rows are still hidden publicly', async () => {
    const { data: bRows, error } = await admin
      .from('properties')
      .insert([
        { title: `[CI] ${bulkToken} Bulk A`, locality: bulkToken, listing_type: 'sale', property_type: 'apartment', status: 'available', is_published: false, price: 3500000 },
        { title: `[CI] ${bulkToken} Bulk B`, locality: bulkToken, listing_type: 'sale', property_type: 'apartment', status: 'available', is_published: false, price: 3900000 },
      ])
      .select('id, property_code, slug');
    expect(error).toBeNull();
    const [b1, b2] = bRows!;
    createdIds.push(b1.id, b2.id);

    await gotoInteractive(page, `/admin/properties?q=${bulkToken}`);
    await expect(page.getByTestId('admin-properties-table').locator('tbody tr')).toHaveCount(2);
    await page.getByTestId(`select-${b1.property_code}`).check();
    await page.getByTestId(`select-${b2.property_code}`).check();
    await expect(page.getByTestId('bulk-bar')).toContainText('2 selected');

    await page.getByTestId('bulk-status-select').selectOption('reserved');
    await page.getByTestId('bulk-status-apply').click();
    await expect(page.getByTestId('admin-feedback')).toContainText('Updated 2 properties', { timeout: 25_000 });
    await expect
      .poll(async () => {
        const { data } = await admin.from('properties').select('status').in('id', [b1.id, b2.id]).order('price');
        return (data || []).map((r) => r.status);
      })
      .toEqual(['reserved', 'reserved']);
    await expect(page.getByTestId('bulk-bar')).toHaveCount(0);

    // Publish them in bulk
    await gotoInteractive(page, `/admin/properties?q=${bulkToken}`);
    await page.getByTestId(`select-${b1.property_code}`).check();
    await page.getByTestId(`select-${b2.property_code}`).check();
    await page.getByTestId('bulk-publish').click();
    await expect(page.getByTestId('admin-feedback')).toContainText('Updated 2 properties', { timeout: 25_000 });
    await expect
      .poll(async () => {
        const { data } = await admin.from('properties').select('is_published').in('id', [b1.id, b2.id]);
        return (data || []).filter((r) => r.is_published).length;
      })
      .toBe(2);

    // Both are published BUT status=reserved → public detail 404 for BOTH!
    expect(await fetchPublicAsAnon(`/properties/${b1.slug}`)).toBe(404);
    expect(await fetchPublicAsAnon(`/properties/${b2.slug}`)).toBe(404);

    // Bulk unpublish again so `afterAll` cleanup also sees clean flags
    await gotoInteractive(page, `/admin/properties?q=${bulkToken}`);
    await page.getByTestId(`select-${b1.property_code}`).check();
    await page.getByTestId(`select-${b2.property_code}`).check();
    await page.getByTestId('bulk-unpublish').click();
    await expect(page.getByTestId('admin-feedback')).toContainText('Updated 2 properties', { timeout: 25_000 });
    await expect
      .poll(async () => {
        const { data } = await admin.from('properties').select('is_published').in('id', [b1.id, b2.id]);
        return (data || []).filter((r) => r.is_published).length;
      })
      .toBe(0);

    // Single-row Delete via two-step confirmation removes b2 from DB and admin table
    await gotoInteractive(page, `/admin/properties?q=${bulkToken}`);
    await page.getByTestId(`delete-${b2.property_code}`).click();
    await page.getByTestId(`confirm-delete-${b2.property_code}`).click();
    await expect(page.locator(`tr[data-property-code="${b2.property_code}"]`)).toHaveCount(0, { timeout: 20_000 });
    const { data: afterDel } = await admin.from('properties').select('id').eq('id', b2.id);
    expect(afterDel?.length || 0).toBe(0);
    expect(await fetchPublicAsAnon(`/properties/${b2.slug}`)).toBe(404);
  });

  test('Admin list filter form (status filter), sort by price and pagination (10 per page) work', async () => {
    const prices = Array.from({ length: 13 }, (_, i) => 1_000_000 + i * 125_000); // 13 unique ascending values
    const seedData = prices.map((p, i) => ({
      title: `[CI] ${pagerToken} Pager ${i + 1}`,
      locality: pagerToken,
      listing_type: 'sale',
      property_type: 'apartment',
      category: 'residential',
      status: i < 3 ? 'sold' : 'available',
      is_published: true,
      price: p,
    }));
    const { data: pRows, error } = await admin
      .from('properties')
      .insert(seedData)
      .select('id, property_code, price');
    expect(error).toBeNull();
    createdIds.push(...pRows!.map((r) => r.id));

    // Total 13 rows with this token (not filtered by status)
    await gotoInteractive(page, `/admin/properties?q=${pagerToken}`);
    await expect(page.getByTestId('admin-properties-table').locator('tbody tr')).toHaveCount(10);
    await page.getByRole('navigation', { name: 'Admin pagination' }).getByRole('link', { name: /Next/ }).click();
    await page.waitForURL(/page=2/);
    await expect(page.getByTestId('admin-properties-table').locator('tbody tr')).toHaveCount(3);

    // Status filter via form UI → only 3 sold rows
    await gotoInteractive(page, `/admin/properties?q=${pagerToken}`);
    await page.getByTestId('admin-filter-status').selectOption('sold');
    await page.getByTestId('admin-apply-filters').click();
    await page.waitForURL(/status=sold/);
    await expect(page.getByTestId('admin-properties-table').locator('tbody tr')).toHaveCount(3);

    // Sort price_asc → verify codes order matches ascending price
    await gotoInteractive(page, `/admin/properties?q=${pagerToken}&sort=price_asc`);
    const expectedFirstPageCodes = [...pRows!]
      .sort((a, b) => Number(a.price) - Number(b.price))
      .slice(0, 10)
      .map((r) => r.property_code);
    const domCodes = await page
      .getByTestId('admin-properties-table')
      .locator('tbody tr')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-property-code') || ''));
    expect(domCodes).toEqual(expectedFirstPageCodes);
  });
});

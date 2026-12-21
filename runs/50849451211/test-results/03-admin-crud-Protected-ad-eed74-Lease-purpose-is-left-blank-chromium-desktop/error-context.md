# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-admin-crud.spec.ts >> Protected admin CRUD, multi-image storage, statuses, bulk ops & public privacy >> Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank
- Location: tests/e2e/03-admin-crud.spec.ts:98:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('editor-error')
Expected substring: "choose Sale, Rent or Lease"
Received string:    "Validation error (title): Title is required (at least 2 characters)"
Timeout: 25000ms

Call log:
  - Expect "toContainText" getByTestId('editor-error') with timeout 25000ms
  - waiting for getByTestId('editor-error')
    54 × locator resolved to <div role="alert" data-testid="editor-error" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">Validation error (title): Title is required (at l…</div>
       - unexpected value "Validation error (title): Title is required (at least 2 characters)"

```

```yaml
- alert: "Validation error (title): Title is required (at least 2 characters)"
```

# Test source

```ts
  6   |   cleanupRowsByIds,
  7   |   expectImageLoads,
  8   |   getCiAdminClient,
  9   |   loginAsCiAdmin,
  10  |   randomToken,
  11  |   seedProperty,
  12  |   solidPng,
  13  | } from './helpers';
  14  | 
  15  | async function fetchPublicAsAnon(path: string): Promise<number> {
  16  |   const url = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
  17  |   const res = await fetch(`${url.replace(/\/$/, '')}${path}`, { redirect: 'follow', cache: 'no-store' });
  18  |   return res.status;
  19  | }
  20  | 
  21  | test.describe.serial('Protected admin CRUD, multi-image storage, statuses, bulk ops & public privacy', () => {
  22  |   let admin: SupabaseClient;
  23  |   let context: BrowserContext;
  24  |   let page: Page;
  25  |   let pubContext: BrowserContext;
  26  |   let pubPage: Page;
  27  | 
  28  |   const createdIds: string[] = [];
  29  |   const trackedStoragePaths: string[] = [];
  30  | 
  31  |   const crudLocality = randomToken('CrudLoc');
  32  |   const bulkToken = randomToken('BulkQ');
  33  |   const pagerToken = randomToken('PageQ');
  34  |   let mainPropertyId = '';
  35  |   let mainSlug = '';
  36  |   let mainCode = '';
  37  |   let mainPrivateExtra = '';
  38  | 
  39  |   test.beforeAll(async ({ browser }: { browser: Browser }) => {
  40  |     admin = await getCiAdminClient();
  41  |     context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  42  |     page = await context.newPage();
  43  |     await loginAsCiAdmin(page);
  44  | 
  45  |     pubContext = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  46  |     pubPage = await pubContext.newPage();
  47  |   });
  48  | 
  49  |   test.afterAll(async () => {
  50  |     await cleanupRowsByIds(admin, createdIds);
  51  |     // Clean any storage objects in folders belonging to deleted properties
  52  |     if (mainPropertyId) {
  53  |       const { data } = await admin.storage.from('property-images').list(mainPropertyId);
  54  |       const extra = (data || []).map((f) => `${mainPropertyId}/${f.name}`);
  55  |       if (extra.length) await admin.storage.from('property-images').remove(extra);
  56  |     }
  57  |     if (trackedStoragePaths.length) {
  58  |       await admin.storage.from('property-images').remove(trackedStoragePaths);
  59  |     }
  60  |     await pubContext?.close();
  61  |     await context?.close();
  62  |   });
  63  | 
  64  |   test('Dashboard renders all six status metric cards', async () => {
  65  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  66  |     for (const k of ['total', 'available', 'sold', 'rented', 'reserved', 'unavailable']) {
  67  |       await expect(page.getByTestId(`stat-${k}-value`)).toBeVisible();
  68  |       const n = Number((await page.getByTestId(`stat-${k}-value`).textContent())?.trim());
  69  |       expect(Number.isFinite(n)).toBe(true);
  70  |     }
  71  |   });
  72  | 
  73  |   test('Dashboard status counters increase when properties with specific statuses are inserted', async () => {
  74  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  75  |     const readVal = async (k: string) => Number((await page.getByTestId(`stat-${k}-value`).textContent())?.trim() || 0);
  76  |     const before = {
  77  |       total: await readVal('total'),
  78  |       sold: await readVal('sold'),
  79  |       reserved: await readVal('reserved'),
  80  |       unavailable: await readVal('unavailable'),
  81  |     };
  82  | 
  83  |     const addRes = await admin.from('properties').insert([
  84  |       { title: `[CI] DashStat ${crudLocality} S1`, status: 'sold', is_published: true, listing_type: 'sale' },
  85  |       { title: `[CI] DashStat ${crudLocality} R1`, status: 'reserved', is_published: true, listing_type: 'sale' },
  86  |       { title: `[CI] DashStat ${crudLocality} U1`, status: 'unavailable', is_published: false, listing_type: 'sale' },
  87  |     ]).select('id');
  88  |     expect(addRes.error).toBeNull();
  89  |     createdIds.push(...(addRes.data || []).map((d) => d.id));
  90  | 
  91  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  92  |     await expect.poll(() => readVal('sold')).toBe(before.sold + 1);
  93  |     expect(await readVal('reserved')).toBe(before.reserved + 1);
  94  |     expect(await readVal('unavailable')).toBe(before.unavailable + 1);
  95  |     expect(await readVal('total')).toBe(before.total + 3);
  96  |   });
  97  | 
  98  |   test('Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank', async () => {
  99  |     await page.goto('/admin/properties/new', { waitUntil: 'domcontentloaded' });
  100 |     await expect(page.getByTestId('property-editor-form')).toHaveAttribute('data-mode', 'create');
  101 |     await page.locator('#editor-title').fill(`[CI] ${crudLocality} NoPurpose ShouldFail`);
  102 |     await expect(page.locator('#editor-listing_type')).toHaveValue('');
  103 |     await page.locator('input[name="is_published"]').check();
  104 |     await page.getByTestId('save-property-btn').click();
  105 |     await expect(page.getByTestId('editor-error')).toBeVisible();
> 106 |     await expect(page.getByTestId('editor-error')).toContainText('choose Sale, Rent or Lease');
      |                                                    ^ Error: expect(locator).toContainText(expected) failed
  107 |     expect(page.url()).toContain('/admin/properties/new');
  108 | 
  109 |     const { data } = await admin.from('properties').select('id').like('title', `%${crudLocality} NoPurpose ShouldFail%`);
  110 |     expect(data?.length || 0).toBe(0);
  111 |   });
  112 | 
  113 |   test('Manual create saves unpublished row with blank optional fields left null and private broker fields isolated', async () => {
  114 |     await page.goto('/admin/properties/new', { waitUntil: 'domcontentloaded' });
  115 |     await page.locator('#editor-title').fill(`[CI] ${crudLocality} Main Manual Villa`);
  116 |     await page.locator('#editor-listing_type').selectOption('sale');
  117 |     await page.locator('#editor-property_type').selectOption('villa');
  118 |     // Deliberately leave bhk, furnishing, area, deposit blank to prove nothing is invented!
  119 |     await page.locator('#editor-price').fill('4500000');
  120 |     await page.locator('#editor-broker_name').fill('PrivateBrokerAbc');
  121 |     await page.locator('#editor-broker_phone').fill('9222233333');
  122 |     await page.locator('#editor-owner_name').fill('OwnerPrivXyz');
  123 |     await page.locator('#editor-owner_phone').fill('9333344444');
  124 |     await page.locator('#editor-internal_notes').fill('InternalSecretNote123');
  125 |     await expect(page.locator('input[name="is_published"]')).not.toBeChecked();
  126 | 
  127 |     await page.getByTestId('save-property-btn').click();
  128 |     await page.waitForURL(/\/admin\/properties\/[0-9a-f-]+\/edit/, { timeout: 45_000 });
  129 |     await expect(page).toHaveURL(/\/admin\/properties\/[0-9a-f-]+\/edit/);
  130 |     mainPropertyId = new URL(page.url()).pathname.split('/')[3];
  131 | 
  132 |     const { data: dbRow, error } = await admin
  133 |       .from('properties')
  134 |       .select('id, property_code, slug, bhk, furnishing, area_sqft, deposit, is_published, status, title')
  135 |       .eq('id', mainPropertyId)
  136 |       .single();
  137 |     expect(error).toBeNull();
  138 |     expect(dbRow).toBeTruthy();
  139 |     mainCode = dbRow!.property_code;
  140 |     mainSlug = dbRow!.slug;
  141 |     createdIds.push(mainPropertyId);
  142 | 
  143 |     expect(dbRow!.bhk).toBeNull();
  144 |     expect(dbRow!.furnishing).toBeNull();
  145 |     expect(dbRow!.area_sqft).toBeNull();
  146 |     expect(dbRow!.deposit).toBeNull();
  147 |     expect(dbRow!.is_published).toBe(false);
  148 |     expect(dbRow!.property_code).toMatch(/^REP-\d+$/);
  149 | 
  150 |     const { data: priv } = await admin
  151 |       .from('property_private_details')
  152 |       .select('broker_name, broker_phone, owner_phone, internal_notes')
  153 |       .eq('property_id', mainPropertyId)
  154 |       .single();
  155 |     expect(priv?.broker_phone).toContain('9222233333');
  156 |     expect(priv?.owner_phone).toContain('9333344444');
  157 |     expect(priv?.broker_name).toBe('PrivateBrokerAbc');
  158 | 
  159 |     // Unpublished listing returns 404 publicly right after creation
  160 |     const pubStatus = await fetchPublicAsAnon(`/properties/${mainSlug}`);
  161 |     expect(pubStatus).toBe(404);
  162 |   });
  163 | 
  164 |   test('Multi-image upload to Supabase Storage property-images works and published listing shows photos & non-null facts publicly', async () => {
  165 |     await page.goto(`/admin/properties/${mainPropertyId}/edit`, { waitUntil: 'domcontentloaded' });
  166 |     await expect(page.locator('#editor-title')).toHaveValue(`[CI] ${crudLocality} Main Manual Villa`);
  167 |     await expect(page.locator('#editor-broker_phone')).toHaveValue('9222233333');
  168 | 
  169 |     await page.locator('#editor-bhk').fill('4');
  170 |     await page.locator('#editor-area_sqft').fill('1650');
  171 |     await page.locator('#editor-furnishing').selectOption('semi_furnished');
  172 |     await page.locator('#editor-locality').fill(crudLocality);
  173 |     await page.locator('#editor-city').fill('Nagpur');
  174 | 
  175 |     await page.getByTestId('image-file-input').setInputFiles([
  176 |       { name: 'ci-front.png', mimeType: 'image/png', buffer: solidPng(800, 520, [210, 70, 55]) },
  177 |       { name: 'ci-hall.png', mimeType: 'image/png', buffer: solidPng(800, 520, [45, 130, 80]) },
  178 |       { name: 'ci-terrace.png', mimeType: 'image/png', buffer: solidPng(800, 520, [50, 90, 220]) },
  179 |     ]);
  180 |     await expect(page.locator('[data-testid^="pending-image-"]')).toHaveCount(3);
  181 | 
  182 |     await page.locator('input[name="is_published"]').check();
  183 |     await page.getByTestId('save-property-btn').click();
  184 |     await expect(page.getByTestId('editor-success')).toBeVisible({ timeout: 45_000 });
  185 |     await expect(page.getByTestId('editor-success')).toContainText('Saved successfully');
  186 | 
  187 |     const { data: imgs, error: imgErr } = await admin
  188 |       .from('property_images')
  189 |       .select('id, storage_path, url, sort_order')
  190 |       .eq('property_id', mainPropertyId)
  191 |       .order('sort_order');
  192 |     expect(imgErr).toBeNull();
  193 |     expect(imgs?.length).toBe(3);
  194 |     for (const im of imgs || []) {
  195 |       expect(im.storage_path.startsWith(`${mainPropertyId}/`)).toBe(true);
  196 |       expect(im.url).toContain('/storage/v1/object/public/property-images/');
  197 |       trackedStoragePaths.push(im.storage_path);
  198 |       const r = await fetch(im.url);
  199 |       expect(r.status).toBe(200);
  200 |       expect(r.headers.get('content-type') || '').toContain('image/');
  201 |     }
  202 | 
  203 |     // Refresh admin edit page: 3 existing image cards now rendered
  204 |     await page.goto(`/admin/properties/${mainPropertyId}/edit`, { waitUntil: 'domcontentloaded' });
  205 |     await expect(page.locator('[data-testid^="existing-image-"]')).toHaveCount(3);
  206 | 
```
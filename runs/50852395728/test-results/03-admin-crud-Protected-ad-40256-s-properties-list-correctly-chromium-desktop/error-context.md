# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 03-admin-crud.spec.ts >> Protected admin CRUD, multi-image storage, statuses, bulk ops & public privacy >> Admin search by locality/token filters properties list correctly
- Location: tests/e2e/03-admin-crud.spec.ts:249:3

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByTestId('admin-properties-table').locator('tbody tr')
Expected: 1
Received: 4
Timeout:  25000ms

Call log:
  - Expect "toHaveCount" getByTestId('admin-properties-table').locator('tbody tr') with timeout 25000ms
  - waiting for getByTestId('admin-properties-table').locator('tbody tr')
    54 × locator resolved to 4 elements
       - unexpected value "4"

```

# Page snapshot

```yaml
- generic [active] [ref=f2e1]:
  - link "Skip to main content" [ref=f2e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=f2e3]:
    - banner [ref=f2e4]:
      - generic [ref=f2e5]:
        - link "Real Estate Pro Sale · Rent · Lease" [ref=f2e6] [cursor=pointer]:
          - /url: /
          - generic [ref=f2e12]:
            - generic [ref=f2e13]: Real Estate Pro
            - generic [ref=f2e14]: Sale · Rent · Lease
        - navigation "Main navigation" [ref=f2e15]:
          - link "Home" [ref=f2e16] [cursor=pointer]:
            - /url: /
          - link "All Properties" [ref=f2e17] [cursor=pointer]:
            - /url: /properties
          - link "Buy" [ref=f2e18] [cursor=pointer]:
            - /url: /properties?listing_type=sale
          - link "Rent" [ref=f2e19] [cursor=pointer]:
            - /url: /properties?listing_type=rent
          - link "Lease" [ref=f2e20] [cursor=pointer]:
            - /url: /properties?listing_type=lease
          - link "Commercial" [ref=f2e21] [cursor=pointer]:
            - /url: /properties?category=commercial
        - link "Admin" [ref=f2e23] [cursor=pointer]:
          - /url: /admin
    - main [ref=f2e24]:
      - generic [ref=f2e25]:
        - navigation "Breadcrumb" [ref=f2e26]:
          - link "Home" [ref=f2e27] [cursor=pointer]:
            - /url: /
          - generic [ref=f2e28]: /
          - link "Available Properties" [ref=f2e29] [cursor=pointer]:
            - /url: /properties
          - generic [ref=f2e30]: /
          - link "For Sale" [ref=f2e31] [cursor=pointer]:
            - /url: /properties?listing_type=sale
          - generic [ref=f2e32]: /
          - generic [ref=f2e33]: REP-1078
        - generic [ref=f2e34]:
          - generic [ref=f2e35]:
            - generic [ref=f2e36]:
              - generic [ref=f2e37]: Available
              - generic [ref=f2e41]: For Sale
              - generic [ref=f2e42]: REP-1078
              - generic [ref=f2e43]: Residential
            - heading "[CI] CrudLocygvooji Updated Luxury Villa" [level=1] [ref=f2e44]
            - paragraph [ref=f2e45]: CrudLocygvooji, Nagpur
          - generic [ref=f2e49]:
            - paragraph [ref=f2e50]: Price
            - paragraph [ref=f2e51]: ₹52 Lakh
        - generic [ref=f2e52]:
          - generic [ref=f2e53]:
            - generic [ref=f2e54]:
              - img "[CI] CrudLocygvooji Main Manual Villa" [ref=f2e56]
              - generic [ref=f2e57]:
                - button "Show photo 1" [ref=f2e58]:
                  - img "[CI] CrudLocygvooji Main Manual Villa" [ref=f2e59]
                - button "Show photo 2" [ref=f2e60]:
                  - img "[CI] CrudLocygvooji Main Manual Villa" [ref=f2e61]
                - button "Show photo 3" [ref=f2e62]:
                  - img "[CI] CrudLocygvooji Main Manual Villa" [ref=f2e63]
            - generic [ref=f2e64]:
              - heading "Property Details" [level=2] [ref=f2e65]
              - generic [ref=f2e69]:
                - generic [ref=f2e70]:
                  - term [ref=f2e71]: Property Type
                  - definition [ref=f2e72]: Villa
                - generic [ref=f2e73]:
                  - term [ref=f2e74]: Category
                  - definition [ref=f2e75]: Residential
                - generic [ref=f2e76]:
                  - term [ref=f2e77]: Configuration
                  - definition [ref=f2e78]: 4 BHK
                - generic [ref=f2e79]:
                  - term [ref=f2e80]: Area
                  - definition [ref=f2e81]: 1,650 sq.ft.
                - generic [ref=f2e82]:
                  - term [ref=f2e83]: Furnishing
                  - definition [ref=f2e84]: Semi-Furnished
                - generic [ref=f2e85]:
                  - term [ref=f2e86]: Listed on
                  - definition [ref=f2e87]: 21 Dec 2026
            - generic [ref=f2e88]:
              - heading "Location Information" [level=2] [ref=f2e89]
              - generic [ref=f2e90]:
                - generic [ref=f2e91]:
                  - term [ref=f2e92]: Locality / Area
                  - definition [ref=f2e93]: CrudLocygvooji
                - generic [ref=f2e94]:
                  - term [ref=f2e95]: City
                  - definition [ref=f2e96]: Nagpur
              - paragraph [ref=f2e97]: Verified available by our team · Listed 21 Dec 2026
          - complementary [ref=f2e101]:
            - generic [ref=f2e103]:
              - generic [ref=f2e104]:
                - heading "Enquire on WhatsApp" [level=3] [ref=f2e105]
                - generic [ref=f2e106]: Direct Enquiry
              - paragraph [ref=f2e107]: Your message will be pre-filled with the Property ID, property type, location, price and area.
              - generic [ref=f2e108]:
                - paragraph [ref=f2e109]: "ID: REP-1078"
                - paragraph [ref=f2e110]: "Location: CrudLocygvooji, Nagpur"
                - paragraph [ref=f2e111]: "Price: ₹52 Lakh"
                - paragraph [ref=f2e112]: "Area: 1,650 sq.ft."
              - generic [ref=f2e113]: Your enquiry message (optional custom note)
              - textbox "Your enquiry message (optional custom note)" [ref=f2e114]:
                - /placeholder: e.g. I am looking for a 2 BHK for my family. Is a site visit possible on Sunday?
              - link "Send Enquiry on WhatsApp" [ref=f2e115] [cursor=pointer]:
                - /url: https://wa.me/?text=Hello%2C%20I%20found%20this%20property%20on%20Real%20Estate%20Pro%20and%20would%20like%20to%20enquire.%0A%0AProperty%20ID%3A%20REP-1078%0AProperty%20Type%3A%20Villa%20(4%20BHK)%0AListing%3A%20For%20Sale%0ALocation%3A%20CrudLocygvooji%2C%20Nagpur%0APrice%3A%20%E2%82%B952%2C00%2C000%0AArea%3A%201%2C650%20sq.ft.%0A%0ACustomer%20Enquiry%3A%20Hello%2C%20I%20am%20interested%20in%20this%20property.%20Please%20share%20availability%2C%20exact%20location%20and%20site%20visit%20details.
              - group [ref=f2e118]:
                - generic "Preview message text" [ref=f2e119] [cursor=pointer]
    - contentinfo [ref=f2e120]:
      - generic [ref=f2e121]:
        - generic [ref=f2e122]:
          - heading "Real Estate Pro" [level=3] [ref=f2e123]
          - paragraph [ref=f2e124]: Homes, shops, offices and industrial spaces — directly on WhatsApp
          - paragraph [ref=f2e125]: All listings shown here are currently marked available by our team.
        - generic [ref=f2e126]:
          - heading "Explore" [level=4] [ref=f2e127]
          - list [ref=f2e128]:
            - listitem [ref=f2e129]:
              - link "Properties for Sale" [ref=f2e130] [cursor=pointer]:
                - /url: /properties?listing_type=sale
            - listitem [ref=f2e131]:
              - link "Properties for Rent" [ref=f2e132] [cursor=pointer]:
                - /url: /properties?listing_type=rent
            - listitem [ref=f2e133]:
              - link "Properties for Lease" [ref=f2e134] [cursor=pointer]:
                - /url: /properties?listing_type=lease
            - listitem [ref=f2e135]:
              - link "Browse Full Catalogue" [ref=f2e136] [cursor=pointer]:
                - /url: /properties
        - generic [ref=f2e137]:
          - heading "Categories" [level=4] [ref=f2e138]
          - list [ref=f2e139]:
            - listitem [ref=f2e140]:
              - link "Residential Homes" [ref=f2e141] [cursor=pointer]:
                - /url: /properties?category=residential
            - listitem [ref=f2e142]:
              - link "Commercial Spaces" [ref=f2e143] [cursor=pointer]:
                - /url: /properties?category=commercial
            - listitem [ref=f2e144]:
              - link "Industrial & Warehouse" [ref=f2e145] [cursor=pointer]:
                - /url: /properties?category=industrial
        - generic [ref=f2e146]:
          - heading "Contact" [level=4] [ref=f2e147]
          - list [ref=f2e148]:
            - listitem [ref=f2e149]: Click the WhatsApp enquiry button on any listing to enquire directly.
          - link "Admin Panel Login" [ref=f2e150] [cursor=pointer]:
            - /url: /admin/login
      - generic [ref=f2e151]: © 2026 Real Estate Pro. All rights reserved.
  - alert [ref=f2e152]
```

# Test source

```ts
  152 |     const { data: priv } = await admin
  153 |       .from('property_private_details')
  154 |       .select('broker_name, broker_phone, owner_phone, internal_notes')
  155 |       .eq('property_id', mainPropertyId)
  156 |       .single();
  157 |     expect(priv?.broker_phone).toContain('9222233333');
  158 |     expect(priv?.owner_phone).toContain('9333344444');
  159 |     expect(priv?.broker_name).toBe('PrivateBrokerAbc');
  160 | 
  161 |     // Unpublished listing returns 404 publicly right after creation
  162 |     const pubStatus = await fetchPublicAsAnon(`/properties/${mainSlug}`);
  163 |     expect(pubStatus).toBe(404);
  164 |   });
  165 | 
  166 |   test('Multi-image upload to Supabase Storage property-images works and published listing shows photos & non-null facts publicly', async () => {
  167 |     await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
  168 |     await expect(page.locator('#editor-title')).toHaveValue(`[CI] ${crudLocality} Main Manual Villa`);
  169 |     await expect(page.locator('#editor-broker_phone')).toHaveValue('9222233333');
  170 | 
  171 |     await fillStable(page.locator('#editor-bhk'), '4');
  172 |     await fillStable(page.locator('#editor-area_sqft'), '1650');
  173 |     await page.locator('#editor-furnishing').selectOption('semi_furnished');
  174 |     await fillStable(page.locator('#editor-locality'), crudLocality);
  175 |     await fillStable(page.locator('#editor-city'), 'Nagpur');
  176 | 
  177 |     await page.getByTestId('image-file-input').setInputFiles([
  178 |       { name: 'ci-front.png', mimeType: 'image/png', buffer: solidPng(800, 520, [210, 70, 55]) },
  179 |       { name: 'ci-hall.png', mimeType: 'image/png', buffer: solidPng(800, 520, [45, 130, 80]) },
  180 |       { name: 'ci-terrace.png', mimeType: 'image/png', buffer: solidPng(800, 520, [50, 90, 220]) },
  181 |     ]);
  182 |     await expect(page.locator('[data-testid^="pending-image-"]')).toHaveCount(3);
  183 | 
  184 |     await page.locator('input[name="is_published"]').check();
  185 |     await page.getByTestId('save-property-btn').click();
  186 |     await expect(page.getByTestId('editor-success')).toBeVisible({ timeout: 45_000 });
  187 |     await expect(page.getByTestId('editor-success')).toContainText('Saved successfully');
  188 | 
  189 |     const { data: imgs, error: imgErr } = await admin
  190 |       .from('property_images')
  191 |       .select('id, storage_path, url, sort_order')
  192 |       .eq('property_id', mainPropertyId)
  193 |       .order('sort_order');
  194 |     expect(imgErr).toBeNull();
  195 |     expect(imgs?.length).toBe(3);
  196 |     for (const im of imgs || []) {
  197 |       expect(im.storage_path.startsWith(`${mainPropertyId}/`)).toBe(true);
  198 |       expect(im.url).toContain('/storage/v1/object/public/property-images/');
  199 |       trackedStoragePaths.push(im.storage_path);
  200 |       const r = await fetch(im.url);
  201 |       expect(r.status).toBe(200);
  202 |       expect(r.headers.get('content-type') || '').toContain('image/');
  203 |     }
  204 | 
  205 |     // Refresh admin edit page: 3 existing image cards now rendered
  206 |     await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
  207 |     await expect(page.locator('[data-testid^="existing-image-"]')).toHaveCount(3);
  208 | 
  209 |     // Verify on anonymous public detail page
  210 |     const res = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  211 |     expect(res?.status()).toBe(200);
  212 |     await expect(pubPage.getByTestId('detail-title')).toHaveText(`[CI] ${crudLocality} Main Manual Villa`);
  213 |     await expect(pubPage.getByTestId('detail-facts')).toContainText('BHK');
  214 |     await expectImageLoads(pubPage, 'gallery-main');
  215 |     await expect(pubPage.getByRole('button', { name: /^Show photo \d+$/ })).toHaveCount(3);
  216 | 
  217 |     // Appears in public catalogue filtered by locality, with WhatsApp button
  218 |     await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
  219 |     await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(1);
  220 |     const cardWa = await pubPage.getByTestId(`whatsapp-${mainCode}`).getAttribute('href');
  221 |     expect(cardWa).toContain('wa.me/');
  222 |     expect(decodeURIComponent(cardWa || '')).toContain(`Property ID: ${mainCode}`);
  223 | 
  224 |     // Broker & owner private details NOT on public page (HTML or wa.me link)
  225 |     const html = await pubPage.content();
  226 |     for (const secret of ['9222233333', '9333344444', 'PrivateBrokerAbc', 'OwnerPrivXyz', 'InternalSecretNote123']) {
  227 |       expect(html).not.toContain(secret);
  228 |       expect(cardWa || '').not.toContain(secret);
  229 |     }
  230 |   });
  231 | 
  232 |   test('Edit listing updates title and price publicly; private phone edited in admin stays hidden publicly', async () => {
  233 |     await gotoInteractive(page, `/admin/properties/${mainPropertyId}/edit`);
  234 |     await fillStable(page.locator('#editor-title'), `[CI] ${crudLocality} Updated Luxury Villa`);
  235 |     await fillStable(page.locator('#editor-price'), '5200000');
  236 |     mainPrivateExtra = '9444455555';
  237 |     await fillStable(page.locator('#editor-broker_phone'), mainPrivateExtra);
  238 |     await page.getByTestId('save-property-btn').click();
  239 |     await expect(page.getByTestId('editor-success')).toBeVisible({ timeout: 30_000 });
  240 | 
  241 |     await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  242 |     await expect(pubPage.getByTestId('detail-title')).toHaveText(`[CI] ${crudLocality} Updated Luxury Villa`);
  243 |     await expect(pubPage.getByTestId('detail-price')).toContainText('52');
  244 |     const html = await pubPage.content();
  245 |     expect(html).not.toContain('9222233333');
  246 |     expect(html).not.toContain(mainPrivateExtra);
  247 |   });
  248 | 
  249 |   test('Admin search by locality/token filters properties list correctly', async () => {
  250 |     await gotoInteractive(page, `/admin/properties?q=${crudLocality}`);
  251 |     const trs = page.getByTestId('admin-properties-table').locator('tbody tr');
> 252 |     await expect(trs).toHaveCount(1);
      |                       ^ Error: expect(locator).toHaveCount(expected) failed
  253 |     await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toContainText('Updated Luxury Villa');
  254 | 
  255 |     // Open edit via edit button from row
  256 |     await page.getByTestId(`edit-${mainCode}`).click();
  257 |     await page.waitForURL(new RegExp(`/admin/properties/${mainPropertyId}/edit`));
  258 |     await expect(page.locator('#editor-title')).toHaveValue(`[CI] ${crudLocality} Updated Luxury Villa`);
  259 |   });
  260 | 
  261 |   test('Status changes to sold, rented, reserved, unavailable from admin table hide listing publicly (RLS + 404) while staying in admin & DB; reverting to available restores it', async () => {
  262 |     const dbStatus = async () => {
  263 |       const { data } = await admin.from('properties').select('status').eq('id', mainPropertyId).single();
  264 |       return data?.status;
  265 |     };
  266 | 
  267 |     for (const st of ['sold', 'rented', 'reserved', 'unavailable']) {
  268 |       await gotoInteractive(page, `/admin/properties?q=${crudLocality}`);
  269 |       await page.getByTestId(`status-select-${mainCode}`).selectOption(st);
  270 |       await expect(page.getByTestId('admin-feedback')).toContainText('marked', { timeout: 25_000 });
  271 |       await expect.poll(dbStatus, { timeout: 20_000 }).toBe(st);
  272 | 
  273 |       // Still in admin table and DB
  274 |       await gotoInteractive(page, `/admin/properties?q=${crudLocality}&status=${st}`);
  275 |       await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();
  276 | 
  277 |       // Hidden from public catalogue
  278 |       await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
  279 |       await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(0);
  280 | 
  281 |       // Direct public URL returns 404
  282 |       const stSlug = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  283 |       expect(stSlug?.status()).toBe(404);
  284 | 
  285 |       // Direct PostgREST query as anon returns [] (RLS blocks!)
  286 |       const rlsRes = await fetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${mainPropertyId}&select=id,status`, {
  287 |         headers: { apikey: PUB_KEY, Authorization: `Bearer ${PUB_KEY}` },
  288 |       });
  289 |       const rlsJson = await rlsRes.json();
  290 |       expect(Array.isArray(rlsJson)).toBe(true);
  291 |       expect(rlsJson.length).toBe(0);
  292 |     }
  293 | 
  294 |     // Revert to available → publicly visible again
  295 |     await gotoInteractive(page, `/admin/properties?q=${crudLocality}&status=unavailable`);
  296 |     await page.getByTestId(`status-select-${mainCode}`).selectOption('available');
  297 |     await expect(page.getByTestId('admin-feedback')).toContainText('marked', { timeout: 25_000 });
  298 |     await expect.poll(dbStatus, { timeout: 20_000 }).toBe('available');
  299 | 
  300 |     const okRes = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  301 |     expect(okRes?.status()).toBe(200);
  302 |   });
  303 | 
  304 |   test('Publish / unpublish toggle from admin table controls public visibility independently', async () => {
  305 |     const dbPub = async () => {
  306 |       const { data } = await admin.from('properties').select('is_published').eq('id', mainPropertyId).single();
  307 |       return data?.is_published;
  308 |     };
  309 | 
  310 |     await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=published`);
  311 |     await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();
  312 |     await page.getByTestId(`publish-btn-${mainCode}`).click();
  313 |     await expect(page.getByTestId('admin-feedback')).toBeVisible({ timeout: 25_000 });
  314 |     await expect.poll(dbPub).toBe(false);
  315 | 
  316 |     // Filter admin table by published=unpublished → row still present there
  317 |     await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=unpublished`);
  318 |     await expect(page.locator(`tr[data-property-code="${mainCode}"]`)).toBeVisible();
  319 | 
  320 |     // Hidden on public detail & catalogue
  321 |     const r404 = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  322 |     expect(r404?.status()).toBe(404);
  323 |     await pubPage.goto(`/properties?locality=${crudLocality}`, { waitUntil: 'domcontentloaded' });
  324 |     await expect(pubPage.locator(`[data-testid="property-results"] article[data-property-code="${mainCode}"]`)).toHaveCount(0);
  325 | 
  326 |     // Republish (reload clean list state first so publish-btn is fresh)
  327 |     await gotoInteractive(page, `/admin/properties?q=${crudLocality}&published=unpublished`);
  328 |     await page.getByTestId(`publish-btn-${mainCode}`).click();
  329 |     await expect(page.getByTestId('admin-feedback')).toBeVisible({ timeout: 25_000 });
  330 |     await expect.poll(dbPub).toBe(true);
  331 |     const r200 = await pubPage.goto(`/properties/${mainSlug}`, { waitUntil: 'domcontentloaded' });
  332 |     expect(r200?.status()).toBe(200);
  333 |   });
  334 | 
  335 |   test('Bulk actions (status change, publish, unpublish) update selected rows, and published reserved rows are still hidden publicly', async () => {
  336 |     const { data: bRows, error } = await admin
  337 |       .from('properties')
  338 |       .insert([
  339 |         { title: `[CI] ${bulkToken} Bulk A`, locality: bulkToken, listing_type: 'sale', property_type: 'apartment', status: 'available', is_published: false, price: 3500000 },
  340 |         { title: `[CI] ${bulkToken} Bulk B`, locality: bulkToken, listing_type: 'sale', property_type: 'apartment', status: 'available', is_published: false, price: 3900000 },
  341 |       ])
  342 |       .select('id, property_code, slug');
  343 |     expect(error).toBeNull();
  344 |     const [b1, b2] = bRows!;
  345 |     createdIds.push(b1.id, b2.id);
  346 | 
  347 |     await gotoInteractive(page, `/admin/properties?q=${bulkToken}`);
  348 |     await expect(page.getByTestId('admin-properties-table').locator('tbody tr')).toHaveCount(2);
  349 |     await page.getByTestId(`select-${b1.property_code}`).check();
  350 |     await page.getByTestId(`select-${b2.property_code}`).check();
  351 |     await expect(page.getByTestId('bulk-bar')).toContainText('2 selected');
  352 | 
```
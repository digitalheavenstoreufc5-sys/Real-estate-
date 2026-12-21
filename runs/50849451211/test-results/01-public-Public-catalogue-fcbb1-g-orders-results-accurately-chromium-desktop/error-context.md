# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 01-public.spec.ts >> Public catalogue, filters, detail, WhatsApp & RLS visibility >> Sort by price ascending, price descending and area descending orders results accurately
- Location: tests/e2e/01-public.spec.ts:307:3

# Error details

```
TimeoutError: page.waitForURL: Timeout 45000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
  navigated to "https://real-estate-pro-three.vercel.app/properties?locality=CiLoc5kmspi2"
============================================================
```

# Test source

```ts
  214 |   });
  215 | 
  216 |   test('Non-available and unpublished slugs & codes return HTTP 404 on public detail URLs', async ({ page }) => {
  217 |     for (const h of hidden) {
  218 |       const r1 = await page.goto(`/properties/${h.slug}`, { waitUntil: 'domcontentloaded' });
  219 |       expect(r1?.status()).toBe(404);
  220 |       await expect(page.getByTestId('property-detail')).toHaveCount(0);
  221 |       await expect(page.locator('body')).toContainText('not available');
  222 | 
  223 |       const r2 = await page.goto(`/properties/${h.code}`, { waitUntil: 'domcontentloaded' });
  224 |       expect(r2?.status()).toBe(404);
  225 |     }
  226 |     const r404 = await page.goto('/properties/does-not-exist-ci-xyz-98765', { waitUntil: 'domcontentloaded' });
  227 |     expect(r404?.status()).toBe(404);
  228 |   });
  229 | 
  230 |   test('URL spoofing with status=sold and is_published=false cannot override public visibility', async ({ page }) => {
  231 |     await page.goto(`/properties?locality=${locality}&status=sold&is_published=false&listing_type=rent`, { waitUntil: 'domcontentloaded' });
  232 |     await expect(catalogueCards(page)).toHaveCount(5);
  233 |     const codes = await cardCodes(page);
  234 |     const expectedRentVisible = rows.filter((r) => r.listing_type === 'rent').map((r) => r.property_code);
  235 |     expect(new Set(codes)).toEqual(new Set(expectedRentVisible));
  236 |   });
  237 | 
  238 |   test('Filters: purpose, category, property_type, BHK, furnishing, price range, area range', async ({ page }) => {
  239 |     // Sale = 10
  240 |     await page.goto(`/properties?locality=${locality}&listing_type=sale`, { waitUntil: 'domcontentloaded' });
  241 |     await expect(catalogueCards(page)).toHaveCount(10);
  242 |     expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.listing_type === 'sale').map((r) => r.property_code)));
  243 | 
  244 |     // Commercial category = 5
  245 |     await page.goto(`/properties?locality=${locality}&category=commercial`, { waitUntil: 'domcontentloaded' });
  246 |     await expect(catalogueCards(page)).toHaveCount(5);
  247 | 
  248 |     // Office property type = 2
  249 |     await page.goto(`/properties?locality=${locality}&property_type=office`, { waitUntil: 'domcontentloaded' });
  250 |     await expect(catalogueCards(page)).toHaveCount(2);
  251 |     expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.property_type === 'office').map((r) => r.property_code)));
  252 | 
  253 |     // BHK = 3 → 5 (apartments with bhk 3)
  254 |     await page.goto(`/properties?locality=${locality}&bhk=3`, { waitUntil: 'domcontentloaded' });
  255 |     await expect(catalogueCards(page)).toHaveCount(5);
  256 |     expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.bhk === 3).map((r) => r.property_code)));
  257 | 
  258 |     // Furnishing = fully_furnished
  259 |     await page.goto(`/properties?locality=${locality}&furnishing=fully_furnished`, { waitUntil: 'domcontentloaded' });
  260 |     const furnCount = rows.filter((r) => r.furnishing === 'fully_furnished').length;
  261 |     await expect(catalogueCards(page)).toHaveCount(furnCount);
  262 |     expect(new Set(await cardCodes(page))).toEqual(new Set(rows.filter((r) => r.furnishing === 'fully_furnished').map((r) => r.property_code)));
  263 | 
  264 |     // Price range
  265 |     await page.goto(`/properties?locality=${locality}&min_price=1000000&max_price=4000000`, { waitUntil: 'domcontentloaded' });
  266 |     const expectedPriceIds = rows.filter((r) => r.price >= 1000000 && r.price <= 4000000).map((r) => r.property_code);
  267 |     await expect(catalogueCards(page)).toHaveCount(expectedPriceIds.length);
  268 |     expect(new Set(await cardCodes(page))).toEqual(new Set(expectedPriceIds));
  269 | 
  270 |     // Area range
  271 |     await page.goto(`/properties?locality=${locality}&min_area=1000&max_area=1200`, { waitUntil: 'domcontentloaded' });
  272 |     const expectedAreaIds = rows.filter((r) => r.area_sqft >= 1000 && r.area_sqft <= 1200).map((r) => r.property_code);
  273 |     await expect(catalogueCards(page)).toHaveCount(expectedAreaIds.length);
  274 |     expect(new Set(await cardCodes(page))).toEqual(new Set(expectedAreaIds));
  275 | 
  276 |     // Impossible BHK filter shows empty state
  277 |     await page.goto(`/properties?locality=${locality}&bhk=5`, { waitUntil: 'domcontentloaded' });
  278 |     await expect(catalogueCards(page)).toHaveCount(0);
  279 |     await expect(page.getByTestId('empty-results')).toBeVisible();
  280 |   });
  281 | 
  282 |   test('Interactive filter form UI and quick purpose pills work end-to-end', async ({ page }) => {
  283 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  284 |     await page.getByTestId('filters-form').locator('select[name="listing_type"]').selectOption('rent');
  285 |     await page.getByTestId('apply-filters').click();
  286 |     await page.waitForURL(/listing_type=rent/);
  287 |     expect(new URL(page.url()).searchParams.get('locality')).toBe(locality);
  288 |     await expect(catalogueCards(page)).toHaveCount(5);
  289 | 
  290 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  291 |     await page.getByTestId('quick-lt-sale').click();
  292 |     await page.waitForURL(/listing_type=sale/);
  293 |     await expect(catalogueCards(page)).toHaveCount(10);
  294 |   });
  295 | 
  296 |   test('Search by exact property_code returns 1 exact match; gibberish search shows empty state', async ({ page }) => {
  297 |     const target = rows[6];
  298 |     await page.goto(`/properties?q=${target.property_code}`, { waitUntil: 'domcontentloaded' });
  299 |     await expect(catalogueCards(page)).toHaveCount(1);
  300 |     expect(await cardCodes(page)).toEqual([target.property_code]);
  301 | 
  302 |     await page.goto(`/properties?q=zzzznonexistent_${locality}_qqq`, { waitUntil: 'domcontentloaded' });
  303 |     await expect(catalogueCards(page)).toHaveCount(0);
  304 |     await expect(page.getByTestId('empty-results')).toBeVisible();
  305 |   });
  306 | 
  307 |   test('Sort by price ascending, price descending and area descending orders results accurately', async ({ page }) => {
  308 |     const sortedPriceAscCodes = [...rows].sort((a, b) => a.price - b.price).map((r) => r.property_code);
  309 |     const sortedPriceDescCodes = [...rows].sort((a, b) => b.price - a.price).map((r) => r.property_code);
  310 |     const sortedAreaDescCodes = [...rows].sort((a, b) => b.area_sqft - a.area_sqft).map((r) => r.property_code);
  311 | 
  312 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  313 |     await page.getByTestId('sort-select').selectOption('price_asc');
> 314 |     await page.waitForURL(/sort=price_asc/);
      |                ^ TimeoutError: page.waitForURL: Timeout 45000ms exceeded.
  315 |     await expect.poll(() => cardCodes(page)).toEqual(sortedPriceAscCodes.slice(0, 12));
  316 | 
  317 |     await page.getByTestId('sort-select').selectOption('price_desc');
  318 |     await page.waitForURL(/sort=price_desc/);
  319 |     await expect.poll(() => cardCodes(page)).toEqual(sortedPriceDescCodes.slice(0, 12));
  320 | 
  321 |     await page.goto(`/properties?locality=${locality}&sort=area_desc`, { waitUntil: 'domcontentloaded' });
  322 |     expect(await cardCodes(page)).toEqual(sortedAreaDescCodes.slice(0, 12));
  323 |   });
  324 | 
  325 |   test('Grid and List view toggle changes layout while keeping results', async ({ page }) => {
  326 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  327 |     await page.getByTestId('view-list').click();
  328 |     await page.waitForURL(/view=list/);
  329 |     await expect(page.getByTestId('property-results')).toHaveAttribute('data-view', 'list');
  330 |     await expect(catalogueCards(page)).toHaveCount(12);
  331 | 
  332 |     await page.getByTestId('view-grid').click();
  333 |     await page.waitForURL(/view=grid|properties\?locality=/);
  334 |     await expect(page.getByTestId('property-results')).toHaveAttribute('data-view', 'grid');
  335 |   });
  336 | 
  337 |   test('Detail page shows non-null facts only, renders uploaded gallery photos and WhatsApp deep link with Property ID/type/location/price/area, never broker phone or source_message', async ({ page }) => {
  338 |     const r0 = rows.find((r) => r.title.endsWith('Prop1'))!;
  339 |     await page.goto(`/properties/${r0.slug}`, { waitUntil: 'domcontentloaded' });
  340 |     await expect(page.getByTestId('property-detail')).toBeVisible();
  341 |     await expect(page.getByTestId('detail-title')).toHaveText(r0.title);
  342 |     await expect(page.getByTestId('detail-code')).toHaveText(r0.property_code);
  343 |     await expect(page.getByTestId('detail-status')).toContainText('Available');
  344 |     await expect(page.getByTestId('detail-price')).not.toBeEmpty();
  345 | 
  346 |     const factsText = (await page.getByTestId('detail-facts').textContent()) || '';
  347 |     expect(factsText).toContain('Configuration');
  348 |     expect(factsText).toContain('BHK');
  349 |     expect(factsText).toContain('Area');
  350 |     expect(factsText).toContain('Furnishing');
  351 |     expect(factsText).toContain('Floor');
  352 |     expect(factsText).toContain('Bathrooms');
  353 |     expect(factsText).toContain('Parking');
  354 |     expect(factsText).not.toContain('null');
  355 |     expect(factsText).not.toContain('undefined');
  356 | 
  357 |     // Gallery loads real Supabase Storage images and switches on thumbnail click
  358 |     await expectImageLoads(page, 'gallery-main');
  359 |     await page.getByRole('button', { name: 'Show photo 2' }).click();
  360 |     await expect(page.getByTestId('gallery-main').locator('img').first()).toHaveAttribute('src', /public-seed-2\.png/);
  361 |     await expectImageLoads(page, 'gallery-main');
  362 | 
  363 |     // WhatsApp deep link checks
  364 |     const waHref = await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href');
  365 |     expect(waHref).toBeTruthy();
  366 |     expect(waHref!).toMatch(/^https:\/\/wa\.me\//);
  367 |     const decoded = decodeURIComponent(waHref!);
  368 |     expect(decoded).toContain(`Property ID: ${r0.property_code}`);
  369 |     expect(decoded).toContain('Property Type:');
  370 |     expect(decoded).toContain('Location:');
  371 |     expect(decoded).toContain('Price:');
  372 |     expect(decoded).toContain('Area:');
  373 |     expect(decoded).not.toContain('9000099999');
  374 | 
  375 |     // Custom note updates WhatsApp link dynamically
  376 |     await page.locator('#customer-note').fill('Please arrange Sunday visit');
  377 |     await expect
  378 |       .poll(async () => decodeURIComponent((await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || ''))
  379 |       .toContain('Please arrange Sunday visit');
  380 |     expect(decodeURIComponent((await page.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '')).toContain(`Property ID: ${r0.property_code}`);
  381 | 
  382 |     // Broker/owner/private strings never appear anywhere on public page
  383 |     const fullHtml = await page.content();
  384 |     for (const secret of ['9000099999', '9000088888', 'SecretBrokerXYZ', 'HiddenOwnerName', 'TOPSECRETWHATSAPPXYZ', 'ConfidentialInternalNote']) {
  385 |       expect(fullHtml).not.toContain(secret);
  386 |     }
  387 |   });
  388 | 
  389 |   test('Minimal listing detail omits null facts cleanly (no invented BHK/price/floor/furnishing)', async ({ page }) => {
  390 |     await page.goto(`/properties/${minimalSlug}`, { waitUntil: 'domcontentloaded' });
  391 |     await expect(page.getByTestId('detail-title')).toContainText('Bare Plot Only');
  392 |     await expect(page.getByTestId('property-detail')).toHaveAttribute('data-property-code', minimalCode);
  393 |     await expect(page.getByTestId('detail-facts')).not.toContainText('Configuration');
  394 |     await expect(page.getByTestId('detail-facts')).not.toContainText('Furnishing');
  395 |     await expect(page.getByTestId('detail-facts')).not.toContainText('Floor');
  396 |     await expect(page.getByTestId('detail-facts')).not.toContainText('Bathrooms');
  397 |     await expect(page.getByTestId('detail-facts')).toContainText('Area');
  398 |     const html = await page.content();
  399 |     expect(html).not.toContain('9111100000');
  400 |     expect(html).not.toContain('Only plot, call');
  401 |     const priceText = (await page.getByTestId('detail-price').textContent()) || '';
  402 |     expect(priceText.length).toBeGreaterThan(0);
  403 |     expect(priceText).not.toMatch(/undefined|null|NaN/);
  404 |   });
  405 | 
  406 |   test('Even when an admin is signed into the same browser, public pages stay restricted to published+available', async ({ page }) => {
  407 |     await loginAsCiAdmin(page);
  408 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  409 |     await expect(catalogueCards(page)).toHaveCount(12);
  410 |     for (const h of hidden) {
  411 |       const res = await page.goto(`/properties/${h.slug}`, { waitUntil: 'domcontentloaded' });
  412 |       expect(res?.status()).toBe(404);
  413 |     }
  414 |   });
```
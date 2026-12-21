## Live Verification Report — Run 50849451211

- **Commit:** `ecba070cea832fdffb8b3b1db5396e0f481254e1` (refs/heads/arena/cdaf3f98-real-estate)
- **Target URL:** https://real-estate-pro-three.vercel.app
- **Time:** 2026-12-21T16:49:30.620Z
- **Stage outcomes:** Unit = `success` · RLS Integration = `success` · Playwright E2E = `failure` · Post-test Cleanup = `failure`

### Live RLS / Storage / Auth Integration Matrix: 43/43 passed (0 failed)

| Result | Check |
| --- | --- |
| PASS | Auth rejects wrong password with HTTP 400 |
| PASS | Supabase Auth password login succeeds for CI admin |
| PASS | Supabase Auth password login succeeds for CI non-admin |
| PASS | is_admin() true for admin_users member |
| PASS | is_admin() false for non-admin authenticated user |
| PASS | is_admin() false for anon |
| PASS | Anon cannot SELECT admin_users |
| PASS | Admin JWT INSERT creates 4 properties (RLS is_admin) |
| PASS | Trigger auto-generates unique REP-xxxx property codes & slugs |
| PASS | Admin JWT can save private broker details |
| PASS | Admin JWT can INSERT import_batches row |
| PASS | Admin JWT uploads PNG to property-images storage bucket |
| PASS | Admin JWT inserts property_images row |
| PASS | Admin JWT uploads image for sold property |
| PASS | Anon SELECT on seeded rows returns ONLY published+available |
| PASS | URL spoofing ?status=eq.sold as anon still returns [] (RLS enforced) |
| PASS | URL spoofing ?is_published=eq.false as anon returns [] for draft |
| PASS | Anon CAN read property_images for published+available listing |
| PASS | Anon CANNOT read property_images rows of sold/rented/draft listings |
| PASS | Anon CANNOT read property_private_details & secrets never leak in body |
| PASS | Anon INSERT into properties rejected by RLS |
| PASS | Anon UPDATE on properties affects 0 rows |
| PASS | Anon DELETE on properties affects 0 rows |
| PASS | Anon cannot UPDATE site_settings |
| PASS | Anon cannot SELECT import_batches (raw broker messages protected) |
| PASS | Anon cannot upload to property-images storage |
| PASS | Target row price unchanged after anon PATCH attempt |
| PASS | Authenticated NON-ADMIN gets ZERO property_private_details rows |
| PASS | Non-admin filtered broker_phone query leaks nothing |
| PASS | Non-admin authenticated sees ONLY published+available properties (sold/draft hidden) |
| PASS | Non-admin INSERT into properties blocked by RLS |
| PASS | Non-admin UPDATE on properties affects 0 rows |
| PASS | Non-admin cannot read import_batches raw_text |
| PASS | Non-admin cannot INSERT import_batches |
| PASS | Non-admin cannot UPDATE site_settings |
| PASS | Non-admin cannot upload objects to property-images storage |
| PASS | Status 'sold' (is_published=true) hidden from public RLS, kept in DB for admin |
| PASS | Status 'rented' (is_published=true) hidden from public RLS, kept in DB for admin |
| PASS | Status 'reserved' (is_published=true) hidden from public RLS, kept in DB for admin |
| PASS | Status 'unavailable' (is_published=true) hidden from public RLS, kept in DB for admin |
| PASS | Unpublished (is_published=false) hidden from public RLS even when available |
| PASS | Re-publishing available property makes it visible via public RLS again |
| PASS | Admin cleanup DELETE removes all script-created properties from DB |

### Playwright Browser E2E: 11 passed, 5 failed, 0 flaky, 26 skipped

<details><summary>All Playwright test cases (click to expand)</summary>

| Result | Test |
| --- | --- |
| **expected** | 01-public.spec.ts › Homepage renders hero, navigation and available-only catalogue sections |
| **expected** | 01-public.spec.ts › Public catalogue pagination (12 per page) shows ONLY our 15 available+published rows and none of sold/rented/reserved/unavailable/unpublished |
| **expected** | 01-public.spec.ts › Non-available and unpublished slugs & codes return HTTP 404 on public detail URLs |
| **expected** | 01-public.spec.ts › URL spoofing with status=sold and is_published=false cannot override public visibility |
| **expected** | 01-public.spec.ts › Filters: purpose, category, property_type, BHK, furnishing, price range, area range |
| **expected** | 01-public.spec.ts › Interactive filter form UI and quick purpose pills work end-to-end |
| **expected** | 01-public.spec.ts › Search by exact property_code returns 1 exact match; gibberish search shows empty state |
| **unexpected** | 01-public.spec.ts › Sort by price ascending, price descending and area descending orders results accurately |
| **skipped** | 01-public.spec.ts › Grid and List view toggle changes layout while keeping results |
| **skipped** | 01-public.spec.ts › Detail page shows non-null facts only, renders uploaded gallery photos and WhatsApp deep link with Property ID/type/location/price/area, never broker phone or source_message |
| **skipped** | 01-public.spec.ts › Minimal listing detail omits null facts cleanly (no invented BHK/price/floor/furnishing) |
| **skipped** | 01-public.spec.ts › Even when an admin is signed into the same browser, public pages stay restricted to published+available |
| **skipped** | 01-public.spec.ts › Mobile viewport (390x844) renders homepage, catalogue and detail without horizontal overflow |
| **expected** | 02-auth.spec.ts › Unauthenticated users are redirected to /admin/login from every protected admin route |
| **expected** | 02-auth.spec.ts › Forgot password page is public and renders email recovery form |
| **unexpected** | 02-auth.spec.ts › Wrong password shows login error and does not authenticate |
| **skipped** | 02-auth.spec.ts › Non-admin Supabase Auth user CANNOT enter admin panel even with valid credentials |
| **skipped** | 02-auth.spec.ts › Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout |
| **skipped** | 02-auth.spec.ts › Temporary CI admin can log in with password form via UI, access panel sections, and logout |
| **skipped** | 02-auth.spec.ts › Login with ?next= redirect target returns admin to requested protected page |
| **skipped** | 02-auth.spec.ts › Unused helper sanity check (loginAsCiAdmin works cleanly for later suites) |
| **expected** | 03-admin-crud.spec.ts › Dashboard renders all six status metric cards |
| **expected** | 03-admin-crud.spec.ts › Dashboard status counters increase when properties with specific statuses are inserted |
| **unexpected** | 03-admin-crud.spec.ts › Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank |
| **skipped** | 03-admin-crud.spec.ts › Manual create saves unpublished row with blank optional fields left null and private broker fields isolated |
| **skipped** | 03-admin-crud.spec.ts › Multi-image upload to Supabase Storage property-images works and published listing shows photos & non-null facts publicly |
| **skipped** | 03-admin-crud.spec.ts › Edit listing updates title and price publicly; private phone edited in admin stays hidden publicly |
| **skipped** | 03-admin-crud.spec.ts › Admin search by locality/token filters properties list correctly |
| **skipped** | 03-admin-crud.spec.ts › Status changes to sold, rented, reserved, unavailable from admin table hide listing publicly (RLS + 404) while staying in admin & DB; reverting to available restores it |
| **skipped** | 03-admin-crud.spec.ts › Publish / unpublish toggle from admin table controls public visibility independently |
| **skipped** | 03-admin-crud.spec.ts › Bulk actions (status change, publish, unpublish) update selected rows, and published reserved rows are still hidden publicly |
| **skipped** | 03-admin-crud.spec.ts › Admin list filter form (status filter), sort by price and pagination (10 per page) work |
| **unexpected** | 04-importer.spec.ts › Preset: Hinglish mixed batch (3 properties) auto-parses on sample click, phone private, unpublished default |
| **skipped** | 04-importer.spec.ts › Preset: English commercial batch (2 properties) parses rent 35000 (not 450 sq.ft) and sale ₹1.85 Cr |
| **skipped** | 04-importer.spec.ts › Preset: Devanagari हिन्दी batch (2 properties) extracts Hindi numerals, लोकेशन and private phone |
| **skipped** | 04-importer.spec.ts › Preset: minimal incomplete listing never invents listing_type, BHK, furnishing, numeric price or deposit; missing & extracted shown |
| **skipped** | 04-importer.spec.ts › Per-sqft rate only (120/sqft) is never multiplied into total price, shown in warnings |
| **skipped** | 04-importer.spec.ts › Composite English + हिन्दी (Devanagari) + Hinglish pasted message previews 3 accurate drafts |
| **skipped** | 04-importer.spec.ts › User edits drafts in preview, selects only 2 of 3 (one published, one unpublished), imports — excluded draft not created, private phone stays private |
| **skipped** | 04-importer.spec.ts › Importing minimal incomplete preset into DB preserves null/blank fields (never invented) and unpublished |
| **unexpected** | 05-settings.spec.ts › Settings page loads current values and updates WhatsApp number + hero title reflected publicly and restored cleanly |
| **skipped** | 05-settings.spec.ts › Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it |

</details>

### Failing Playwright Tests (5)

#### 01-public.spec.ts › Sort by price ascending, price descending and area descending orders results accurately (`unexpected`)
```
TimeoutError: page.waitForURL: Timeout 45000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
  navigated to "https://real-estate-pro-three.vercel.app/properties?locality=CiLoc5kmspi2"
============================================================

  312 |     await page.goto(`/properties?locality=${locality}`, { waitUntil: 'domcontentloaded' });
  313 |     await page.getByTestId('sort-select').selectOption('price_asc');
> 314 |     await page.waitForURL(/sort=price_asc/);
      |                ^
  315 |     await expect.poll(() => ca
```
#### 02-auth.spec.ts › Wrong password shows login error and does not authenticate (`unexpected`)
```
Error: [2mexpect([22m[31mlocator[39m[2m).[22mtoBeVisible[2m([22m[2m)[22m failed

Locator: getByTestId('login-error')
Expected: visible
Timeout: 25000ms
Error: element(s) not found

Call log:
[2m  - Expect "toBeVisible" getByTestId('login-error') with timeout 25000ms[22m
[2m  - waiting for getByTestId('login-error')[22m
[2m    - waiting for "https://real-estate-pro-three.vercel.app/admin/login?email=ci-admin-27f87896e7%40example.com&password=DefinitelyWrongPass%2198765" navigation to finish...[22m
[2m    - navigated to "https://real-estate-pro-three.vercel.app/admin/login?email
```
#### 03-admin-crud.spec.ts › Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank (`unexpected`)
```
Error: [2mexpect([22m[31mlocator[39m[2m).[22mtoContainText[2m([22m[32mexpected[39m[2m)[22m failed

Locator: getByTestId('editor-error')
Expected substring: [32m"choose Sale, Rent or Lease"[39m
Received string:    [31m"Validation error (title): Title is required (at least 2 characters)"[39m
Timeout: 25000ms

Call log:
[2m  - Expect "toContainText" getByTestId('editor-error') with timeout 25000ms[22m
[2m  - waiting for getByTestId('editor-error')[22m
[2m    54 × locator resolved to <div role="alert" data-testid="editor-error" class="rounded-xl border border-rose-200 bg-rose-
```
#### 04-importer.spec.ts › Preset: Hinglish mixed batch (3 properties) auto-parses on sample click, phone private, unpublished default (`unexpected`)
```
TimeoutError: page.waitForURL: Timeout 35000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================

   at helpers.ts:62

  60 |   await page.getByTestId('login-password').fill(password);
  61 |   await page.getByTestId('login-submit').click();
> 62 |   await page.waitForURL(
     |              ^
  63 |     (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
  64 |     { timeout: 35_000 },
  65 |   );
    at loginWithPassword (/home/runner/work
```
#### 05-settings.spec.ts › Settings page loads current values and updates WhatsApp number + hero title reflected publicly and restored cleanly (`unexpected`)
```
TimeoutError: page.waitForURL: Timeout 35000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================

   at helpers.ts:62

  60 |   await page.getByTestId('login-password').fill(password);
  61 |   await page.getByTestId('login-submit').click();
> 62 |   await page.waitForURL(
     |              ^
  63 |     (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
  64 |     { timeout: 35_000 },
  65 |   );
    at loginWithPassword (/home/runner/work
```

### Cleanup Verification
- ok: `false`, deletedUsers: 2, deletedProperties: 0, errors: `["listUsers: Database error finding users"]`
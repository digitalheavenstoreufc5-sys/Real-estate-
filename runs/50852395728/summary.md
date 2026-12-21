## Live Verification Report — Run 50852395728

- **Commit:** `fedda2ab14540b79227c3a2a13e2ed8f432fb7f7` (refs/heads/arena/cdaf3f98-real-estate)
- **Target URL:** https://real-estate-pro-three.vercel.app
- **Time:** 2026-12-21T17:06:31.807Z
- **Stage outcomes:** Unit = `success` · RLS Integration = `success` · Playwright E2E = `failure` · Post-test Cleanup = `success`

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

### Playwright Browser E2E: 32 passed, 3 failed, 0 flaky, 7 skipped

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
| **expected** | 01-public.spec.ts › Sort by price ascending, price descending and area descending orders results accurately |
| **expected** | 01-public.spec.ts › Grid and List view toggle changes layout while keeping results |
| **expected** | 01-public.spec.ts › Detail page shows non-null facts only, renders uploaded gallery photos and WhatsApp deep link with Property ID/type/location/price/area, never broker phone or source_message |
| **expected** | 01-public.spec.ts › Minimal listing detail omits null facts cleanly (no invented BHK/price/floor/furnishing) |
| **expected** | 01-public.spec.ts › Even when an admin is signed into the same browser, public pages stay restricted to published+available |
| **expected** | 01-public.spec.ts › Mobile viewport (390x844) renders homepage, catalogue and detail without horizontal overflow |
| **expected** | 02-auth.spec.ts › Unauthenticated users are redirected to /admin/login from every protected admin route |
| **expected** | 02-auth.spec.ts › Forgot password page is public and renders email recovery form |
| **expected** | 02-auth.spec.ts › Wrong password shows login error and does not authenticate |
| **expected** | 02-auth.spec.ts › Non-admin Supabase Auth user CANNOT enter admin panel even with valid credentials |
| **unexpected** | 02-auth.spec.ts › Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout |
| **skipped** | 02-auth.spec.ts › Temporary CI admin can log in with password form via UI, access panel sections, and logout |
| **skipped** | 02-auth.spec.ts › Login with ?next= redirect target returns admin to requested protected page |
| **skipped** | 02-auth.spec.ts › Unused helper sanity check (loginAsCiAdmin works cleanly for later suites) |
| **expected** | 03-admin-crud.spec.ts › Dashboard renders all six status metric cards |
| **expected** | 03-admin-crud.spec.ts › Dashboard status counters increase when properties with specific statuses are inserted |
| **expected** | 03-admin-crud.spec.ts › Add form blocks publishing publicly when Sale/Rent/Lease purpose is left blank |
| **expected** | 03-admin-crud.spec.ts › Manual create saves unpublished row with blank optional fields left null and private broker fields isolated |
| **expected** | 03-admin-crud.spec.ts › Multi-image upload to Supabase Storage property-images works and published listing shows photos & non-null facts publicly |
| **expected** | 03-admin-crud.spec.ts › Edit listing updates title and price publicly; private phone edited in admin stays hidden publicly |
| **unexpected** | 03-admin-crud.spec.ts › Admin search by locality/token filters properties list correctly |
| **skipped** | 03-admin-crud.spec.ts › Status changes to sold, rented, reserved, unavailable from admin table hide listing publicly (RLS + 404) while staying in admin & DB; reverting to available restores it |
| **skipped** | 03-admin-crud.spec.ts › Publish / unpublish toggle from admin table controls public visibility independently |
| **skipped** | 03-admin-crud.spec.ts › Bulk actions (status change, publish, unpublish) update selected rows, and published reserved rows are still hidden publicly |
| **skipped** | 03-admin-crud.spec.ts › Admin list filter form (status filter), sort by price and pagination (10 per page) work |
| **expected** | 04-importer.spec.ts › Preset: Hinglish mixed batch (3 properties) auto-parses on sample click, phone private, unpublished default |
| **expected** | 04-importer.spec.ts › Preset: English commercial batch (2 properties) parses rent 35000 (not 450 sq.ft) and sale ₹1.85 Cr |
| **expected** | 04-importer.spec.ts › Preset: Devanagari हिन्दी batch (2 properties) extracts Hindi numerals, लोकेशन and private phone |
| **expected** | 04-importer.spec.ts › Preset: minimal incomplete listing never invents listing_type, BHK, furnishing, numeric price or deposit; missing & extracted shown |
| **expected** | 04-importer.spec.ts › Per-sqft rate only (120/sqft) is never multiplied into total price, shown in warnings |
| **expected** | 04-importer.spec.ts › Composite English + हिन्दी (Devanagari) + Hinglish pasted message previews 3 accurate drafts |
| **expected** | 04-importer.spec.ts › User edits drafts in preview, selects only 2 of 3 (one published, one unpublished), imports — excluded draft not created, private phone stays private |
| **expected** | 04-importer.spec.ts › Importing minimal incomplete preset into DB preserves null/blank fields (never invented) and unpublished |
| **expected** | 05-settings.spec.ts › Settings page loads current values and updates WhatsApp number + hero title reflected publicly and restored cleanly |
| **unexpected** | 05-settings.spec.ts › Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it |

</details>

### Failing Playwright Tests (3)

#### 02-auth.spec.ts › Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout (`unexpected`)
```
Error: magic-link failed: 500 {"error":"Database error finding user"}

   at helpers.ts:107

  105 |   const fnData = await fnRes.json();
  106 |   if (!fnRes.ok || !fnData.hashedToken) {
> 107 |     throw new Error(`magic-link failed: ${fnRes.status} ${JSON.stringify(fnData)}`);
      |           ^
  108 |   }
  109 |   await page.goto(
  110 |     `/auth/callback?token_hash=${encodeURIComponent(fnData.hashedToken)}&type=magiclink&next=/admin`,
    at loginRealAdminViaMagicLink (/home/runner/work/Real-estate-/Real-estate-/tests/e2e/helpers.ts:107:11)
    at /home/runner/work/Real-estate-/Real
```
#### 03-admin-crud.spec.ts › Admin search by locality/token filters properties list correctly (`unexpected`)
```
Error: [2mexpect([22m[31mlocator[39m[2m).[22mtoHaveCount[2m([22m[32mexpected[39m[2m)[22m failed

Locator:  getByTestId('admin-properties-table').locator('tbody tr')
Expected: [32m1[39m
Received: [31m4[39m
Timeout:  25000ms

Call log:
[2m  - Expect "toHaveCount" getByTestId('admin-properties-table').locator('tbody tr') with timeout 25000ms[22m
[2m  - waiting for getByTestId('admin-properties-table').locator('tbody tr')[22m
[2m    54 × locator resolved to 4 elements[22m
[2m       - unexpected value "4"[22m


  250 |     await gotoInteractive(page, `/admin/properties?q=${c
```
#### 05-settings.spec.ts › Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it (`unexpected`)
```
TimeoutError: locator.click: Timeout 25000ms exceeded.
Call log:
[2m  - waiting for locator('#password-form button[type="submit"]')[22m


  187 |     await fillStable(page.locator('#pwd-new'), 'MismatchPasswordA1!x');
  188 |     await fillStable(page.locator('#pwd-confirm'), 'MismatchPasswordB2!y');
> 189 |     await page.locator('#password-form button[type="submit"]').click();
      |                                                                ^
  190 |     await expect(page.locator('#password-form [role="alert"]')).toContainText('Passwords do not match');
  191 |
  192 |     // Real pa
```

### Cleanup Verification
- ok: `true` · workflow cleanup outcome: `success`
- deletedUsers (this cleanup call): 2 · deletedProperties (this cleanup call): 0
- errors: `[]`
- Post-cleanup state verified on live database by Edge Function:
  - `remainingCiAuthUsers`: **0** (target 0)
  - `remainingCiProperties` (title `[CI]%`): **0** (target 0)
  - `remainingCiBatches` (raw_text `%[CI]%`): **0** (target 0)
  - `admin_users` rows: **1** · real admin still in allowlist: **true**
  - Restored `site_settings` → siteName: Real Estate Pro · whatsappNumber: "" · heroTitle: null
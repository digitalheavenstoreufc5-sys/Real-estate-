# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-settings.spec.ts >> Settings — WhatsApp number, public site fields & password change >> Settings page loads current values and updates WhatsApp number + hero title reflected publicly and restored cleanly
- Location: tests/e2e/05-settings.spec.ts:85:3

# Error details

```
Error: Seed insert failed: permission denied for table properties
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - alert [ref=e3]: Dashboard
  - generic [ref=e5]:
    - complementary [ref=e6]:
      - generic [ref=e7]:
        - link "Real Estate Pro Admin Console" [ref=e8] [cursor=pointer]:
          - /url: ""
          - generic [ref=e14]:
            - generic [ref=e15]: Real Estate Pro
            - generic [ref=e16]: Admin Console
        - navigation "Admin navigation" [ref=e17]:
          - link "Dashboard" [ref=e18] [cursor=pointer]:
            - /url: ""
          - link "All Properties" [ref=e24] [cursor=pointer]:
            - /url: /admin/properties
          - link "Add Property" [ref=e26] [cursor=pointer]:
            - /url: /admin/properties/new
          - link "WhatsApp Importer" [ref=e28] [cursor=pointer]:
            - /url: /admin/import
          - link "Settings" [ref=e31] [cursor=pointer]:
            - /url: /admin/settings
          - link "View Public Website" [ref=e36] [cursor=pointer]:
            - /url: /
      - generic [ref=e41]:
        - paragraph [ref=e42]: ci-admin-a05e73c479@example.com
        - button "Sign Out" [ref=e43] [cursor=pointer]
    - main [ref=e47]:
      - generic [ref=e48]:
        - generic [ref=e49]:
          - generic [ref=e50]:
            - heading "Dashboard" [level=1] [ref=e51]
            - paragraph [ref=e52]: Full inventory overview — all statuses and published/unpublished listings appear below.
          - generic [ref=e53]:
            - link "Add Property" [ref=e54] [cursor=pointer]:
              - /url: /admin/properties/new
            - link "WhatsApp Import" [ref=e56] [cursor=pointer]:
              - /url: /admin/import
        - generic [ref=e59]:
          - link [ref=e60] [cursor=pointer]:
            - /url: /admin/properties
            - paragraph [ref=e61]: Total Properties
            - paragraph [ref=e62]: "0"
          - link [ref=e63] [cursor=pointer]:
            - /url: /admin/properties?status=available
            - paragraph [ref=e64]: Available
            - paragraph [ref=e65]: "0"
          - link [ref=e66] [cursor=pointer]:
            - /url: /admin/properties?status=sold
            - paragraph [ref=e67]: Sold
            - paragraph [ref=e68]: "0"
          - link [ref=e69] [cursor=pointer]:
            - /url: /admin/properties?status=rented
            - paragraph [ref=e70]: Rented
            - paragraph [ref=e71]: "0"
          - link [ref=e72] [cursor=pointer]:
            - /url: /admin/properties?status=reserved
            - paragraph [ref=e73]: Reserved
            - paragraph [ref=e74]: "0"
          - link [ref=e75] [cursor=pointer]:
            - /url: /admin/properties?status=unavailable
            - paragraph [ref=e76]: Unavailable
            - paragraph [ref=e77]: "0"
        - generic [ref=e78]:
          - link [ref=e79] [cursor=pointer]:
            - /url: /admin/import
            - generic [ref=e83]:
              - heading "WhatsApp Importer" [level=2] [ref=e84]
              - paragraph [ref=e85]: Paste English, हिन्दी or Hinglish broker messages and import multiple listings in seconds.
          - link [ref=e86] [cursor=pointer]:
            - /url: /admin/properties
            - generic [ref=e92]:
              - heading "Manage Inventory (0 unpublished)" [level=2] [ref=e93]
              - paragraph [ref=e94]: Search & filter every property, change status, publish/unpublish or add photos.
          - link [ref=e95] [cursor=pointer]:
            - /url: /admin/settings
            - generic [ref=e100]:
              - heading "WhatsApp & Site Settings" [level=2] [ref=e101]
              - paragraph [ref=e102]: Set the WhatsApp number used in enquiry buttons and edit homepage headlines.
        - generic [ref=e103]:
          - generic [ref=e104]:
            - heading "Recently Added Properties" [level=2] [ref=e105]
            - link "View all →" [ref=e106] [cursor=pointer]:
              - /url: /admin/properties
          - generic [ref=e107]:
            - text: No properties added yet. Start with
            - link "WhatsApp Import" [ref=e108] [cursor=pointer]:
              - /url: /admin/import
            - text: or
            - link "Add Property" [ref=e109] [cursor=pointer]:
              - /url: /admin/properties/new
            - text: .
```

# Test source

```ts
  1   | import { expect, type Locator, type Page } from '@playwright/test';
  2   | import { createClient, type SupabaseClient } from '@supabase/supabase-js';
  3   | import zlib from 'node:zlib';
  4   | 
  5   | export const SUPABASE_URL =
  6   |   process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eumtjbckdtqkaaakoamu.supabase.co';
  7   | export const PUB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  8   | export const CI_ADMIN_EMAIL = process.env.CI_ADMIN_EMAIL || '';
  9   | export const CI_ADMIN_PASSWORD = process.env.CI_ADMIN_PASSWORD || '';
  10  | export const CI_USER_EMAIL = process.env.CI_USER_EMAIL || '';
  11  | export const CI_USER_PASSWORD = process.env.CI_USER_PASSWORD || '';
  12  | 
  13  | export const REAL_ADMIN_EMAIL = 'digitalheavenstoreufc5@gmail.com';
  14  | 
  15  | let cachedAdminClient: SupabaseClient | null = null;
  16  | 
  17  | /** Service-less CI admin client: signs in via Supabase Auth password grant, so every query goes through real RLS as is_admin(). */
  18  | export async function getCiAdminClient(): Promise<SupabaseClient> {
  19  |   if (cachedAdminClient) return cachedAdminClient;
  20  |   if (!PUB_KEY || !CI_ADMIN_EMAIL || !CI_ADMIN_PASSWORD) {
  21  |     throw new Error('Missing PUB_KEY / CI_ADMIN_EMAIL / CI_ADMIN_PASSWORD env for E2E');
  22  |   }
  23  |   const client = createClient(SUPABASE_URL, PUB_KEY, {
  24  |     auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  25  |   });
  26  |   const { error } = await client.auth.signInWithPassword({
  27  |     email: CI_ADMIN_EMAIL,
  28  |     password: CI_ADMIN_PASSWORD,
  29  |   });
  30  |   if (error) throw new Error(`CI admin sign-in failed in helper: ${error.message}`);
  31  |   cachedAdminClient = client;
  32  |   return client;
  33  | }
  34  | 
  35  | export async function seedProperty(
  36  |   admin: SupabaseClient,
  37  |   row: Record<string, unknown>,
  38  | ): Promise<{ id: string; property_code: string; slug: string }> {
  39  |   const { data, error } = await admin
  40  |     .from('properties')
  41  |     .insert({ status: 'available', is_published: true, listing_type: 'sale', property_type: 'apartment', ...row })
  42  |     .select('id, property_code, slug')
  43  |     .single();
> 44  |   if (error || !data) throw new Error(`Seed insert failed: ${error?.message}`);
      |                             ^ Error: Seed insert failed: permission denied for table properties
  45  |   return data as { id: string; property_code: string; slug: string };
  46  | }
  47  | 
  48  | export async function cleanupRowsByIds(admin: SupabaseClient, ids: string[]) {
  49  |   if (!ids.length) return;
  50  |   await admin.from('properties').delete().in('id', ids);
  51  | }
  52  | 
  53  | export function randomToken(prefix = 'Ci'): string {
  54  |   return `${prefix}${Math.random().toString(36).slice(2, 9)}`;
  55  | }
  56  | 
  57  | /** Navigate and wait until client JS bundles have loaded & hydrated before interacting with React handlers. */
  58  | export async function gotoInteractive(page: Page, url: string) {
  59  |   await page.goto(url, { waitUntil: 'load', timeout: 45_000 });
  60  |   await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
  61  | }
  62  | 
  63  | /** Fill a controlled React input and verify the value sticks (retries if an earlier pre-hydration render overwrote it). */
  64  | export async function fillStable(locator: Locator, value: string) {
  65  |   await locator.waitFor({ state: 'visible', timeout: 20_000 });
  66  |   await expect(async () => {
  67  |     await locator.fill(value);
  68  |     await expect(locator).toHaveValue(value, { timeout: 2_000 });
  69  |   }).toPass({ timeout: 25_000 });
  70  | }
  71  | 
  72  | export async function loginWithPassword(page: Page, email: string, password: string) {
  73  |   await gotoInteractive(page, '/admin/login');
  74  |   await expect(page.getByTestId('login-email')).toBeVisible();
  75  |   await fillStable(page.getByTestId('login-email'), email);
  76  |   await fillStable(page.getByTestId('login-password'), password);
  77  |   await page.getByTestId('login-submit').click();
  78  |   await page.waitForURL(
  79  |     (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
  80  |     { timeout: 45_000 },
  81  |   );
  82  |   await page.waitForLoadState('load').catch(() => undefined);
  83  | }
  84  | 
  85  | export async function loginAsCiAdmin(page: Page) {
  86  |   await loginWithPassword(page, CI_ADMIN_EMAIL, CI_ADMIN_PASSWORD);
  87  | }
  88  | 
  89  | export async function loginRealAdminViaMagicLink(page: Page) {
  90  |   const reqUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  91  |   const reqToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  92  |   if (!reqUrl || !reqToken) throw new Error('OIDC env missing for magic-link test');
  93  |   const oidcRes = await fetch(`${reqUrl}${reqUrl.includes('?') ? '&' : '?'}audience=real-estate-pro-ci`, {
  94  |     headers: { Authorization: `bearer ${reqToken}` },
  95  |   });
  96  |   const oidc = await oidcRes.json();
  97  |   const fnRes = await fetch(
  98  |     `${SUPABASE_URL}/functions/v1/ci-test-auth`,
  99  |     {
  100 |       method: 'POST',
  101 |       headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${oidc.value}` },
  102 |       body: JSON.stringify({ action: 'magic-link' }),
  103 |     },
  104 |   );
  105 |   const fnData = await fnRes.json();
  106 |   if (!fnRes.ok || !fnData.hashedToken) {
  107 |     throw new Error(`magic-link failed: ${fnRes.status} ${JSON.stringify(fnData)}`);
  108 |   }
  109 |   await page.goto(
  110 |     `/auth/callback?token_hash=${encodeURIComponent(fnData.hashedToken)}&type=magiclink&next=/admin`,
  111 |     { waitUntil: 'domcontentloaded' },
  112 |   );
  113 | }
  114 | 
  115 | // --- Minimal valid PNG generator (solid colors, real zlib + CRC32) ---
  116 | const CRC_TABLE = (() => {
  117 |   const table = new Uint32Array(256);
  118 |   for (let n = 0; n < 256; n++) {
  119 |     let c = n;
  120 |     for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  121 |     table[n] = c >>> 0;
  122 |   }
  123 |   return table;
  124 | })();
  125 | 
  126 | function crc32(buf: Buffer): number {
  127 |   let c = 0xffffffff;
  128 |   for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  129 |   return (c ^ 0xffffffff) >>> 0;
  130 | }
  131 | 
  132 | function pngChunk(type: string, data: Buffer): Buffer {
  133 |   const len = Buffer.alloc(4);
  134 |   len.writeUInt32BE(data.length, 0);
  135 |   const typeBuf = Buffer.from(type, 'ascii');
  136 |   const crcBuf = Buffer.alloc(4);
  137 |   crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  138 |   return Buffer.concat([len, typeBuf, data, crcBuf]);
  139 | }
  140 | 
  141 | export function solidPng(width: number, height: number, rgb: [number, number, number]): Buffer {
  142 |   const ihdr = Buffer.alloc(13);
  143 |   ihdr.writeUInt32BE(width, 0);
  144 |   ihdr.writeUInt32BE(height, 4);
```
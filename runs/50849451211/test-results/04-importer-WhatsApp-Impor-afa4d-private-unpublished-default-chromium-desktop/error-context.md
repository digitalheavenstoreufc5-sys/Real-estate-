# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 04-importer.spec.ts >> WhatsApp Importer — English, हिन्दी & Hinglish, preview/edit, never-invented fields, private contacts >> Preset: Hinglish mixed batch (3 properties) auto-parses on sample click, phone private, unpublished default
- Location: tests/e2e/04-importer.spec.ts:46:3

# Error details

```
TimeoutError: page.waitForURL: Timeout 35000ms exceeded.
=========================== logs ===========================
waiting for navigation until "load"
============================================================
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - main [ref=e3]:
    - generic [ref=e4]:
      - generic [ref=e5]:
        - paragraph [ref=e6]: Real Estate Pro
        - heading "Admin Panel" [level=1] [ref=e7]
        - paragraph [ref=e8]: Sign in to manage properties, WhatsApp imports and site settings.
      - generic [ref=e9]:
        - generic [ref=e10]:
          - generic [ref=e11]:
            - generic [ref=e12]: Admin Email
            - textbox "Admin Email" [required] [ref=e13]:
              - /placeholder: admin@example.com
          - generic [ref=e14]:
            - generic [ref=e15]: Password
            - textbox "Password" [required] [ref=e16]:
              - /placeholder: ••••••••
          - alert [ref=e17]: missing email or phone
          - button "Sign In to Admin Panel" [ref=e18] [cursor=pointer]
        - generic [ref=e19]:
          - link "Forgot password?" [ref=e20] [cursor=pointer]:
            - /url: /admin/forgot-password
          - link "← Back to website" [ref=e21] [cursor=pointer]:
            - /url: /
      - paragraph [ref=e22]: Access is restricted to authorised admins via Supabase Auth and server-side allowlist checks.
  - alert [ref=e23]
```

# Test source

```ts
  1   | import { expect, type Page } from '@playwright/test';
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
  44  |   if (error || !data) throw new Error(`Seed insert failed: ${error?.message}`);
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
  57  | export async function loginWithPassword(page: Page, email: string, password: string) {
  58  |   await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  59  |   await page.getByTestId('login-email').fill(email);
  60  |   await page.getByTestId('login-password').fill(password);
  61  |   await page.getByTestId('login-submit').click();
> 62  |   await page.waitForURL(
      |              ^ TimeoutError: page.waitForURL: Timeout 35000ms exceeded.
  63  |     (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
  64  |     { timeout: 35_000 },
  65  |   );
  66  | }
  67  | 
  68  | export async function loginAsCiAdmin(page: Page) {
  69  |   await loginWithPassword(page, CI_ADMIN_EMAIL, CI_ADMIN_PASSWORD);
  70  | }
  71  | 
  72  | export async function loginRealAdminViaMagicLink(page: Page) {
  73  |   const reqUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  74  |   const reqToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  75  |   if (!reqUrl || !reqToken) throw new Error('OIDC env missing for magic-link test');
  76  |   const oidcRes = await fetch(`${reqUrl}${reqUrl.includes('?') ? '&' : '?'}audience=real-estate-pro-ci`, {
  77  |     headers: { Authorization: `bearer ${reqToken}` },
  78  |   });
  79  |   const oidc = await oidcRes.json();
  80  |   const fnRes = await fetch(
  81  |     `${SUPABASE_URL}/functions/v1/ci-test-auth`,
  82  |     {
  83  |       method: 'POST',
  84  |       headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${oidc.value}` },
  85  |       body: JSON.stringify({ action: 'magic-link' }),
  86  |     },
  87  |   );
  88  |   const fnData = await fnRes.json();
  89  |   if (!fnRes.ok || !fnData.hashedToken) {
  90  |     throw new Error(`magic-link failed: ${fnRes.status} ${JSON.stringify(fnData)}`);
  91  |   }
  92  |   await page.goto(
  93  |     `/auth/callback?token_hash=${encodeURIComponent(fnData.hashedToken)}&type=magiclink&next=/admin`,
  94  |     { waitUntil: 'domcontentloaded' },
  95  |   );
  96  | }
  97  | 
  98  | // --- Minimal valid PNG generator (solid colors, real zlib + CRC32) ---
  99  | const CRC_TABLE = (() => {
  100 |   const table = new Uint32Array(256);
  101 |   for (let n = 0; n < 256; n++) {
  102 |     let c = n;
  103 |     for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  104 |     table[n] = c >>> 0;
  105 |   }
  106 |   return table;
  107 | })();
  108 | 
  109 | function crc32(buf: Buffer): number {
  110 |   let c = 0xffffffff;
  111 |   for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  112 |   return (c ^ 0xffffffff) >>> 0;
  113 | }
  114 | 
  115 | function pngChunk(type: string, data: Buffer): Buffer {
  116 |   const len = Buffer.alloc(4);
  117 |   len.writeUInt32BE(data.length, 0);
  118 |   const typeBuf = Buffer.from(type, 'ascii');
  119 |   const crcBuf = Buffer.alloc(4);
  120 |   crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  121 |   return Buffer.concat([len, typeBuf, data, crcBuf]);
  122 | }
  123 | 
  124 | export function solidPng(width: number, height: number, rgb: [number, number, number]): Buffer {
  125 |   const ihdr = Buffer.alloc(13);
  126 |   ihdr.writeUInt32BE(width, 0);
  127 |   ihdr.writeUInt32BE(height, 4);
  128 |   ihdr[8] = 8; // bit depth
  129 |   ihdr[9] = 2; // color type RGB
  130 |   const stride = width * 3 + 1;
  131 |   const raw = Buffer.alloc(stride * height);
  132 |   for (let y = 0; y < height; y++) {
  133 |     const off = y * stride;
  134 |     raw[off] = 0; // filter type 0
  135 |     for (let x = 0; x < width; x++) {
  136 |       const p = off + 1 + x * 3;
  137 |       // subtle checkerboard pattern so each color is a distinct realistic image
  138 |       const mod = (x >> 4) % 2 === (y >> 4) % 2 ? 1 : 0.86;
  139 |       raw[p] = Math.round(rgb[0] * mod);
  140 |       raw[p + 1] = Math.round(rgb[1] * mod);
  141 |       raw[p + 2] = Math.round(rgb[2] * mod);
  142 |     }
  143 |   }
  144 |   const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  145 |   return Buffer.concat([
  146 |     sig,
  147 |     pngChunk('IHDR', ihdr),
  148 |     pngChunk('IDAT', zlib.deflateSync(raw)),
  149 |     pngChunk('IEND', Buffer.alloc(0)),
  150 |   ]);
  151 | }
  152 | 
  153 | export async function expectImageLoads(page: Page, selectorOrTestId = 'gallery-main') {
  154 |   const img = page.getByTestId(selectorOrTestId).locator('img').first();
  155 |   await expect(img).toBeVisible({ timeout: 30_000 });
  156 |   await expect
  157 |     .poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0))
  158 |     .toBe(true);
  159 | }
  160 | 
```
# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Admin authentication, allowlist gating, protected routes and logout >> Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout
- Location: tests/e2e/02-auth.spec.ts:66:3

# Error details

```
Error: magic-link failed: 500 {"error":"Database error finding user"}
```

# Test source

```ts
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
> 107 |     throw new Error(`magic-link failed: ${fnRes.status} ${JSON.stringify(fnData)}`);
      |           ^ Error: magic-link failed: 500 {"error":"Database error finding user"}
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
  145 |   ihdr[8] = 8; // bit depth
  146 |   ihdr[9] = 2; // color type RGB
  147 |   const stride = width * 3 + 1;
  148 |   const raw = Buffer.alloc(stride * height);
  149 |   for (let y = 0; y < height; y++) {
  150 |     const off = y * stride;
  151 |     raw[off] = 0; // filter type 0
  152 |     for (let x = 0; x < width; x++) {
  153 |       const p = off + 1 + x * 3;
  154 |       // subtle checkerboard pattern so each color is a distinct realistic image
  155 |       const mod = (x >> 4) % 2 === (y >> 4) % 2 ? 1 : 0.86;
  156 |       raw[p] = Math.round(rgb[0] * mod);
  157 |       raw[p + 1] = Math.round(rgb[1] * mod);
  158 |       raw[p + 2] = Math.round(rgb[2] * mod);
  159 |     }
  160 |   }
  161 |   const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  162 |   return Buffer.concat([
  163 |     sig,
  164 |     pngChunk('IHDR', ihdr),
  165 |     pngChunk('IDAT', zlib.deflateSync(raw)),
  166 |     pngChunk('IEND', Buffer.alloc(0)),
  167 |   ]);
  168 | }
  169 | 
  170 | export async function expectImageLoads(page: Page, selectorOrTestId = 'gallery-main') {
  171 |   const img = page.getByTestId(selectorOrTestId).locator('img').first();
  172 |   await expect(img).toBeVisible({ timeout: 30_000 });
  173 |   await expect
  174 |     .poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0))
  175 |     .toBe(true);
  176 | }
  177 | 
```
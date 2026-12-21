import { expect, type Locator, type Page } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import zlib from 'node:zlib';

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eumtjbckdtqkaaakoamu.supabase.co';
export const PUB_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
export const CI_ADMIN_EMAIL = process.env.CI_ADMIN_EMAIL || '';
export const CI_ADMIN_PASSWORD = process.env.CI_ADMIN_PASSWORD || '';
export const CI_USER_EMAIL = process.env.CI_USER_EMAIL || '';
export const CI_USER_PASSWORD = process.env.CI_USER_PASSWORD || '';

export const REAL_ADMIN_EMAIL = 'digitalheavenstoreufc5@gmail.com';

let cachedAdminClient: { client: SupabaseClient; mintedAt: number } | null = null;

/** Service-less CI admin client: mints a fresh CI admin JWT via Supabase Auth password grant and pins it
 * in the client's Authorization header so PostgREST/Storage always run as 'authenticated' (is_admin()). */
export async function getCiAdminClient(): Promise<SupabaseClient> {
  if (cachedAdminClient && Date.now() - cachedAdminClient.mintedAt < 10 * 60_000) return cachedAdminClient.client;
  if (!PUB_KEY || !CI_ADMIN_EMAIL || !CI_ADMIN_PASSWORD) {
    throw new Error('Missing PUB_KEY / CI_ADMIN_EMAIL / CI_ADMIN_PASSWORD env for E2E');
  }
  const tokenRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: PUB_KEY,
      Authorization: `Bearer ${PUB_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: CI_ADMIN_EMAIL, password: CI_ADMIN_PASSWORD }),
  });
  const payload = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    error_description?: string;
    msg?: string;
  };
  if (!tokenRes.ok || !payload.access_token) {
    throw new Error(`CI admin sign-in failed in helper: HTTP ${tokenRes.status} ${payload.error_description || payload.msg || ''}`);
  }
  const client = createClient(SUPABASE_URL, PUB_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${payload.access_token}` } },
  });
  cachedAdminClient = { client, mintedAt: Date.now() };
  return client;
}

export async function seedProperty(
  admin: SupabaseClient,
  row: Record<string, unknown>,
): Promise<{ id: string; property_code: string; slug: string }> {
  const { data, error } = await admin
    .from('properties')
    .insert({ status: 'available', is_published: true, listing_type: 'sale', property_type: 'apartment', ...row })
    .select('id, property_code, slug')
    .single();
  if (error || !data) throw new Error(`Seed insert failed: ${error?.message}`);
  return data as { id: string; property_code: string; slug: string };
}

export async function cleanupRowsByIds(admin: SupabaseClient, ids: string[]) {
  if (!ids.length) return;
  await admin.from('properties').delete().in('id', ids);
}

export function randomToken(prefix = 'Ci'): string {
  return `${prefix}${Math.random().toString(36).slice(2, 9)}`;
}

/** Navigate and wait until client JS bundles have loaded & hydrated before interacting with React handlers. */
export async function gotoInteractive(page: Page, url: string) {
  await page.goto(url, { waitUntil: 'load', timeout: 45_000 });
  await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
}

/** Fill a controlled React input and verify the value sticks (retries if an earlier pre-hydration render overwrote it). */
export async function fillStable(locator: Locator, value: string) {
  await locator.waitFor({ state: 'visible', timeout: 20_000 });
  await expect(async () => {
    await locator.fill(value);
    await expect(locator).toHaveValue(value, { timeout: 2_000 });
  }).toPass({ timeout: 25_000 });
}

export async function loginWithPassword(page: Page, email: string, password: string) {
  await gotoInteractive(page, '/admin/login');
  await expect(page.getByTestId('login-email')).toBeVisible();
  await fillStable(page.getByTestId('login-email'), email);
  await fillStable(page.getByTestId('login-password'), password);
  await page.getByTestId('login-submit').click();
  await page.waitForURL(
    (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
    { timeout: 45_000 },
  );
  await page.waitForLoadState('load').catch(() => undefined);
}

export async function loginAsCiAdmin(page: Page) {
  await loginWithPassword(page, CI_ADMIN_EMAIL, CI_ADMIN_PASSWORD);
}

export async function loginRealAdminViaMagicLink(page: Page) {
  const reqUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const reqToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!reqUrl || !reqToken) throw new Error('OIDC env missing for magic-link test');
  const oidcRes = await fetch(`${reqUrl}${reqUrl.includes('?') ? '&' : '?'}audience=real-estate-pro-ci`, {
    headers: { Authorization: `bearer ${reqToken}` },
  });
  const oidc = await oidcRes.json();
  const fnRes = await fetch(
    `${SUPABASE_URL}/functions/v1/ci-test-auth`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${oidc.value}` },
      body: JSON.stringify({ action: 'magic-link' }),
    },
  );
  const fnData = await fnRes.json();
  if (!fnRes.ok || !fnData.hashedToken) {
    throw new Error(`magic-link failed: ${fnRes.status} ${JSON.stringify(fnData)}`);
  }
  await page.goto(
    `/auth/callback?token_hash=${encodeURIComponent(fnData.hashedToken)}&type=magiclink&next=/admin`,
    { waitUntil: 'domcontentloaded' },
  );
}

// --- Minimal valid PNG generator (solid colors, real zlib + CRC32) ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function solidPng(width: number, height: number, rgb: [number, number, number]): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const off = y * stride;
    raw[off] = 0; // filter type 0
    for (let x = 0; x < width; x++) {
      const p = off + 1 + x * 3;
      // subtle checkerboard pattern so each color is a distinct realistic image
      const mod = (x >> 4) % 2 === (y >> 4) % 2 ? 1 : 0.86;
      raw[p] = Math.round(rgb[0] * mod);
      raw[p + 1] = Math.round(rgb[1] * mod);
      raw[p + 2] = Math.round(rgb[2] * mod);
    }
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export async function expectImageLoads(page: Page, selectorOrTestId = 'gallery-main') {
  const img = page.getByTestId(selectorOrTestId).locator('img').first();
  await expect(img).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(() => img.evaluate((el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0))
    .toBe(true);
}

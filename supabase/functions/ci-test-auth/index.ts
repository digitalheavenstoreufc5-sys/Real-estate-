/**
 * CI-only Edge Function for automated E2E testing of this repository.
 *
 * Authentication model:
 * - Supabase gateway JWT verification is disabled for this function (verify_jwt = false)
 *   because GitHub Actions runners present GitHub OIDC tokens, NOT Supabase user JWTs.
 * - Every request MUST carry a valid RS256 GitHub OIDC JWT signed by GitHub's JWKS keys,
 *   with issuer https://token.actions.githubusercontent.com, audience 'real-estate-pro-ci',
 *   repository 'digitalheavenstoreufc5-sys/Real-estate-', ref on allowed branches,
 *   and issued within the last 15 minutes.
 * - Random throwaway @example.com users and passwords are generated at runtime and
 *   returned ONLY in the authenticated HTTPS response to that runner.
 * - Cleanup removes CI-created properties, storage files, import batches, and users.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPECTED_ISS = 'https://token.actions.githubusercontent.com';
const EXPECTED_AUD = 'real-estate-pro-ci';
const EXPECTED_REPO = 'digitalheavenstoreufc5-sys/Real-estate-';
const ALLOWED_REFS = new Set([
  'refs/heads/arena/cdaf3f98-real-estate',
  'refs/heads/main',
]);

interface Jwk {
  kid: string;
  kty: string;
  alg?: string;
  n: string;
  e: string;
  use?: string;
}

let cachedJwks: { keys: Jwk[]; fetchedAt: number } | null = null;

function base64UrlDecode(input: string): Uint8Array {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeJsonSegment<T = Record<string, unknown>>(segment: string): T {
  const bytes = base64UrlDecode(segment);
  const str = new TextDecoder().decode(bytes);
  return JSON.parse(str) as T;
}

async function getJwks(): Promise<Jwk[]> {
  const now = Date.now();
  if (cachedJwks && now - cachedJwks.fetchedAt < 10 * 60 * 1000) return cachedJwks.keys;
  const res = await fetch(`${EXPECTED_ISS}/.well-known/jwks`);
  if (!res.ok) throw new Error(`Failed to fetch GitHub JWKS: ${res.status}`);
  const data = (await res.json()) as { keys: Jwk[] };
  cachedJwks = { keys: data.keys || [], fetchedAt: now };
  return cachedJwks.keys;
}

async function verifyGithubOidc(jwt: string): Promise<Record<string, unknown>> {
  const parts = jwt.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const header = decodeJsonSegment<{ alg?: string; kid?: string }>(parts[0]);
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid signing algorithm');

  const keys = await getJwks();
  const jwk = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) {
    cachedJwks = null;
    const fresh = await getJwks();
    const retry = fresh.find((k) => k.kid === header!.kid);
    if (!retry) throw new Error('Unknown signing key');
    return verifyWithJwk(retry, parts, jwt);
  }
  return verifyWithJwk(jwk, parts, jwt);
}

async function verifyWithJwk(
  jwk: Jwk,
  parts: string[],
  originalJwt: string,
): Promise<Record<string, unknown>> {
  void originalJwt;
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: false },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signingInput = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlDecode(parts[2]);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signingInput);
  if (!valid) throw new Error('Invalid signature');

  const payload = decodeJsonSegment<Record<string, unknown>>(parts[1]);
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.iss !== EXPECTED_ISS) throw new Error('Invalid issuer');
  const aud = payload.aud;
  const audOk = typeof aud === 'string' ? aud === EXPECTED_AUD : Array.isArray(aud) && aud.includes(EXPECTED_AUD);
  if (!audOk) throw new Error('Invalid audience');
  if (payload.repository !== EXPECTED_REPO) throw new Error('Invalid repository');
  if (!ALLOWED_REFS.has(String(payload.ref))) throw new Error('Invalid ref');
  if (typeof payload.exp !== 'number' || payload.exp < nowSec - 60) throw new Error('Token expired');
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 120 || payload.iat < nowSec - 15 * 60) {
    throw new Error('Token outside allowed issuance window');
  }
  return payload;
}

function randomPassword(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let str = '';
  for (const b of bytes) str += alphabet[b % alphabet.length];
  return `${str}aZ9!`;
}

// deno-lint-ignore no-explicit-any
type AdminClient = ReturnType<typeof createClient<any>>;

async function cleanupCiData(supabase: AdminClient): Promise<{ deletedUsers: number; deletedProperties: number }> {
  const { data: listData } = await supabase.auth.admin.listUsers({ perPage: 1000, page: 1 });
  const ciUsers = (listData?.users ?? []).filter(
    (u) => u.email && u.email.startsWith('ci-') && u.email.endsWith('@example.com'),
  );
  const ciIds = ciUsers.map((u) => u.id);

  // Find test properties (created by CI users, titled [CI]..., or tagged is_demo if explicitly test-run)
  const { data: byOwner } = ciIds.length
    ? await supabase.from('properties').select('id, property_code').in('created_by', ciIds)
    : { data: [] as { id: string; property_code: string }[] };
  const { data: byTitle } = await supabase
    .from('properties')
    .select('id, property_code')
    .like('title', '[CI]%');

  const propIds = Array.from(new Set([...(byOwner ?? []).map((p) => p.id), ...(byTitle ?? []).map((p) => p.id)]));

  let storagePaths: string[] = [];
  if (propIds.length) {
    const { data: imgs } = await supabase
      .from('property_images')
      .select('storage_path')
      .in('property_id', propIds);
    storagePaths = (imgs ?? []).map((r) => r.storage_path).filter(Boolean);
    for (let i = 0; i < storagePaths.length; i += 50) {
      await supabase.storage.from('property-images').remove(storagePaths.slice(i, i + 50));
    }
    await supabase.from('properties').delete().in('id', propIds);
  }

  if (ciIds.length) {
    await supabase.from('import_batches').delete().in('created_by', ciIds);
    // Remove any orphaned storage files in CI user folders (best effort).
    for (const id of ciIds) {
      const { data: files } = await supabase.storage.from('property-images').list(id, { limit: 100 });
      if (files && files.length) {
        await supabase.storage.from('property-images').remove(files.map((f) => `${id}/${f.name}`));
      }
    }
    for (const u of ciUsers) {
      await supabase.auth.admin.deleteUser(u.id);
    }
  }

  return { deletedUsers: ciUsers.length, deletedProperties: propIds.length };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, content-type',
  };

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  }

  const authHeader = req.headers.get('Authorization') || req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return new Response(JSON.stringify({ error: 'Missing bearer token' }), { status: 401, headers: corsHeaders });
  }

  try {
    await verifyGithubOidc(token);
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Unauthorized CI identity', detail: String((err as Error).message || err) }), {
      status: 401,
      headers: corsHeaders,
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let body: { action?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  if (body.action === 'cleanup') {
    const result = await cleanupCiData(supabase);
    return new Response(JSON.stringify({ ok: true, ...result }), { status: 200, headers: corsHeaders });
  }

  if (body.action === 'provision') {
    // Clean stale users from any interrupted prior runs before creating fresh ones.
    await cleanupCiData(supabase);
    const runTag = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    const adminEmail = `ci-admin-${runTag}@example.com`;
    const userEmail = `ci-user-${runTag}@example.com`;
    const adminPassword = randomPassword();
    const userPassword = randomPassword();

    const { data: adminCreated, error: adminErr } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: 'CI Test Admin', ci_test: true },
    });
    if (adminErr || !adminCreated?.user) {
      return new Response(JSON.stringify({ error: 'Failed to create CI admin', detail: adminErr?.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const { data: userCreated, error: userErr } = await supabase.auth.admin.createUser({
      email: userEmail,
      password: userPassword,
      email_confirm: true,
      user_metadata: { full_name: 'CI Non-Admin User', ci_test: true },
    });
    if (userErr || !userCreated?.user) {
      await supabase.auth.admin.deleteUser(adminCreated.user.id);
      return new Response(JSON.stringify({ error: 'Failed to create CI non-admin user', detail: userErr?.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    const { error: roleErr } = await supabase.from('admin_users').insert({ user_id: adminCreated.user.id });
    if (roleErr) {
      await supabase.auth.admin.deleteUser(userCreated.user.id);
      await supabase.auth.admin.deleteUser(adminCreated.user.id);
      return new Response(JSON.stringify({ error: 'Failed to grant CI admin role', detail: roleErr.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        runTag,
        adminEmail,
        adminPassword,
        userEmail,
        userPassword,
        adminUserId: adminCreated.user.id,
        nonAdminUserId: userCreated.user.id,
      }),
      { status: 200, headers: corsHeaders },
    );
  }

  return new Response(JSON.stringify({ error: 'Unknown action' }), { status: 400, headers: corsHeaders });
});

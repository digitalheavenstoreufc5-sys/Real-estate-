/**
 * Temporary CI-only Edge Function for automated verification of this repository.
 * Removed from production after verification. Requires a valid GitHub Actions OIDC RS256 JWT
 * from GitHub JWKS for repository digitalheavenstoreufc5-sys/Real-estate- and audience real-estate-pro-ci.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';

const EXPECTED_ISS = 'https://token.actions.githubusercontent.com';
const EXPECTED_AUD = 'real-estate-pro-ci';
const EXPECTED_REPO = 'digitalheavenstoreufc5-sys/Real-estate-';
const ALLOWED_REFS = new Set(['refs/heads/arena/cdaf3f98-real-estate', 'refs/heads/main']);
const REAL_ADMIN_EMAIL = 'digitalheavenstoreufc5@gmail.com';
const REAL_ADMIN_USER_ID = 'e6a50694-73c8-445c-9d13-986932c182fc';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Jwk { kid: string; kty: string; n: string; e: string }
let cachedJwks: { keys: Jwk[]; fetchedAt: number } | null = null;

function b64url(input: string): Uint8Array {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const bin = atob(input.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function asciiBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}
const decodeJson = <T>(s: string): T => {
  const bytes = b64url(s);
  let pct = '';
  for (let i = 0; i < bytes.length; i++) pct += '%' + bytes[i].toString(16).padStart(2, '0');
  return JSON.parse(decodeURIComponent(pct)) as T;
};

async function getJwks(force = false): Promise<Jwk[]> {
  const now = Date.now();
  if (!force && cachedJwks && now - cachedJwks.fetchedAt < 600_000) return cachedJwks.keys;
  const res = await fetch(`${EXPECTED_ISS}/.well-known/jwks`);
  if (!res.ok) throw new Error(`JWKS fetch failed: ${res.status}`);
  const data = (await res.json()) as { keys: Jwk[] };
  cachedJwks = { keys: data.keys || [], fetchedAt: now };
  return cachedJwks.keys;
}

async function verifyOidc(jwt: string): Promise<void> {
  const parts = jwt.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const header = decodeJson<{ alg?: string; kid?: string }>(parts[0]);
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Invalid alg');
  let jwk = (await getJwks()).find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) jwk = (await getJwks(true)).find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) throw new Error('Unknown key');
  const key = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: false },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const ok = await crypto.subtle.verify({ name: 'RSASSA-PKCS1-v1_5' }, key, b64url(parts[2]), asciiBytes(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error('Bad signature');
  const p = decodeJson<Record<string, unknown>>(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (p.iss !== EXPECTED_ISS) throw new Error('Issuer');
  const aud = p.aud;
  if (!(typeof aud === 'string' ? aud === EXPECTED_AUD : Array.isArray(aud) && aud.includes(EXPECTED_AUD))) throw new Error('Aud');
  if (p.repository !== EXPECTED_REPO) throw new Error('Repo');
  if (!ALLOWED_REFS.has(String(p.ref))) throw new Error('Ref');
  if (typeof p.exp !== 'number' || p.exp < now - 60) throw new Error('Expired');
  if (typeof p.iat !== 'number' || p.iat > now + 120 || p.iat < now - 900) throw new Error('Iat');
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
type Client = ReturnType<typeof createClient<any>>;

async function cleanup(supabase: Client, body: { userIds?: unknown; restoreSettings?: Record<string, unknown> }) {
  const errors: string[] = [];
  const given = Array.isArray(body.userIds)
    ? body.userIds.map(String).filter((x) => UUID_RE.test(x) && x !== REAL_ADMIN_USER_ID)
    : [];

  const { data: rpcData, error: rpcErr } = await supabase.rpc('_ci_list_ci_user_ids');
  if (rpcErr) errors.push(`rpc _ci_list_ci_user_ids: ${rpcErr.message}`);
  const fromRpc: string[] = Array.isArray(rpcData)
    ? rpcData.map((r: { id?: string }) => String(r?.id || '')).filter((x) => UUID_RE.test(x))
    : [];
  const ciIds = Array.from(new Set([...given, ...fromRpc])).filter((id) => id !== REAL_ADMIN_USER_ID);

  const { data: byOwner, error: oErr } = ciIds.length
    ? await supabase.from('properties').select('id').in('created_by', ciIds)
    : { data: [] as { id: string }[], error: null };
  if (oErr) errors.push(`byOwner: ${oErr.message}`);
  const { data: byTitle, error: tErr } = await supabase.from('properties').select('id').like('title', '[CI]%');
  if (tErr) errors.push(`find props: ${tErr.message}`);
  const propIds = Array.from(new Set([...(byOwner ?? []).map((p) => p.id), ...(byTitle ?? []).map((p) => p.id)]));

  if (propIds.length) {
    const { data: imgs } = await supabase.from('property_images').select('storage_path').in('property_id', propIds);
    const paths = (imgs ?? []).map((r) => r.storage_path).filter(Boolean);
    for (let i = 0; i < paths.length; i += 50) {
      const { error } = await supabase.storage.from('property-images').remove(paths.slice(i, i + 50));
      if (error) errors.push(`storage remove: ${error.message}`);
    }
    await supabase.from('property_private_details').delete().in('property_id', propIds);
    await supabase.from('property_images').delete().in('property_id', propIds);
    const { error } = await supabase.from('properties').delete().in('id', propIds);
    if (error) errors.push(`delete props: ${error.message}`);
  }

  if (ciIds.length) {
    const { error } = await supabase.from('import_batches').delete().in('created_by', ciIds);
    if (error) errors.push(`delete batches by owner: ${error.message}`);
  }
  {
    const { error } = await supabase.from('import_batches').delete().ilike('raw_text', '%[CI]%');
    if (error) errors.push(`delete batches by text: ${error.message}`);
  }

  // Remove orphaned storage folders of deleted CI properties (folders named by UUID not belonging to any live property).
  const { data: surviving } = await supabase.from('properties').select('id');
  const survivingIds = new Set((surviving ?? []).map((p) => p.id));
  const { data: folders } = await supabase.storage.from('property-images').list('', { limit: 1000 });
  for (const f of folders ?? []) {
    if (UUID_RE.test(f.name) && !survivingIds.has(f.name)) {
      const { data: files } = await supabase.storage.from('property-images').list(f.name, { limit: 1000 });
      const paths = (files ?? []).map((x) => `${f.name}/${x.name}`);
      if (paths.length) {
        const { error } = await supabase.storage.from('property-images').remove(paths);
        if (error) errors.push(`orphan storage remove: ${error.message}`);
      }
    }
  }

  if (body.restoreSettings && typeof body.restoreSettings === 'object') {
    const allowed = ['site_name', 'tagline', 'whatsapp_number', 'contact_email', 'contact_address', 'business_hours', 'hero_title', 'hero_subtitle'];
    const patch: Record<string, unknown> = {};
    for (const k of allowed) if (k in body.restoreSettings) patch[k] = body.restoreSettings[k];
    if (Object.keys(patch).length) {
      patch.updated_at = new Date().toISOString();
      const { error } = await supabase.from('site_settings').update(patch).eq('id', 1);
      if (error) errors.push(`restore settings: ${error.message}`);
    }
  }

  for (const id of ciIds) {
    await supabase.from('admin_users').delete().eq('user_id', id);
  }
  for (const id of ciIds) {
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) {
      // Only treat as error if user actually still exists via rpc check later.
      errors.push(`deleteUser ${id}: ${error.message}`);
    }
  }

  // Verification pass (post-deletion): filter out users whose deleteUser raced/reported already-deleted.
  const { data: afterRpc, error: afterRpcErr } = await supabase.rpc('_ci_list_ci_user_ids');
  if (afterRpcErr) errors.push(`verify rpc: ${afterRpcErr.message}`);
  const remainingUserIds = Array.isArray(afterRpc)
    ? afterRpc.map((r: { id?: string }) => String(r?.id || ''))
    : [];

  const remainingErrors = errors.filter((e) => {
    if (!e.startsWith('deleteUser ')) return true;
    const uid = e.slice('deleteUser '.length).split(':')[0];
    return remainingUserIds.includes(uid);
  });
  if (remainingUserIds.length > 0) remainingErrors.push(`Leftover CI auth users: ${remainingUserIds.length}`);

  const { count: ciPropsCount } = await supabase.from('properties').select('id', { count: 'exact', head: true }).like('title', '[CI]%');
  const { count: ciBatchesCount } = await supabase.from('import_batches').select('id', { count: 'exact', head: true }).ilike('raw_text', '%[CI]%');
  const { data: admins } = await supabase.from('admin_users').select('user_id');
  const { data: settingsRow } = await supabase
    .from('site_settings')
    .select('site_name, whatsapp_number, hero_title')
    .eq('id', 1)
    .single();

  const verified = {
    remainingCiAuthUsers: remainingUserIds.length,
    remainingCiProperties: ciPropsCount ?? null,
    remainingCiBatches: ciBatchesCount ?? null,
    adminUsersCount: admins?.length ?? null,
    realAdminStillAdmin: (admins || []).some((a: { user_id: string }) => a.user_id === REAL_ADMIN_USER_ID),
    siteName: settingsRow?.site_name ?? null,
    whatsappNumber: settingsRow?.whatsapp_number ?? null,
    heroTitle: settingsRow?.hero_title ?? null,
  };

  return { deletedUsers: ciIds.length, deletedProperties: propIds.length, errors: remainingErrors, verified };
}

Deno.serve(async (req: Request) => {
  const headers = { 'Content-Type': 'application/json' };
  if (req.method !== 'POST') return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers });
  const h = req.headers.get('Authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) return new Response(JSON.stringify({ error: 'Missing token' }), { status: 401, headers });
  try {
    await verifyOidc(token);
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Unauthorized CI identity', detail: String((e as Error)?.message || e) }), { status: 401, headers });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { autoRefreshToken: false, persistSession: false } });
  // deno-lint-ignore no-explicit-any
  let body: Record<string, any> = {};
  try { body = await req.json(); } catch { body = {}; }

  if (body.action === 'cleanup') {
    const r = await cleanup(supabase, body);
    return new Response(JSON.stringify({ ok: r.errors.length === 0, ...r }), { status: r.errors.length ? 500 : 200, headers });
  }

  if (body.action === 'magic-link') {
    const { data, error } = await supabase.auth.admin.generateLink({ type: 'magiclink', email: REAL_ADMIN_EMAIL });
    if (error || !data?.properties?.hashed_token) {
      return new Response(JSON.stringify({ error: error?.message || 'No hashed_token' }), { status: 500, headers });
    }
    return new Response(JSON.stringify({ ok: true, email: REAL_ADMIN_EMAIL, hashedToken: data.properties.hashed_token }), { status: 200, headers });
  }

  if (body.action === 'provision') {
    const runTag = crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    const adminEmail = `ci-admin-${runTag}@example.com`;
    const userEmail = `ci-user-${runTag}@example.com`;
    const adminPassword = randomPassword();
    const userPassword = randomPassword();
    const { data: a, error: aErr } = await supabase.auth.admin.createUser({ email: adminEmail, password: adminPassword, email_confirm: true, user_metadata: { full_name: 'CI Test Admin', ci_test: true } });
    if (aErr || !a?.user) return new Response(JSON.stringify({ error: aErr?.message || 'create admin failed' }), { status: 500, headers });
    const { data: u, error: uErr } = await supabase.auth.admin.createUser({ email: userEmail, password: userPassword, email_confirm: true, user_metadata: { full_name: 'CI Non-Admin', ci_test: true } });
    if (uErr || !u?.user) {
      await supabase.auth.admin.deleteUser(a.user.id);
      return new Response(JSON.stringify({ error: uErr?.message || 'create user failed' }), { status: 500, headers });
    }
    const { error: rErr } = await supabase.from('admin_users').insert({ user_id: a.user.id });
    if (rErr) {
      await supabase.auth.admin.deleteUser(u.user.id);
      await supabase.auth.admin.deleteUser(a.user.id);
      return new Response(JSON.stringify({ error: rErr.message }), { status: 500, headers });
    }
    return new Response(JSON.stringify({ ok: true, runTag, adminEmail, adminPassword, userEmail, userPassword, adminUserId: a.user.id, nonAdminUserId: u.user.id }), { status: 200, headers });
  }

  return new Response(JSON.stringify({ error: 'Unknown action' }), { status: 400, headers });
});

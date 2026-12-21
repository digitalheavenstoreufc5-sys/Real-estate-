/**
 * Live integration + RLS + Storage security matrix against production Supabase.
 * Executed on GitHub Actions using ONLY the public publishable key and short-lived
 * user JWTs for temporary CI accounts provisioned via OIDC. Creates only [CI] rows
 * and deletes everything it creates.
 */
import fs from 'node:fs';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eumtjbckdtqkaaakoamu.supabase.co';
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
const ADMIN_EMAIL = process.env.CI_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.CI_ADMIN_PASSWORD || '';
const USER_EMAIL = process.env.CI_USER_EMAIL || '';
const USER_PASSWORD = process.env.CI_USER_PASSWORD || '';

const results = [];
function check(name, passed, detail = '') {
  results.push({ name, passed: Boolean(passed), detail: String(detail).slice(0, 600) });
  console.log(`${passed ? 'PASS' : 'FAIL'} - ${name}${detail ? ` (${String(detail).slice(0, 160)})` : ''}`);
}

async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { apikey: PUBLIC_KEY, ...(opts.headers || {}) },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: res.status, body, text };
}

async function signIn(email, password) {
  const r = await jsonFetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { token: r.status === 200 && r.body?.access_token ? r.body.access_token : null, status: r.status };
}

const asUser = (token, extra = {}) => ({
  Authorization: `Bearer ${token || PUBLIC_KEY}`,
  ...extra,
});

async function main() {
  if (!PUBLIC_KEY) throw new Error('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY required');

  // 1. Auth
  const badLogin = await signIn(ADMIN_EMAIL, 'WrongPassword!000');
  check('Auth rejects wrong password with HTTP 400', badLogin.status === 400, `status=${badLogin.status}`);

  const adminSess = await signIn(ADMIN_EMAIL, ADMIN_PASSWORD);
  const nonAdminSess = await signIn(USER_EMAIL, USER_PASSWORD);
  check('Supabase Auth password login succeeds for CI admin', Boolean(adminSess.token), `status=${adminSess.status}`);
  check('Supabase Auth password login succeeds for CI non-admin', Boolean(nonAdminSess.token), `status=${nonAdminSess.status}`);
  const adminJwt = adminSess.token;
  const nonAdminJwt = nonAdminSess.token;
  if (!adminJwt || !nonAdminJwt) throw new Error('Cannot continue without JWTs');

  // 2. is_admin RPC & admin_users table
  const rpc = async (tok) => jsonFetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, {
    method: 'POST', headers: asUser(tok, { 'Content-Type': 'application/json' }), body: '{}',
  });
  check('is_admin() true for admin_users member', (await rpc(adminJwt)).body === true);
  check('is_admin() false for non-admin authenticated user', (await rpc(nonAdminJwt)).body === false);
  check('is_admin() false for anon', (await rpc(null)).body === false);

  const anonAdminUsers = await jsonFetch(`${SUPABASE_URL}/rest/v1/admin_users?select=user_id`);
  check('Anon cannot SELECT admin_users', anonAdminUsers.status >= 400, `status=${anonAdminUsers.status}`);

  // 3. Seed test properties via admin JWT
  const seedRows = [
    { title: '[CI] RLS Published Available', listing_type: 'sale', property_type: 'apartment', category: 'residential', status: 'available', is_published: true, price: 7500000, area_sqft: 1100 },
    { title: '[CI] RLS Sold Published', listing_type: 'sale', property_type: 'apartment', category: 'residential', status: 'sold', is_published: true, price: 7600000, area_sqft: 1100 },
    { title: '[CI] RLS Rented Published', listing_type: 'rent', property_type: 'shop', category: 'commercial', status: 'rented', is_published: true, price: 30000, area_sqft: 600 },
    { title: '[CI] RLS Draft Available', listing_type: 'rent', property_type: 'office', category: 'commercial', status: 'available', is_published: false, price: 45000, area_sqft: 800 },
  ];
  const createdRes = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?select=id,property_code,status,is_published,slug`, {
    method: 'POST',
    headers: asUser(adminJwt, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify(seedRows),
  });
  check('Admin JWT INSERT creates 4 properties (RLS is_admin)', createdRes.status === 201 && createdRes.body?.length === 4, `${createdRes.status} ${createdRes.text.slice(0, 160)}`);
  if (createdRes.status !== 201 || createdRes.body?.length !== 4) throw new Error('Seed insert failed');

  const [availRow, soldRow, rentedRow, draftRow] = createdRes.body;
  const allIds = createdRes.body.map((r) => r.id);
  const codes = createdRes.body.map((r) => r.property_code);
  check('Trigger auto-generates unique REP-xxxx property codes & slugs', codes.every((c) => /^REP-\d+$/.test(c)) && new Set(codes).size === 4 && createdRes.body.every((r) => r.slug?.includes(r.property_code.toLowerCase())), codes.join(', '));

  // Private details + import batch
  const privRes = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_private_details`, {
    method: 'POST',
    headers: asUser(adminJwt, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ property_id: availRow.id, broker_name: 'RLS Secret Broker', broker_phone: '9876500099', owner_phone: '9876500088', internal_notes: 'PRIVATE NOTE DO NOT LEAK', source_message: 'SECRET RAW WHATSAPP MESSAGE XYZ' }),
  });
  check('Admin JWT can save private broker details', privRes.status === 201, `status=${privRes.status}`);

  const batchIns = await jsonFetch(`${SUPABASE_URL}/rest/v1/import_batches`, {
    method: 'POST',
    headers: asUser(adminJwt, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
    body: JSON.stringify({ created_by: undefined, raw_text: '[CI] RLS integration batch test', property_count: 1 }),
  });
  const batchId = Array.isArray(batchIns.body) ? batchIns.body[0]?.id : null;
  check('Admin JWT can INSERT import_batches row', batchIns.status === 201 && Boolean(batchId), `status=${batchIns.status}`);

  // Storage upload
  const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7+1ioAAAAASUVORK5CYII=', 'base64');
  const storagePath = `${availRow.id}/rls-test.png`;
  const adminUpload = await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${storagePath}`, {
    method: 'POST', headers: asUser(adminJwt, { 'Content-Type': 'image/png' }), body: tinyPng,
  });
  check('Admin JWT uploads PNG to property-images storage bucket', adminUpload.status === 200, `status=${adminUpload.status}`);

  const imgRowRes = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_images`, {
    method: 'POST',
    headers: asUser(adminJwt, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ property_id: availRow.id, storage_path: storagePath, url: `${SUPABASE_URL}/storage/v1/object/public/property-images/${storagePath}`, sort_order: 0 }),
  });
  check('Admin JWT inserts property_images row', imgRowRes.status === 201, `status=${imgRowRes.status}`);

  // Sold property image metadata (to prove images of sold property are RLS-hidden)
  const soldImgPath = `${soldRow.id}/sold-only.png`;
  const soldUp = await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${soldImgPath}`, {
    method: 'POST', headers: asUser(adminJwt, { 'Content-Type': 'image/png' }), body: tinyPng,
  });
  await jsonFetch(`${SUPABASE_URL}/rest/v1/property_images`, {
    method: 'POST',
    headers: asUser(adminJwt, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ property_id: soldRow.id, storage_path: soldImgPath, url: `${SUPABASE_URL}/storage/v1/object/public/property-images/${soldImgPath}`, sort_order: 0 }),
  });
  check('Admin JWT uploads image for sold property', soldUp.status === 200, `status=${soldUp.status}`);

  // === ANON RLS ===
  const inClause = `title=in.(\"[CI] RLS Published Available\",\"[CI] RLS Sold Published\",\"[CI] RLS Rented Published\",\"[CI] RLS Draft Available\")`;
  const anonProps = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?${inClause}&select=id,status,is_published`);
  check('Anon SELECT on seeded rows returns ONLY published+available', anonProps.status === 200 && Array.isArray(anonProps.body) && anonProps.body.length === 1 && anonProps.body[0].id === availRow.id, JSON.stringify(anonProps.body));

  const spoofSold = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${soldRow.id}&status=eq.sold&select=id,status`);
  check('URL spoofing ?status=eq.sold as anon still returns [] (RLS enforced)', Array.isArray(spoofSold.body) && spoofSold.body.length === 0, `status=${spoofSold.status}`);

  const spoofDraft = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${draftRow.id}&is_published=eq.false&select=id,is_published`);
  check('URL spoofing ?is_published=eq.false as anon returns [] for draft', Array.isArray(spoofDraft.body) && spoofDraft.body.length === 0);

  const anonImgAvail = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_images?property_id=eq.${availRow.id}&select=id,url`);
  check('Anon CAN read property_images for published+available listing', anonImgAvail.status === 200 && anonImgAvail.body?.length === 1, `count=${anonImgAvail.body?.length}`);

  const anonImgSold = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_images?property_id=in.(${soldRow.id},${rentedRow.id},${draftRow.id})&select=id`);
  check('Anon CANNOT read property_images rows of sold/rented/draft listings', Array.isArray(anonImgSold.body) && anonImgSold.body.length === 0, JSON.stringify(anonImgSold.body));

  const anonPriv = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_private_details?select=*`);
  check('Anon CANNOT read property_private_details & secrets never leak in body', anonPriv.status >= 400 && !anonPriv.text.includes('9876500099') && !anonPriv.text.includes('SECRET RAW'), `status=${anonPriv.status}`);

  const anonIns = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '[CI] Anon Hack', listing_type: 'sale' }),
  });
  check('Anon INSERT into properties rejected by RLS', anonIns.status >= 400, `status=${anonIns.status}`);

  const anonUpd = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ price: 1 }),
  });
  check('Anon UPDATE on properties affects 0 rows', (Array.isArray(anonUpd.body) && anonUpd.body.length === 0) || anonUpd.status >= 400, `status=${anonUpd.status}`);

  const anonDel = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
    method: 'DELETE', headers: { Prefer: 'return=representation' },
  });
  check('Anon DELETE on properties affects 0 rows', (Array.isArray(anonDel.body) && anonDel.body.length === 0) || anonDel.status >= 400, `status=${anonDel.status}`);

  const anonSettingsUpd = await jsonFetch(`${SUPABASE_URL}/rest/v1/site_settings?id=eq.1`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ whatsapp_number: '910000000099' }),
  });
  check('Anon cannot UPDATE site_settings', (Array.isArray(anonSettingsUpd.body) && anonSettingsUpd.body.length === 0) || anonSettingsUpd.status >= 400, `status=${anonSettingsUpd.status}`);

  const anonBatches = await jsonFetch(`${SUPABASE_URL}/rest/v1/import_batches?select=*`);
  check('Anon cannot SELECT import_batches (raw broker messages protected)', anonBatches.status >= 400 || (Array.isArray(anonBatches.body) && anonBatches.body.length === 0), `status=${anonBatches.status}`);

  const anonStorageUp = await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${draftRow.id}/anon-hack.png`, {
    method: 'POST', headers: { apikey: PUBLIC_KEY, 'Content-Type': 'image/png' }, body: tinyPng,
  });
  check('Anon cannot upload to property-images storage', anonStorageUp.status >= 400, `status=${anonStorageUp.status}`);

  const afterTamper = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}&select=price`);
  check('Target row price unchanged after anon PATCH attempt', Number(afterTamper.body?.[0]?.price) === 7500000, JSON.stringify(afterTamper.body));

  // === NON-ADMIN AUTHENTICATED RLS ===
  const nonAdminPriv = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_private_details?select=*`, { headers: asUser(nonAdminJwt) });
  check('Authenticated NON-ADMIN gets ZERO property_private_details rows', Array.isArray(nonAdminPriv.body) && nonAdminPriv.body.length === 0 && !nonAdminPriv.text.includes('9876500099'), `${nonAdminPriv.status} ${nonAdminPriv.text.slice(0, 100)}`);

  const nonAdminPrivByFilter = await jsonFetch(`${SUPABASE_URL}/rest/v1/property_private_details?broker_phone=eq.9876500099&select=broker_phone`, { headers: asUser(nonAdminJwt) });
  check('Non-admin filtered broker_phone query leaks nothing', !nonAdminPrivByFilter.text.includes('9876500099') || Array.isArray(nonAdminPrivByFilter.body) && nonAdminPrivByFilter.body.length === 0, `${nonAdminPrivByFilter.status} ${nonAdminPrivByFilter.text.slice(0, 80)}`);

  const nonAdminProps = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=in.(${allIds.join(',')})&select=id`, { headers: asUser(nonAdminJwt) });
  check('Non-admin authenticated sees ONLY published+available properties (sold/draft hidden)', nonAdminProps.status === 200 && Array.isArray(nonAdminProps.body) && nonAdminProps.body.length === 1 && nonAdminProps.body[0].id === availRow.id, JSON.stringify(nonAdminProps.body));

  const nonAdminIns = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties`, {
    method: 'POST', headers: asUser(nonAdminJwt, { 'Content-Type': 'application/json' }), body: JSON.stringify({ title: '[CI] NonAdmin Insert', listing_type: 'sale' }),
  });
  check('Non-admin INSERT into properties blocked by RLS', nonAdminIns.status >= 400, `status=${nonAdminIns.status}`);

  const nonAdminUpd = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
    method: 'PATCH', headers: asUser(nonAdminJwt, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ price: 2 }),
  });
  check('Non-admin UPDATE on properties affects 0 rows', (Array.isArray(nonAdminUpd.body) && nonAdminUpd.body.length === 0) || nonAdminUpd.status >= 400, `status=${nonAdminUpd.status}`);

  const nonAdminBatchRead = await jsonFetch(`${SUPABASE_URL}/rest/v1/import_batches?id=eq.${batchId}&select=raw_text`, { headers: asUser(nonAdminJwt) });
  check('Non-admin cannot read import_batches raw_text', Array.isArray(nonAdminBatchRead.body) && nonAdminBatchRead.body.length === 0, `${nonAdminBatchRead.status} ${nonAdminBatchRead.text.slice(0, 80)}`);

  const nonAdminBatchIns = await jsonFetch(`${SUPABASE_URL}/rest/v1/import_batches`, {
    method: 'POST', headers: asUser(nonAdminJwt, { 'Content-Type': 'application/json' }), body: JSON.stringify({ raw_text: 'nonadmin', property_count: 0 }),
  });
  check('Non-admin cannot INSERT import_batches', nonAdminBatchIns.status >= 400, `status=${nonAdminBatchIns.status}`);

  const nonAdminSettings = await jsonFetch(`${SUPABASE_URL}/rest/v1/site_settings?id=eq.1`, {
    method: 'PATCH', headers: asUser(nonAdminJwt, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ site_name: 'Hacked' }),
  });
  check('Non-admin cannot UPDATE site_settings', (Array.isArray(nonAdminSettings.body) && nonAdminSettings.body.length === 0) || nonAdminSettings.status >= 400, `status=${nonAdminSettings.status}`);

  const nonAdminStorageUp = await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${draftRow.id}/nonadmin.png`, {
    method: 'POST', headers: asUser(nonAdminJwt, { 'Content-Type': 'image/png' }), body: tinyPng,
  });
  check('Non-admin cannot upload objects to property-images storage', nonAdminStorageUp.status >= 400, `status=${nonAdminStorageUp.status}`);

  // === LIFECYCLE TRANSITIONS AT RLS LEVEL ===
  for (const st of ['sold', 'rented', 'reserved', 'unavailable']) {
    await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
      method: 'PATCH', headers: asUser(adminJwt, { 'Content-Type': 'application/json' }), body: JSON.stringify({ status: st, is_published: true }),
    });
    const pubView = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}&select=id`, { headers: asUser(nonAdminJwt) });
    const adminView = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}&select=status`, { headers: asUser(adminJwt) });
    check(`Status '${st}' (is_published=true) hidden from public RLS, kept in DB for admin`, Array.isArray(pubView.body) && pubView.body.length === 0 && adminView.body?.[0]?.status === st);
  }
  await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
    method: 'PATCH', headers: asUser(adminJwt, { 'Content-Type': 'application/json' }), body: JSON.stringify({ status: 'available', is_published: false }),
  });
  const unpView = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}&select=id`, { headers: asUser(nonAdminJwt) });
  check('Unpublished (is_published=false) hidden from public RLS even when available', unpView.body?.length === 0);

  await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}`, {
    method: 'PATCH', headers: asUser(adminJwt, { 'Content-Type': 'application/json' }), body: JSON.stringify({ status: 'available', is_published: true }),
  });
  const rePubView = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=eq.${availRow.id}&select=id`, { headers: asUser(nonAdminJwt) });
  check('Re-publishing available property makes it visible via public RLS again', rePubView.body?.length === 1);

  // === CLEANUP BY SCRIPT ===
  const delB = await jsonFetch(`${SUPABASE_URL}/rest/v1/import_batches?id=eq.${batchId}`, { method: 'DELETE', headers: asUser(adminJwt) });
  const delP = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=in.(${allIds.join(',')})`, { method: 'DELETE', headers: asUser(adminJwt) });
  const checkDel = await jsonFetch(`${SUPABASE_URL}/rest/v1/properties?id=in.(${allIds.join(',')})&select=id`, { headers: asUser(adminJwt) });
  check('Admin cleanup DELETE removes all script-created properties from DB', (delP.status === 204 || delP.status === 200) && checkDel.body?.length === 0, `delStatus=${delP.status} remaining=${checkDel.body?.length}`);

  await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${storagePath}`, { method: 'DELETE', headers: asUser(adminJwt) });
  await fetch(`${SUPABASE_URL}/storage/v1/object/property-images/${soldImgPath}`, { method: 'DELETE', headers: asUser(adminJwt) });
  void delB;
}

main()
  .catch((err) => check(`Unexpected exception: ${err.message}`, false))
  .finally(() => {
    const passed = results.filter((r) => r.passed).length;
    const failed = results.length - passed;
    fs.writeFileSync('/tmp/rls-report.json', JSON.stringify({ passed, failed, total: results.length, results }, null, 2));
    console.log(`\nINTEGRATION/RLS SUMMARY: ${passed}/${results.length} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  });

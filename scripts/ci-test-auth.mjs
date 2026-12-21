import fs from 'node:fs';

const FN_URL =
  process.env.CI_TEST_AUTH_URL ||
  'https://eumtjbckdtqkaaakoamu.supabase.co/functions/v1/ci-test-auth';
const action = process.argv[2];

async function getOidcToken() {
  const reqUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const reqToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!reqUrl || !reqToken) throw new Error('Missing GitHub OIDC env (id-token: write permission required)');
  const url = `${reqUrl}${reqUrl.includes('?') ? '&' : '?'}audience=real-estate-pro-ci`;
  const res = await fetch(url, { headers: { Authorization: `bearer ${reqToken}` } });
  if (!res.ok) throw new Error(`OIDC token request failed: ${res.status}`);
  const json = await res.json();
  return json.value;
}

async function main() {
  if (action === 'backup-settings') {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const res = await fetch(`${supabaseUrl}/rest/v1/site_settings?id=eq.1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    const rows = await res.json();
    fs.writeFileSync('/tmp/settings-original.json', JSON.stringify(Array.isArray(rows) ? rows[0] : null));
    console.log('Backed up original site_settings snapshot.');
    return;
  }

  const token = await getOidcToken();

  if (action === 'provision') {
    const res = await fetch(FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'provision' }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(`Provision failed (${res.status}): ${JSON.stringify(data)}`);
    fs.writeFileSync(
      '/tmp/ci-context.json',
      JSON.stringify({ adminUserId: data.adminUserId, nonAdminUserId: data.nonAdminUserId, runTag: data.runTag }),
    );
    const ghEnv = process.env.GITHUB_ENV;
    const lines = [
      `CI_ADMIN_EMAIL=${data.adminEmail}`,
      `CI_ADMIN_PASSWORD=${data.adminPassword}`,
      `CI_USER_EMAIL=${data.userEmail}`,
      `CI_USER_PASSWORD=${data.userPassword}`,
      `CI_ADMIN_USER_ID=${data.adminUserId}`,
      `CI_NONADMIN_USER_ID=${data.nonAdminUserId}`,
    ];
    fs.appendFileSync(ghEnv, lines.join('\n') + '\n');
    console.log(`::add-mask::${data.adminPassword}`);
    console.log(`::add-mask::${data.userPassword}`);
    console.log(`Provisioned temporary CI admin (${data.adminUserId}) and non-admin user (${data.nonAdminUserId}) for run ${data.runTag}`);
    return;
  }

  if (action === 'cleanup') {
    const ctx = fs.existsSync('/tmp/ci-context.json') ? JSON.parse(fs.readFileSync('/tmp/ci-context.json', 'utf8')) : {};
    let restoreSettings = null;
    if (fs.existsSync('/tmp/settings-original.json')) {
      restoreSettings = JSON.parse(fs.readFileSync('/tmp/settings-original.json', 'utf8'));
    }
    const res = await fetch(FN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        action: 'cleanup',
        userIds: [ctx.adminUserId, ctx.nonAdminUserId].filter(Boolean),
        restoreSettings,
      }),
    });
    const data = await res.json();
    fs.writeFileSync('/tmp/cleanup-report.json', JSON.stringify({ status: res.status, ...data }, null, 2));
    console.log('Cleanup result:', JSON.stringify({ status: res.status, ok: data.ok, deletedUsers: data.deletedUsers, deletedProperties: data.deletedProperties, errors: data.errors }));
    if (!res.ok || !data.ok) process.exit(1);
    return;
  }

  throw new Error(`Unknown action: ${action}`);
}

main().catch((err) => {
  console.error(err);
  if (process.argv[2] === 'cleanup') {
    try { fs.writeFileSync('/tmp/cleanup-report.json', JSON.stringify({ ok: false, fatalError: String(err?.message || err), errors: [String(err?.message || err)] })); } catch {}
  }
  process.exit(1);
});

/**
 * Aggregates unit, live RLS/integration and Playwright E2E outcomes into a clean report,
 * posts it to issue #1 on the repository and writes files to .ci-output/ for archival.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = '.ci-output';
fs.mkdirSync(OUT_DIR, { recursive: true });

const secrets = [process.env.CI_ADMIN_PASSWORD, process.env.CI_USER_PASSWORD].filter(Boolean);
const scrub = (s) => {
  let out = String(s ?? '');
  for (const sec of secrets) out = out.split(sec).join('***MASKED***');
  return out;
};

const outcomes = {
  unit: process.env.UNIT_OUTCOME || 'skipped',
  integration: process.env.INTEGRATION_OUTCOME || 'skipped',
  e2e: process.env.E2E_OUTCOME || 'skipped',
  cleanup: process.env.CLEANUP_OUTCOME || 'skipped',
};

let rlsReport = null;
try { rlsReport = JSON.parse(fs.readFileSync('/tmp/rls-report.json', 'utf8')); } catch {}
let cleanupReport = null;
try { cleanupReport = JSON.parse(fs.readFileSync('/tmp/cleanup-report.json', 'utf8')); } catch {}

let pwStats = null;
const pwFailed = [];
const pwAllTitles = [];
function walkSuites(suites, filePath = '') {
  for (const s of suites || []) {
    const here = s.file || filePath;
    if (s.specs) {
      for (const spec of s.specs) {
        const st = spec.tests?.[0]?.results || [];
        const err = (spec.tests?.[0]?.results || []).flatMap((r) => r.errors || (r.error ? [r.error] : [])).map((e) => scrub(e.message || e.stack || '')).find(Boolean) || '';
        const lastStatus = spec.tests?.[0]?.status || (spec.ok ? 'passed' : 'failed');
        const fullTitle = `${here.replace(/^tests\/e2e\//, '')} › ${spec.title}`;
        pwAllTitles.push({ title: fullTitle, ok: Boolean(spec.ok), status: lastStatus });
        if (!spec.ok || lastStatus === 'failed' || lastStatus === 'timedOut') {
          pwFailed.push({ title: fullTitle, status: lastStatus, error: err.slice(0, 600) });
        }
      }
    }
    if (s.suites) walkSuites(s.suites, here);
  }
}
try {
  const raw = JSON.parse(fs.readFileSync('test-results/results.json', 'utf8'));
  pwStats = raw.stats || null;
  walkSuites(raw.suites || []);
} catch {}

const lines = [];
lines.push(`## Live Verification Report — Run ${process.env.GITHUB_RUN_ID || 'local'}`);
lines.push('');
lines.push(`- **Commit:** \`${process.env.GITHUB_SHA || 'unknown'}\` (${process.env.GITHUB_REF || ''})`);
lines.push(`- **Target URL:** ${process.env.PLAYWRIGHT_BASE_URL || process.env.TARGET_URL || ''}`);
lines.push(`- **Time:** ${new Date().toISOString()}`);
lines.push(`- **Stage outcomes:** Unit = \`${outcomes.unit}\` · RLS Integration = \`${outcomes.integration}\` · Playwright E2E = \`${outcomes.e2e}\` · Post-test Cleanup = \`${outcomes.cleanup}\``);
lines.push('');

if (rlsReport) {
  lines.push(`### Live RLS / Storage / Auth Integration Matrix: ${rlsReport.passed}/${rlsReport.total} passed (${rlsReport.failed} failed)`);
  lines.push('');
  lines.push('| Result | Check |');
  lines.push('| --- | --- |');
  for (const r of rlsReport.results) {
    lines.push(`| ${r.passed ? 'PASS' : '**FAIL**'} | ${scrub(r.name)} |`);
  }
  lines.push('');
}

if (pwStats) {
  lines.push(`### Playwright Browser E2E: ${pwStats.expected ?? 0} passed, ${pwStats.unexpected ?? 0} failed, ${pwStats.flaky ?? 0} flaky, ${pwStats.skipped ?? 0} skipped`);
  lines.push('');
}
if (pwAllTitles.length) {
  lines.push('<details><summary>All Playwright test cases (click to expand)</summary>');
  lines.push('');
  lines.push('| Result | Test |');
  lines.push('| --- | --- |');
  for (const t of pwAllTitles) lines.push(`| ${t.ok && t.status === 'passed' ? 'PASS' : `**${t.status}**`} | ${t.title.replace(/\|/g, '\\|')} |`);
  lines.push('');
  lines.push('</details>');
  lines.push('');
}
if (pwFailed.length) {
  lines.push(`### Failing Playwright Tests (${pwFailed.length})`);
  lines.push('');
  for (const f of pwFailed.slice(0, 40)) {
    lines.push(`#### ${f.title} (\`${f.status}\`)`);
    lines.push('```');
    lines.push((f.error || 'No error text captured').slice(0, 800));
    lines.push('```');
  }
  lines.push('');
}

if (cleanupReport) {
  lines.push(`### Cleanup Verification`);
  lines.push(`- ok: \`${cleanupReport.ok}\` · workflow cleanup outcome: \`${outcomes.cleanup}\``);
  lines.push(`- deletedUsers (this cleanup call): ${cleanupReport.deletedUsers ?? 'n/a'} · deletedProperties (this cleanup call): ${cleanupReport.deletedProperties ?? 'n/a'}`);
  lines.push(`- errors: \`${JSON.stringify(cleanupReport.errors || cleanupReport.fatalError || [])}\``);
  if (cleanupReport.verified) {
    lines.push('- Post-cleanup state verified on live database by Edge Function:');
    lines.push(`  - \`remainingCiAuthUsers\`: **${cleanupReport.verified.remainingCiAuthUsers}** (target 0)`);
    lines.push(`  - \`remainingCiProperties\` (title \`[CI]%\`): **${cleanupReport.verified.remainingCiProperties}** (target 0)`);
    lines.push(`  - \`remainingCiBatches\` (raw_text \`%[CI]%\`): **${cleanupReport.verified.remainingCiBatches}** (target 0)`);
    lines.push(`  - \`admin_users\` rows: **${cleanupReport.verified.adminUsersCount}** · real admin still in allowlist: **${cleanupReport.verified.realAdminStillAdmin}**`);
    lines.push(`  - Restored \`site_settings\` → siteName: ${cleanupReport.verified.siteName} · whatsappNumber: "${cleanupReport.verified.whatsappNumber}" · heroTitle: ${cleanupReport.verified.heroTitle}`);
  }
} else {
  lines.push('### Cleanup Verification: NO CLEANUP REPORT FOUND (must check!)');
}

let md = scrub(lines.join('\n'));
const commentBody = md.length > 58000 ? md.slice(0, 58000) + '\n\n...(truncated, see ci-results branch)...' : md;
fs.writeFileSync(path.join(OUT_DIR, 'summary.md'), md);
fs.writeFileSync(path.join(OUT_DIR, 'report.json'), JSON.stringify({ outcomes, rlsReport, pwStats, pwFailed, cleanupReport }, null, 2));

for (const src of ['playwright-output.log', 'integration-output.log', 'unit-output.log']) {
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT_DIR, src));
}
if (fs.existsSync('test-results')) {
  fs.cpSync('test-results', path.join(OUT_DIR, 'test-results'), { recursive: true });
}

console.log(md.slice(0, 4000));

const ghToken = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY || 'digitalheavenstoreufc5-sys/Real-estate-';
if (ghToken) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/1/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ghToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'real-estate-ci-reporter',
    },
    body: JSON.stringify({ body: commentBody }),
  });
  console.log(`Issue comment POST status: ${res.status}`);
} else {
  console.log('No GITHUB_TOKEN set; skipped issue comment');
}

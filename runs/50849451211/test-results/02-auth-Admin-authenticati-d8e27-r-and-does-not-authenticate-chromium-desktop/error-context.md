# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-auth.spec.ts >> Admin authentication, allowlist gating, protected routes and logout >> Wrong password shows login error and does not authenticate
- Location: tests/e2e/02-auth.spec.ts:40:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByTestId('login-error')
Expected: visible
Timeout: 25000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByTestId('login-error') with timeout 25000ms
  - waiting for getByTestId('login-error')
    - waiting for "https://real-estate-pro-three.vercel.app/admin/login?email=ci-admin-27f87896e7%40example.com&password=DefinitelyWrongPass%2198765" navigation to finish...
    - navigated to "https://real-estate-pro-three.vercel.app/admin/login?email=ci-admin-27f87896e7%40example.com&password=DefinitelyWrongPass%2198765"

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- main:
  - paragraph: Real Estate Pro
  - heading "Admin Panel" [level=1]
  - paragraph: Sign in to manage properties, WhatsApp imports and site settings.
  - text: Admin Email
  - textbox "Admin Email" [required]:
    - /placeholder: admin@example.com
  - text: Password
  - textbox "Password" [required]:
    - /placeholder: ••••••••
  - button "Sign In to Admin Panel"
  - link "Forgot password?":
    - /url: /admin/forgot-password
  - link "← Back to website":
    - /url: /
  - paragraph: Access is restricted to authorised admins via Supabase Auth and server-side allowlist checks.
- alert
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | import {
  3   |   CI_ADMIN_EMAIL,
  4   |   CI_ADMIN_PASSWORD,
  5   |   CI_USER_EMAIL,
  6   |   CI_USER_PASSWORD,
  7   |   REAL_ADMIN_EMAIL,
  8   |   loginAsCiAdmin,
  9   |   loginRealAdminViaMagicLink,
  10  |   loginWithPassword,
  11  | } from './helpers';
  12  | 
  13  | test.describe.serial('Admin authentication, allowlist gating, protected routes and logout', () => {
  14  |   test('Unauthenticated users are redirected to /admin/login from every protected admin route', async ({ page }) => {
  15  |     const protectedPaths = [
  16  |       '/admin',
  17  |       '/admin/properties',
  18  |       '/admin/properties/new',
  19  |       '/admin/import',
  20  |       '/admin/settings',
  21  |       '/admin/properties/11111111-1111-1111-1111-111111111111/edit',
  22  |     ];
  23  |     for (const p of protectedPaths) {
  24  |       const res = await page.goto(p, { waitUntil: 'domcontentloaded' });
  25  |       expect(res?.status()).toBe(200);
  26  |       expect(new URL(page.url()).pathname).toBe('/admin/login');
  27  |       await expect(page.getByTestId('login-email')).toBeVisible();
  28  |       await expect(page.getByTestId('login-submit')).toBeVisible();
  29  |       await expect(page.getByTestId('admin-filters-form')).toHaveCount(0);
  30  |     }
  31  |   });
  32  | 
  33  |   test('Forgot password page is public and renders email recovery form', async ({ page }) => {
  34  |     const res = await page.goto('/admin/forgot-password', { waitUntil: 'domcontentloaded' });
  35  |     expect(res?.status()).toBe(200);
  36  |     expect(new URL(page.url()).pathname).toBe('/admin/forgot-password');
  37  |     await expect(page.locator('input[type="email"]').first()).toBeVisible();
  38  |   });
  39  | 
  40  |   test('Wrong password shows login error and does not authenticate', async ({ page }) => {
  41  |     await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  42  |     await page.getByTestId('login-email').fill(CI_ADMIN_EMAIL);
  43  |     await page.getByTestId('login-password').fill('DefinitelyWrongPass!98765');
  44  |     await page.getByTestId('login-submit').click();
> 45  |     await expect(page.getByTestId('login-error')).toBeVisible({ timeout: 25_000 });
      |                                                   ^ Error: expect(locator).toBeVisible() failed
  46  |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  47  |   });
  48  | 
  49  |   test('Non-admin Supabase Auth user CANNOT enter admin panel even with valid credentials', async ({ page }) => {
  50  |     await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
  51  |     await page.getByTestId('login-email').fill(CI_USER_EMAIL);
  52  |     await page.getByTestId('login-password').fill(CI_USER_PASSWORD);
  53  |     await page.getByTestId('login-submit').click();
  54  | 
  55  |     await expect(page.getByTestId('login-error')).toBeVisible({ timeout: 25_000 });
  56  |     await expect(page.getByTestId('login-error')).toContainText(/not authorised|admin_users|Access denied/i);
  57  |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  58  | 
  59  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  60  |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  61  |     await expect(page.getByTestId('stats-grid')).toHaveCount(0);
  62  |   });
  63  | 
  64  |   test('Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout', async ({ page }) => {
  65  |     await loginRealAdminViaMagicLink(page);
  66  |     await page.waitForURL(
  67  |       (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
  68  |       { timeout: 30_000 },
  69  |     );
  70  |     await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });
  71  |     await expect(page.locator('p[title]').filter({ hasText: REAL_ADMIN_EMAIL }).first()).toBeVisible();
  72  | 
  73  |     // Navigate main admin pages via real admin session
  74  |     await page.goto('/admin/properties', { waitUntil: 'domcontentloaded' });
  75  |     await expect(page.getByTestId('admin-filters-form')).toBeVisible();
  76  |     await page.goto('/admin/import', { waitUntil: 'domcontentloaded' });
  77  |     await expect(page.getByTestId('whatsapp-input')).toBeVisible();
  78  | 
  79  |     await page.getByTestId('logout-btn').click();
  80  |     await page.waitForURL((url) => url.pathname === '/admin/login', { timeout: 30_000 });
  81  | 
  82  |     await page.goto('/admin', { waitUntil: 'domcontentloaded' });
  83  |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  84  |   });
  85  | 
  86  |   test('Temporary CI admin can log in with password form via UI, access panel sections, and logout', async ({ page }) => {
  87  |     await loginWithPassword(page, CI_ADMIN_EMAIL, CI_ADMIN_PASSWORD);
  88  |     await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });
  89  | 
  90  |     await page.getByTestId('nav-admin-properties').first().click();
  91  |     await page.waitForURL((url) => url.pathname === '/admin/properties');
  92  |     await expect(page.getByTestId('admin-filters-form')).toBeVisible();
  93  | 
  94  |     await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  95  |     await expect(page.getByTestId('settings-whatsapp-number')).toBeVisible();
  96  | 
  97  |     await page.getByTestId('logout-btn').click();
  98  |     await page.waitForURL((url) => url.pathname === '/admin/login', { timeout: 30_000 });
  99  | 
  100 |     await page.goto('/admin/import', { waitUntil: 'domcontentloaded' });
  101 |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  102 |   });
  103 | 
  104 |   test('Login with ?next= redirect target returns admin to requested protected page', async ({ page }) => {
  105 |     await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
  106 |     expect(new URL(page.url()).pathname).toBe('/admin/login');
  107 |     expect(new URL(page.url()).searchParams.get('next')).toBe('/admin/settings');
  108 | 
  109 |     await page.getByTestId('login-email').fill(CI_ADMIN_EMAIL);
  110 |     await page.getByTestId('login-password').fill(CI_ADMIN_PASSWORD);
  111 |     await page.getByTestId('login-submit').click();
  112 |     await page.waitForURL((url) => url.pathname === '/admin/settings', { timeout: 35_000 });
  113 |     await expect(page.getByTestId('settings-whatsapp-number')).toBeVisible();
  114 |   });
  115 | 
  116 |   test('Unused helper sanity check (loginAsCiAdmin works cleanly for later suites)', async ({ page }) => {
  117 |     await loginAsCiAdmin(page);
  118 |     await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });
  119 |   });
  120 | });
  121 | 
```
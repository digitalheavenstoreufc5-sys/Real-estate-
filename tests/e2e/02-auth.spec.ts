import { expect, test } from '@playwright/test';
import {
  CI_ADMIN_EMAIL,
  CI_ADMIN_PASSWORD,
  CI_USER_EMAIL,
  CI_USER_PASSWORD,
  REAL_ADMIN_EMAIL,
  loginAsCiAdmin,
  loginRealAdminViaMagicLink,
  loginWithPassword,
} from './helpers';

test.describe.serial('Admin authentication, allowlist gating, protected routes and logout', () => {
  test('Unauthenticated users are redirected to /admin/login from every protected admin route', async ({ page }) => {
    const protectedPaths = [
      '/admin',
      '/admin/properties',
      '/admin/properties/new',
      '/admin/import',
      '/admin/settings',
      '/admin/properties/11111111-1111-1111-1111-111111111111/edit',
    ];
    for (const p of protectedPaths) {
      const res = await page.goto(p, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      expect(new URL(page.url()).pathname).toBe('/admin/login');
      await expect(page.getByTestId('login-email')).toBeVisible();
      await expect(page.getByTestId('login-submit')).toBeVisible();
      await expect(page.getByTestId('admin-filters-form')).toHaveCount(0);
    }
  });

  test('Forgot password page is public and renders email recovery form', async ({ page }) => {
    const res = await page.goto('/admin/forgot-password', { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe('/admin/forgot-password');
    await expect(page.locator('input[type="email"]').first()).toBeVisible();
  });

  test('Wrong password shows login error and does not authenticate', async ({ page }) => {
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('login-email').fill(CI_ADMIN_EMAIL);
    await page.getByTestId('login-password').fill('DefinitelyWrongPass!98765');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-error')).toBeVisible({ timeout: 25_000 });
    expect(new URL(page.url()).pathname).toBe('/admin/login');
  });

  test('Non-admin Supabase Auth user CANNOT enter admin panel even with valid credentials', async ({ page }) => {
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    await page.getByTestId('login-email').fill(CI_USER_EMAIL);
    await page.getByTestId('login-password').fill(CI_USER_PASSWORD);
    await page.getByTestId('login-submit').click();

    await expect(page.getByTestId('login-error')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByTestId('login-error')).toContainText(/not authorised|admin_users|Access denied/i);
    expect(new URL(page.url()).pathname).toBe('/admin/login');

    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    expect(new URL(page.url()).pathname).toBe('/admin/login');
    await expect(page.getByTestId('stats-grid')).toHaveCount(0);
  });

  test('Real production admin (digitalheavenstoreufc5@gmail.com) can sign in, open admin sections, and logout', async ({ page }) => {
    await loginRealAdminViaMagicLink(page);
    await page.waitForURL(
      (url) => url.pathname.startsWith('/admin') && !url.pathname.startsWith('/admin/login'),
      { timeout: 30_000 },
    );
    await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('p[title]').filter({ hasText: REAL_ADMIN_EMAIL }).first()).toBeVisible();

    // Navigate main admin pages via real admin session
    await page.goto('/admin/properties', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('admin-filters-form')).toBeVisible();
    await page.goto('/admin/import', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('whatsapp-input')).toBeVisible();

    await page.getByTestId('logout-btn').click();
    await page.waitForURL((url) => url.pathname === '/admin/login', { timeout: 30_000 });

    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    expect(new URL(page.url()).pathname).toBe('/admin/login');
  });

  test('Temporary CI admin can log in with password form via UI, access panel sections, and logout', async ({ page }) => {
    await loginWithPassword(page, CI_ADMIN_EMAIL, CI_ADMIN_PASSWORD);
    await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });

    await page.getByTestId('nav-admin-properties').first().click();
    await page.waitForURL((url) => url.pathname === '/admin/properties');
    await expect(page.getByTestId('admin-filters-form')).toBeVisible();

    await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('settings-whatsapp-number')).toBeVisible();

    await page.getByTestId('logout-btn').click();
    await page.waitForURL((url) => url.pathname === '/admin/login', { timeout: 30_000 });

    await page.goto('/admin/import', { waitUntil: 'domcontentloaded' });
    expect(new URL(page.url()).pathname).toBe('/admin/login');
  });

  test('Login with ?next= redirect target returns admin to requested protected page', async ({ page }) => {
    await page.goto('/admin/settings', { waitUntil: 'domcontentloaded' });
    expect(new URL(page.url()).pathname).toBe('/admin/login');
    expect(new URL(page.url()).searchParams.get('next')).toBe('/admin/settings');

    await page.getByTestId('login-email').fill(CI_ADMIN_EMAIL);
    await page.getByTestId('login-password').fill(CI_ADMIN_PASSWORD);
    await page.getByTestId('login-submit').click();
    await page.waitForURL((url) => url.pathname === '/admin/settings', { timeout: 35_000 });
    await expect(page.getByTestId('settings-whatsapp-number')).toBeVisible();
  });

  test('Unused helper sanity check (loginAsCiAdmin works cleanly for later suites)', async ({ page }) => {
    await loginAsCiAdmin(page);
    await expect(page.getByTestId('stats-grid')).toBeVisible({ timeout: 30_000 });
  });
});

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import {
  CI_ADMIN_EMAIL,
  CI_ADMIN_PASSWORD,
  fillStable,
  getCiAdminClient,
  gotoInteractive,
  loginAsCiAdmin,
  loginWithPassword,
  randomToken,
  seedProperty,
} from './helpers';
import type { SupabaseClient } from '@supabase/supabase-js';

test.describe.serial('Settings — WhatsApp number, public site fields & password change', () => {
  let admin: SupabaseClient;
  let context: BrowserContext;
  let page: Page;
  let pubContext: BrowserContext;
  let pubPage: Page;

  const orig: Record<string, string> = {};
  const settingIds = [
    'site-name',
    'tagline',
    'hero-title',
    'hero-subtitle',
    'email',
    'hours',
    'address',
  ] as const;

  let testRowSlug = '';
  let testRowCode = '';
  let createdId = '';

  async function saveSettingsOk(expectedWa?: string, expectedHero?: string) {
    const wa = expectedWa ?? (await page.getByTestId('settings-whatsapp-number').inputValue());
    const hero = expectedHero ?? (await page.locator('#settings-hero-title').inputValue());
    const normWa = wa && wa.replace(/\D/g, '').length === 10 ? `91${wa.replace(/\D/g, '')}` : wa.replace(/\D/g, '');
    await page.getByTestId('save-settings-btn').click();
    await expect.poll(async () => {
      const { data } = await admin.from('site_settings').select('whatsapp_number, hero_title').eq('id', 1).single();
      return `${data?.whatsapp_number ?? ''}|${data?.hero_title ?? ''}`;
    }, { timeout: 30_000 }).toBe(`${normWa}|${hero}`);
    await expect(page.getByTestId('settings-success')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('settings-error')).toHaveCount(0);
  }

  test.beforeAll(async ({ browser }: { browser: Browser }) => {
    admin = await getCiAdminClient();
    context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    page = await context.newPage();
    await loginAsCiAdmin(page);

    pubContext = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    pubPage = await pubContext.newPage();
  });

  test.afterAll(async () => {
    // Restore settings directly through admin RLS if needed (belt-and-suspenders alongside UI restore)
    try {
      const colById: Record<string, string> = {
        'site-name': 'site_name',
        tagline: 'tagline',
        'hero-title': 'hero_title',
        'hero-subtitle': 'hero_subtitle',
        email: 'contact_email',
        hours: 'business_hours',
        address: 'contact_address',
      };
      const payload: Record<string, string> = { whatsapp_number: orig.whatsapp_number ?? '' };
      for (const id of settingIds) {
        if (id in orig) payload[colById[id]] = orig[id];
      }
      await admin.from('site_settings').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', 1);
    } catch {
      // workflow cleanup also restores snapshot
    }
    if (admin && createdId) await admin.from('properties').delete().eq('id', createdId);
    await pubContext?.close();
    await context?.close();
  });

  test('Settings page loads current values and updates WhatsApp number + hero title reflected publicly and restored cleanly', async () => {
    const seeded = await seedProperty(admin, {
      title: `[CI] Settings WhatsApp Check Villa ${randomToken('S')}`,
      listing_type: 'sale',
      property_type: 'villa',
      category: 'residential',
      price: 3100000,
      area_sqft: 1420,
      locality: 'Mira Bhayandar',
      city: 'Mumbai',
      is_published: true,
      status: 'available',
    });
    createdId = seeded.id;
    testRowSlug = seeded.slug;
    testRowCode = seeded.property_code;

    await gotoInteractive(page, '/admin/settings');
    await expect(page.getByTestId('settings-form')).toBeVisible();

    // Capture originals for restoration
    orig.whatsapp_number = await page.getByTestId('settings-whatsapp-number').inputValue();
    for (const s of settingIds) {
      orig[s] = await page.locator(`#settings-${s}`).inputValue();
    }
    const fieldForTestid: Record<string, string> = {
      'site-name': 'site_name',
      tagline: 'tagline',
      'hero-title': 'hero_title',
      'hero-subtitle': 'hero_subtitle',
      email: 'contact_email',
      hours: 'business_hours',
      address: 'contact_address',
    };

    const newHero = `CI Tested Hero Banner ${randomToken('Hero')}`;

    try {
      // Step 1: set first WhatsApp number + hero title
      await fillStable(page.getByTestId('settings-whatsapp-number'), '919876543210');
      await fillStable(page.locator('#settings-hero-title'), newHero);
      await expect(page.getByTestId('wa-preview-url')).toContainText('919876543210');
      await saveSettingsOk(); // verifies values currently in form via DB poll

      // Public homepage reflects hero title
      const homeRes = await pubPage.goto('/', { waitUntil: 'domcontentloaded' });
      expect(homeRes?.status()).toBe(200);
      await expect(pubPage.getByTestId('hero-title')).toHaveText(newHero);

      // Public detail WhatsApp link uses exact configured number and includes Property ID/type/location/price/area
      await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
      const href1 = (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '';
      expect(href1.startsWith('https://wa.me/919876543210?text=')).toBe(true);
      const msg1 = decodeURIComponent(href1);
      expect(msg1).toContain(`Property ID: ${testRowCode}`);
      expect(msg1).toContain('Property Type:');
      expect(msg1).toContain('Location:');
      expect(msg1).toContain('Price:');
      expect(msg1).toContain('Area:');

      // Step 2: change number AGAIN to a second number → verify public link switches to NEW number, not cached old
      await gotoInteractive(page, '/admin/settings');
      await fillStable(page.getByTestId('settings-whatsapp-number'), '919812345678');
      await saveSettingsOk(); // verifies values currently in form via DB poll

      await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
      await expect
        .poll(async () => (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '')
        .toMatch(/^https:\/\/wa\.me\/919812345678\?text=/);

      // Card WhatsApp link on catalogue also uses new number
      await pubPage.goto(`/properties?q=${testRowCode}`, { waitUntil: 'domcontentloaded' });
      const cardWaHref = (await pubPage.getByTestId(`whatsapp-${testRowCode}`).getAttribute('href')) || '';
      expect(cardWaHref.startsWith('https://wa.me/919812345678?text=')).toBe(true);
    } finally {
      // Restore ALL original settings via UI
      await gotoInteractive(page, '/admin/settings');
      await fillStable(page.getByTestId('settings-whatsapp-number'), orig.whatsapp_number || '');
      for (const s of settingIds) {
        await page.locator(`#settings-${s}`).fill(orig[s] ?? '');
      }
      await saveSettingsOk(); // verifies values currently in form via DB poll
      void fieldForTestid;
    }

    // Verify restored WhatsApp number on public page matches original
    const expectedOriginalUrlPart = orig.whatsapp_number
      ? (() => {
          let d = orig.whatsapp_number.replace(/\D/g, '');
          if (d.length === 10) d = `91${d}`;
          return `wa.me/${d}?text=`;
        })()
      : 'wa.me/?text=';
    await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
    const restoredHref = (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '';
    expect(restoredHref).toContain(expectedOriginalUrlPart);
  });

  test('Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it', async () => {
    await gotoInteractive(page, '/admin/settings');

    // Mismatch validation
    await fillStable(page.locator('#pwd-new'), 'MismatchPasswordA1!x');
    await fillStable(page.locator('#pwd-confirm'), 'MismatchPasswordB2!y');
    await page.getByTestId('password-form').locator('button[type="submit"]').click();
    await expect(page.getByTestId('password-form').locator('[role="alert"]')).toContainText('Passwords do not match');

    // Real password change on temporary CI admin only
    const newTempPassword = `Tmp${randomToken('pwd')}Xy!9`;
    await fillStable(page.locator('#pwd-new'), newTempPassword);
    await fillStable(page.locator('#pwd-confirm'), newTempPassword);
    await page.getByTestId('password-form').locator('button[type="submit"]').click();
    await expect(page.getByTestId('password-success')).toBeVisible({ timeout: 30_000 });

    // Sign out and verify NEW password logs in via Supabase Auth
    await page.getByTestId('logout-btn').click();
    await page.waitForURL((u) => u.pathname === '/admin/login', { timeout: 30_000 });

    await loginWithPassword(page, CI_ADMIN_EMAIL, newTempPassword);
    await expect(page.getByTestId('stats-grid')).toBeVisible();

    // Restore original CI admin password so later helpers keep working
    await gotoInteractive(page, '/admin/settings');
    await fillStable(page.locator('#pwd-new'), CI_ADMIN_PASSWORD);
    await fillStable(page.locator('#pwd-confirm'), CI_ADMIN_PASSWORD);
    await page.getByTestId('password-form').locator('button[type="submit"]').click();
    await expect(page.getByTestId('password-success')).toBeVisible({ timeout: 30_000 });
  });
});

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 05-settings.spec.ts >> Settings — WhatsApp number, public site fields & password change >> Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it
- Location: tests/e2e/05-settings.spec.ts:183:3

# Error details

```
TimeoutError: locator.click: Timeout 25000ms exceeded.
Call log:
  - waiting for locator('#password-form button[type="submit"]')

```

# Page snapshot

```yaml
- generic [active] [ref=f4e1]:
  - link "Skip to main content" [ref=f4e2] [cursor=pointer]:
    - /url: "#main-content"
  - generic [ref=f4e3]:
    - banner [ref=f4e4]:
      - generic [ref=f4e5]:
        - link "Real Estate Pro Sale · Rent · Lease" [ref=f4e6] [cursor=pointer]:
          - /url: /
          - generic [ref=f4e12]:
            - generic [ref=f4e13]: Real Estate Pro
            - generic [ref=f4e14]: Sale · Rent · Lease
        - navigation "Main navigation" [ref=f4e15]:
          - link "Home" [ref=f4e16] [cursor=pointer]:
            - /url: /
          - link "All Properties" [ref=f4e17] [cursor=pointer]:
            - /url: /properties
          - link "Buy" [ref=f4e18] [cursor=pointer]:
            - /url: /properties?listing_type=sale
          - link "Rent" [ref=f4e19] [cursor=pointer]:
            - /url: /properties?listing_type=rent
          - link "Lease" [ref=f4e20] [cursor=pointer]:
            - /url: /properties?listing_type=lease
          - link "Commercial" [ref=f4e21] [cursor=pointer]:
            - /url: /properties?category=commercial
        - link "Admin" [ref=f4e23] [cursor=pointer]:
          - /url: /admin
    - main [ref=f4e24]:
      - generic [ref=f4e25]:
        - navigation "Breadcrumb" [ref=f4e26]:
          - link "Home" [ref=f4e27] [cursor=pointer]:
            - /url: /
          - generic [ref=f4e28]: /
          - link "Available Properties" [ref=f4e29] [cursor=pointer]:
            - /url: /properties
          - generic [ref=f4e30]: /
          - link "For Sale" [ref=f4e31] [cursor=pointer]:
            - /url: /properties?listing_type=sale
          - generic [ref=f4e32]: /
          - generic [ref=f4e33]: REP-1082
        - generic [ref=f4e34]:
          - generic [ref=f4e35]:
            - generic [ref=f4e36]:
              - generic [ref=f4e37]: Available
              - generic [ref=f4e41]: For Sale
              - generic [ref=f4e42]: REP-1082
              - generic [ref=f4e43]: Residential
            - heading "[CI] Settings WhatsApp Check Villa S4rebosl" [level=1] [ref=f4e44]
            - paragraph [ref=f4e45]: Mira Bhayandar, Mumbai
          - generic [ref=f4e49]:
            - paragraph [ref=f4e50]: Price
            - paragraph [ref=f4e51]: ₹31 Lakh
        - generic [ref=f4e52]:
          - generic [ref=f4e53]:
            - paragraph [ref=f4e59]: Photos have not been uploaded for this listing yet
            - generic [ref=f4e60]:
              - heading "Property Details" [level=2] [ref=f4e61]
              - generic [ref=f4e65]:
                - generic [ref=f4e66]:
                  - term [ref=f4e67]: Property Type
                  - definition [ref=f4e68]: Villa
                - generic [ref=f4e69]:
                  - term [ref=f4e70]: Category
                  - definition [ref=f4e71]: Residential
                - generic [ref=f4e72]:
                  - term [ref=f4e73]: Area
                  - definition [ref=f4e74]: 1,420 sq.ft.
                - generic [ref=f4e75]:
                  - term [ref=f4e76]: Listed on
                  - definition [ref=f4e77]: 21 Dec 2026
            - generic [ref=f4e78]:
              - heading "Location Information" [level=2] [ref=f4e79]
              - generic [ref=f4e80]:
                - generic [ref=f4e81]:
                  - term [ref=f4e82]: Locality / Area
                  - definition [ref=f4e83]: Mira Bhayandar
                - generic [ref=f4e84]:
                  - term [ref=f4e85]: City
                  - definition [ref=f4e86]: Mumbai
              - paragraph [ref=f4e87]: Verified available by our team · Listed 21 Dec 2026
          - complementary [ref=f4e91]:
            - generic [ref=f4e93]:
              - generic [ref=f4e94]:
                - heading "Enquire on WhatsApp" [level=3] [ref=f4e95]
                - generic [ref=f4e96]: Direct Enquiry
              - paragraph [ref=f4e97]: Your message will be pre-filled with the Property ID, property type, location, price and area.
              - generic [ref=f4e98]:
                - paragraph [ref=f4e99]: "ID: REP-1082"
                - paragraph [ref=f4e100]: "Location: Mira Bhayandar, Mumbai"
                - paragraph [ref=f4e101]: "Price: ₹31 Lakh"
                - paragraph [ref=f4e102]: "Area: 1,420 sq.ft."
              - generic [ref=f4e103]: Your enquiry message (optional custom note)
              - textbox "Your enquiry message (optional custom note)" [ref=f4e104]:
                - /placeholder: e.g. I am looking for a 2 BHK for my family. Is a site visit possible on Sunday?
              - link "Send Enquiry on WhatsApp" [ref=f4e105] [cursor=pointer]:
                - /url: https://wa.me/?text=Hello%2C%20I%20found%20this%20property%20on%20Real%20Estate%20Pro%20and%20would%20like%20to%20enquire.%0A%0AProperty%20ID%3A%20REP-1082%0AProperty%20Type%3A%20Villa%0AListing%3A%20For%20Sale%0ALocation%3A%20Mira%20Bhayandar%2C%20Mumbai%0APrice%3A%20%E2%82%B931%2C00%2C000%0AArea%3A%201%2C420%20sq.ft.%0A%0ACustomer%20Enquiry%3A%20Hello%2C%20I%20am%20interested%20in%20this%20property.%20Please%20share%20availability%2C%20exact%20location%20and%20site%20visit%20details.
              - group [ref=f4e108]:
                - generic "Preview message text" [ref=f4e109] [cursor=pointer]
    - contentinfo [ref=f4e110]:
      - generic [ref=f4e111]:
        - generic [ref=f4e112]:
          - heading "Real Estate Pro" [level=3] [ref=f4e113]
          - paragraph [ref=f4e114]: Homes, shops, offices and industrial spaces — directly on WhatsApp
          - paragraph [ref=f4e115]: All listings shown here are currently marked available by our team.
        - generic [ref=f4e116]:
          - heading "Explore" [level=4] [ref=f4e117]
          - list [ref=f4e118]:
            - listitem [ref=f4e119]:
              - link "Properties for Sale" [ref=f4e120] [cursor=pointer]:
                - /url: /properties?listing_type=sale
            - listitem [ref=f4e121]:
              - link "Properties for Rent" [ref=f4e122] [cursor=pointer]:
                - /url: /properties?listing_type=rent
            - listitem [ref=f4e123]:
              - link "Properties for Lease" [ref=f4e124] [cursor=pointer]:
                - /url: /properties?listing_type=lease
            - listitem [ref=f4e125]:
              - link "Browse Full Catalogue" [ref=f4e126] [cursor=pointer]:
                - /url: /properties
        - generic [ref=f4e127]:
          - heading "Categories" [level=4] [ref=f4e128]
          - list [ref=f4e129]:
            - listitem [ref=f4e130]:
              - link "Residential Homes" [ref=f4e131] [cursor=pointer]:
                - /url: /properties?category=residential
            - listitem [ref=f4e132]:
              - link "Commercial Spaces" [ref=f4e133] [cursor=pointer]:
                - /url: /properties?category=commercial
            - listitem [ref=f4e134]:
              - link "Industrial & Warehouse" [ref=f4e135] [cursor=pointer]:
                - /url: /properties?category=industrial
        - generic [ref=f4e136]:
          - heading "Contact" [level=4] [ref=f4e137]
          - list [ref=f4e138]:
            - listitem [ref=f4e139]: Click the WhatsApp enquiry button on any listing to enquire directly.
          - link "Admin Panel Login" [ref=f4e140] [cursor=pointer]:
            - /url: /admin/login
      - generic [ref=f4e141]: © 2026 Real Estate Pro. All rights reserved.
  - alert [ref=f4e142]
```

# Test source

```ts
  89  |       property_type: 'villa',
  90  |       category: 'residential',
  91  |       price: 3100000,
  92  |       area_sqft: 1420,
  93  |       locality: 'Mira Bhayandar',
  94  |       city: 'Mumbai',
  95  |       is_published: true,
  96  |       status: 'available',
  97  |     });
  98  |     createdId = seeded.id;
  99  |     testRowSlug = seeded.slug;
  100 |     testRowCode = seeded.property_code;
  101 | 
  102 |     await gotoInteractive(page, '/admin/settings');
  103 |     await expect(page.getByTestId('settings-form')).toBeVisible();
  104 | 
  105 |     // Capture originals for restoration
  106 |     orig.whatsapp_number = await page.getByTestId('settings-whatsapp-number').inputValue();
  107 |     for (const s of settingIds) {
  108 |       orig[s] = await page.locator(`#settings-${s}`).inputValue();
  109 |     }
  110 |     const fieldForTestid: Record<string, string> = {
  111 |       'site-name': 'site_name',
  112 |       tagline: 'tagline',
  113 |       'hero-title': 'hero_title',
  114 |       'hero-subtitle': 'hero_subtitle',
  115 |       email: 'contact_email',
  116 |       hours: 'business_hours',
  117 |       address: 'contact_address',
  118 |     };
  119 | 
  120 |     const newHero = `CI Tested Hero Banner ${randomToken('Hero')}`;
  121 | 
  122 |     try {
  123 |       // Step 1: set first WhatsApp number + hero title
  124 |       await fillStable(page.getByTestId('settings-whatsapp-number'), '919876543210');
  125 |       await fillStable(page.locator('#settings-hero-title'), newHero);
  126 |       await expect(page.getByTestId('wa-preview-url')).toContainText('919876543210');
  127 |       await saveSettingsOk(); // verifies values currently in form via DB poll
  128 | 
  129 |       // Public homepage reflects hero title
  130 |       const homeRes = await pubPage.goto('/', { waitUntil: 'domcontentloaded' });
  131 |       expect(homeRes?.status()).toBe(200);
  132 |       await expect(pubPage.getByTestId('hero-title')).toHaveText(newHero);
  133 | 
  134 |       // Public detail WhatsApp link uses exact configured number and includes Property ID/type/location/price/area
  135 |       await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
  136 |       const href1 = (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '';
  137 |       expect(href1.startsWith('https://wa.me/919876543210?text=')).toBe(true);
  138 |       const msg1 = decodeURIComponent(href1);
  139 |       expect(msg1).toContain(`Property ID: ${testRowCode}`);
  140 |       expect(msg1).toContain('Property Type:');
  141 |       expect(msg1).toContain('Location:');
  142 |       expect(msg1).toContain('Price:');
  143 |       expect(msg1).toContain('Area:');
  144 | 
  145 |       // Step 2: change number AGAIN to a second number → verify public link switches to NEW number, not cached old
  146 |       await gotoInteractive(page, '/admin/settings');
  147 |       await fillStable(page.getByTestId('settings-whatsapp-number'), '919812345678');
  148 |       await saveSettingsOk(); // verifies values currently in form via DB poll
  149 | 
  150 |       await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
  151 |       await expect
  152 |         .poll(async () => (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '')
  153 |         .toMatch(/^https:\/\/wa\.me\/919812345678\?text=/);
  154 | 
  155 |       // Card WhatsApp link on catalogue also uses new number
  156 |       await pubPage.goto(`/properties?q=${testRowCode}`, { waitUntil: 'domcontentloaded' });
  157 |       const cardWaHref = (await pubPage.getByTestId(`whatsapp-${testRowCode}`).getAttribute('href')) || '';
  158 |       expect(cardWaHref.startsWith('https://wa.me/919812345678?text=')).toBe(true);
  159 |     } finally {
  160 |       // Restore ALL original settings via UI
  161 |       await gotoInteractive(page, '/admin/settings');
  162 |       await fillStable(page.getByTestId('settings-whatsapp-number'), orig.whatsapp_number || '');
  163 |       for (const s of settingIds) {
  164 |         await page.locator(`#settings-${s}`).fill(orig[s] ?? '');
  165 |       }
  166 |       await saveSettingsOk(); // verifies values currently in form via DB poll
  167 |       void fieldForTestid;
  168 |     }
  169 | 
  170 |     // Verify restored WhatsApp number on public page matches original
  171 |     const expectedOriginalUrlPart = orig.whatsapp_number
  172 |       ? (() => {
  173 |           let d = orig.whatsapp_number.replace(/\D/g, '');
  174 |           if (d.length === 10) d = `91${d}`;
  175 |           return `wa.me/${d}?text=`;
  176 |         })()
  177 |       : 'wa.me/?text=';
  178 |     await pubPage.goto(`/properties/${testRowSlug}`, { waitUntil: 'domcontentloaded' });
  179 |     const restoredHref = (await pubPage.getByTestId('detail-whatsapp-enquiry').getAttribute('href')) || '';
  180 |     expect(restoredHref).toContain(expectedOriginalUrlPart);
  181 |   });
  182 | 
  183 |   test('Password change form validates mismatch, updates temporary CI admin password via Supabase Auth, and can restore it', async () => {
  184 |     await gotoInteractive(page, '/admin/settings');
  185 | 
  186 |     // Mismatch validation
  187 |     await fillStable(page.locator('#pwd-new'), 'MismatchPasswordA1!x');
  188 |     await fillStable(page.locator('#pwd-confirm'), 'MismatchPasswordB2!y');
> 189 |     await page.locator('#password-form button[type="submit"]').click();
      |                                                                ^ TimeoutError: locator.click: Timeout 25000ms exceeded.
  190 |     await expect(page.locator('#password-form [role="alert"]')).toContainText('Passwords do not match');
  191 | 
  192 |     // Real password change on temporary CI admin only
  193 |     const newTempPassword = `Tmp${randomToken('pwd')}Xy!9`;
  194 |     await fillStable(page.locator('#pwd-new'), newTempPassword);
  195 |     await fillStable(page.locator('#pwd-confirm'), newTempPassword);
  196 |     await page.locator('#password-form button[type="submit"]').click();
  197 |     await expect(page.getByTestId('password-success')).toBeVisible({ timeout: 30_000 });
  198 | 
  199 |     // Sign out and verify NEW password logs in via Supabase Auth
  200 |     await page.getByTestId('logout-btn').click();
  201 |     await page.waitForURL((u) => u.pathname === '/admin/login', { timeout: 30_000 });
  202 | 
  203 |     await loginWithPassword(page, CI_ADMIN_EMAIL, newTempPassword);
  204 |     await expect(page.getByTestId('stats-grid')).toBeVisible();
  205 | 
  206 |     // Restore original CI admin password so later helpers keep working
  207 |     await gotoInteractive(page, '/admin/settings');
  208 |     await fillStable(page.locator('#pwd-new'), CI_ADMIN_PASSWORD);
  209 |     await fillStable(page.locator('#pwd-confirm'), CI_ADMIN_PASSWORD);
  210 |     await page.locator('#password-form button[type="submit"]').click();
  211 |     await expect(page.getByTestId('password-success')).toBeVisible({ timeout: 30_000 });
  212 |   });
  213 | });
  214 | 
```
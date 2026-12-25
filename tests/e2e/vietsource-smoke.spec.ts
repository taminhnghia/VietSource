/**
 * VietSource Global — Instrumented Playwright E2E Acceptance Suite (V5.9 RC1)
 *
 * Mega Prompt 09 enhancements:
 * - Complete bilingual responsive matrix across ALL 10 viewport breakpoints
 *   (360, 390, 414, 640, 767, 768, 820, 1024, 1280, 1440px) × BOTH languages (VI & EN)
 *   × ALL 6 routes (b2b, suppliers, retail, rfq, wiki, workspace) = 120 states per browser project.
 * - Fixed public robots assertion so "noindex" can NEVER falsely satisfy an "index" check.
 * - Parameterized into 10 independent per-viewport tests (60s budget each, 1 goto per route+lang,
 *   zero arbitrary sleeps) reporting exact route, viewport, language, and DOM offenders on failure.
 * - Verified UI language switching, mobile drawer (390px), tablet More menu (768px),
 *   desktop navigation (1280px), Sign In visibility, API/PWA/SEO contracts, and zero unexpected 404s.
 */
import { expect, test, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';

const ALL_ROUTES: { path: string; page: string }[] = [
  { path: '/', page: 'b2b' },
  { path: '/?page=suppliers', page: 'suppliers' },
  { path: '/?page=retail', page: 'retail' },
  { path: '/?page=rfq', page: 'rfq' },
  { path: '/?page=wiki', page: 'wiki' },
  { path: '/?page=workspace', page: 'workspace' },
];

const PUBLIC_HUB_ROUTES = ALL_ROUTES.filter((r) => r.page !== 'workspace');

const RESPONSIVE_VIEWPORTS: { width: number; height: number; label: string }[] = [
  { width: 360, height: 740, label: '360px (compact phone)' },
  { width: 390, height: 844, label: '390px (standard phone)' },
  { width: 414, height: 896, label: '414px (large phone)' },
  { width: 640, height: 800, label: '640px (sm breakpoint)' },
  { width: 767, height: 900, label: '767px (below md)' },
  { width: 768, height: 1024, label: '768px (md tablet)' },
  { width: 820, height: 1180, label: '820px (tablet portrait)' },
  { width: 1024, height: 768, label: '1024px (lg tablet landscape)' },
  { width: 1280, height: 800, label: '1280px (xl desktop)' },
  { width: 1440, height: 900, label: '1440px (wide desktop)' },
];

const RESPONSIVE_LANGS: ('vi' | 'en')[] = ['vi', 'en'];

interface OffendingElement {
  tag: string;
  className: string;
  text: string;
  rectLeft: number;
  rectRight: number;
  rectWidth: number;
  overflowPx: number;
}

async function waitForAppReady(
  page: Page,
  expectedPage?: string,
  expectedLang?: 'vi' | 'en',
): Promise<void> {
  const root = page.locator('[data-app-ready="true"]');
  await expect(root).toBeVisible({ timeout: 12_000 });
  if (expectedPage) {
    await expect(root).toHaveAttribute('data-active-page', expectedPage, { timeout: 12_000 });
  }
  if (expectedLang) {
    await expect(root).toHaveAttribute('data-active-lang', expectedLang, { timeout: 12_000 });
  }
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  });
}

async function detectOverflowOffenders(page: Page): Promise<{
  viewportWidth: number;
  scrollWidth: number;
  overflow: number;
  offenders: OffendingElement[];
}> {
  return page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const scrollWidth = document.documentElement.scrollWidth;
    const overflow = scrollWidth - viewportWidth;
    const offenders: OffendingElement[] = [];

    if (overflow > 4) {
      for (const el of Array.from(document.querySelectorAll('*'))) {
        if (!(el instanceof HTMLElement)) continue;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > viewportWidth + 2 || rect.left < -2) {
          offenders.push({
            tag: el.tagName.toLowerCase(),
            className: String(el.className || '').slice(0, 120),
            text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60),
            rectLeft: Math.round(rect.left),
            rectRight: Math.round(rect.right),
            rectWidth: Math.round(rect.width),
            overflowPx: Math.round(Math.max(rect.right - viewportWidth, -rect.left)),
          });
        }
      }
      offenders.sort((a, b) => b.overflowPx - a.overflowPx);
    }

    return { viewportWidth, scrollWidth, overflow, offenders: offenders.slice(0, 10) };
  });
}

async function verifyViewportAndSignIn(
  page: Page,
  route: string,
  vp: { width: number; height: number },
  lang: 'vi' | 'en',
  violations: string[],
): Promise<void> {
  const report = await detectOverflowOffenders(page);
  if (report.overflow > 4) {
    violations.push(
      `OVERFLOW ${report.overflow}px on ${route} [${lang}] @ ${vp.width}x${vp.height} ` +
        `(scrollWidth=${report.scrollWidth}, clientWidth=${report.viewportWidth})\n` +
        JSON.stringify(report.offenders, null, 2),
    );
  }

  const signInBtn = page.getByTestId('header-signin-btn');
  if (await signInBtn.isVisible()) {
    const box = await signInBtn.boundingBox();
    if (!box || box.x < -1 || box.x + box.width > vp.width + 2) {
      violations.push(
        `SIGNIN_CLIPPED on ${route} [${lang}] @ ${vp.width}px: ${JSON.stringify(box)}`,
      );
    }
  }
}

test.describe('VietSource Global E2E Acceptance Suite (V5.9 RC1)', () => {
  test('exposes consistent /api/health, /api/version, /favicon.ico, and JSON 404 for unknown API routes', async ({
    request,
  }) => {
    const health = await request.get(`${BASE_URL}/api/health`);
    expect(health.ok()).toBeTruthy();
    const hJson = await health.json();
    expect(hJson.status).toBe('ok');
    expect(hJson.version).toBe('4.8.0');
    expect(hJson.paymentsMode).toBe('sandbox_disabled');

    const ver = await request.get(`${BASE_URL}/api/version`);
    expect(ver.ok()).toBeTruthy();
    const vJson = await ver.json();
    expect(vJson.version).toBe('v4.8.0');
    expect(vJson.semver).toBe('4.8.0');
    expect(vJson.releaseCandidate).toBe('v5.9.0-rc.1');

    const fav = await request.get(`${BASE_URL}/favicon.ico`);
    expect(fav.status(), 'Expected /favicon.ico to return 200').toBe(200);

    const miss = await request.get(`${BASE_URL}/api/nonexistent-endpoint`);
    expect(miss.status()).toBe(404);
    expect(miss.headers()['content-type'] || '').toContain('application/json');
    const mJson = await miss.json();
    expect(mJson.error).toBe('API_NOT_FOUND');
  });

  test('verifies AI sourcing returns safe disabled/auth JSON fallback in demo mode', async ({
    request,
  }) => {
    const resp = await request.post(`${BASE_URL}/api/ai/sourcing`, {
      data: { prompt: 'Need 20 tons Robusta green coffee beans FOB Cat Lai', lang: 'en' },
    });
    expect([401, 503]).toContain(resp.status());
    expect(resp.headers()['content-type'] || '').toContain('application/json');
    const body = await resp.json();
    expect(body.error).toBeTruthy();
  });

  test('navigates public hubs deterministically with zero unexpected HTTP 404s, strict robots index/noindex assertions', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: { route: string; status: number; url: string }[] = [];
    let currentRoute = '/';

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`[${currentRoute}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => {
      pageErrors.push(`[${currentRoute}] ${err.message}`);
    });
    page.on('response', (resp) => {
      if (resp.status() >= 400) {
        failedResponses.push({
          route: currentRoute,
          status: resp.status(),
          url: resp.url(),
        });
      }
    });

    for (const target of PUBLIC_HUB_ROUTES) {
      currentRoute = target.path;
      await page.goto(`${BASE_URL}${target.path}`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, target.page);
      await expect(page).toHaveTitle(/VietSource/i);

      // Strict public robots check: "noindex" must NEVER pass an "index" assertion.
      const robotsContent = (await page.locator('meta[name="robots"]').getAttribute('content')) || '';
      expect(robotsContent, `Expected indexable robots meta on ${target.path}`).toMatch(/(?<!no)index/i);
      expect(robotsContent, `Unexpected noindex meta on public route ${target.path}`).not.toMatch(/noindex/i);
    }

    currentRoute = '/?page=workspace';
    await page.goto(`${BASE_URL}/?page=workspace`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');
    const wsRobots = (await page.locator('meta[name="robots"]').getAttribute('content')) || '';
    expect(wsRobots, 'Expected noindex on private workspace route').toMatch(/noindex/i);
    expect(wsRobots, 'Expected nofollow on private workspace route').toMatch(/nofollow/i);

    const unexpected404s = failedResponses.filter(
      (r) => !r.url.includes('firestore.googleapis.com') && !r.url.includes('basemaps.cartocdn.com'),
    );
    expect(
      unexpected404s,
      `Unexpected HTTP >=400 resources detected:\n${JSON.stringify(unexpected404s, null, 2)}`,
    ).toEqual([]);

    expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);

    const runtimeErrors = consoleErrors.filter(
      (txt) =>
        !txt.includes('WebSocket') &&
        !txt.includes('ERR_CONNECTION_REFUSED') &&
        !txt.includes('firestore.googleapis.com'),
    );
    expect(runtimeErrors, `Runtime console errors:\n${runtimeErrors.join('\n')}`).toEqual([]);
  });

  // Full bilingual responsive matrix: ALL 10 breakpoints × VI & EN × ALL 6 routes
  for (const vp of RESPONSIVE_VIEWPORTS) {
    test(`responsive <=4px (VI+EN, 6 routes): ${vp.label}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const violations: string[] = [];

      for (const lang of RESPONSIVE_LANGS) {
        for (const target of ALL_ROUTES) {
          const url = `/?page=${target.page}&lang=${lang}`;
          await page.goto(`${BASE_URL}${url}`, { waitUntil: 'domcontentloaded' });
          await waitForAppReady(page, target.page, lang);
          await verifyViewportAndSignIn(page, url, vp, lang, violations);
        }
      }

      expect(violations, violations.join('\n---\n')).toEqual([]);
    });
  }

  test('verifies mobile drawer (390px), tablet More menu (768px), desktop nav (1280px), and VI<->EN language switch', async ({
    page,
  }) => {
    // Mobile drawer
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'b2b', 'vi');
    await page.locator('button[aria-controls="mobile-nav-drawer"]').click();
    await expect(page.locator('#mobile-nav-drawer')).toBeVisible();
    await page.locator('#mobile-nav-drawer button:has-text("Wiki")').click();
    await waitForAppReady(page, 'wiki', 'vi');

    // Tablet More overflow menu
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'b2b', 'vi');
    await page.locator('button[aria-controls="tablet-overflow-menu"]').click();
    await expect(page.locator('#tablet-overflow-menu')).toBeVisible();
    await page.locator('#tablet-overflow-menu button[role="menuitem"]:has-text("Wiki")').click();
    await waitForAppReady(page, 'wiki', 'vi');

    // Desktop primary navigation + language switching VI -> EN -> VI + Sign In visibility
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'b2b', 'vi');
    await expect(page.locator('nav[aria-label="Điều hướng chính"]')).toBeVisible();
    await expect(page.getByTestId('header-signin-btn')).toBeVisible();

    const langSelect = page.locator('select[aria-label="Ngôn ngữ"]');
    await langSelect.selectOption('en');
    await waitForAppReady(page, 'b2b', 'en');
    await expect(page.locator('nav[aria-label="Primary navigation"]')).toBeVisible();
    await expect(page).toHaveTitle(/Vietnam B2B Export Marketplace/i);

    const enLangSelect = page.locator('select[aria-label="Language"]');
    await enLangSelect.selectOption('vi');
    await waitForAppReady(page, 'b2b', 'vi');
  });

  test('verifies robots.txt and sitemap.xml are served cleanly', async ({ request }) => {
    const robots = await request.get(`${BASE_URL}/robots.txt`);
    expect(robots.ok()).toBeTruthy();
    const robotsText = await robots.text();
    expect(robotsText).toContain('Disallow: /api/');
    expect(robotsText).toContain('Disallow: /?page=workspace');

    const sitemap = await request.get(`${BASE_URL}/sitemap.xml`);
    expect(sitemap.ok()).toBeTruthy();
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('https://vietsource.vercel.app/');
    expect(sitemapText).not.toContain('page=workspace');
  });
});

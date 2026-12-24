/**
 * VietSource Global — Instrumented Playwright E2E Acceptance Suite (V5.9 RC1)
 *
 * Root-cause fixes (Mega Prompt 07):
 * - Replaces `waitUntil: 'networkidle'` (which hangs indefinitely behind Firestore
 *   long-polling connections) with deterministic `domcontentloaded` + `[data-app-ready="true"]`
 *   readiness checks and `data-active-page` assertions.
 * - Tests ALL 10 responsive breakpoints (360, 390, 414, 640, 767, 768, 820, 1024, 1280, 1440px)
 *   plus Vietnamese & English text lengths, mobile drawer, tablet More overflow menu,
 *   and Login button visibility inside viewport bounds.
 * - Captures EVERY HTTP >= 400 resource URL + status code and exact offending DOM rects.
 */
import { expect, test, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';

const ALL_VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 640, height: 800 },
  { width: 767, height: 900 },
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

const PUBLIC_ROUTES = [
  { path: '/', page: 'b2b' },
  { path: '/?page=b2b', page: 'b2b' },
  { path: '/?page=suppliers', page: 'suppliers' },
  { path: '/?page=rfq', page: 'rfq' },
  { path: '/?page=retail', page: 'retail' },
  { path: '/?page=wiki', page: 'wiki' },
];

interface OffendingElement {
  tag: string;
  className: string;
  text: string;
  rectLeft: number;
  rectRight: number;
  rectWidth: number;
  overflowPx: number;
}

async function waitForAppReady(page: Page, expectedPage?: string): Promise<void> {
  const root = page.locator('[data-app-ready="true"]');
  await expect(root).toBeVisible({ timeout: 10_000 });
  if (expectedPage) {
    await expect(root).toHaveAttribute('data-active-page', expectedPage, { timeout: 10_000 });
  }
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

  test('navigates public hubs deterministically with zero unexpected HTTP 404s and enforces noindex on workspace', async ({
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

    for (const target of PUBLIC_ROUTES) {
      currentRoute = target.path;
      await page.goto(`${BASE_URL}${target.path}`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, target.page);
      await expect(page).toHaveTitle(/VietSource/i);
    }

    currentRoute = '/?page=suppliers';
    await page.goto(`${BASE_URL}/?page=suppliers`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index/i);

    currentRoute = '/?page=workspace';
    await page.goto(`${BASE_URL}/?page=workspace`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);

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

  test('checks responsive layouts (<= 4px overflow) across all 10 breakpoints (360px–1440px) in VI & EN', async ({
    page,
  }) => {
    const violations: string[] = [];

    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize(vp);
      const langsToCheck = [360, 768, 820, 1024, 1280, 1440].includes(vp.width) ? ['vi', 'en'] : ['vi'];
      for (const lang of langsToCheck) {
        const routes = lang === 'vi'
          ? ['/', '/?page=b2b', '/?page=suppliers', '/?page=retail', '/?page=wiki']
          : ['/?page=b2b&lang=en', '/?page=suppliers&lang=en'];

        for (const route of routes) {
          await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
          await waitForAppReady(page);
          await page.waitForTimeout(120);

          const report = await detectOverflowOffenders(page);
          if (report.overflow > 4) {
            violations.push(
              `OVERFLOW ${report.overflow}px on ${route} [${lang}] @ ${vp.width}x${vp.height} ` +
                `(scrollWidth=${report.scrollWidth}, clientWidth=${report.viewportWidth})\n` +
                JSON.stringify(report.offenders, null, 2),
            );
          }

          // Verify Sign In button stays visible inside the header viewport
          const signInBtn = page.getByTestId('header-signin-btn');
          if (await signInBtn.isVisible()) {
            const box = await signInBtn.boundingBox();
            if (!box || box.x + box.width > vp.width + 2) {
              violations.push(
                `SIGNIN_CLIPPED on ${route} [${lang}] @ ${vp.width}px: ${JSON.stringify(box)}`,
              );
            }
          }
        }
      }
    }

    expect(violations, violations.join('\n---\n')).toEqual([]);
  });

  test('verifies mobile drawer (390px) and tablet More overflow menu (768px) navigation', async ({
    page,
  }) => {
    // Mobile drawer check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'b2b');
    await page.locator('button[aria-controls="mobile-nav-drawer"]').click();
    await expect(page.locator('#mobile-nav-drawer')).toBeVisible();
    await page.locator('#mobile-nav-drawer button:has-text("Wiki")').click();
    await waitForAppReady(page, 'wiki');

    // Tablet overflow menu check
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'b2b');
    await page.locator('button[aria-controls="tablet-overflow-menu"]').click();
    await expect(page.locator('#tablet-overflow-menu')).toBeVisible();
    await page.locator('#tablet-overflow-menu button[role="menuitem"]:has-text("Wiki")').click();
    await waitForAppReady(page, 'wiki');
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

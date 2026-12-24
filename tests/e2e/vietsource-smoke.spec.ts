/**
 * VietSource Global — Instrumented Playwright E2E Acceptance Suite (V5.9 RC1)
 *
 * Diagnostics:
 * - Captures EVERY HTTP >= 400 resource URL + status code during public navigation.
 * - Reports EXACT offending DOM elements (tag, classes, bounding rect) when
 *   horizontal overflow exceeds 4px at 360px, 390px, 768px, 1024px, or 1440px.
 * - Checks API health/version alignment, JSON 404, AI disabled fallback,
 *   favicon.ico, robots.txt, sitemap.xml, and private workspace noindex SEO.
 */
import { expect, test, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const PUBLIC_ROUTES = ['/', '/?page=b2b', '/?page=suppliers', '/?page=rfq', '/?page=retail', '/?page=wiki'];

interface OffendingElement {
  tag: string;
  className: string;
  text: string;
  rectLeft: number;
  rectRight: number;
  rectWidth: number;
  overflowPx: number;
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
            className: String(el.className || '').slice(0, 100),
            text: (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50),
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

  test('navigates public hubs with zero unexpected HTTP 404s and enforces noindex on workspace', async ({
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

    for (const p of PUBLIC_ROUTES) {
      currentRoute = p;
      await page.goto(`${BASE_URL}${p}`, { waitUntil: 'networkidle' });
      await expect(page).toHaveTitle(/VietSource/i);
    }

    currentRoute = '/?page=suppliers';
    await page.goto(`${BASE_URL}/?page=suppliers`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index/i);

    currentRoute = '/?page=workspace';
    await page.goto(`${BASE_URL}/?page=workspace`, { waitUntil: 'domcontentloaded' });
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

  test('checks responsive layouts (<= 4px overflow) with offender reporting across 360px–1440px', async ({
    page,
  }) => {
    const violations: string[] = [];

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/?page=b2b', '/?page=suppliers', '/?page=retail', '/?page=wiki']) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(250);
        const report = await detectOverflowOffenders(page);
        if (report.overflow > 4) {
          violations.push(
            `OVERFLOW ${report.overflow}px on ${route} @ ${vp.width}x${vp.height} ` +
              `(scrollWidth=${report.scrollWidth}, clientWidth=${report.viewportWidth})\n` +
              JSON.stringify(report.offenders, null, 2),
          );
        }
      }
    }

    expect(violations, violations.join('\n---\n')).toEqual([]);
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

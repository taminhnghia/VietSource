/**
 * VietSource Global — Executable Playwright E2E Acceptance Suite (V5.9 RC1)
 * Covers API health/version alignment, JSON 404, AI disabled fallback,
 * public hub routing, private workspace noindex SEO, robots/sitemap,
 * and responsive zero-overflow viewports (360, 390, 768, 1024, 1440px).
 * Requires Chromium binaries (`bunx playwright install --with-deps chromium`).
 */
import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';
const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

test.describe('VietSource Global E2E Acceptance Suite (V5.9 RC1)', () => {
  test('exposes consistent /api/health, /api/version, and JSON 404 for unknown API routes', async ({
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

  test('navigates public hubs and enforces noindex on private workspace', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    for (const p of ['/', '/?page=b2b', '/?page=suppliers', '/?page=rfq', '/?page=retail', '/?page=wiki']) {
      await page.goto(`${BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveTitle(/VietSource/i);
    }

    await page.goto(`${BASE_URL}/?page=suppliers`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index/i);

    await page.goto(`${BASE_URL}/?page=workspace`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);

    const runtimeErrors = consoleErrors.filter(
      (txt) => !txt.includes('WebSocket') && !txt.includes('ERR_CONNECTION_REFUSED'),
    );
    expect(runtimeErrors).toEqual([]);
  });

  test('checks responsive layouts across 360px, 390px, 768px, 1024px, and 1440px', async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(4);
    }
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

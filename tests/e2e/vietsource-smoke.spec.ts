/**
 * VietSource Global — Executable Playwright E2E Suite (V5.5–V5.7)
 * Covers homepage, navigation, mobile viewport, API health/version alignment,
 * API 404 JSON behavior, AI disabled fallback, and private workspace noindex SEO.
 * Requires Chromium binaries (`bunx playwright install --with-deps chromium`).
 */
import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';

test.describe('VietSource Global E2E Suite (V5.7 RC1)', () => {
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
    expect(vJson.releaseCandidate).toBe('v5.7.0-rc.1');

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

  test('loads homepage, navigates across public hubs, and protects private workspace from indexing', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/VietSource/i);

    await page.goto(`${BASE_URL}/?page=suppliers`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index/i);

    await page.goto(`${BASE_URL}/?page=workspace`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/i);

    const runtimeErrors = consoleErrors.filter(
      (txt) => !txt.includes('WebSocket') && !txt.includes('ERR_CONNECTION_REFUSED'),
    );
    expect(runtimeErrors).toEqual([]);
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

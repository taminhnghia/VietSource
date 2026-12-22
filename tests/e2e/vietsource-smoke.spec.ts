/**
 * VietSource Global — Playwright E2E Smoke Test Suite (Prepared for CI / Local Browser)
 * Requires Playwright browser binaries installed (`npx playwright install chromium`).
 */
import { expect, test } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';

test.describe('VietSource Global E2E Smoke', () => {
  test('loads homepage without runtime errors and exposes health endpoint', async ({ page, request }) => {
    const health = await request.get(`${BASE_URL}/api/health`);
    expect(health.ok()).toBeTruthy();
    const json = await health.json();
    expect(json.status).toBe('ok');
    expect(json.paymentsMode).toBe('sandbox_disabled');

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(/VietSource/i);
  });

  test('verifies AI sourcing returns disabled/fallback JSON in public demo mode', async ({ request }) => {
    const resp = await request.post(`${BASE_URL}/api/ai/sourcing`, {
      data: { prompt: 'Need 20 tons Robusta green coffee beans FOB Cat Lai', lang: 'en' },
    });
    expect([401, 503]).toContain(resp.status());
    const ct = resp.headers()['content-type'] || '';
    expect(ct).toContain('application/json');
  });
});

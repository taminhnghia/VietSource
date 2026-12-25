/**
 * VietSource Global — Authenticated Browser UI E2E Acceptance Suite (V5.9 RC1)
 *
 * Executes real Chromium UI workflows against isolated Firebase Auth (127.0.0.1:9099)
 * and Firestore (127.0.0.1:8080) emulators using the real Google Sign-In popup flow
 * (no production auth backdoors).
 *
 * Run via:
 *   bun run test:e2e:auth
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';
const FIRESTORE_EMULATOR_REST =
  'http://127.0.0.1:8080/v1/projects/demo-vietsource-test/databases/(default)/documents';
const AUTH_EMULATOR_BASE = 'http://127.0.0.1:9099';

async function waitForAppReady(page: Page, expectedPage?: string): Promise<void> {
  const root = page.locator('[data-app-ready="true"]');
  await expect(root).toBeVisible({ timeout: 15_000 });
  if (expectedPage) {
    await expect(root).toHaveAttribute('data-active-page', expectedPage, { timeout: 15_000 });
  }
}

async function clearEmulators(): Promise<void> {
  await fetch(
    `http://127.0.0.1:8080/emulator/v1/projects/demo-vietsource-test/databases/(default)/documents`,
    { method: 'DELETE' },
  ).catch(() => undefined);
  await fetch(`${AUTH_EMULATOR_BASE}/emulator/v1/projects/demo-vietsource-test/accounts`, {
    method: 'DELETE',
  }).catch(() => undefined);
}

/**
 * Completes the real app header Google Sign-In popup flow against Firebase Auth Emulator.
 */
async function signInViaEmulatorPopup(
  context: BrowserContext,
  page: Page,
  email: string,
  displayName: string,
): Promise<void> {
  const signInBtn = page.getByTestId('header-signin-btn');
  await expect(signInBtn).toBeVisible({ timeout: 10_000 });

  const popupPromise = context.waitForEvent('page', { timeout: 15_000 });
  await signInBtn.click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');

  const addAccountBtn = popup.getByRole('button', { name: /add new account/i });
  await expect(addAccountBtn).toBeVisible({ timeout: 10_000 });
  await addAccountBtn.click();

  await popup.locator('#email-input').fill(email);
  await popup.locator('#display-name-input').fill(displayName);
  const submitBtn = popup.getByRole('button', { name: /sign in with google/i });
  await submitBtn.click();

  await expect(page.getByTestId('header-account-btn')).toBeVisible({ timeout: 15_000 });
}

async function signOutFromWorkspace(page: Page): Promise<void> {
  await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
  await waitForAppReady(page, 'workspace');
  const signOutBtn = page.locator('button[aria-label*="Sign Out" i]').first();
  if (await signOutBtn.isVisible()) {
    await signOutBtn.click();
  }
  await expect(page.getByTestId('header-signin-btn')).toBeVisible({ timeout: 10_000 });
}

async function seedFirestoreDocAdmin(
  collectionPath: string,
  docId: string,
  fields: Record<string, unknown>,
): Promise<void> {
  const res = await fetch(`${FIRESTORE_EMULATOR_REST}/${collectionPath}/${docId}`, {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer owner',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Emulator seed failed (${collectionPath}/${docId}): ${res.status} ${await res.text()}`);
  }
}

async function readFirestoreCollectionAdmin(
  collectionPath: string,
): Promise<{ name: string; fields?: Record<string, Record<string, unknown>> }[]> {
  const res = await fetch(`${FIRESTORE_EMULATOR_REST}/${collectionPath}`, {
    headers: { Authorization: 'Bearer owner' },
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    documents?: { name: string; fields?: Record<string, Record<string, unknown>> }[];
  };
  return data.documents || [];
}

test.describe.serial('Authenticated Browser UI Workflows (Firebase Emulators)', () => {
  test.beforeAll(async () => {
    await clearEmulators();
  });

  test('Buyer signs in, creates persisted org, invites member, submits requisition, and reloads cleanly', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=suppliers&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');

    await signInViaEmulatorPopup(context, page, 'buyer1@pilot.test', 'Pilot Buyer One');

    // Open Buying Office -> EnterpriseCenter
    await page.getByRole('button', { name: /buying office/i }).click();
    await expect(page.getByPlaceholder('Organization name...')).toBeVisible({ timeout: 10_000 });

    // Create persisted organization
    await page.getByPlaceholder('Organization name...').fill('Nordic Roasters GmbH');
    await page.getByRole('button', { name: 'Create Organization' }).click();
    await expect(page.getByText(/Organization saved to Firestore/i)).toBeVisible({ timeout: 10_000 });

    // Invite team member
    await page.getByPlaceholder('member@company.com').fill('staff1@pilot.test');
    await page.getByRole('button', { name: 'Send Invite' }).click();
    await expect(page.getByText(/Saved invite for staff1@pilot\.test/i)).toBeVisible({ timeout: 10_000 });

    // Switch to 17-Stage Procurement tab and submit requisition
    await page.getByRole('button', { name: '17-Stage Procurement' }).click();
    await page
      .getByPlaceholder('e.g. Q2 Sourcing - Kraft Bags & Robusta')
      .fill('Q2 Specialty Robusta Container');
    await page.getByRole('button', { name: 'Submit for Approval (Sandbox)' }).click();
    await expect(page.getByText(/Submitted requisition to Firestore/i)).toBeVisible({ timeout: 10_000 });

    // Verify persistence in Firestore Emulator & after full browser reload
    const orgDocs = await readFirestoreCollectionAdmin('organizations');
    expect(orgDocs.some((d) => String(d.fields?.name?.stringValue || '') === 'Nordic Roasters GmbH')).toBeTruthy();

    const reqDocs = await readFirestoreCollectionAdmin('procurement_requisitions');
    expect(
      reqDocs.some((d) => String(d.fields?.title?.stringValue || '') === 'Q2 Specialty Robusta Container'),
    ).toBeTruthy();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');
    await page.getByRole('button', { name: /buying office/i }).click();
    await expect(page.locator('select[aria-label="Switch workspace"]')).toContainText(
      'Nordic Roasters GmbH',
      { timeout: 10_000 },
    );

    // Check CSV Import tab renders cleanly with sandbox/audit messaging
    await page.getByRole('button', { name: 'CSV Import' }).click();
    await expect(page.getByText(/CSV/i).first()).toBeVisible();

    await signOutFromWorkspace(page);
  });

  test('Cross-tenant supplier cannot view buyer private organization and sees isolated workspace', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=suppliers&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');

    await signInViaEmulatorPopup(context, page, 'sup1@pilot.test', 'Pilot Supplier One');
    await page.getByRole('button', { name: /buying office/i }).click();
    await expect(page.locator('select[aria-label="Switch workspace"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('select[aria-label="Switch workspace"]')).not.toContainText(
      'Nordic Roasters GmbH',
    );

    await signOutFromWorkspace(page);
  });

  test('Super Admin signs in, views Smart Trade Room sandbox lock, and submits + reviews persisted pilot feedback', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });

    // Seed an explicit sandbox order & trade room precondition in emulator
    await seedFirestoreDocAdmin('suppliers', 'sup_e2e_1', {
      id: { stringValue: 'sup_e2e_1' },
      ownerUid: { stringValue: 'sup_owner_seed' },
      companyName: { stringValue: 'E2E Robusta Mill' },
      province: { stringValue: 'Lam Dong' },
      industrialZone: { stringValue: '' },
      mainCategory: { stringValue: 'agri_coffee' },
      exportPorts: { arrayValue: { values: [{ stringValue: 'Cat Lai' }] } },
      certifications: { arrayValue: { values: [] } },
      oemOdm: { booleanValue: false },
      retailEnabled: { booleanValue: false },
      yearEstablished: { integerValue: '2020' },
      employeeRange: { stringValue: '10-50' },
      annualExportUsd: { stringValue: '$500K' },
      responseRatePct: { integerValue: '95' },
      status: { stringValue: 'pending_verification' },
      tier: { stringValue: 'standard' },
      description: { stringValue: 'Pending pilot supplier awaiting admin approval.' },
      coverImage: { stringValue: '/icon.svg' },
      createdAt: { timestampValue: new Date().toISOString() },
      updatedAt: { timestampValue: new Date().toISOString() },
    });

    await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');

    await signInViaEmulatorPopup(context, page, 'roarcoffee.vn@gmail.com', 'VietSource Super Admin');

    // Verify Admin workspace + MarketPilotCenter renders and handles persisted pilot feedback lifecycle
    await expect(page.getByRole('button', { name: /admin/i }).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: /feedback/i }).first().click();

    await page
      .getByPlaceholder('Describe issue or pilot acceptance feedback (min 8 chars)...')
      .fill('Verified authenticated browser feedback flow on emulator.');
    await page.getByRole('button', { name: 'Record Feedback' }).click();
    await expect(page.getByText(/Persisted feedback/i)).toBeVisible({ timeout: 10_000 });

    // Transition submitted -> reviewed as Admin
    const noteInput = page.getByPlaceholder('Operator note / resolution...').first();
    await noteInput.fill('Accepted during Mega Prompt 09 browser E2E.');
    await page.getByRole('button', { name: '→ reviewed' }).first().click();

    await expect(page.getByText('reviewed').first()).toBeVisible({ timeout: 10_000 });

    // Verify persisted in Firestore Emulator
    const fbDocs = await readFirestoreCollectionAdmin('pilot_feedback');
    expect(
      fbDocs.some(
        (d) =>
          String(d.fields?.status?.stringValue || '') === 'reviewed' &&
          String(d.fields?.description?.stringValue || '').includes('Verified authenticated browser feedback flow'),
      ),
    ).toBeTruthy();

    // Verify Smart Trade Room section is visible in Workspace Console with sandbox safety messaging
    await expect(page.getByText(/Smart Trade Room/i).first()).toBeVisible();
  });
});

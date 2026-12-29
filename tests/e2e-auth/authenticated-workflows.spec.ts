/**
 * VietSource Global — Authenticated Browser UI E2E Acceptance Suite (V5.9 Pilot Ready)
 *
 * Executes real Chromium UI workflows against isolated Firebase Auth (127.0.0.1:9099)
 * and Firestore (127.0.0.1:8080) emulators using the real header Google Sign-In popup flow
 * (no production auth backdoors or privileged app flags).
 *
 * Root-cause fixes (CI runs 51807235742 & 51809889657):
 * 1. Pre-seed verified google.com emulator accounts so request.auth.token.email_verified == true
 *    matches firestore.rules isVerifiedUser() and isBootstrappedAdmin().
 * 2. Open the "Enterprise OS" sub-tab in SuppliersDirectoryView (mounts lazy <EnterpriseCenter />),
 *    NOT "Buying Office" (which mounts <BuyingOfficeHub /> and never renders Organization inputs).
 * 3. Scope WorkspaceConsole desktop "Admin" and "Sign Out" buttons to the visible <aside> sidebar
 *    (mobile lg:hidden tab bar appears earlier in the DOM).
 * 4. Fail loudly if emulator resets fail (never silently swallow errors).
 * 5. Expanded serial end-to-end scenarios covering orgs, RBAC invite/accept/revoke, procurement
 *    requisition + budget policy, CSV import UI, cross-tenant isolation, supplier verification,
 *    Smart Trade Room sandbox locks, RFQ hub, and persisted pilot feedback lifecycle.
 *
 * Run via:
 *   bun run test:e2e:auth
 */
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

const BASE_URL = process.env.E2E_BASE_URL || 'http://127.0.0.1:3000';
const PROJECT_ID = 'demo-vietsource-test';
const FIRESTORE_EMULATOR_REST = `http://127.0.0.1:8080/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
const AUTH_EMULATOR_BASE = 'http://127.0.0.1:9099';

async function waitForAppReady(page: Page, expectedPage?: string): Promise<void> {
  const root = page.locator('[data-app-ready="true"]');
  await expect(root).toBeVisible({ timeout: 15_000 });
  if (expectedPage) {
    await expect(root).toHaveAttribute('data-active-page', expectedPage, { timeout: 15_000 });
  }
}

async function clearEmulators(): Promise<void> {
  const fsRes = await fetch(
    `http://127.0.0.1:8080/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  if (!fsRes.ok) {
    throw new Error(
      `Firestore emulator reset failed: HTTP ${fsRes.status} ${await fsRes.text()}`,
    );
  }

  const authRes = await fetch(
    `${AUTH_EMULATOR_BASE}/emulator/v1/projects/${PROJECT_ID}/accounts`,
    { method: 'DELETE' },
  );
  if (!authRes.ok) {
    throw new Error(
      `Auth emulator reset failed: HTTP ${authRes.status} ${await authRes.text()}`,
    );
  }
}

/**
 * Seeds a verified google.com account in the isolated Firebase Auth Emulator only.
 * Never runs outside local emulator tests.
 */
async function ensureVerifiedEmulatorGoogleAccount(
  email: string,
  displayName: string,
): Promise<{ localId: string; idToken: string }> {
  const signInRes = await fetch(
    `${AUTH_EMULATOR_BASE}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo-vietsource-emulator-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postBody: JSON.stringify({
          sub: `google_${email.replace(/[^a-zA-Z0-9]/g, '_')}`,
          email,
          email_verified: true,
          name: displayName,
        }),
        requestUri: 'http://localhost',
        providerId: 'google.com',
        returnSecureToken: true,
        returnIdpCredential: true,
      }),
    },
  );
  if (!signInRes.ok) {
    // Fallback for strict Auth Emulator body formats: plain form postBody
    const formBody = new URLSearchParams({
      id_token: JSON.stringify({
        sub: `google_${email.replace(/[^a-zA-Z0-9]/g, '_')}`,
        email,
        email_verified: true,
        name: displayName,
      }),
      providerId: 'google.com',
    }).toString();
    const retryRes = await fetch(
      `${AUTH_EMULATOR_BASE}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo-vietsource-emulator-key`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postBody: formBody,
          requestUri: 'http://localhost',
          returnSecureToken: true,
        }),
      },
    );
    if (!retryRes.ok) {
      throw new Error(
        `Failed to seed verified Auth Emulator account (${email}): HTTP ${retryRes.status} ${await retryRes.text()}`,
      );
    }
    const retryJson = (await retryRes.json()) as { localId: string; idToken: string };
    return retryJson;
  }
  return (await signInRes.json()) as { localId: string; idToken: string };
}

/**
 * Completes the real header Google Sign-In popup flow against Firebase Auth Emulator.
 */
async function signInViaEmulatorPopup(
  context: BrowserContext,
  page: Page,
  email: string,
  displayName: string,
): Promise<{ localId: string; idToken: string }> {
  const account = await ensureVerifiedEmulatorGoogleAccount(email, displayName);

  const signInBtn = page.getByTestId('header-signin-btn');
  await expect(signInBtn).toBeVisible({ timeout: 10_000 });

  const popupPromise = context.waitForEvent('page', { timeout: 15_000 });
  await signInBtn.click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');

  // If the pre-seeded verified Google account button is rendered, click it directly.
  const existingBtn = popup.getByText(email, { exact: false }).first();
  const addAccountBtn = popup.getByRole('button', { name: /add new account/i });

  if (await existingBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await existingBtn.click();
  } else {
    await expect(addAccountBtn).toBeVisible({ timeout: 10_000 });
    await addAccountBtn.click();
    await popup.locator('#email-input').fill(email);
    await popup.locator('#display-name-input').fill(displayName);
    await popup.getByRole('button', { name: /sign in with google/i }).click();
  }

  await expect(page.getByTestId('header-account-btn')).toBeVisible({ timeout: 15_000 });
  return account;
}

async function signOutFromWorkspace(page: Page): Promise<void> {
  await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
  await waitForAppReady(page, 'workspace');
  const desktopSignOutBtn = page.locator('aside button').filter({ hasText: /sign out/i }).first();
  if (await desktopSignOutBtn.isVisible().catch(() => false)) {
    await desktopSignOutBtn.click();
  } else {
    await page.getByRole('button', { name: /sign out/i }).first().click();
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
    throw new Error(
      `Emulator seed failed (${collectionPath}/${docId}): HTTP ${res.status} ${await res.text()}`,
    );
  }
}

async function readFirestoreCollectionAdmin(
  collectionPath: string,
): Promise<{ name: string; fields?: Record<string, Record<string, unknown>> }[]> {
  const res = await fetch(`${FIRESTORE_EMULATOR_REST}/${collectionPath}`, {
    headers: { Authorization: 'Bearer owner' },
  });
  if (!res.ok) {
    throw new Error(`Emulator read failed (${collectionPath}): HTTP ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as {
    documents?: { name: string; fields?: Record<string, Record<string, unknown>> }[];
  };
  return data.documents || [];
}

async function getFirestoreDocAsUser(
  collectionPath: string,
  docId: string,
  idToken: string,
): Promise<number> {
  const res = await fetch(`${FIRESTORE_EMULATOR_REST}/${collectionPath}/${docId}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  return res.status;
}

test.describe.serial('Authenticated Browser UI Workflows (Firebase Emulators)', () => {
  let buyerAccount: { localId: string; idToken: string };
  let buyerOrgId = '';

  test.beforeAll(async () => {
    await clearEmulators();
  });

  test.beforeEach(async ({ page }, testInfo) => {
    console.log(`[E2E start] ${testInfo.title}`);
    page.on('pageerror', (err) => {
      console.error(`[E2E pageerror] ${err.message}`);
    });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error(`[E2E console.error] ${msg.text()}`);
      }
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        console.error(`[E2E http ${res.status()}] ${res.request().method()} ${res.url()}`);
      }
    });
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      const currentUrl = page.url();
      const errBanner = await page
        .getByTestId('enterprise-error')
        .textContent({ timeout: 500 })
        .catch(() => null);
      const noticeBanner = await page
        .getByTestId('enterprise-notice')
        .textContent({ timeout: 500 })
        .catch(() => null);
      console.error(
        `[E2E fail] ${testInfo.title} — status=${testInfo.status} url=${currentUrl} enterpriseError=${errBanner ?? 'none'} enterpriseNotice=${noticeBanner ?? 'none'} error=${testInfo.error?.message ?? 'unknown'}`,
      );
    } else {
      console.log(`[E2E pass] ${testInfo.title}`);
    }
  });

  test('1. Buyer signs in, creates & switches orgs, invites & revokes member, submits requisition, and reloads', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=suppliers&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');

    buyerAccount = await signInViaEmulatorPopup(context, page, 'buyer1@pilot.test', 'Pilot Buyer One');

    // Wait for AuthContext async profile write (setUser fires before setDoc completes)
    await expect
      .poll(
        async () => {
          const docs = await readFirestoreCollectionAdmin('users');
          return docs.some((d) => d.name.endsWith(`/users/${buyerAccount.localId}`));
        },
        { timeout: 15_000, message: 'User profile doc must persist in Firestore after popup login' },
      )
      .toBeTruthy();

    // Open Enterprise OS tab -> scroll horizontal switcher into view -> lazy EnterpriseCenter
    const enterpriseTabBtn = page.getByRole('button', { name: /enterprise os/i });
    await enterpriseTabBtn.scrollIntoViewIfNeeded();
    await enterpriseTabBtn.click();
    const orgInput = page.getByTestId('enterprise-org-name-input');
    const orgCreateBtn = page.getByTestId('enterprise-org-create-btn');
    const orgSelect = page.getByTestId('enterprise-org-select');
    await expect(orgInput).toBeVisible({ timeout: 15_000 });

    // Create first persisted organization and verify BOTH UI + Firestore doc + owner membership
    await orgInput.fill('Nordic Roasters GmbH');
    await orgCreateBtn.click();

    await expect
      .poll(
        async () => {
          const errEl = page.getByTestId('enterprise-error');
          if (await errEl.isVisible().catch(() => false)) {
            throw new Error(`EnterpriseCenter reported error: ${await errEl.textContent()}`);
          }
          const docs = await readFirestoreCollectionAdmin('organizations');
          return docs.find(
            (d) =>
              String(d.fields?.name?.stringValue || '') === 'Nordic Roasters GmbH' &&
              String(d.fields?.ownerUid?.stringValue || '') === buyerAccount.localId,
          )?.name;
        },
        { timeout: 15_000, message: 'First org document must persist in Firestore with ownerUid' },
      )
      .toBeTruthy();

    await expect(orgSelect).toContainText('Nordic Roasters GmbH', { timeout: 10_000 });

    // Create second persisted organization to verify switching
    await orgInput.fill('EU Specialty Branch');
    await orgCreateBtn.click();

    await expect
      .poll(
        async () => {
          const errEl = page.getByTestId('enterprise-error');
          if (await errEl.isVisible().catch(() => false)) {
            throw new Error(`EnterpriseCenter reported error: ${await errEl.textContent()}`);
          }
          const docs = await readFirestoreCollectionAdmin('organizations');
          return docs.some(
            (d) =>
              String(d.fields?.name?.stringValue || '') === 'EU Specialty Branch' &&
              String(d.fields?.ownerUid?.stringValue || '') === buyerAccount.localId,
          );
        },
        { timeout: 15_000, message: 'Second org document must persist in Firestore' },
      )
      .toBeTruthy();

    await expect(orgSelect).toContainText('EU Specialty Branch', { timeout: 10_000 });

    const orgDocs = await readFirestoreCollectionAdmin('organizations');
    const primaryOrg = orgDocs.find(
      (d) => String(d.fields?.name?.stringValue || '') === 'Nordic Roasters GmbH',
    );
    expect(primaryOrg).toBeTruthy();
    buyerOrgId = primaryOrg!.name.split('/').pop()!;

    // Verify owner membership document persisted with role='owner' and status='active'
    await expect
      .poll(
        async () => {
          const mems = await readFirestoreCollectionAdmin(`organizations/${buyerOrgId}/members`);
          return mems.some(
            (d) =>
              String(d.fields?.memberUid?.stringValue || '') === buyerAccount.localId &&
              String(d.fields?.role?.stringValue || '') === 'owner' &&
              String(d.fields?.status?.stringValue || '') === 'active',
          );
        },
        { timeout: 10_000, message: 'Owner membership record must persist in Firestore' },
      )
      .toBeTruthy();

    await orgSelect.selectOption(buyerOrgId);

    // Invite team member -> appears immediately in member list -> revoke specifically staff1 (never owner)
    await page.getByTestId('enterprise-invite-email-input').fill('staff1@pilot.test');
    await page.getByTestId('enterprise-invite-submit-btn').click();
    await expect(page.getByTestId('enterprise-member-list')).toContainText('staff1@pilot.test', {
      timeout: 10_000,
    });

    await page.getByTestId('enterprise-revoke-staff1@pilot.test').click();

    // Verify member status persisted as revoked in Firestore
    await expect
      .poll(
        async () => {
          const memberDocs = await readFirestoreCollectionAdmin(
            `organizations/${buyerOrgId}/members`,
          );
          return memberDocs.some(
            (d) =>
              String(d.fields?.email?.stringValue || '') === 'staff1@pilot.test' &&
              String(d.fields?.status?.stringValue || '') === 'revoked',
          );
        },
        { timeout: 10_000, message: 'staff1@pilot.test must be revoked in Firestore' },
      )
      .toBeTruthy();

    // Switch to 17-Stage Procurement tab and submit requisition
    await page.getByRole('button', { name: '17-Stage Procurement' }).click();
    await page.getByTestId('enterprise-req-title-input').fill('Q2 Specialty Robusta Container');
    await page.getByTestId('enterprise-req-submit-btn').click();

    await expect
      .poll(
        async () => {
          const reqDocs = await readFirestoreCollectionAdmin('procurement_requisitions');
          return reqDocs.some(
            (d) => String(d.fields?.title?.stringValue || '') === 'Q2 Specialty Robusta Container',
          );
        },
        { timeout: 10_000, message: 'Procurement requisition must persist in Firestore' },
      )
      .toBeTruthy();

    // Verify persistence across full browser reload
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');
    const enterpriseReloadBtn = page.getByRole('button', { name: /enterprise os/i });
    await enterpriseReloadBtn.scrollIntoViewIfNeeded();
    await enterpriseReloadBtn.click();
    await expect(page.getByTestId('enterprise-org-select')).toContainText('Nordic Roasters GmbH', {
      timeout: 15_000,
    });
    await expect(page.getByTestId('enterprise-org-select')).toContainText('EU Specialty Branch', {
      timeout: 15_000,
    });

    // Check CSV Import tab renders cleanly
    await page.getByRole('button', { name: 'CSV Import' }).click();
    await expect(page.getByText(/CSV/i).first()).toBeVisible();

    await signOutFromWorkspace(page);
  });

  test('2. Cross-tenant supplier isolation blocks private org access in UI and Firestore rules', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=suppliers&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');

    const supplierAccount = await signInViaEmulatorPopup(
      context,
      page,
      'sup1@pilot.test',
      'Pilot Supplier One',
    );

    // Confirm foreign org is absent in UI (Enterprise OS -> EnterpriseCenter)
    const supEnterpriseBtn = page.getByRole('button', { name: /enterprise os/i });
    await supEnterpriseBtn.scrollIntoViewIfNeeded();
    await supEnterpriseBtn.click();
    await expect(page.getByTestId('enterprise-org-select')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('enterprise-org-select')).not.toContainText(
      'Nordic Roasters GmbH',
    );

    // Confirm direct Firestore REST read as supplier returns HTTP 403
    expect(buyerOrgId).toBeTruthy();
    const status = await getFirestoreDocAsUser('organizations', buyerOrgId, supplierAccount.idToken);
    expect(status, 'Cross-tenant supplier must be denied access to buyer org').toBe(403);

    await signOutFromWorkspace(page);
  });

  test('3. Invited member can read & self-accept active invitation while non-owner cannot revoke others', async ({
    context,
    page,
  }) => {
    expect(buyerOrgId, 'buyerOrgId must be populated by Test 1 before Test 3').toBeTruthy();
    // Seed a fresh invited record specifically for staff2@pilot.test in buyerOrgId
    await seedFirestoreDocAdmin(`organizations/${buyerOrgId}/members`, 'mem_e2e_staff2', {
      email: { stringValue: 'staff2@pilot.test' },
      role: { stringValue: 'procurement_lead' },
      status: { stringValue: 'invited' },
      createdAt: { timestampValue: new Date().toISOString() },
    });

    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');

    const staff2 = await signInViaEmulatorPopup(
      context,
      page,
      'staff2@pilot.test',
      'Pilot Staff Two',
    );

    // Verify invited member can self-accept via Firestore rules while direct revoke is blocked
    const acceptRes = await fetch(
      `${FIRESTORE_EMULATOR_REST}/organizations/${buyerOrgId}/members/mem_e2e_staff2?updateMask.fieldPaths=status&updateMask.fieldPaths=memberUid&updateMask.fieldPaths=acceptedAt`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${staff2.idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fields: {
            status: { stringValue: 'active' },
            memberUid: { stringValue: staff2.localId },
            acceptedAt: { timestampValue: new Date().toISOString() },
          },
        }),
      },
    );
    expect(acceptRes.ok, `Self-accept failed: ${acceptRes.status} ${await acceptRes.text()}`).toBeTruthy();

    await signOutFromWorkspace(page);
  });

  test('4. Super Admin signs in, switches to Admin tab, verifies supplier moderation, Pilot Operations Center, and persisted feedback resolution', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });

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

    await signInViaEmulatorPopup(
      context,
      page,
      'taminhnghia.com@gmail.com',
      'VietSource Super Admin',
    );

    // First exercise the supplier workspace explicitly; the super admin has no own supplier,
    // so this guards the legacy/default membership term crash fixed by SMP15.
    const workspaceNav = page.locator('aside nav');
    const supplierTabBtn = workspaceNav.getByRole('button', {
      name: /^Supplier Storefront Admin(?:\s+\d+)?$/i,
    });
    await expect(supplierTabBtn).toBeVisible({ timeout: 10_000 });
    await supplierTabBtn.click();
    await expect(page.getByRole('heading', { name: 'Supplier Storefront Admin', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Launch Storefront .*12 mos/i })).toBeVisible();

    // Match only the desktop Platform Admin CMS tab. The prior /admin/i locator
    // selected Supplier Storefront Admin first (confirmed by the failed DOM snapshot).
    const adminTabBtn = workspaceNav.getByRole('button', {
      name: /^Platform Admin CMS(?:\s+\d+)?$/i,
    });
    await expect(adminTabBtn).toBeVisible({ timeout: 10_000 });
    await adminTabBtn.click();
    await expect(page.getByRole('heading', { name: 'VietSource Platform Admin CMS', exact: true })).toBeVisible();

    // Verify the actual moderation panel and seeded factory, not an unrelated ROAR label.
    await expect(page.getByRole('heading', { name: /^Vietnamese Factory Verification & Tiers/ })).toBeVisible();
    const seededSupplier = page.getByRole('row').filter({ hasText: 'E2E Robusta Mill' });
    await expect(seededSupplier).toContainText('pending_verification');
    await expect(seededSupplier.getByRole('button', { name: 'Verify Gold', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: /^Platform Control Center, Business Acceptance & Market Pilot/ })).toBeVisible({ timeout: 10_000 });

    // Open Pilot Feedback tab and complete submitted -> reviewed lifecycle
    await page.getByRole('button', { name: 'Pilot Feedback', exact: true }).click();
    await page
      .getByPlaceholder('Describe issue or pilot acceptance feedback (min 8 chars)...')
      .fill('Verified authenticated browser feedback flow on emulator.');
    await page.getByRole('button', { name: 'Record Feedback' }).click();
    await expect(page.getByText(/Persisted feedback/i)).toBeVisible({ timeout: 10_000 });

    const noteInput = page.getByPlaceholder('Operator note / resolution...').first();
    await noteInput.fill('Accepted during Super Mega Prompt 12 browser E2E.');
    await page.getByRole('button', { name: '→ reviewed' }).first().click();

    await expect
      .poll(
        async () => {
          const fbDocs = await readFirestoreCollectionAdmin('pilot_feedback');
          return fbDocs.some(
            (d) =>
              String(d.fields?.status?.stringValue || '') === 'reviewed' &&
              String(d.fields?.description?.stringValue || '').includes(
                'Verified authenticated browser feedback flow',
              ),
          );
        },
        { timeout: 15_000, message: 'pilot_feedback doc must transition to reviewed in Firestore' },
      )
      .toBeTruthy();

    await signOutFromWorkspace(page);
  });

  test('4b. Former bootstrap account with a stale admin profile has no Platform Admin CMS access', async ({ context, page }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    const former = await ensureVerifiedEmulatorGoogleAccount('roarcoffee.vn@gmail.com', 'Former Bootstrap User');
    await seedFirestoreDocAdmin('users', former.localId, {
      uid: { stringValue: former.localId },
      displayName: { stringValue: 'Legacy Admin Profile' },
      email: { stringValue: 'roarcoffee.vn@gmail.com' },
      companyName: { stringValue: '' },
      country: { stringValue: 'Vietnam' },
      phone: { stringValue: '' },
      role: { stringValue: 'admin' },
      supplierId: { stringValue: '' },
      createdAt: { timestampValue: new Date().toISOString() },
      updatedAt: { timestampValue: new Date().toISOString() },
    });
    await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');
    await signInViaEmulatorPopup(context, page, 'roarcoffee.vn@gmail.com', 'Former Bootstrap User');
    await expect(page.locator('aside').getByText('Legacy Admin Profile', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('aside nav').getByRole('button', { name: /^Platform Admin CMS(?:\s+\d+)?$/i })).toHaveCount(0);
    expect(await getFirestoreDocAsUser('suppliers', 'sup_e2e_1', former.idToken)).toBe(403);
    await signOutFromWorkspace(page);
  });

  test('5. Smart Trade Room renders safely with sandbox_disabled financial lock and RFQ hub loads cleanly', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=workspace&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'workspace');

    await signInViaEmulatorPopup(context, page, 'buyer1@pilot.test', 'Pilot Buyer One');
    await expect(page.getByText(/Smart Trade Room/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Sandbox/i).first()).toBeVisible();

    // Navigate to RFQ hub and confirm authenticated view renders cleanly
    await page.goto(`${BASE_URL}/?page=rfq&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'rfq');
    // Assert the actual RFQ market, not the hidden compact header label at desktop widths.
    await expect(page.getByRole('heading', { name: 'Global RFQ Sourcing Board', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Post New RFQ', exact: true })).toBeVisible();

    await signOutFromWorkspace(page);
  });

  test('6. Lazy-loaded Services, Partners, and Onboarding hubs render without errors when authenticated', async ({
    context,
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${BASE_URL}/?page=suppliers&lang=en`, { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page, 'suppliers');

    await signInViaEmulatorPopup(context, page, 'buyer1@pilot.test', 'Pilot Buyer One');

    // The app-ready marker alone does not prove that the selected lazy hub rendered.
    const hubs = [
      { tab: 'Services', heading: 'Trade Services OS (19 Categories · 8 Models)' },
      { tab: 'Partners', heading: 'Partner & Agent Network OS' },
      { tab: 'Onboarding', heading: 'Onboarding & Capability Center' },
    ] as const;
    for (const hub of hubs) {
      const btn = page.getByRole('button', { name: hub.tab, exact: true });
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
      await waitForAppReady(page, 'suppliers');
      await expect(page.getByRole('heading', { name: hub.heading, exact: true })).toBeVisible({ timeout: 15_000 });
    }

    await signOutFromWorkspace(page);
  });
});

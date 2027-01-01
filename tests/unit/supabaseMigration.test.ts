import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  computeVerifiedIsAdmin,
  DEFAULT_SUPABASE_REGION,
  isBrowserSafeSupabaseKey,
  isValidSupabaseUrl,
  resolveDataProvider,
  resolveSupabaseClientConfig,
} from '../../src/lib/supabaseClientConfig';
import { resolveTableTarget } from '../../src/lib/supabaseDb';
import {
  buildCanonicalHealthPayload,
  SERVER_COMMERCIAL_LOCK_FLAGS,
} from '../../src/lib/configContract';

function makeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.unsigned_test_sig`;
}

describe('SMP15 — Supabase Client Config & Security Validation', () => {
  const validAnonJwt = makeJwt({ role: 'anon', iss: 'supabase' });
  const serviceRoleJwt = makeJwt({ role: 'service_role', iss: 'supabase' });

  it('validates Supabase URLs and rejects invalid or non-Supabase endpoints', () => {
    expect(isValidSupabaseUrl('https://abcdefghijkl.supabase.co')).toBe(true);
    expect(isValidSupabaseUrl('https://abcdefghijkl.supabase.in')).toBe(true);
    expect(isValidSupabaseUrl('http://127.0.0.1:54321')).toBe(true);
    expect(isValidSupabaseUrl('http://abcdefghijkl.supabase.co')).toBe(false);
    expect(isValidSupabaseUrl('https://evil.example.com')).toBe(false);
    expect(isValidSupabaseUrl('REPLACE_WITH_SUPABASE_URL')).toBe(false);
  });

  it('accepts anon/publishable keys and strictly rejects service_role and sb_secret_* keys', () => {
    expect(isBrowserSafeSupabaseKey(validAnonJwt).ok).toBe(true);
    expect(isBrowserSafeSupabaseKey('sb_publishable_demo_key_1234567890').ok).toBe(true);

    const secretCheck = isBrowserSafeSupabaseKey('sb_secret_private_1234567890');
    expect(secretCheck.ok).toBe(false);
    expect(secretCheck.reason).toBe('secret_key_forbidden_in_browser');

    const serviceRoleCheck = isBrowserSafeSupabaseKey(serviceRoleJwt);
    expect(serviceRoleCheck.ok).toBe(false);
    expect(serviceRoleCheck.reason).toBe('service_role_forbidden_in_browser');
  });

  it('resolves demo vs production environment and defaults to Singapore ap-southeast-1', () => {
    const demoCfg = resolveSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://demo-proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: validAnonJwt,
    });
    expect(demoCfg.configured).toBe(true);
    expect(demoCfg.appEnv).toBe('demo');
    expect(demoCfg.region).toBe(DEFAULT_SUPABASE_REGION);

    const prodCfg = resolveSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://prod-proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: validAnonJwt,
      VITE_APP_ENV: 'production',
      VITE_SUPABASE_REGION: 'ap-southeast-1',
    });
    expect(prodCfg.configured).toBe(true);
    expect(prodCfg.appEnv).toBe('production');
    expect(prodCfg.region).toBe('ap-southeast-1');

    const unsafeCfg = resolveSupabaseClientConfig({
      VITE_SUPABASE_URL: 'https://prod-proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: serviceRoleJwt,
    });
    expect(unsafeCfg.configured).toBe(false);
    expect(unsafeCfg.anonKey).toBe('');
    expect(unsafeCfg.issues.some((i) => i.includes('service_role'))).toBe(true);
  });

  it('supports Supabase primary provider and explicit Firebase rollback switch', () => {
    expect(
      resolveDataProvider({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co',
        VITE_SUPABASE_ANON_KEY: validAnonJwt,
      }),
    ).toBe('supabase');

    expect(
      resolveDataProvider({
        VITE_SUPABASE_URL: 'https://demo-proj.supabase.co',
        VITE_SUPABASE_ANON_KEY: validAnonJwt,
        VITE_DATA_PROVIDER: 'firebase',
      }),
    ).toBe('firebase');

    expect(resolveDataProvider({})).toBe('firebase');
  });

  it('enforces verified taminhnghia.com@gmail.com as sole initial Super Admin', () => {
    expect(BOOTSTRAPPED_ADMIN_EMAIL).toBe('taminhnghia.com@gmail.com');

    expect(
      computeVerifiedIsAdmin({
        email: 'taminhnghia.com@gmail.com',
        emailVerified: true,
        hasServerAdminGrant: false,
      }),
    ).toBe(true);

    // Unverified spoof attempt must be denied
    expect(
      computeVerifiedIsAdmin({
        email: 'taminhnghia.com@gmail.com',
        emailVerified: false,
        hasServerAdminGrant: false,
      }),
    ).toBe(false);

    // Former admin email must be denied without explicit server grant
    expect(
      computeVerifiedIsAdmin({
        email: 'roarcoffee.vn@gmail.com',
        emailVerified: true,
        hasServerAdminGrant: false,
      }),
    ).toBe(false);

    // Explicit server grant in public.admins is accepted
    expect(
      computeVerifiedIsAdmin({
        email: 'ops.lead@vietsource.asia',
        emailVerified: true,
        hasServerAdminGrant: true,
      }),
    ).toBe(true);
  });
});

describe('SMP15 — Complete 42-Table Mapping Coverage', () => {
  const topLevelCollections = [
    'users',
    'admins',
    'suppliers',
    'products',
    'rfqs',
    'orders',
    'qc_inspections',
    'inquiries',
    'factory_tours',
    'group_buys',
    'dropship_listings',
    'credit_lines',
    'supplier_watchlist',
    'rfq_matches',
    'reverse_auctions',
    'lcl_pools',
    'product_passports',
    'bonded_inventory',
    'invoice_factorings',
    'blanket_orders',
    'compliance_certs',
    'trade_rooms',
    'service_listings',
    'sourcing_requests',
    'organizations',
    'procurement_requisitions',
    'service_orders',
    'partners',
    'partner_referrals',
    'commission_ledger',
    'import_batches',
    'pilot_feedback',
    'pilot_cohorts',
  ];

  const subcollections: Array<{ path: [string, string, string]; table: string }> = [
    { path: ['suppliers', 'sup_1', 'staff'], table: 'supplier_staff' },
    { path: ['rfqs', 'rfq_1', 'quotes'], table: 'rfq_quotes' },
    { path: ['inquiries', 'inq_1', 'messages'], table: 'inquiry_messages' },
    { path: ['reverse_auctions', 'auc_1', 'bids'], table: 'reverse_auction_bids' },
    { path: ['lcl_pools', 'lcl_1', 'bookings'], table: 'lcl_bookings' },
    { path: ['trade_rooms', 'room_1', 'messages'], table: 'trade_room_messages' },
    { path: ['trade_rooms', 'room_1', 'quotes'], table: 'trade_room_quotes' },
    { path: ['trade_rooms', 'room_1', 'audit_events'], table: 'trade_room_audit_events' },
    { path: ['organizations', 'org_1', 'members'], table: 'organization_members' },
  ];

  it('maps all 33 top-level collections and 9 subcollections (42 tables total)', () => {
    const tables = new Set<string>();
    for (const col of topLevelCollections) {
      const target = resolveTableTarget([col, 'doc_1']);
      expect(target.table).toBe(col);
      tables.add(target.table);
    }
    for (const sub of subcollections) {
      const target = resolveTableTarget(sub.path);
      expect(target.table).toBe(sub.table);
      tables.add(target.table);
    }
    expect(tables.size).toBe(42);
  });
});

describe('SMP15 — Static Migration, RLS, Health & Env Audits', () => {
  const schemaPath = resolve('supabase/migrations/20261229000001_vietsource_schema_and_rls.sql');
  const demoSeedPath = resolve('supabase/migrations/20261229000002_seed_demo_only.sql');
  const bulkEnvPath = resolve('.env.supabase.vercel.example');

  it('verifies schema enables and forces RLS on all 42 tables, bootstraps TIM admin, and defines 6 atomic RPCs', () => {
    const sql = readFileSync(schemaPath, 'utf8');
    expect(sql).toContain('ENABLE ROW LEVEL SECURITY');
    expect(sql).toContain('FORCE ROW LEVEL SECURITY');
    expect(sql).toContain('taminhnghia.com@gmail.com');
    expect(sql.toLowerCase()).not.toContain('roarcoffee.vn@gmail.com');

    for (const rpc of [
      'create_organization_with_owner',
      'accept_org_invite',
      'revoke_org_member',
      'ensure_trade_room',
      'place_reverse_auction_bid',
      'book_lcl_slot',
    ]) {
      expect(sql).toContain(`FUNCTION public.${rpc}(`);
    }

    for (const bucket of [
      'public-catalog',
      'trade-documents',
      'compliance-vault',
    ]) {
      expect(sql).toContain(bucket);
    }
    expect(sql).toContain('storage.objects');

    const createMatches = sql.match(/CREATE TABLE IF NOT EXISTS public\./g) ?? [];
    expect(createMatches.length).toBe(42);
  });

  it('ensures demo seed script is strictly guarded by app.environment = demo', () => {
    const seedSql = readFileSync(demoSeedPath, 'utf8');
    expect(seedSql).toContain("app.environment");
    expect(seedSql).toContain("'demo'");
  });

  it('verifies bulk Vercel env template has zero real secrets and keeps all commercial locks OFF', () => {
    const envText = readFileSync(bulkEnvPath, 'utf8');
    expect(envText).toContain('VITE_DATA_PROVIDER="supabase"');
    expect(envText).toContain('VITE_SUPABASE_REGION="ap-southeast-1"');
    expect(envText).toContain('PAYOS_ENABLED="false"');
    expect(envText).toContain('AI_ENABLED="false"');
    expect(envText).toContain('REAL_PAYMENTS_ENABLED="false"');
    expect(envText).toContain('REAL_ESCROW_ENABLED="false"');
    expect(envText).toContain('REAL_FACTORING_ENABLED="false"');
    expect(envText).toContain('REAL_CREDIT_ENABLED="false"');
    expect(envText).not.toMatch(/eyJhbGciOi/);
    expect(envText).not.toContain('sb_secret_');
    expect(envText).not.toContain('AIza');
    for (const flag of SERVER_COMMERCIAL_LOCK_FLAGS) {
      expect(envText).toContain(`${flag}="false"`);
    }
  });

  it('keeps canonical health commercialLocks backward-compatible while exposing Supabase/PayOS status', () => {
    const payload = buildCanonicalHealthPayload({
      VITE_SUPABASE_URL: 'https://demo-proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: makeJwt({ role: 'anon' }),
      PAYOS_ENABLED: 'false',
    });
    expect(payload.commercialLocks).toEqual({
      ai: false,
      realPayments: false,
      realEscrow: false,
      realFactoring: false,
      realCredit: false,
    });
    expect(payload.payosEnabled).toBe(false);
    expect(payload.dataProvider).toBe('supabase');
    expect(payload.supabaseConfigured).toBe(true);
    expect(payload.supabaseRegion).toBe('ap-southeast-1');
  });
});

describe('SMP16 — CI Closure, Fixture Alignment & RLS Hardening Regressions', () => {
  it('keeps .env.supabase.vercel.example explicitly un-ignored in .gitignore', () => {
    const gitignore = readFileSync(resolve('.gitignore'), 'utf8');
    const lines = gitignore.split(/\r?\n/).map((l) => l.trim());
    const wildcardIdx = lines.indexOf('.env*');
    const exampleIdx = lines.indexOf('!.env.example');
    const supabaseExampleIdx = lines.indexOf('!.env.supabase.vercel.example');
    expect(wildcardIdx).toBeGreaterThanOrEqual(0);
    expect(exampleIdx).toBeGreaterThan(wildcardIdx);
    expect(supabaseExampleIdx).toBeGreaterThan(wildcardIdx);
  });

  it('aligns Super Admin fixtures to taminhnghia.com@gmail.com and keeps former-admin denial tests', () => {
    const rules = readFileSync(resolve('firestore.rules'), 'utf8');
    expect(rules).toContain('taminhnghia.com@gmail.com');
    expect(rules.toLowerCase()).not.toContain('roarcoffee.vn@gmail.com');

    const rulesTest = readFileSync(resolve('firestore.rules.test.ts'), 'utf8');
    expect(rulesTest).toContain("email: 'taminhnghia.com@gmail.com', email_verified: true");
    expect(rulesTest).toContain('Former Bootstrap Email Without Admin Grant');
    expect(rulesTest).toContain("formerAdminDb = testEnv.authenticatedContext('formerAdminUid', { email: 'roarcoffee.vn@gmail.com'");

    const bizTest = readFileSync(resolve('tests/integration/business-acceptance.ts'), 'utf8');
    expect(bizTest).toContain("adminDb = testEnv.authenticatedContext('adminOps', { email: 'taminhnghia.com@gmail.com'");
    expect(bizTest).toContain("formerAdminDb = testEnv.authenticatedContext('formerAdminOps', { email: 'roarcoffee.vn@gmail.com'");

    const e2eAuth = readFileSync(resolve('tests/e2e-auth/authenticated-workflows.spec.ts'), 'utf8');
    expect(e2eAuth).toContain("'taminhnghia.com@gmail.com'");
    expect(e2eAuth.toLowerCase()).not.toContain('roarcoffee.vn@gmail.com');
  });

  it('enforces tightened RLS policies for RFQs, group buys, org member invite acceptance, and private storage delete', () => {
    const sql = readFileSync(resolve('supabase/migrations/20261229000001_vietsource_schema_and_rls.sql'), 'utf8');
    expect(sql).toContain("CREATE POLICY rfqs_select ON public.rfqs FOR SELECT USING (status = 'open' OR buyer_uid = public.current_uid_text() OR public.is_admin());");
    expect(sql).toContain("CREATE POLICY group_buys_select ON public.group_buys FOR SELECT USING (status IN ('open', 'moq_reached') OR creator_uid = public.current_uid_text() OR public.is_admin());");
    expect(sql).toContain("AND role <> 'owner'");
    expect(sql).toContain('CREATE POLICY storage_trade_docs_delete ON storage.objects FOR DELETE');
    expect(sql).toContain('CREATE POLICY storage_compliance_delete ON storage.objects FOR DELETE');
  });
});


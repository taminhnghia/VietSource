import { describe, expect, it } from 'bun:test';
import {
  APP_VERSION,
  buildCanonicalHealthPayload,
  buildCanonicalVersionPayload,
  isConfiguredValue,
  isServerCommercialLockEnabled,
  parseStrictBoolean,
  redactDiagnosticText,
  redactSecret,
  resolveCanonicalEnv,
  validateEnvFormat,
} from '../../src/lib/configContract';
import {
  clearServiceAuditLog,
  evaluateServiceAdapter,
  getExecutableAdapter,
  getServiceAuditLog,
} from '../../src/lib/serviceAdapters';
import {
  filterAndPaginateProducts,
  loadSavedSearches,
  removeSavedSearch,
  saveSearchQuery,
} from '../../src/lib/marketplaceFilters';
import { DEMO_PRODUCTS } from '../../src/data/seedCatalog';
import { CATEGORY_LABELS, TRANSLATIONS } from '../../src/i18n/translations';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Canonical Configuration Contract (SMP13 Phase 04)', () => {
  it('rejects empty, whitespace, and placeholder configuration values', () => {
    expect(isConfiguredValue(undefined)).toBe(false);
    expect(isConfiguredValue('')).toBe(false);
    expect(isConfiguredValue('   ')).toBe(false);
    expect(isConfiguredValue('MY_GEMINI_API_KEY')).toBe(false);
    expect(isConfiguredValue('YOUR_API_KEY')).toBe(false);
    expect(isConfiguredValue('CHANGE_ME_NOW')).toBe(false);
    expect(isConfiguredValue('SOME_PLACEHOLDER_TOKEN')).toBe(false);
    expect(isConfiguredValue('<insert-key>')).toBe(false);
    expect(isConfiguredValue('configured-live-token-1234')).toBe(true);
  });

  it('resolves canonical env vars and flags backward-compatible deprecated aliases', () => {
    const legacy = resolveCanonicalEnv({ AI_ALLOW_ANON: 'true' }, 'AI_ALLOW_ANONYMOUS');
    expect(legacy.configured).toBe(true);
    expect(legacy.value).toBe('true');
    expect(legacy.usedAlias).toBe('AI_ALLOW_ANON');

    const modern = resolveCanonicalEnv(
      { AI_ALLOW_ANONYMOUS: 'false', AI_ALLOW_ANON: 'true' },
      'AI_ALLOW_ANONYMOUS',
    );
    expect(modern.value).toBe('false');
    expect(modern.usedAlias).toBeUndefined();

    const health = buildCanonicalHealthPayload({ AI_REQUIRE_EMAIL_VERIFIED: 'true' });
    expect(health.version).toBe(APP_VERSION);
    expect(health.aiEmailVerificationRequired).toBe(true);
    expect(health.aiAuthRequired).toBe(true);
    expect(health.paymentsMode).toBe('sandbox_disabled');
    expect(health.deprecatedAliasesUsed).toContain('AI_REQUIRE_EMAIL_VERIFIED');

    const ver = buildCanonicalVersionPayload();
    expect(ver.semver).toBe(APP_VERSION);
    expect(ver.version).toBe(`v${APP_VERSION}`);
  });

  it('enforces strict boolean parsing, server-only commercial locks, format checks, and redaction', () => {
    expect(parseStrictBoolean('true', false)).toBe(true);
    expect(parseStrictBoolean('false', true)).toBe(false);
    expect(parseStrictBoolean('invalid', false)).toBe(false);
    expect(isServerCommercialLockEnabled({ VITE_FLAG_REAL_PAYMENTS: 'true' }, 'REAL_PAYMENTS_ENABLED')).toBe(false);
    expect(isServerCommercialLockEnabled({ REAL_PAYMENTS_ENABLED: 'true' }, 'REAL_PAYMENTS_ENABLED')).toBe(true);

    expect(validateEnvFormat('APP_URL', 'not-a-url')).toEqual({ key: 'APP_URL', reason: 'invalid_url' });
    expect(validateEnvFormat('APP_URL', 'https://vietsource.vercel.app')).toBeNull();
    expect(validateEnvFormat('EMAIL_FROM', 'bad-email')).toEqual({ key: 'EMAIL_FROM', reason: 'invalid_email' });
    expect(validateEnvFormat('EMAIL_FROM', 'VietSource <ops@vietsource.vn>')).toBeNull();
    expect(validateEnvFormat('AI_DAILY_LIMIT_PER_USER', '0')).toEqual({
      key: 'AI_DAILY_LIMIT_PER_USER',
      reason: 'must_be_positive_integer',
    });

    expect(redactSecret('sk-live-secret-123456')).toBe('sk***56');
    expect(redactSecret('short')).toBe('[REDACTED]');
    expect(redactSecret('MY_KEY')).toBe('[PLACEHOLDER]');
    expect(redactDiagnosticText('failed with api_key=abc123def456')).not.toContain('abc123def456');
    expect(redactDiagnosticText('Bearer sk_test_999999999999')).not.toContain('999999999999');
  });
});

describe('Executable 8-State Service Adapters (SMP13 Phase 03)', () => {
  it('blocks live activation on invalid format or server-side lock, and never claims operational without probes', async () => {
    clearServiceAuditLog();
    const emailBad = evaluateServiceAdapter(
      'transactional_email',
      { EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'key-12345', EMAIL_FROM: 'not-email' },
      'operational',
    );
    expect(emailBad.state).toBe('blocked');
    expect(emailBad.formatIssues.length).toBe(1);

    const nexoLocked = evaluateServiceAdapter(
      'nexo_erp',
      {
        VITE_FLAG_NEXO_ERP_LIVE: 'true', // client flag must NOT unlock server adapter
        NEXO_ERP_BASE_URL: 'https://erp.example.com',
        NEXO_ERP_API_KEY: 'configured-key-value',
      },
      'operational',
    );
    expect(nexoLocked.state).toBe('blocked');
    expect(nexoLocked.commercialLockFlag).toBe('NEXO_ERP_LIVE_ENABLED');

    const adapter = getExecutableAdapter('transactional_email');
    const validEnv = {
      EMAIL_PROVIDER: 'resend',
      EMAIL_API_KEY: 'configured-key-value',
      EMAIL_FROM: 'ops@vietsource.vn',
    };

    const probedOk = await adapter.verifyConnection(validEnv, async () => ({ ok: true, latencyMs: 42 }));
    expect(probedOk.state).toBe('connection_verified');
    expect(probedOk.latencyMs).toBe(42);

    const probedFail = await adapter.verifyConnection(validEnv, async () => {
      throw new Error('timeout with api_key=supersecret999');
    });
    expect(probedFail.state).toBe('degraded');
    expect(probedFail.message).not.toContain('supersecret999');

    const authOk = await adapter.verifyAuthentication(validEnv, async () => ({ ok: true, latencyMs: 25 }));
    expect(authOk.state).toBe('operational');
  });

  it('supports retry/backoff, idempotent replay, and sandbox fallback with redacted audit log', async () => {
    clearServiceAuditLog();
    const adapter = getExecutableAdapter('webhooks');
    const env = { WEBHOOK_SIGNING_SECRET: 'whsec-valid-12345' };

    let calls = 0;
    const retried = await adapter.execute(
      env,
      { operation: 'dispatch', entityType: 'order', entityId: 'ord_01' },
      async () => {
        calls += 1;
        if (calls < 2) throw new Error('transient 502');
        return { delivered: true };
      },
      { retryDelayMs: 0 },
    );
    expect(retried.ok).toBe(true);
    expect(retried.attempts).toBe(2);
    expect(retried.state).toBe('operational');

    // Second call with identical operation/entity replays without hitting live handler again
    const replay = await adapter.execute(
      env,
      { operation: 'dispatch', entityType: 'order', entityId: 'ord_01' },
      async () => {
        calls += 1;
        return { delivered: true };
      },
      { retryDelayMs: 0 },
    );
    expect(replay.replayed).toBe(true);
    expect(replay.attempts).toBe(0);
    expect(calls).toBe(2);

    // Sandbox execution without live handler never throws and records audit
    const sandbox = await getExecutableAdapter('ai').execute(
      {},
      { operation: 'ping', entityType: 'service', entityId: 'check' },
    );
    expect(sandbox.ok).toBe(true);
    expect(sandbox.mode).toBe('sandbox');
    expect(sandbox.state).toBe('sandbox_ready');
    expect(getServiceAuditLog().length).toBeGreaterThanOrEqual(3);
  });
});

describe('Hardened Marketplace Filters & Scoped Saved Searches (SMP13 Phase 05)', () => {
  it('fails closed when verifiedOnly is true and verifiedSupplierIds is unavailable', () => {
    const res = filterAndPaginateProducts(DEMO_PRODUCTS, { verifiedOnly: true }, undefined);
    expect(res.total).toBe(0);
    expect(res.items).toEqual([]);
  });

  it('handles NaN, Infinity, and missing-price sorting gracefully', () => {
    const res = filterAndPaginateProducts(DEMO_PRODUCTS, {
      maxMoq: Number.NaN,
      minPriceUsd: Number.POSITIVE_INFINITY,
      page: Number.NaN,
      pageSize: Number.NaN,
      sortBy: 'price_asc',
    });
    expect(res.page).toBe(1);
    expect(res.pageSize).toBe(24);
    expect(res.total).toBe(DEMO_PRODUCTS.length);
  });

  it('isolates saved searches by user/org scopeKey', () => {
    const store = createMemoryStorage();
    saveSearchQuery('Specialty Arabica', store, 'user_a');
    saveSearchQuery('Acacia Decking', store, 'user_b');
    expect(loadSavedSearches(store, 'user_a')).toEqual(['Specialty Arabica']);
    expect(loadSavedSearches(store, 'user_b')).toEqual(['Acacia Decking']);
    expect(removeSavedSearch('Specialty Arabica', store, 'user_a')).toEqual([]);
    expect(loadSavedSearches(store, 'user_b')).toEqual(['Acacia Decking']);
  });
});

describe('i18n Dictionary & Category Parity (SMP13 Section 09)', () => {
  it('ensures every translation key and category label is present and non-empty across all locales', () => {
    const baseKeys = Object.keys(TRANSLATIONS.vi).sort();
    const baseCatKeys = Object.keys(CATEGORY_LABELS.vi).sort();
    for (const lang of ['vi', 'en', 'zh', 'ja', 'ko'] as const) {
      expect(Object.keys(TRANSLATIONS[lang]).sort()).toEqual(baseKeys);
      for (const key of baseKeys) {
        expect(String(TRANSLATIONS[lang][key as keyof typeof TRANSLATIONS.vi]).trim().length).toBeGreaterThan(0);
      }
      expect(Object.keys(CATEGORY_LABELS[lang]).sort()).toEqual(baseCatKeys);
      for (const cat of baseCatKeys) {
        expect(String(CATEGORY_LABELS[lang][cat as keyof typeof CATEGORY_LABELS.vi]).trim().length).toBeGreaterThan(0);
      }
    }
  });
});

import { describe, expect, it } from 'bun:test';
import {
  isWithinEditDistanceOne,
  matchesGlobalQuery,
  normalizeSearchText,
} from '../../src/lib/globalSearch';
import {
  filterAndPaginateProducts,
  filterSuppliersByCriteria,
  loadSavedSearches,
  removeSavedSearch,
  sanitizeSavedSearchList,
  saveSearchQuery,
} from '../../src/lib/marketplaceFilters';
import {
  buildDeterministicIdempotencyKey,
  clearServiceAuditLog,
  evaluateServiceAdapter,
  getServiceAuditLog,
  listServiceAdapters,
} from '../../src/lib/serviceAdapters';
import { DEMO_PRODUCTS, DEMO_SUPPLIERS } from '../../src/data/seedCatalog';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('Vietnamese Search Normalization & Typo Tolerance', () => {
  it('strips Vietnamese diacritics including đ/Đ accurately', () => {
    expect(normalizeSearchText('Đồ Gỗ Nội Thất Đắk Lắk')).toBe('do go noi that dak lak');
    expect(normalizeSearchText('Cà phê Robusta rang xay')).toBe('ca phe robusta rang xay');
  });

  it('matches bidirectional synonyms and edit-distance-1 typos', () => {
    expect(isWithinEditDistanceOne('robusta', 'robutsa')).toBe(false); // transposition = 2 edits
    expect(isWithinEditDistanceOne('robusta', 'robsta')).toBe(true); // deletion = 1 edit
    expect(isWithinEditDistanceOne('coffee', 'cofee')).toBe(true);
    expect(isWithinEditDistanceOne('coffee', 'coffeex')).toBe(true);
    expect(matchesGlobalQuery('cofee', ['Vietnam Specialty Coffee Roaster'])).toBe(true);
    expect(matchesGlobalQuery('ca phe', ['Dak Lak Robusta Coffee Beans'])).toBe(true);
    expect(matchesGlobalQuery('do go', ['Binh Duong Acacia Furniture Factory'])).toBe(true);
  });
});

describe('Multi-Facet Marketplace Filtering, Pagination & Saved Searches', () => {
  it('filters, sorts, and paginates products accurately', () => {
    const res = filterAndPaginateProducts(DEMO_PRODUCTS, {
      sortBy: 'price_asc',
      page: 1,
      pageSize: 5,
    });
    expect(res.items.length).toBeLessThanOrEqual(5);
    expect(res.total).toBe(DEMO_PRODUCTS.length);
    expect(res.totalPages).toBeGreaterThanOrEqual(1);
    if (res.items.length >= 2) {
      const p0 = res.items[0].tier1PriceUsd || res.items[0].retailPriceUsd || 0;
      const p1 = res.items[1].tier1PriceUsd || res.items[1].retailPriceUsd || 0;
      expect(p0).toBeLessThanOrEqual(p1);
    }
  });

  it('filters verified OEM suppliers cleanly', () => {
    const verifiedOem = filterSuppliersByCriteria(DEMO_SUPPLIERS, {
      verifiedOnly: true,
      oemOnly: true,
    });
    for (const s of verifiedOem) {
      expect(s.status).toBe('verified');
      expect(s.oemOdm).toBe(true);
    }
  });

  it('sanitizes, deduplicates, caps, and removes saved searches', () => {
    const store = createMemoryStorage();
    expect(sanitizeSavedSearchList(['', 'a', '  Cà phê  ', 'ca phe', 123, null])).toEqual(['Cà phê']);
    saveSearchQuery('Robusta Beans', store);
    saveSearchQuery('Acacia Furniture', store);
    saveSearchQuery('robusta beans', store);
    expect(loadSavedSearches(store)).toEqual(['robusta beans', 'Acacia Furniture']);
    expect(removeSavedSearch('ROBUSTA BEANS', store)).toEqual(['Acacia Furniture']);
  });
});

describe('Configuration-Ready Service Adapters (All 23 Canonical Services)', () => {
  it('registers all 23 reconciled platform and TIM ecosystem adapters', () => {
    const adapters = listServiceAdapters();
    expect(adapters.length).toBe(23);
    const ids = adapters.map((a) => a.id);
    for (const req of [
      'auth',
      'database',
      'transactional_email',
      'notifications',
      'file_storage',
      'cdn',
      'domain_dns',
      'vercel_deployment',
      'maps',
      'search',
      'analytics',
      'error_monitoring',
      'ai',
      'payments',
      'webhooks',
      'backup',
      'nexo_erp',
      'nexo_one',
      'vinaoffice',
      'socivi',
      'bizbox',
      'roar_coffee',
      'tim_tech_hub',
    ]) {
      expect(ids).toContain(req);
    }
  });

  it('never crashes on missing optional config and blocks unsafe production activation', () => {
    clearServiceAuditLog();
    const unsetReport = evaluateServiceAdapter('transactional_email', {});
    expect(unsetReport.ok).toBe(true);
    expect(unsetReport.state).toBe('not_configured');

    const blockedAi = evaluateServiceAdapter('ai', { AI_ENABLED: 'false' }, 'production');
    expect(blockedAi.ok).toBe(false);
    expect(blockedAi.state).toBe('blocked');

    // Client-side VITE_FLAG_REAL_PAYMENTS alone MUST NOT unlock server-side payments adapter
    const blockedPay = evaluateServiceAdapter(
      'payments',
      { VITE_FLAG_REAL_PAYMENTS: 'true', PAYMENTS_PROVIDER: 'MY_PROVIDER' },
      'production',
    );
    expect(blockedPay.ok).toBe(false);
    expect(blockedPay.state).toBe('blocked');
    expect(blockedPay.missingRequired.length).toBeGreaterThan(0);

    // Env presence alone only yields configuration_valid until a live probe runs
    const validEmail = evaluateServiceAdapter(
      'transactional_email',
      { EMAIL_PROVIDER: 'resend', EMAIL_API_KEY: 'configured-key', EMAIL_FROM: 'ops@vietsource.vn' },
      'production',
    );
    expect(validEmail.ok).toBe(true);
    expect(validEmail.state).toBe('configuration_valid');

    expect(getServiceAuditLog().length).toBeGreaterThanOrEqual(4);
    expect(buildDeterministicIdempotencyKey('nexo_erp', 'po', '123')).toBe('nexo_erp:po:123');
  });
});

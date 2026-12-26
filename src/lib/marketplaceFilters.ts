/**
 * VietSource Global — Multi-Facet Marketplace Filtering, Sorting, Pagination & Saved Searches
 * Reuses matchesGlobalQuery() for Vietnamese accent stripping, synonyms, and typo tolerance.
 */
import type { ProductListing, SupplierStorefront } from '../types';
import { matchesGlobalQuery, normalizeSearchText } from './globalSearch';

export interface ProductFilterCriteria {
  query?: string;
  category?: string;
  province?: string;
  maxMoq?: number;
  minPriceUsd?: number;
  maxPriceUsd?: number;
  maxLeadTimeDays?: number;
  oemOnly?: boolean;
  verifiedOnly?: boolean;
  certification?: string;
  exportPort?: string;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'moq_asc' | 'lead_time_asc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function filterAndPaginateProducts(
  products: ProductListing[],
  criteria: ProductFilterCriteria,
  verifiedSupplierIds?: Set<string>,
): PaginatedResult<ProductListing> {
  const {
    query = '',
    category,
    province,
    maxMoq,
    minPriceUsd,
    maxPriceUsd,
    maxLeadTimeDays,
    oemOnly,
    verifiedOnly,
    certification,
    exportPort,
    sortBy = 'relevance',
    page = 1,
    pageSize = 24,
  } = criteria;

  const normProvince = province ? normalizeSearchText(province) : '';
  const normCert = certification ? normalizeSearchText(certification) : '';
  const normPort = exportPort ? normalizeSearchText(exportPort) : '';

  const filtered = products.filter((p) => {
    if (category && category !== 'all' && p.category !== category) return false;
    if (normProvince && !normalizeSearchText(p.supplierProvince).includes(normProvince)) return false;
    if (typeof maxMoq === 'number' && Number.isFinite(maxMoq) && maxMoq > 0 && p.moq > maxMoq) {
      return false;
    }
    const rawUnitPrice = p.tier1PriceUsd || p.retailPriceUsd || p.fobPriceMinUsd || 0;
    const hasPrice = Number.isFinite(rawUnitPrice) && rawUnitPrice > 0;
    if (typeof minPriceUsd === 'number' && Number.isFinite(minPriceUsd) && minPriceUsd > 0) {
      if (!hasPrice || rawUnitPrice < minPriceUsd) return false;
    }
    if (typeof maxPriceUsd === 'number' && Number.isFinite(maxPriceUsd) && maxPriceUsd > 0) {
      if (!hasPrice || rawUnitPrice > maxPriceUsd) return false;
    }
    if (
      typeof maxLeadTimeDays === 'number' &&
      Number.isFinite(maxLeadTimeDays) &&
      maxLeadTimeDays > 0 &&
      p.leadTimeDays > maxLeadTimeDays
    ) {
      return false;
    }
    if (oemOnly && !p.oemAvailable) return false;
    // Fail closed: if verifiedOnly is requested and the verified supplier set is unavailable, return no unverified rows
    if (verifiedOnly && (!verifiedSupplierIds || !verifiedSupplierIds.has(p.supplierId))) {
      return false;
    }
    if (normCert && !p.certifications.some((c) => normalizeSearchText(c).includes(normCert))) {
      return false;
    }
    if (normPort && !normalizeSearchText(p.fobPort).includes(normPort)) return false;
    if (query.trim()) {
      return matchesGlobalQuery(query, [
        p.title,
        p.supplierName,
        p.supplierProvince,
        p.hsCode,
        p.fobPort,
        p.specsSummary,
        ...p.certifications,
      ]);
    }
    return true;
  });

  const sorted = [...filtered];
  const priceOf = (p: ProductListing) => {
    const val = p.tier1PriceUsd || p.retailPriceUsd || p.fobPriceMinUsd || 0;
    return Number.isFinite(val) && val > 0 ? val : null;
  };
  if (sortBy === 'price_asc') {
    sorted.sort((a, b) => {
      const pa = priceOf(a);
      const pb = priceOf(b);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pa - pb;
    });
  } else if (sortBy === 'price_desc') {
    sorted.sort((a, b) => {
      const pa = priceOf(a);
      const pb = priceOf(b);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pb - pa;
    });
  } else if (sortBy === 'moq_asc') sorted.sort((a, b) => a.moq - b.moq);
  else if (sortBy === 'lead_time_asc') sorted.sort((a, b) => a.leadTimeDays - b.leadTimeDays);

  const safePageSize = Number.isFinite(pageSize) ? Math.max(1, Math.min(100, Math.floor(pageSize))) : 24;
  const totalPages = Math.max(1, Math.ceil(sorted.length / safePageSize));
  const safePage = Number.isFinite(page) ? Math.max(1, Math.min(totalPages, Math.floor(page))) : 1;
  const start = (safePage - 1) * safePageSize;

  return {
    items: sorted.slice(start, start + safePageSize),
    total: sorted.length,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

export function filterSuppliersByCriteria(
  suppliers: SupplierStorefront[],
  criteria: {
    query?: string;
    province?: string;
    industrialZone?: string;
    verifiedOnly?: boolean;
    oemOnly?: boolean;
    certification?: string;
    exportPort?: string;
  },
): SupplierStorefront[] {
  const normProvince = criteria.province ? normalizeSearchText(criteria.province) : '';
  const normZone = criteria.industrialZone ? normalizeSearchText(criteria.industrialZone) : '';
  const normCert = criteria.certification ? normalizeSearchText(criteria.certification) : '';
  const normPort = criteria.exportPort ? normalizeSearchText(criteria.exportPort) : '';

  return suppliers.filter((s) => {
    if (criteria.verifiedOnly && s.status !== 'verified') return false;
    if (criteria.oemOnly && !s.oemOdm) return false;
    if (normProvince && !normalizeSearchText(s.province).includes(normProvince)) return false;
    if (normZone && !normalizeSearchText(s.industrialZone).includes(normZone)) return false;
    if (normCert && !s.certifications.some((c) => normalizeSearchText(c).includes(normCert))) {
      return false;
    }
    if (normPort && !s.exportPorts.some((p) => normalizeSearchText(p).includes(normPort))) {
      return false;
    }
    if (criteria.query?.trim()) {
      return matchesGlobalQuery(criteria.query, [
        s.companyName,
        s.province,
        s.industrialZone,
        s.description,
        s.tagline,
        ...s.certifications,
        ...s.exportPorts,
      ]);
    }
    return true;
  });
}

const SAVED_SEARCHES_KEY = 'vietsource_saved_searches_v1';
const MAX_SAVED_SEARCHES = 12;

function resolveSavedSearchesStorageKey(scopeKey?: string): string {
  if (!scopeKey || !scopeKey.trim()) return SAVED_SEARCHES_KEY;
  const safeScope = scopeKey.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return `${SAVED_SEARCHES_KEY}:${safeScope}`;
}

export function sanitizeSavedSearchList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const cleaned = item.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (cleaned.length < 2) continue;
    const key = normalizeSearchText(cleaned);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= MAX_SAVED_SEARCHES) break;
  }
  return out;
}

export function loadSavedSearches(
  storage?: Pick<Storage, 'getItem'>,
  scopeKey?: string,
): string[] {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return [];
    const raw = store.getItem(resolveSavedSearchesStorageKey(scopeKey));
    if (!raw) return [];
    return sanitizeSavedSearchList(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveSearchQuery(
  query: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
  scopeKey?: string,
): string[] {
  const cleaned = query.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (cleaned.length < 2) return loadSavedSearches(storage, scopeKey);
  const existing = loadSavedSearches(storage, scopeKey);
  const next = sanitizeSavedSearchList([cleaned, ...existing]);
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(resolveSavedSearchesStorageKey(scopeKey), JSON.stringify(next));
  } catch {
    // Ignore quota/private-mode storage errors safely
  }
  return next;
}

export function removeSavedSearch(
  query: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
  scopeKey?: string,
): string[] {
  const target = normalizeSearchText(query);
  const next = loadSavedSearches(storage, scopeKey).filter(
    (item) => normalizeSearchText(item) !== target,
  );
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(resolveSavedSearchesStorageKey(scopeKey), JSON.stringify(next));
  } catch {
    // Ignore quota/private-mode storage errors safely
  }
  return next;
}

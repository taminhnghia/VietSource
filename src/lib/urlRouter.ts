import type { ActivePage, LangCode, ProductCategory } from '../types';

export interface RouteState {
  page?: ActivePage;
  lang?: LangCode;
  productId?: string | null;
  supplierId?: string | null;
  category?: ProductCategory | 'all';
  rfqId?: string | null;
  subTab?: string | null;
}

const VALID_PAGES = new Set<ActivePage>(['b2b', 'retail', 'suppliers', 'rfq', 'workspace', 'wiki']);
const VALID_LANGS = new Set<LangCode>(['vi', 'en', 'zh', 'ja', 'ko']);
const VALID_CATEGORIES = new Set<ProductCategory | 'all'>([
  'all',
  'agri_coffee',
  'wood_furniture',
  'garment_textile',
  'cnc_electronics',
  'ceramics_craft',
  'packaging_logistics',
]);

export function parseInitialRoute(): RouteState {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const pageRaw = params.get('page') as ActivePage | null;
  const langRaw = params.get('lang') as LangCode | null;
  const catRaw = params.get('category') as ProductCategory | 'all' | null;

  return {
    page: pageRaw && VALID_PAGES.has(pageRaw) ? pageRaw : undefined,
    lang: langRaw && VALID_LANGS.has(langRaw) ? langRaw : undefined,
    productId: params.get('product') || null,
    supplierId: params.get('supplier') || null,
    category: catRaw && VALID_CATEGORIES.has(catRaw) ? catRaw : undefined,
    rfqId: params.get('rfq') || null,
    subTab: params.get('tab') || null,
  };
}

export function syncRouteToUrl(state: RouteState): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams();
  if (state.page && state.page !== 'b2b') params.set('page', state.page);
  if (state.lang && state.lang !== 'vi') params.set('lang', state.lang);
  if (state.category && state.category !== 'all') params.set('category', state.category);
  if (state.supplierId) params.set('supplier', state.supplierId);
  if (state.productId) params.set('product', state.productId);
  if (state.rfqId) params.set('rfq', state.rfqId);
  if (state.subTab) params.set('tab', state.subTab);

  const query = params.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
  if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function buildShareableUrl(state: RouteState): string {
  if (typeof window === 'undefined') return 'https://vietsource.vercel.app/';
  const params = new URLSearchParams();
  if (state.page && state.page !== 'b2b') params.set('page', state.page);
  if (state.lang && state.lang !== 'vi') params.set('lang', state.lang);
  if (state.category && state.category !== 'all') params.set('category', state.category);
  if (state.supplierId) params.set('supplier', state.supplierId);
  if (state.productId) params.set('product', state.productId);
  if (state.rfqId) params.set('rfq', state.rfqId);
  if (state.subTab) params.set('tab', state.subTab);
  const query = params.toString();
  return `${window.location.origin}/${query ? `?${query}` : ''}`;
}

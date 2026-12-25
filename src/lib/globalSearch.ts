import {
  GroupBuyPool,
  LangCode,
  ProductListing,
  RfqRequest,
  SupplierStorefront,
} from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import {
  SEASONAL_EXPO_PAVILIONS,
  SeasonalExpoPavilion,
  VESSEL_SAILINGS,
  VesselSailing,
} from '../data/vesselSchedules';

/**
 * Strips Vietnamese diacritics (including đ/Đ), lowercases, and collapses whitespace
 * so users typing with or without accents always find exact matches.
 */
export function normalizeSearchText(value: string | undefined | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s./-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Bidirectional Vietnamese <-> English export trade synonym clusters.
 * Typing any Vietnamese or English keyword automatically matches its cross-language counterparts.
 */
const TRADE_SYNONYM_GROUPS: string[][] = [
  ['ca phe', 'caphe', 'coffee', 'robusta', 'arabica', 'roastery', 'nong san', 'agri', 'hat', 'rang xay', '0901'],
  ['go', 'do go', 'noi that', 'furniture', 'wood', 'acacia', 'oak', 'ban', 'ghe', 'may tre', 'rattan', 'bamboo', 'fsc'],
  ['may mac', 'det may', 'quan ao', 'ao', 'vai', 'linen', 'cotton', 'garment', 'textile', 'apparel', 'fashion', 'oeko'],
  ['co khi', 'cnc', 'nhom', 'aluminum', 'dien tu', 'electronics', 'pcba', 'smt', 'precision', 'gia cong', 'kim loai'],
  ['gom', 'gom su', 'su', 'bat trang', 'ceramic', 'ceramics', 'stoneware', 'tableware', 'thu cong', 'my nghe', 'craft', 'lacquer'],
  ['bao bi', 'dong goi', 'packaging', 'carton', 'tui', 'kraft', 'logistics', 'van tai'],
  ['tau', 'lich tau', 'container', 'cuoc bien', 'vessel', 'freight', 'shipping', 'ocean', 'fob', 'cif', 'cang', 'port'],
  ['hoi cho', 'trien lam', 'expo', 'pavilion', 'video', '1-1', 'matchmaking'],
  ['bao gia', 'rfq', 'chao gia', 'quote', 'dau thau', 'tim nguon'],
  ['gom don', 'mua chung', 'group buy', 'groupbuy', 'moq', 'si chung'],
  ['mua le', 'ban le', 'retail', 'vietexpress', '1 san pham'],
  ['nha may', 'xuong', 'factory', 'supplier', 'manufacturer', 'oem', 'odm', 'xuat khau', 'export'],
  ['sai gon', 'saigon', 'ho chi minh', 'hcm', 'hcmc', 'tphcm', 'cat lai'],
  ['ha noi', 'hanoi', 'noi bai'],
  ['hai phong', 'haiphong', 'lach huyen'],
  ['binh duong', 'vsip', 'cai mep'],
  ['dak lak', 'daklak', 'buon ma thuot'],
  ['bac ninh', 'yen phong'],
  ['chau au', 'eu', 'evfta', 'rotterdam', 'hamburg', 'germany', 'duc', 'ha lan'],
  ['my', 'usa', 'us', 'los angeles', 'long beach', 'fda'],
  ['nhat', 'nhat ban', 'japan', 'tokyo', 'yokohama'],
  ['han quoc', 'korea', 'busan'],
  ['trung quoc', 'china', 'shanghai'],
];

const TOKEN_TO_EXPANSIONS = new Map<string, string[]>();
for (const group of TRADE_SYNONYM_GROUPS) {
  for (const term of group) {
    const norm = normalizeSearchText(term);
    const existing = TOKEN_TO_EXPANSIONS.get(norm) || [];
    TOKEN_TO_EXPANSIONS.set(norm, Array.from(new Set([...existing, ...group.map(normalizeSearchText)])));
  }
}

function getQueryTerms(normalizedQuery: string): string[][] {
  if (!normalizedQuery) return [];

  // Check if entire phrase belongs to a synonym group first
  const fullPhraseGroup = TOKEN_TO_EXPANSIONS.get(normalizedQuery);
  if (fullPhraseGroup) {
    return [fullPhraseGroup];
  }

  const words = normalizedQuery.split(' ').filter(Boolean);
  const groups: string[][] = [];

  let i = 0;
  while (i < words.length) {
    if (i + 1 < words.length) {
      const bigram = `${words[i]} ${words[i + 1]}`;
      const bigramExp = TOKEN_TO_EXPANSIONS.get(bigram);
      if (bigramExp) {
        groups.push(bigramExp);
        i += 2;
        continue;
      }
    }
    const wordExp = TOKEN_TO_EXPANSIONS.get(words[i]);
    groups.push(wordExp ? wordExp : [words[i]]);
    i += 1;
  }

  return groups;
}

/**
 * Bounded Levenshtein distance <= 1 check (fast early exit) for typo tolerance
 * on tokens >= 5 characters so users typing "robutsa" or "furnitre" still match.
 */
export function isWithinEditDistanceOne(a: string, b: string): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (la > lb) i += 1;
      else if (lb > la) j += 1;
      else {
        i += 1;
        j += 1;
      }
    }
  }
  if (i < la || j < lb) edits += 1;
  return edits <= 1;
}

function haystackMatchesToken(haystack: string, haystackWords: string[], alt: string): boolean {
  if (!alt) return false;
  if (haystack.includes(alt)) return true;
  if (alt.length >= 5 && !alt.includes(' ')) {
    return haystackWords.some((w) => w.length >= 4 && isWithinEditDistanceOne(alt, w));
  }
  return false;
}

/**
 * Matches a user search query against any list of string fields.
 * Supports Vietnamese without diacritics, multi-word queries, VI<->EN trade synonyms,
 * and bounded typo tolerance (edit distance <= 1 for tokens >= 5 chars).
 */
export function matchesGlobalQuery(
  query: string,
  fields: Array<string | undefined | null>,
): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;

  const haystack = normalizeSearchText(fields.filter(Boolean).join(' '));
  if (!haystack) return false;

  if (haystack.includes(normQuery)) return true;

  const haystackWords = haystack.split(' ').filter(Boolean);
  const termGroups = getQueryTerms(normQuery);
  return termGroups.every((alternatives) =>
    alternatives.some((alt) => haystackMatchesToken(haystack, haystackWords, alt)),
  );
}

export type GlobalSearchScope =
  | 'all'
  | 'products'
  | 'suppliers'
  | 'rfqs'
  | 'group_buys'
  | 'logistics';

export interface GlobalSearchResults {
  products: ProductListing[];
  suppliers: SupplierStorefront[];
  rfqs: RfqRequest[];
  groupBuys: GroupBuyPool[];
  vessels: VesselSailing[];
  expos: SeasonalExpoPavilion[];
  totalCount: number;
}

export function runGlobalSearch(params: {
  query: string;
  lang: LangCode;
  products: ProductListing[];
  suppliers: SupplierStorefront[];
  rfqs: RfqRequest[];
  groupBuys: GroupBuyPool[];
}): GlobalSearchResults {
  const { query, lang, products, suppliers, rfqs, groupBuys } = params;
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      products: [],
      suppliers: [],
      rfqs: [],
      groupBuys: [],
      vessels: [],
      expos: [],
      totalCount: 0,
    };
  }

  const matchedProducts = products.filter((p) =>
    matchesGlobalQuery(trimmed, [
      p.title,
      p.supplierName,
      p.supplierProvince,
      p.hsCode,
      p.fobPort,
      p.specsSummary,
      p.category,
      CATEGORY_LABELS.vi[p.category],
      CATEGORY_LABELS.en[p.category],
      CATEGORY_LABELS[lang]?.[p.category],
      ...p.certifications,
      p.oemAvailable ? 'oem odm gia cong nhan rieng' : '',
      p.channel === 'retail' || p.channel === 'both' ? 'mua le vietexpress retail' : '',
      p.channel === 'b2b' || p.channel === 'both' ? 'ban si b2b wholesale xuat khau' : '',
    ]),
  );

  const matchedSuppliers = suppliers.filter((s) =>
    matchesGlobalQuery(trimmed, [
      s.companyName,
      s.province,
      s.industrialZone,
      s.description,
      s.tagline,
      s.mainCategory,
      CATEGORY_LABELS.vi[s.mainCategory],
      CATEGORY_LABELS.en[s.mainCategory],
      ...s.certifications,
      ...s.exportPorts,
      s.oemOdm ? 'oem odm gia cong' : '',
      s.retailEnabled ? 'vietexpress ban le' : '',
    ]),
  );

  const matchedRfqs = rfqs.filter((r) =>
    matchesGlobalQuery(trimmed, [
      r.title,
      r.buyerName,
      r.buyerCountry,
      r.destinationPort,
      r.details,
      r.incoterm,
      r.category,
      CATEGORY_LABELS.vi[r.category],
      CATEGORY_LABELS.en[r.category],
      'rfq bao gia yeu cau chao gia',
    ]),
  );

  const matchedGroupBuys = groupBuys.filter((g) =>
    matchesGlobalQuery(trimmed, [
      g.productTitle,
      g.supplierName,
      g.unit,
      'gom don mua chung group buy moq',
    ]),
  );

  const matchedVessels = VESSEL_SAILINGS.filter((v) =>
    matchesGlobalQuery(trimmed, [
      v.carrier,
      v.vesselName,
      v.voyage,
      v.originPort,
      v.originCode,
      v.destPort,
      v.destRegion,
      v.transshipVia,
      v.direct ? 'truc tiep direct' : 'chuyen tai transship',
      'lich tau container cuoc bien cang van tai',
    ]),
  );

  const matchedExpos = SEASONAL_EXPO_PAVILIONS.filter((e) =>
    matchesGlobalQuery(trimmed, [
      e.titleVi,
      e.titleEn,
      e.subtitleVi,
      e.subtitleEn,
      e.seasonLabelVi,
      e.seasonLabelEn,
      e.focusMarketsVi,
      e.focusMarketsEn,
      ...e.categories,
      ...e.categories.map((c) => CATEGORY_LABELS.vi[c]),
      ...e.categories.map((c) => CATEGORY_LABELS.en[c]),
      'hoi cho trien lam expo 1-1 ket noi',
    ]),
  );

  const totalCount =
    matchedProducts.length +
    matchedSuppliers.length +
    matchedRfqs.length +
    matchedGroupBuys.length +
    matchedVessels.length +
    matchedExpos.length;

  return {
    products: matchedProducts,
    suppliers: matchedSuppliers,
    rfqs: matchedRfqs,
    groupBuys: matchedGroupBuys,
    vessels: matchedVessels,
    expos: matchedExpos,
    totalCount,
  };
}

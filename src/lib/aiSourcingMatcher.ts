import type {
  DataProvenance,
  Incoterm,
  ProductCategory,
  ProductListing,
  SupplierStorefront,
} from '../types';

export interface ExtractedSourcingRequirements {
  category: ProductCategory | 'unknown';
  productKeywords: string[];
  specifications: string;
  quantity: number;
  unit: string;
  targetPriceUsd: number;
  destinationCountry: string;
  deliveryDeadline: string;
  requiredCertifications: string[];
  oemOdmRequired: boolean;
  preferredIncoterm: Incoterm;
  summaryVi: string;
  summaryEn: string;
}

export interface MatchFactorScore {
  labelVi: string;
  labelEn: string;
  points: number;
  maxPoints: number;
}

export interface SourcingMatchResult {
  supplier: SupplierStorefront;
  matchedProducts: ProductListing[];
  score: number;
  reasonsVi: string[];
  reasonsEn: string[];
  missingVi: string[];
  missingEn: string[];
  factors: MatchFactorScore[];
  provenance: DataProvenance;
  bestUnitPriceUsd: number | null;
  minMoq: number | null;
  bestLeadTimeDays: number | null;
}

const CATEGORY_KEYWORDS: Record<ProductCategory, string[]> = {
  agri_coffee: [
    'coffee', 'cà phê', 'robusta', 'arabica', 'tea', 'trà', 'cashew', 'hạt điều',
    'pepper', 'tiêu', 'rice', 'gạo', 'cocoa', 'nông sản', 'food', 'agri', 'seafood', 'thủy sản',
    '咖啡', '大米', '腰果', 'コーヒー', '米', '커피', '쌀',
  ],
  wood_furniture: [
    'wood', 'gỗ', 'furniture', 'nội thất', 'acacia', 'keo', 'oak', 'table', 'bàn',
    'chair', 'ghế', 'outdoor', 'ngoài trời', 'fsc', 'bamboo', 'tre',
    '家具', '木', '家具', '木材', '가구', '원목',
  ],
  garment_textile: [
    'garment', 'textile', 'dệt', 'may', 'shirt', 'áo', 'apparel', 'cotton', 'linen',
    'fabric', 'vải', 'jacket', 'uniform', 'đồng phục', 'fashion', 'footwear', 'giày',
    '服装', '纺织', '衣類', '繊維', '의류', '섬유',
  ],
  cnc_electronics: [
    'cnc', 'metal', 'thép', 'nhôm', 'aluminum', 'electronics', 'điện tử', 'pcb',
    'machining', 'cơ khí', 'bolt', 'valve', 'part', 'linh kiện', 'mechanical',
    '机械', '电子', '部品', '電子', '기계', '전자',
  ],
  ceramics_craft: [
    'ceramic', 'gốm', 'sứ', 'pottery', 'vase', 'bát tràng', 'craft', 'thủ công',
    'rattan', 'mây', 'stoneware', 'porcelain', 'handicraft',
    '陶瓷', '工艺', '陶器', '工芸', '도자기', '공예',
  ],
  packaging_logistics: [
    'packaging', 'bao bì', 'carton', 'hộp', 'box', 'bag', 'túi', 'kraft', 'pallet',
    'logistics', 'bio', 'compostable', 'paper', 'giấy',
    '包装', '纸箱', '包装', 'ダンボール', '포장', '박스',
  ],
};

const CERT_KEYWORDS = [
  'ISO', 'FSC', 'FDA', 'BRCGS', 'OEKO-TEX', 'BSCI', 'EUDR', 'CBAM',
  'HACCP', 'GOTS', 'CE', 'RoHS', 'WRAP', 'UTZ', 'Organic', 'Rainforest',
];

/**
 * Explicit non-AI deterministic rule-based extractor (AI Sourcing 2.0 fallback).
 * Supports VI, EN, ZH, JA, KO keywords. Never claims to be AI.
 */
export function extractRequirementsByRules(prompt: string): ExtractedSourcingRequirements {
  const lower = prompt.toLowerCase();
  let category: ProductCategory | 'unknown' = 'unknown';
  let bestHits = 0;

  (Object.keys(CATEGORY_KEYWORDS) as ProductCategory[]).forEach((cat) => {
    const hits = CATEGORY_KEYWORDS[cat].filter((kw) => lower.includes(kw.toLowerCase())).length;
    if (hits > bestHits) {
      bestHits = hits;
      category = cat;
    }
  });

  const qtyMatch = prompt.match(/(\d[\d.,]*)\s*(kg|tấn|ton|tons|pcs|chiếc|cái|set|bộ|unit|container|thùng|carton|吨|個|개)/i);
  const quantity = qtyMatch ? Number(qtyMatch[1].replace(/[.,]/g, '')) || 0 : 0;
  const unit = qtyMatch ? qtyMatch[2].toLowerCase() : 'pcs';

  const priceMatch = prompt.match(/(?:\$|usd\s*)(\d+(?:[.,]\d+)?)/i);
  const targetPriceUsd = priceMatch ? Number(priceMatch[1].replace(',', '.')) || 0 : 0;

  let preferredIncoterm: Incoterm = 'FOB';
  if (/\bcif\b/i.test(prompt)) preferredIncoterm = 'CIF';
  else if (/\bddp\b/i.test(prompt)) preferredIncoterm = 'DDP';
  else if (/\bexw\b/i.test(prompt)) preferredIncoterm = 'EXW';

  const requiredCertifications = CERT_KEYWORDS.filter((c) => lower.includes(c.toLowerCase()));
  const oemOdmRequired = /oem|odm|gia công|private label|nhãn riêng|custom logo|贴牌|OEM生産|주문생산/i.test(lower);

  const productKeywords = lower
    .split(/[^a-z0-9à-ỹ\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+/i)
    .filter((w) => w.length >= 2)
    .slice(0, 10);

  return {
    category,
    productKeywords,
    specifications: prompt.slice(0, 280),
    quantity,
    unit,
    targetPriceUsd,
    destinationCountry: /eu|europe|germany|đức|rotterdam|netherlands|hà lan|德国|欧州|유럽/i.test(lower)
      ? 'EU'
      : /us|usa|mỹ|los angeles|美国|米国|미국/i.test(lower)
        ? 'USA'
        : /japan|nhật|osaka|日本|일본/i.test(lower)
          ? 'Japan'
          : /korea|hàn|busan|韩国|韓国|한국/i.test(lower)
            ? 'South Korea'
            : '',
    deliveryDeadline: '',
    requiredCertifications,
    oemOdmRequired,
    preferredIncoterm,
    summaryVi: 'Phân tích bằng bộ quy tắc đa ngôn ngữ (không sử dụng AI).',
    summaryEn: 'Parsed using multilingual keyword rules (non-AI fallback).',
  };
}

/**
 * AI Sourcing 2.0 deterministic scorer strictly against real catalog records.
 * Explains every point, highlights missing requirements, and exposes data provenance.
 * Never fabricates suppliers, certificates, prices, or capacity.
 */
export function matchCatalogAgainstRequirements(
  req: ExtractedSourcingRequirements,
  suppliers: SupplierStorefront[],
  products: ProductListing[],
): SourcingMatchResult[] {
  const keywords = req.productKeywords.map((k) => k.toLowerCase()).filter((k) => k.length >= 2);
  const reqCerts = req.requiredCertifications.map((c) => c.toLowerCase());

  const results: SourcingMatchResult[] = suppliers.map((supplier) => {
    const supProducts = products.filter((p) => p.supplierId === supplier.id);
    const factors: MatchFactorScore[] = [];
    const reasonsVi: string[] = [];
    const reasonsEn: string[] = [];
    const missingVi: string[] = [];
    const missingEn: string[] = [];

    // 1. Category (24 pts)
    let catPts = 0;
    if (req.category !== 'unknown' && supplier.mainCategory === req.category) {
      catPts = 24;
      reasonsVi.push('Đúng ngành hàng sản xuất chính');
      reasonsEn.push('Exact primary industry match');
    } else if (req.category !== 'unknown') {
      missingVi.push('Chưa khớp ngành hàng chính');
      missingEn.push('Primary category mismatch');
    } else {
      catPts = 8;
    }
    factors.push({ labelVi: 'Ngành hàng', labelEn: 'Category', points: catPts, maxPoints: 24 });

    // 2. Product specifications / keywords (22 pts)
    const matchedProducts = supProducts.filter((p) => {
      if (keywords.length === 0) return req.category === 'unknown' || p.category === req.category;
      const haystack = `${p.title} ${p.specsSummary} ${p.hsCode} ${p.certifications.join(' ')}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });
    const skuPts = matchedProducts.length > 0 ? Math.min(22, 10 + matchedProducts.length * 4) : 0;
    if (matchedProducts.length > 0) {
      reasonsVi.push(`Có ${matchedProducts.length} sản phẩm khớp từ khóa`);
      reasonsEn.push(`${matchedProducts.length} catalog SKUs match specs`);
    } else {
      missingVi.push('Chưa có SKU khớp chính xác từ khóa');
      missingEn.push('No exact keyword-matched SKU');
    }
    factors.push({ labelVi: 'Quy cách SKU', labelEn: 'Specs & SKU', points: skuPts, maxPoints: 22 });

    // 3. Certifications (16 pts)
    const supCertsLower = supplier.certifications.map((c) => c.toLowerCase());
    const matchedCerts = reqCerts.filter((rc) => supCertsLower.some((sc) => sc.includes(rc)));
    const unMatchedCerts = req.requiredCertifications.filter(
      (rc) => !supCertsLower.some((sc) => sc.includes(rc.toLowerCase())),
    );
    let certPts = 0;
    if (reqCerts.length > 0) {
      certPts = Math.round((matchedCerts.length / reqCerts.length) * 16);
      if (matchedCerts.length > 0) {
        reasonsVi.push(`Đạt ${matchedCerts.length}/${reqCerts.length} chứng chỉ yêu cầu`);
        reasonsEn.push(`Matches ${matchedCerts.length}/${reqCerts.length} requested certs`);
      }
      if (unMatchedCerts.length > 0) {
        missingVi.push(`Thiếu chứng chỉ công bố: ${unMatchedCerts.join(', ')}`);
        missingEn.push(`Unlisted certifications: ${unMatchedCerts.join(', ')}`);
      }
    } else {
      certPts = supplier.certifications.length > 0 ? 10 : 4;
    }
    factors.push({ labelVi: 'Chứng chỉ', labelEn: 'Certifications', points: certPts, maxPoints: 16 });

    // 4. MOQ & Price fit (14 pts)
    const candidateProducts = matchedProducts.length > 0 ? matchedProducts : supProducts;
    const candidatePrices = candidateProducts.map((p) => p.tier1PriceUsd).filter((n) => n > 0);
    const bestUnitPriceUsd = candidatePrices.length > 0 ? Math.min(...candidatePrices) : null;
    const candidateMoqs = candidateProducts.map((p) => p.moq).filter((n) => n > 0);
    const minMoq = candidateMoqs.length > 0 ? Math.min(...candidateMoqs) : null;
    const candidateLeads = candidateProducts.map((p) => p.leadTimeDays).filter((n) => n > 0);
    const bestLeadTimeDays = candidateLeads.length > 0 ? Math.min(...candidateLeads) : null;

    let moqPricePts = 0;
    if (req.targetPriceUsd > 0 && bestUnitPriceUsd !== null) {
      if (bestUnitPriceUsd <= req.targetPriceUsd) {
        moqPricePts += 7;
        reasonsVi.push(`Giá tham khảo ($${bestUnitPriceUsd}) nằm trong mục tiêu`);
        reasonsEn.push(`Reference price ($${bestUnitPriceUsd}) within target`);
      } else {
        missingVi.push(`Giá tham khảo ($${bestUnitPriceUsd}) cao hơn mục tiêu ($${req.targetPriceUsd})`);
        missingEn.push(`Ref price ($${bestUnitPriceUsd}) above target ($${req.targetPriceUsd})`);
      }
    } else if (bestUnitPriceUsd !== null) {
      moqPricePts += 4;
    }

    if (req.quantity > 0 && minMoq !== null) {
      if (req.quantity >= minMoq) {
        moqPricePts += 7;
        reasonsVi.push(`Số lượng đạt MOQ tối thiểu (${minMoq.toLocaleString()})`);
        reasonsEn.push(`Volume meets MOQ (${minMoq.toLocaleString()})`);
      } else {
        missingVi.push(`Số lượng thấp hơn MOQ tối thiểu (${minMoq.toLocaleString()})`);
        missingEn.push(`Volume below supplier MOQ (${minMoq.toLocaleString()})`);
      }
    } else if (minMoq !== null) {
      moqPricePts += 4;
    }
    factors.push({ labelVi: 'MOQ & Giá', labelEn: 'MOQ & Price', points: moqPricePts, maxPoints: 14 });

    // 5. Capacity & Lead Time (10 pts)
    let capLeadPts = 0;
    if (bestLeadTimeDays !== null && bestLeadTimeDays <= 25) {
      capLeadPts += 5;
      reasonsVi.push(`Lead time nhanh (${bestLeadTimeDays} ngày)`);
      reasonsEn.push(`Short lead time (${bestLeadTimeDays} days)`);
    } else if (bestLeadTimeDays !== null) {
      capLeadPts += 3;
    }
    if (supplier.employeeRange && supplier.annualExportUsd) {
      capLeadPts += 5;
    }
    factors.push({ labelVi: 'Năng lực & Giao', labelEn: 'Capacity & Lead', points: capLeadPts, maxPoints: 10 });

    // 6. OEM/ODM & Verification (14 pts)
    let trustPts = 0;
    if (req.oemOdmRequired) {
      if (supplier.oemOdm) {
        trustPts += 7;
        reasonsVi.push('Hỗ trợ gia công OEM/ODM');
        reasonsEn.push('Supports OEM/ODM manufacturing');
      } else {
        missingVi.push('Chưa khai báo dịch vụ OEM/ODM');
        missingEn.push('OEM/ODM not declared');
      }
    } else {
      trustPts += 4;
    }

    if (supplier.status === 'verified' && !supplier.isDemo) {
      trustPts += 7;
      reasonsVi.push('Hồ sơ đã kiểm định trực tiếp');
      reasonsEn.push('Live verified supplier');
    } else if (supplier.isDemo) {
      trustPts += 3;
      missingVi.push('Hồ sơ dữ liệu mẫu (cần xác minh thực tế trước ký hợp đồng)');
      missingEn.push('Demo catalog record (requires live KYB before contracting)');
    }
    factors.push({ labelVi: 'OEM & Xác thực', labelEn: 'OEM & Trust', points: trustPts, maxPoints: 14 });

    const score = Math.min(100, factors.reduce((acc, f) => acc + f.points, 0));
    const provenance: DataProvenance = supplier.isDemo
      ? 'demo_sample'
      : supplier.status === 'verified'
        ? 'live_verified'
        : 'estimated';

    return {
      supplier,
      matchedProducts: matchedProducts.slice(0, 3),
      score,
      reasonsVi,
      reasonsEn,
      missingVi,
      missingEn,
      factors,
      provenance,
      bestUnitPriceUsd,
      minMoq,
      bestLeadTimeDays,
    };
  });

  return results
    .filter((r) => r.score >= 28)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

import type { Incoterm, ProductCategory, ProductListing, SupplierStorefront } from '../types';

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

export interface SourcingMatchResult {
  supplier: SupplierStorefront;
  matchedProducts: ProductListing[];
  score: number;
  reasonsVi: string[];
  reasonsEn: string[];
  bestUnitPriceUsd: number | null;
}

const CATEGORY_KEYWORDS: Record<ProductCategory, string[]> = {
  agri_coffee: ['coffee', 'cà phê', 'robusta', 'arabica', 'tea', 'trà', 'cashew', 'hạt điều', 'pepper', 'tiêu', 'rice', 'gạo', 'cocoa', 'nông sản', 'food', 'agri'],
  wood_furniture: ['wood', 'gỗ', 'furniture', 'nội thất', 'acacia', 'keo', 'oak', 'table', 'bàn', 'chair', 'ghế', 'outdoor', 'ngoài trời', 'fsc', 'bamboo', 'tre'],
  garment_textile: ['garment', 'textile', 'dệt', 'may', 'shirt', 'áo', 'apparel', 'cotton', 'linen', 'fabric', 'vải', 'jacket', 'uniform', 'đồng phục', 'fashion'],
  cnc_electronics: ['cnc', 'metal', 'thép', 'nhôm', 'aluminum', 'electronics', 'điện tử', 'pcb', 'machining', 'cơ khí', 'bolt', 'valve', 'part', 'linh kiện'],
  ceramics_craft: ['ceramic', 'gốm', 'sứ', 'pottery', 'vase', 'bát tràng', 'craft', 'thủ công', 'rattan', 'mây', 'stoneware', 'porcelain'],
  packaging_logistics: ['packaging', 'bao bì', 'carton', 'hộp', 'box', 'bag', 'túi', 'kraft', 'pallet', 'logistics', 'bio', 'compostable', 'paper', 'giấy'],
};

const CERT_KEYWORDS = ['ISO', 'FSC', 'FDA', 'BRCGS', 'OEKO-TEX', 'BSCI', 'EUDR', 'CBAM', 'HACCP', 'GOTS', 'CE', 'RoHS', 'WRAP', 'UTZ', 'Organic'];

/**
 * Explicit non-AI deterministic rule-based extractor.
 * Never claims to be AI — used ONLY when the user explicitly clicks the rule-based fallback.
 */
export function extractRequirementsByRules(prompt: string): ExtractedSourcingRequirements {
  const lower = prompt.toLowerCase();
  let category: ProductCategory | 'unknown' = 'unknown';
  let bestHits = 0;

  (Object.keys(CATEGORY_KEYWORDS) as ProductCategory[]).forEach((cat) => {
    const hits = CATEGORY_KEYWORDS[cat].filter((kw) => lower.includes(kw)).length;
    if (hits > bestHits) {
      bestHits = hits;
      category = cat;
    }
  });

  const qtyMatch = prompt.match(/(\d[\d.,]*)\s*(kg|tấn|ton|tons|pcs|chiếc|cái|set|bộ|unit|container|thùng|carton)/i);
  const quantity = qtyMatch ? Number(qtyMatch[1].replace(/[.,]/g, '')) || 0 : 0;
  const unit = qtyMatch ? qtyMatch[2].toLowerCase() : 'pcs';

  const priceMatch = prompt.match(/(?:\$|usd\s*)(\d+(?:[.,]\d+)?)/i);
  const targetPriceUsd = priceMatch ? Number(priceMatch[1].replace(',', '.')) || 0 : 0;

  let preferredIncoterm: Incoterm = 'FOB';
  if (/\bcif\b/i.test(prompt)) preferredIncoterm = 'CIF';
  else if (/\bddp\b/i.test(prompt)) preferredIncoterm = 'DDP';
  else if (/\bexw\b/i.test(prompt)) preferredIncoterm = 'EXW';

  const requiredCertifications = CERT_KEYWORDS.filter((c) => lower.includes(c.toLowerCase()));
  const oemOdmRequired = /oem|odm|gia công|private label|nhãn riêng|custom logo/i.test(lower);

  const productKeywords = lower
    .split(/[^a-z0-9à-ỹ]+/i)
    .filter((w) => w.length >= 3)
    .slice(0, 8);

  return {
    category,
    productKeywords,
    specifications: prompt.slice(0, 240),
    quantity,
    unit,
    targetPriceUsd,
    destinationCountry: /eu|europe|germany|đức|rotterdam|netherlands|hà lan/i.test(lower)
      ? 'EU'
      : /us|usa|mỹ|los angeles/i.test(lower)
        ? 'USA'
        : /japan|nhật/i.test(lower)
          ? 'Japan'
          : /korea|hàn/i.test(lower)
            ? 'South Korea'
            : '',
    deliveryDeadline: '',
    requiredCertifications,
    oemOdmRequired,
    preferredIncoterm,
    summaryVi: 'Phân tích bằng bộ quy tắc từ khóa (không sử dụng AI).',
    summaryEn: 'Parsed using deterministic keyword rules (non-AI mode).',
  };
}

/**
 * Deterministically scores real catalog suppliers & products against extracted requirements.
 * Never fabricates suppliers, certificates, prices, or inventory.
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
    let score = 0;
    const reasonsVi: string[] = [];
    const reasonsEn: string[] = [];

    if (req.category !== 'unknown' && supplier.mainCategory === req.category) {
      score += 32;
      reasonsVi.push('Đúng ngành hàng sản xuất chính');
      reasonsEn.push('Exact primary industry match');
    }

    const matchedProducts = supProducts.filter((p) => {
      if (keywords.length === 0) {
        return req.category === 'unknown' || p.category === req.category;
      }
      const haystack = `${p.title} ${p.specsSummary} ${p.hsCode} ${p.certifications.join(' ')}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    });

    if (matchedProducts.length > 0) {
      score += Math.min(26, 12 + matchedProducts.length * 5);
      reasonsVi.push(`Có ${matchedProducts.length} sản phẩm khớp từ khóa`);
      reasonsEn.push(`${matchedProducts.length} catalog SKUs match keywords`);
    }

    const supCertsLower = supplier.certifications.map((c) => c.toLowerCase());
    const matchedCerts = reqCerts.filter((rc) => supCertsLower.some((sc) => sc.includes(rc)));
    if (reqCerts.length > 0) {
      const certBonus = Math.round((matchedCerts.length / reqCerts.length) * 18);
      score += certBonus;
      if (matchedCerts.length > 0) {
        reasonsVi.push(`Đạt ${matchedCerts.length}/${reqCerts.length} chứng chỉ yêu cầu`);
        reasonsEn.push(`Matches ${matchedCerts.length}/${reqCerts.length} requested certs`);
      }
    } else if (supplier.certifications.length > 0) {
      score += 6;
    }

    if (req.oemOdmRequired) {
      if (supplier.oemOdm) {
        score += 10;
        reasonsVi.push('Hỗ trợ gia công OEM/ODM');
        reasonsEn.push('Supports OEM/ODM manufacturing');
      }
    } else {
      score += 5;
    }

    if (supplier.status === 'verified') {
      score += 8;
      reasonsVi.push('Trạng thái: Đã kiểm định');
      reasonsEn.push('Status: Verified supplier');
    }

    const candidatePrices = (matchedProducts.length > 0 ? matchedProducts : supProducts)
      .map((p) => p.tier1PriceUsd)
      .filter((n) => n > 0);
    const bestUnitPriceUsd = candidatePrices.length > 0 ? Math.min(...candidatePrices) : null;

    if (req.targetPriceUsd > 0 && bestUnitPriceUsd !== null) {
      if (bestUnitPriceUsd <= req.targetPriceUsd) {
        score += 6;
        reasonsVi.push(`Giá tham khảo ($${bestUnitPriceUsd}) đạt mục tiêu`);
        reasonsEn.push(`Reference price ($${bestUnitPriceUsd}) within target`);
      }
    }

    return {
      supplier,
      matchedProducts: matchedProducts.slice(0, 3),
      score: Math.min(100, Math.round(score)),
      reasonsVi,
      reasonsEn,
      bestUnitPriceUsd,
    };
  });

  return results
    .filter((r) => r.score >= 25)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

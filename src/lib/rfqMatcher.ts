import { ProductListing, RfqRequest, SupplierStorefront } from '../types';
import { CATEGORY_LABELS } from '../i18n/translations';
import { normalizeSearchText } from './globalSearch';

export interface QualifiedSupplierCandidate {
  supplier: SupplierStorefront;
  score: number;
  reasonsVi: string[];
  reasonsEn: string[];
  matchingProductCount: number;
  bestUnitPriceUsd: number | null;
}

const CERT_KEYWORDS = [
  'iso 9001',
  'iso 22000',
  'haccp',
  'fsc',
  'bsci',
  'oeko-tex',
  'gots',
  'fda',
  'wrap',
  'iatf',
  'rohs',
  'ce',
  'utz',
  'lfgb',
];

/**
 * Deterministic 100-point Qualification & Fit Scoring Engine that maps an incoming
 * Buyer RFQ to eligible Vietnamese factory storefronts in real time.
 */
export function matchQualifiedSuppliersForRfq(
  rfq: Pick<
    RfqRequest,
    'title' | 'category' | 'targetQty' | 'targetPriceUsd' | 'details' | 'incoterm' | 'destinationPort'
  >,
  suppliers: SupplierStorefront[],
  products: ProductListing[],
): QualifiedSupplierCandidate[] {
  const normRfqText = normalizeSearchText(`${rfq.title} ${rfq.details} ${rfq.destinationPort}`);
  const rfqTokens = normRfqText.split(' ').filter((w) => w.length >= 3);
  const requestedCerts = CERT_KEYWORDS.filter((c) => normRfqText.includes(normalizeSearchText(c)));
  const wantsOem =
    normRfqText.includes('oem') ||
    normRfqText.includes('odm') ||
    normRfqText.includes('nhan rieng') ||
    normRfqText.includes('gia cong') ||
    normRfqText.includes('private label');

  const candidates: QualifiedSupplierCandidate[] = [];

  for (const supplier of suppliers) {
    if (supplier.status === 'suspended') continue;

    let score = 0;
    const reasonsVi: string[] = [];
    const reasonsEn: string[] = [];

    const supProducts = products.filter(
      (p) => p.supplierId === supplier.id && p.status === 'active',
    );
    const sameCatProducts = supProducts.filter((p) => p.category === rfq.category);

    // 1. Primary Industry & Catalog Category Fit (max 42 pts)
    if (supplier.mainCategory === rfq.category) {
      score += 42;
      reasonsVi.push(`Đúng ngành chủ lực (${CATEGORY_LABELS.vi[rfq.category]})`);
      reasonsEn.push(`Primary industry match (${CATEGORY_LABELS.en[rfq.category]})`);
    } else if (sameCatProducts.length > 0) {
      score += 28;
      reasonsVi.push(`Có ${sameCatProducts.length} mã hàng thuộc ngành yêu cầu`);
      reasonsEn.push(`${sameCatProducts.length} active catalog items in category`);
    }

    // 2. Keyword, Specs, OEM & Certification Fit (max 28 pts)
    const supHaystack = normalizeSearchText(
      [
        supplier.companyName,
        supplier.description,
        supplier.tagline,
        supplier.province,
        ...supplier.certifications,
        ...supplier.exportPorts,
        ...supProducts.map((p) => `${p.title} ${p.specsSummary} ${p.hsCode}`),
      ].join(' '),
    );

    const matchedTokens = rfqTokens.filter((tok) => supHaystack.includes(tok));
    if (matchedTokens.length > 0) {
      const kwPts = Math.min(14, matchedTokens.length * 4);
      score += kwPts;
    }

    const supCertNorms = supplier.certifications.map((c) => normalizeSearchText(c));
    const matchedCerts = requestedCerts.filter((rc) =>
      supCertNorms.some((sc) => sc.includes(normalizeSearchText(rc))),
    );
    if (matchedCerts.length > 0) {
      score += 10;
      reasonsVi.push(`Đạt chứng chỉ ${matchedCerts.map((c) => c.toUpperCase()).join(', ')}`);
      reasonsEn.push(`Holds ${matchedCerts.map((c) => c.toUpperCase()).join(', ')}`);
    } else if (supplier.certifications.length >= 2) {
      score += 5;
      reasonsVi.push(`Chứng chỉ: ${supplier.certifications.slice(0, 2).join(', ')}`);
      reasonsEn.push(`Certified: ${supplier.certifications.slice(0, 2).join(', ')}`);
    }

    if (wantsOem && supplier.oemOdm) {
      score += 6;
      reasonsVi.push('Nhận gia công OEM / nhãn riêng');
      reasonsEn.push('OEM / Private Label capable');
    }

    // 3. Factory Verification, Tier & SLA Responsiveness (max 18 pts)
    if (supplier.status === 'verified') {
      score += 8;
      if (supplier.tier === 'gold_exporter') {
        score += 6;
        reasonsVi.push('Nhà máy Vàng đã kiểm định');
        reasonsEn.push('Audited Gold Exporter');
      } else if (supplier.tier === 'verified_factory') {
        score += 4;
        reasonsVi.push('Nhà máy đã xác thực');
        reasonsEn.push('Verified Factory');
      }
    }
    if (supplier.responseRatePct >= 95) {
      score += 4;
      reasonsVi.push(`Phản hồi nhanh ${supplier.responseRatePct}%`);
      reasonsEn.push(`${supplier.responseRatePct}% fast response`);
    }

    // 4. MOQ Capacity & Target Price Competitiveness (max 12 pts)
    let bestUnitPriceUsd: number | null = null;
    if (sameCatProducts.length > 0) {
      const moqEligible = sameCatProducts.some((p) => p.moq <= rfq.targetQty);
      if (moqEligible) {
        score += 6;
        reasonsVi.push(`Đáp ứng số lượng ${rfq.targetQty.toLocaleString()}`);
        reasonsEn.push(`Meets ${rfq.targetQty.toLocaleString()} qty MOQ`);
      }

      const lowestPrice = Math.min(
        ...sameCatProducts.map((p) => p.fobPriceMinUsd || p.tier1PriceUsd || p.retailPriceUsd),
      );
      bestUnitPriceUsd = lowestPrice;
      if (rfq.targetPriceUsd > 0 && lowestPrice <= rfq.targetPriceUsd * 1.25) {
        score += 6;
        reasonsVi.push('Khung giá xưởng khớp mục tiêu');
        reasonsEn.push('Factory pricing aligns with target');
      }
    }

    const finalScore = Math.min(100, Math.round(score));
    if (finalScore >= 45) {
      candidates.push({
        supplier,
        score: finalScore,
        reasonsVi: reasonsVi.slice(0, 4),
        reasonsEn: reasonsEn.slice(0, 4),
        matchingProductCount: sameCatProducts.length,
        bestUnitPriceUsd,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

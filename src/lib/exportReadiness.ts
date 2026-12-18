import { ProductListing, SupplierStorefront } from '../types';

export interface ReadinessCheckItem {
  id: string;
  labelVi: string;
  labelEn: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  hintVi: string;
  hintEn: string;
  studioTab?: 'membership' | 'decorate' | 'showcase' | 'bulk_upload';
}

export interface ExportReadinessReport {
  score: number;
  tierVi: string;
  tierEn: string;
  colorClass: string;
  barClass: string;
  checks: ReadinessCheckItem[];
}

export function computeExportReadiness(
  supplier: SupplierStorefront,
  supplierProducts: ProductListing[],
): ExportReadinessReport {
  const hasRealCover = Boolean(supplier.coverImage && supplier.coverImage.trim().length > 10);
  const hasBrandingCopy = Boolean(
    (supplier.tagline && supplier.tagline.trim().length >= 6) ||
      (supplier.announcementBar && supplier.announcementBar.trim().length >= 6) ||
      supplier.description.trim().length >= 60,
  );
  const certCount = supplier.certifications?.length || 0;
  const showcaseCount =
    (supplier.showcaseProductIds && supplier.showcaseProductIds.length) ||
    Math.min(supplierProducts.length, 3);
  const hasPortsAndZone =
    Boolean(supplier.exportPorts && supplier.exportPorts.length >= 1) &&
    Boolean(supplier.industrialZone && supplier.industrialZone.trim().length >= 4);
  const hasStrongResponse = (supplier.responseRatePct || 0) >= 90;
  const hasProducts = supplierProducts.length >= 1;

  const checks: ReadinessCheckItem[] = [
    {
      id: 'cover_brand',
      labelVi: 'Ảnh bìa thực tế & Nhận diện thương hiệu',
      labelEn: 'Real Cover Photo & Brand Identity',
      passed: hasRealCover && hasBrandingCopy,
      points: (hasRealCover ? 10 : 0) + (hasBrandingCopy ? 5 : 0),
      maxPoints: 15,
      hintVi: 'Thêm ảnh nhà máy thật & khẩu hiệu nổi bật trong Tùy biến Trang',
      hintEn: 'Add real factory photo & headline in Customize Page',
      studioTab: 'decorate',
    },
    {
      id: 'certifications',
      labelVi: 'Chứng chỉ xuất khẩu quốc tế (ISO / HACCP / FSC / FDA)',
      labelEn: 'International Export Certifications',
      passed: certCount >= 2,
      points: Math.min(20, certCount * 7),
      maxPoints: 20,
      hintVi: 'Bổ sung tối thiểu 3 chứng chỉ chất lượng xuất khẩu',
      hintEn: 'List at least 3 verified export certifications',
      studioTab: 'membership',
    },
    {
      id: 'showcase',
      labelVi: 'Ghim sản phẩm chủ lực (Flagship Showcase)',
      labelEn: 'Curated Flagship Product Showcase',
      passed: showcaseCount >= 2,
      points: showcaseCount >= 3 ? 20 : showcaseCount === 2 ? 16 : showcaseCount === 1 ? 10 : 0,
      maxPoints: 20,
      hintVi: 'Ghim ít nhất 2–3 sản phẩm chủ lực vào mục Showcase SP',
      hintEn: 'Pin 2–3 hero SKUs in Product Showcase',
      studioTab: 'showcase',
    },
    {
      id: 'catalog_depth',
      labelVi: 'Danh mục sản phẩm kèm giá FOB & Mã HS',
      labelEn: 'Catalog Depth with FOB Tiers & HS Code',
      passed: hasProducts,
      points: supplierProducts.length >= 3 ? 15 : supplierProducts.length >= 1 ? 11 : 0,
      maxPoints: 15,
      hintVi: 'Đăng tối thiểu 3 mã sản phẩm hoặc nhập nhanh bằng CSV',
      hintEn: 'Publish at least 3 SKUs or import via CSV',
      studioTab: 'bulk_upload',
    },
    {
      id: 'logistics_ports',
      labelVi: 'Khai báo KCN & Cảng xuất khẩu chính xác',
      labelEn: 'Industrial Zone & Seaport Mapping',
      passed: hasPortsAndZone,
      points: hasPortsAndZone ? 15 : 8,
      maxPoints: 15,
      hintVi: 'Cập nhật đầy đủ tên Khu công nghiệp và cảng biển hạ hàng',
      hintEn: 'Complete Industrial Zone and main departure ports',
      studioTab: 'decorate',
    },
    {
      id: 'verified_response',
      labelVi: 'Xác thực nhà máy & Tốc độ phản hồi ≥ 90%',
      labelEn: 'Factory Verification & ≥ 90% Response',
      passed: supplier.status === 'verified' && hasStrongResponse,
      points: (supplier.status === 'verified' ? 8 : 3) + (hasStrongResponse ? 7 : 3),
      maxPoints: 15,
      hintVi: 'Nâng cấp gói Xác thực Pro / Toàn cầu để đạt huy hiệu tin cậy tối đa',
      hintEn: 'Upgrade to Verified Pro / Global Gold for full trust badge',
      studioTab: 'membership',
    },
  ];

  const score = Math.min(
    100,
    checks.reduce((sum, item) => sum + item.points, 0),
  );

  if (score >= 88) {
    return {
      score,
      tierVi: 'Chuẩn Xuất Khẩu Toàn Cầu (Hạng A+)',
      tierEn: 'Global Export Ready (Grade A+)',
      colorClass: 'text-emerald-700',
      barClass: 'bg-gradient-to-r from-[#1D4ED8] to-emerald-500',
      checks,
    };
  }
  if (score >= 70) {
    return {
      score,
      tierVi: 'Đạt Chuẩn Tin Cậy Xuất Khẩu (Hạng A)',
      tierEn: 'Export Trusted Storefront (Grade A)',
      colorClass: 'text-[#1D4ED8]',
      barClass: 'bg-gradient-to-r from-[#0284C7] to-[#1D4ED8]',
      checks,
    };
  }
  return {
    score,
    tierVi: 'Đang Hoàn Thiện Hồ Sơ Xuất Khẩu',
    tierEn: 'Building Export Readiness',
    colorClass: 'text-amber-700',
    barClass: 'bg-gradient-to-r from-amber-500 to-[#0284C7]',
    checks,
  };
}

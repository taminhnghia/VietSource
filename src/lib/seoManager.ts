import type { ActivePage, LangCode, ProductListing, SupplierStorefront } from '../types';

const SITE_ORIGIN = 'https://vietsource.vercel.app';

const PAGE_META: Record<ActivePage, { titleVi: string; titleEn: string; descVi: string; descEn: string }> = {
  b2b: {
    titleVi: 'VietSource Global — Sàn Xuất Khẩu B2B Việt Nam Toàn Cầu',
    titleEn: 'VietSource Global — Vietnam B2B Export Marketplace',
    descVi: 'Kết nối trực tiếp nhà sản xuất Việt Nam với người mua toàn cầu, ghép container LCL, hộ chiếu QR và thanh toán Sandbox.',
    descEn: 'Connect directly with verified Vietnamese manufacturers, LCL container pooling, QR passports, and secure sourcing workflows.',
  },
  retail: {
    titleVi: 'VietExpress — Kênh Mua Lẻ & Gom Đơn Từ Xưởng | VietSource',
    titleEn: 'VietExpress Direct Retail & Group Buy | VietSource',
    descVi: 'Mua lẻ trực tiếp từ nhà máy Việt Nam, gom đơn MOQ và kho ngoại quan 48h tại EU, Mỹ, Nhật, Hàn.',
    descEn: 'Shop factory-direct retail, join MOQ group buys, and access 48h overseas bonded warehouse stock.',
  },
  suppliers: {
    titleVi: 'Danh Bạ Nhà Máy, Bộ Sưu Tập Xuất Khẩu & Dịch Vụ | VietSource',
    titleEn: 'Vietnam Factory Directory, Export Collections & Services | VietSource',
    descVi: 'Tra cứu 8 loại hình nhà cung cấp Việt Nam, 15 ngành xuất khẩu, 16 nhóm dịch vụ và Văn phòng Thu mua.',
    descEn: 'Explore 8 supplier types, 15 export collections, 16 trade services, and the Global Buying Office.',
  },
  rfq: {
    titleVi: 'Chợ RFQ & AI Tìm Nguồn 2.0 | VietSource Global',
    titleEn: 'RFQ Marketplace & AI Sourcing 2.0 | VietSource Global',
    descVi: 'Đăng yêu cầu báo giá RFQ, phân tích nhu cầu thu mua bằng AI phía máy chủ và đấu giá ngược minh bạch.',
    descEn: 'Post global RFQs, match factories with explainable AI Sourcing 2.0, and run transparent reverse auctions.',
  },
  workspace: {
    titleVi: 'Trung Tâm Quản Trị & Phòng Giao Dịch Thông Minh | VietSource',
    titleEn: 'Workspace & Smart Trade Room | VietSource Global',
    descVi: 'Điều hành 12 giai đoạn giao dịch từ RFQ đến đánh giá sau giao hàng, nhật ký kiểm toán và phân quyền doanh nghiệp.',
    descEn: 'Operate 12-stage Smart Trade Rooms with immutable quote revisions, audit trails, and role-based permissions.',
  },
  wiki: {
    titleVi: 'Wiki Hướng Dẫn Xuất Khẩu & Sử Dụng Sàn | VietSource Global',
    titleEn: 'Export Guide & Platform Wiki | VietSource Global',
    descVi: 'Tài liệu hướng dẫn Incoterms, chứng từ C/O EVFTA/CPTPP và quy trình vận hành sàn VietSource.',
    descEn: 'Practical guides covering Incoterms, EVFTA/CPTPP export documents, and VietSource workflows.',
  },
};

export function syncDynamicSeo(params: {
  page: ActivePage;
  lang: LangCode;
  product?: ProductListing | null;
  supplier?: SupplierStorefront | null;
}) {
  if (typeof document === 'undefined') return;
  const isVi = params.lang === 'vi';
  const base = PAGE_META[params.page];

  let title = isVi ? base.titleVi : base.titleEn;
  let description = isVi ? base.descVi : base.descEn;

  if (params.product) {
    title = `${params.product.title} — VietSource Global`;
    description = params.product.specsSummary.slice(0, 155);
  } else if (params.supplier) {
    title = `${params.supplier.companyName} (${params.supplier.province}) — VietSource Global`;
    description = params.supplier.description.slice(0, 155);
  }

  document.title = title;
  document.documentElement.lang = params.lang;

  const setMeta = (selector: string, content: string, attrName: 'name' | 'property', attrVal: string) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', description, 'name', 'description');
  setMeta('meta[property="og:title"]', title, 'property', 'og:title');
  setMeta('meta[property="og:description"]', description, 'property', 'og:description');
  setMeta('meta[name="twitter:title"]', title, 'name', 'twitter:title');
  setMeta('meta[name="twitter:description"]', description, 'name', 'twitter:description');

  // Ensure private enterprise/trade-room pages are never publicly indexed.
  const isPrivatePage = params.page === 'workspace';
  setMeta('meta[name="robots"]', isPrivatePage ? 'noindex, nofollow' : 'index, follow', 'name', 'robots');

  const canonicalUrl = `${SITE_ORIGIN}${window.location.pathname}${window.location.search}`;
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', canonicalUrl);
  setMeta('meta[property="og:url"]', canonicalUrl, 'property', 'og:url');
}

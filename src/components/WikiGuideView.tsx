import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Container,
  FileText,
  HelpCircle,
  Palette,
  Printer,
  Radar,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { LangCode } from '../types';

export type WikiActionTarget =
  | 'b2b'
  | 'retail'
  | 'bonded'
  | 'suppliers'
  | 'oem_studio'
  | 'container_3d'
  | 'compliance'
  | 'lcl'
  | 'passport'
  | 'rfq'
  | 'auction'
  | 'hs_radar'
  | 'factoring'
  | 'blanket_po'
  | 'multimodal'
  | 'workspace';

interface WikiGuideViewProps {
  lang: LangCode;
  onJumpToFeature: (target: WikiActionTarget) => void;
}

type RoleFilter = 'all' | 'buyer' | 'supplier' | 'finance' | 'admin';

interface WikiChapter {
  id: string;
  roles: Exclude<RoleFilter, 'all'>[];
  icon: typeof BookOpen;
  accent: string;
  tagVi: string;
  tagEn: string;
  titleVi: string;
  titleEn: string;
  summaryVi: string;
  summaryEn: string;
  stepsVi: string[];
  stepsEn: string[];
  tipVi: string;
  tipEn: string;
  actions: {
    target: WikiActionTarget;
    labelVi: string;
    labelEn: string;
  }[];
}

const CHAPTERS: WikiChapter[] = [
  {
    id: 'quick-start',
    roles: ['buyer', 'supplier', 'admin'],
    icon: Compass,
    accent: 'text-[#1D4ED8]',
    tagVi: 'Chương 1 · Khởi đầu nhanh',
    tagEn: 'Chapter 1 · Quick Start',
    titleVi: 'Làm quen VietSource Global, Ngôn ngữ & Tìm kiếm Toàn cục',
    titleEn: 'Getting Started, Multi-Currency & Global Search',
    summaryVi:
      'Chỉ mất 30 giây để đăng nhập bằng Google, đồng bộ tiền tệ theo ngôn ngữ và tìm kiếm tức thời mọi sản phẩm, nhà máy, mã HS hoặc lịch tàu biển.',
    summaryEn:
      'Sign in with Google in one click, auto-sync currency to your language, and search products, factories, HS codes, or vessel schedules globally.',
    stepsVi: [
      'Nhấn nút "Đăng nhập" ở góc phải thanh đầu trang bằng tài khoản Google để mở khóa đầy đủ chức năng đặt hàng ký quỹ, gửi báo giá (RFQ) và quản trị gian hàng.',
      'Chọn ngôn ngữ ở thanh tiện ích (Tiếng Việt, English, 中文, 日本語, 한국어) — hệ thống tự động quy đổi đơn giá sang VNĐ, USD, CNY, JPY, KRW hoặc EUR tương ứng.',
      'Gõ từ khóa vào Thanh Tìm kiếm Toàn cục (ví dụ: "0901", "cà phê", "FSC", "Rotterdam") để xem ngay kết quả đa kênh: Sản phẩm sỉ/lẻ, Nhà máy, Yêu cầu báo giá, Gom mua chung và Lịch tàu.',
      'Nhấn "Cài ứng dụng" (nếu trình duyệt hỗ trợ PWA) để dùng VietSource mượt mà như ứng dụng di động với chế độ xem ngoại tuyến.',
    ],
    stepsEn: [
      'Click "Sign in" on the top-right header with Google to unlock Escrow ordering, RFQ posting, OEM mockups, and Workspace Console.',
      'Switch languages on the utility bar (Vietnamese, English, Chinese, Japanese, Korean) — all prices convert automatically to the matching currency.',
      'Type any product, HS code, province, or port into the Global Search Bar for instant grouped results across B2B, Factories, RFQs, Group-Buys, and Vessels.',
      'Click "Install App" (PWA) on supported devices for an app-like mobile experience with offline resilience.',
    ],
    tipVi:
      'Mẹo chuyên nghiệp: Khi gõ mã HS (như 0901.11 hoặc 9403.60) vào ô tìm kiếm, hệ thống lọc chính xác cả sản phẩm xuất khẩu lẫn nhà máy chuyên tuyến đó.',
    tipEn:
      'Pro tip: Searching an HS code (e.g. 0901.11 or 9403.60) filters matching export listings and verified factories instantly.',
    actions: [
      { target: 'b2b', labelVi: 'Về Chợ sỉ Xuất khẩu', labelEn: 'Open B2B Marketplace' },
    ],
  },
  {
    id: 'b2b-retail',
    roles: ['buyer'],
    icon: ShoppingBag,
    accent: 'text-[#0284C7]',
    tagVi: 'Chương 2 · Mua hàng Sỉ & Lẻ',
    tagEn: 'Chapter 2 · Wholesale & VietExpress',
    titleVi: 'Mua Sỉ theo Bậc giá, Mua Lẻ chuẩn AliExpress/Temu & Kho Ngoại quan 48h',
    titleEn: 'Tiered Wholesale, VietExpress Retail & 48h Bonded Stock',
    summaryVi:
      'So sánh tới 3 sản phẩm cùng lúc, đặt mua lẻ giao quốc tế, đặt Khay Mẫu gửi DHL/FedEx, tham gia Gom Mua Chung MOQ hoặc nhận hàng sau 24–48 giờ từ kho ngoại quan.',
    summaryEn:
      'Compare up to 3 listings side-by-side, order retail units on VietExpress, request DHL/FedEx samples, join MOQ Group-Buys, or dispatch in 24–48h from bonded hubs.',
    stepsVi: [
      'Nhấp vào bất kỳ thẻ sản phẩm nào để mở Trang chi tiết (PDP) hiển thị đầy đủ thư viện ảnh, bảng giá bậc thang theo số lượng, thuế ước tính EVFTA/CPTPP và chứng chỉ kiểm định.',
      'Nhấn "So sánh" trên tối đa 3 sản phẩm để mở Khay So sánh đối chiếu giá FOB, MOQ, thời gian giao hàng và chứng chỉ ISO/FSC/OEKO-TEX.',
      'Nếu muốn kiểm tra chất lượng thực tế trước khi đặt container, nhấn "Thêm Khay mẫu" để gom nhiều mẫu từ các xưởng khác nhau gửi chuyển phát nhanh DHL/FedEx.',
      'Vào mục "Mua lẻ VietExpress" để mua số lượng nhỏ từ 1 sản phẩm, tham gia "Gom mua chung MOQ" hưởng giá gốc nhà máy, hoặc chọn "Kho Ngoại quan 48h" giao nội địa ngay tại EU, Mỹ, Nhật, Hàn.',
    ],
    stepsEn: [
      'Click any product card to open its detailed Product Modal with gallery, tiered wholesale pricing, estimated FTA duty, and export certifications.',
      'Select "Compare" on up to 3 listings to evaluate FOB pricing, MOQ, lead time, and certifications side by side.',
      'Add items to your Sample Basket to consolidate physical pre-shipment samples from multiple Vietnam factories via DHL/FedEx.',
      'Switch to "VietExpress Retail" for single-unit orders, MOQ Group-Buy pools, Dropshipping sync, or 24–48h overseas Bonded Warehouse fulfillment.',
    ],
    tipVi:
      'Kho Ngoại quan 48h giúp bạn nhập thử thị trường EU/Mỹ/Nhật/Hàn mà không cần chờ 25–35 ngày vận tải biển và đã thông quan sẵn.',
    tipEn:
      '48h Bonded Hubs eliminate 25–35 days of ocean transit for urgent local replenishment in Rotterdam, Los Angeles, Osaka, and Busan.',
    actions: [
      { target: 'retail', labelVi: 'Mở Kênh Mua lẻ VietExpress', labelEn: 'Open VietExpress Retail' },
      { target: 'bonded', labelVi: 'Xem Kho Ngoại quan 48h', labelEn: 'Browse 48h Bonded Hubs' },
    ],
  },
  {
    id: 'rfq-auction',
    roles: ['buyer', 'supplier'],
    icon: FileText,
    accent: 'text-[#1D4ED8]',
    tagVi: 'Chương 3 · Báo giá & Đấu giá',
    tagEn: 'Chapter 3 · RFQ & Reverse Auction',
    titleVi: 'Đăng Yêu cầu Báo giá (RFQ), Ghép Xưởng Tự động & Đấu giá Ngược 30 phút',
    titleEn: 'RFQ Auto-Matching, Quote Matrix & Live 30-Min Reverse Auctions',
    summaryVi:
      'Đăng 1 yêu cầu thu mua, hệ thống tự động định tuyến và đẩy thông báo tức thời đến các nhà máy Việt Nam đủ điều kiện, so sánh giá cập cảng và mở đấu giá ngược.',
    summaryEn:
      'Publish one buying request, auto-route instant push alerts to qualified factories, compare landed costs in a matrix, or launch a timed reverse auction.',
    stepsVi: [
      'Vào tab "Yêu cầu Báo giá (RFQ)" và nhấn "Đăng yêu cầu báo giá". Ngay khi bạn nhập ngành hàng, số lượng và giá mục tiêu, bộ lọc thông minh sẽ hiển thị trước số nhà máy Việt Nam đủ chuẩn.',
      'Sau khi đăng, hệ thống tự động đẩy thông báo chuông thời gian thực tới các xưởng đạt điểm tương thích cao nhất (dựa trên ngành hàng, năng lực MOQ, chứng chỉ và cảng xuất).',
      'Khi có nhiều nhà máy gửi báo giá, nhấn "Ma trận so sánh" để đối chiếu tổng chi phí cập cảng (Landed Cost = FOB + Cước biển + Thuế) và chọn xưởng tối ưu chỉ bằng 1 chạm.',
      'Chuyển sang tab "Đấu giá ngược (Trực tiếp)" để tạo phiên đấu giá đếm ngược 30 phút: các nhà máy Việt Nam cạnh tranh trực tiếp bằng cách hạ giá FOB theo bước giá quy định.',
    ],
    stepsEn: [
      'Open "RFQ Exchange" and click "Post RFQ". As you type category, quantity, and target price, the live matcher previews eligible Vietnamese factories.',
      'Upon submission, instant bell notifications are pushed to top-scoring storefronts matching your category, MOQ, certifications, and port.',
      'Click "Landed-Cost Matrix" on any RFQ with multiple quotes to compare total delivered cost and award an Escrow order in one click.',
      'Switch to "Live Reverse Auction" to open a timed session where verified factories bid descending FOB prices in real time.',
    ],
    tipVi:
      'Kiểm tra biểu tượng Chuông Thông báo trên thanh tiện ích thường xuyên: nhà máy sẽ thấy ngay báo giá khớp ngành hàng để phản hồi trong vòng vài phút.',
    tipEn:
      'Factories should watch the top Notification Bell to respond immediately to newly routed RFQs and win early buyer preference.',
    actions: [
      { target: 'rfq', labelVi: 'Mở Sàn Báo giá (RFQ)', labelEn: 'Open RFQ Exchange' },
      { target: 'auction', labelVi: 'Vào Đấu giá Ngược Trực tiếp', labelEn: 'Join Live Reverse Auction' },
    ],
  },
  {
    id: 'oem-passport',
    roles: ['buyer', 'supplier'],
    icon: Palette,
    accent: 'text-[#1D4ED8]',
    tagVi: 'Chương 4 · OEM 3D & Truy xuất QR',
    tagEn: 'Chapter 4 · OEM 3D & QR Passport',
    titleVi: 'Phòng Thử Mẫu OEM 3D & Hộ chiếu Số QR (Chuẩn CBAM / EUDR)',
    titleEn: 'Private-Label OEM 3D Studio & QR Digital Product Passport',
    summaryVi:
      'Thiết kế bao bì nhãn riêng trực quan 3D, xuất ảnh PNG 1200px gửi xưởng gia công, và cấp Tem QR truy xuất nguồn gốc + phát thải carbon cho hải quan EU.',
    summaryEn:
      'Preview custom branded packaging in 3D, export 1200px PNG proofs, send OEM RFQs, and issue CBAM/EUDR-ready QR Digital Passports.',
    stepsVi: [
      'Vào mục "Nhà máy Việt Nam" → chọn tab "Phòng mẫu OEM 3D". Chọn phôi bao bì (Túi van cà phê 1kg, Hộp thiếc, Thùng carton 5 lớp hoặc Thẻ treo dệt may).',
      'Tải logo doanh nghiệp từ máy tính (PNG/JPG/SVG), chọn màu bề mặt (Trắng sứ, Xanh lam, Kraft tự nhiên, Đen nhám), điều chỉnh kích cỡ, vị trí và góc xoay 3D.',
      'Nhấn "Tải Mockup PNG (1200px)" để lưu bản thiết kế gửi nội bộ duyệt, hoặc nhấn "Gửi Yêu cầu In mẫu OEM" để bắn thẳng thông số lên Sàn Báo giá.',
      'Chuyển sang tab "Hộ chiếu QR · CBAM" để tra cứu hoặc phát hành tem QR chứa tọa độ vùng trồng GPS (EUDR), lượng phát thải CO2e/đơn vị (CBAM) và mã chứng thư QC.',
    ],
    stepsEn: [
      'Go to "Factories" → "OEM 3D Studio" and choose a packaging template (1kg coffee pouch, export tin, 5-ply carton, or hang-tag).',
      'Upload your logo, pick a material finish, fine-tune scale/vertical offset/3D tilt angle, and enter printed typography.',
      'Export a high-resolution 1200×1200px PNG proof or click "Send OEM Sample RFQ" to dispatch exact specs to verified Vietnam factories.',
      'Switch to "QR Passport" to inspect or mint printable carton QR labels with GPS origin (EUDR), embedded carbon (CBAM), and QC reports.',
    ],
    tipVi:
      'Ảnh PNG xuất từ Phòng OEM 3D có nền sáng sạch 1200×1200px, dùng được ngay cho bản thuyết trình đối tác hoặc hồ sơ đặt in bao bì.',
    tipEn:
      'Exported 1200×1200px PNG proofs feature clean studio lighting ready for internal sign-off or factory die-line quotes.',
    actions: [
      { target: 'oem_studio', labelVi: 'Mở Phòng Mẫu OEM 3D', labelEn: 'Open OEM 3D Studio' },
      { target: 'passport', labelVi: 'Mở Hộ chiếu Số QR', labelEn: 'Open QR Passport Hub' },
    ],
  },
  {
    id: 'hs-lcl',
    roles: ['buyer', 'finance'],
    icon: Radar,
    accent: 'text-[#0284C7]',
    tagVi: 'Chương 5 · Thuế quan FTA & Ghép LCL',
    tagEn: 'Chapter 5 · HS Tariff Radar & LCL Pooling',
    titleVi: 'Radar Thuế quan Mã HS (EVFTA/CPTPP) & Ghép Container LCL Tự động',
    titleEn: 'HS Tariff & Quota Radar + Automated LCL Container Pooling',
    summaryVi:
      'So sánh thuế MFN và thuế ưu đãi FTA Việt Nam để tính chính xác khoản tiết kiệm, kiểm tra cảnh báo EUDR/FDA/CBAM và ghép khoang container LCL giảm 25–42% cước biển.',
    summaryEn:
      'Calculate exact FTA duty savings across EVFTA/CPTPP/UKVFTA/RCEP, check destination compliance alerts, and pool LCL cargo to cut ocean freight by 25–42%.',
    stepsVi: [
      'Vào "Báo giá (RFQ)" → tab "Radar Thuế HS & Hạn ngạch". Chọn tuyến hiệp định (EVFTA, CPTPP, UKVFTA, RCEP hoặc Hoa Kỳ MFN) và tìm mã HS sản phẩm.',
      'Nhập giá trị lô hàng dự kiến để xem ngay tiền thuế MFN thường, thuế ưu đãi FTA và số tiền tiết kiệm được nhờ C/O Việt Nam, kèm thanh hạn ngạch quý và cảnh báo hải quan.',
      'Nhấn "Tạo Báo giá (RFQ) kèm Mã HS này" để hệ thống tự điền sẵn mã HS, cảng đích và yêu cầu chứng từ C/O vào biểu mẫu RFQ.',
      'Nếu đơn hàng dưới 1 container (1–15 CBM), vào "Nhà máy Việt Nam" → tab "Ghép Container LCL" để đặt chỗ chung khoang đi Rotterdam, Los Angeles hoặc Tokyo.',
    ],
    stepsEn: [
      'Open "RFQ Exchange" → "HS Tariff & Quota Radar", choose your target trade corridor (EVFTA, CPTPP, UKVFTA, RCEP, US MFN), and select an HS code.',
      'Enter shipment value to inspect exact MFN vs FTA duties, savings, quarterly TRQ fill bar, and EUDR/CBAM/FDA compliance alerts.',
      'Click "Launch RFQ with This HS Code" to pre-fill HS classification, port, and required C/O forms directly into a new RFQ.',
      'For shipments under a full container (1–15 CBM), open "Factories" → "LCL Pools" to book shared CBM space and save 25–42% on ocean freight.',
    ],
    tipVi:
      'Kết hợp ưu đãi thuế 0% EVFTA (tiết kiệm 5%–12%) với Ghép Container LCL (tiết kiệm tới 42% cước biển) giúp tối ưu đáng kể giá vốn nhập khẩu.',
    tipEn:
      'Combining 0% EVFTA/CPTPP tariffs with LCL container pooling significantly lowers landed cost on trial and mid-size orders.',
    actions: [
      { target: 'hs_radar', labelVi: 'Mở Radar Thuế Mã HS', labelEn: 'Open HS Tariff Radar' },
      { target: 'lcl', labelVi: 'Mở Ghép Container LCL', labelEn: 'Open LCL Pooling Hub' },
    ],
  },
  {
    id: 'escrow-factoring',
    roles: ['buyer', 'supplier', 'finance', 'admin'],
    icon: Banknote,
    accent: 'text-[#1D4ED8]',
    tagVi: 'Chương 6 · Ký quỹ & Tài trợ Vốn 80%',
    tagEn: 'Chapter 6 · Escrow & 80% Factoring',
    titleVi: 'Bảo đảm Ký quỹ Escrow, Kiểm định QC & Chiết khấu Hóa đơn Xuất khẩu 80%',
    titleEn: 'Milestone Escrow Assurance, QC Inspection & 80% Invoice Factoring',
    summaryVi:
      'Bảo vệ 100% tiền hàng cho người mua thông qua ký quỹ theo mốc (Full 100% · Cọc 30/70 · L/C), đồng thời giúp nhà máy Việt Nam ứng vốn tới 80% trong 24 giờ sau B/L.',
    summaryEn:
      'Protect buyer payments with milestone Escrow (100%, 30/70 split, or L/C) while enabling Vietnamese factories to unlock 80% cash within 24h after B/L.',
    stepsVi: [
      'Khi chốt đơn B2B hoặc chấp nhận báo giá RFQ, tiền thanh toán được giữ an toàn trong Quỹ Bảo đảm Escrow thay vì chuyển trực tiếp trước khi có hàng.',
      'Người mua có thể đặt kiểm định độc lập (SGS, Intertek, TÜV Rheinland) ngay trong Quản trị Đơn hàng trước khi giải ngân 70% còn lại.',
      'Mở "Kho Chứng từ Xuất khẩu" trên từng đơn hàng để xuất & in ngay Hợp đồng PI, Hóa đơn Thương mại (CI), Phiếu đóng gói (Packing List) và bản nháp C/O Form EUR.1.',
      'Nhà máy Việt Nam sau khi có Vận đơn B/L & đạt QC vào mục "Báo giá (RFQ)" → "Ứng vốn Hóa đơn (80%)" để nộp hồ sơ chiết khấu (phí minh bạch 1.2%/30 ngày hoặc 2.1%/60 ngày) và nhận tiền trong 24 giờ.',
    ],
    stepsEn: [
      'All B2B wholesale orders and awarded RFQs run through VietSource Milestone Escrow so funds remain protected until inspection and shipment.',
      'Buyers can book third-party pre-shipment QC (SGS, Intertek, TÜV) inside the Workspace Console before releasing the 70% balance.',
      'Open the "Export Docs Vault" on any Escrow order to generate and print Proforma Invoice, Commercial Invoice, Packing List, and C/O drafts.',
      'Once shipped with a B/L and QC pass, factories open "Invoice Factoring (80%)" to apply for instant 24h working capital advances (1.2%/30d or 2.1%/60d).',
    ],
    tipVi:
      'Quản trị viên (Admin) có quyền thẩm định, duyệt hạn mức, xác nhận giải ngân 24h và tất toán hồ sơ chiết khấu trực tiếp ngay trên sàn.',
    tipEn:
      'Platform Admins can underwrite, approve, disburse, and settle factoring applications directly in real time.',
    actions: [
      { target: 'factoring', labelVi: 'Mở Sàn Ứng vốn 80%', labelEn: 'Open 80% Factoring Hub' },
      { target: 'workspace', labelVi: 'Quản lý Đơn Ký quỹ', labelEn: 'Manage Escrow Orders' },
    ],
  },
  {
    id: 'factory-admin',
    roles: ['supplier', 'admin'],
    icon: Building2,
    accent: 'text-[#0F294A]',
    tagVi: 'Chương 7 · Nhà máy & Quản trị',
    tagEn: 'Chapter 7 · Factories & Admin',
    titleVi: 'Tạo Gian hàng 60 giây, Trang trí Thương hiệu, Nạp CSV & Phân quyền',
    titleEn: '60-Second Storefront Builder, Bulk CSV Upload & RBAC Console',
    summaryVi:
      'Khởi tạo gian hàng nhà máy Việt Nam cực nhanh, chọn giao diện trang trí, nhập hàng loạt danh mục sản phẩm bằng file CSV và phân quyền nhân sự phòng ban.',
    summaryEn:
      'Launch a Vietnam manufacturer storefront in 60 seconds, apply curated visual themes, bulk-import products via CSV, and assign departmental staff.',
    stepsVi: [
      'Vào mục "Quản trị" (Workspace Console) → chọn tab "Gian hàng Nhà máy" và mở "Trình tạo & Trang trí Gian hàng Nhanh".',
      'Điền thông tin nhà máy (tỉnh thành, khu công nghiệp, cảng xuất khẩu, chứng chỉ ISO/FSC/HACCP), chọn 1 trong 6 bộ chủ đề màu sắc trang trí và lưu gian hàng.',
      'Dùng công cụ "Nạp sản phẩm hàng loạt (CSV)" để tải file mẫu, dán danh sách hàng chục SKU (tên, mã HS, giá sỉ/lẻ, MOQ) và đăng lên sàn cùng lúc.',
      'Với tài khoản Quản trị viên (Admin), vào tab "Quản trị Hệ thống" để duyệt xác minh nhà máy, giải quyết tranh chấp Escrow, đồng bộ dữ liệu mẫu và duyệt hạn mức tín dụng/chiết khấu.',
    ],
    stepsEn: [
      'Open "Console" → "Factory Hub" and launch the "Quick Storefront & Theme Studio".',
      'Enter factory details (province, industrial zone, ports, ISO/FSC certs), pick one of 6 curated visual themes, and publish.',
      'Use "Bulk CSV Upload" to download the template and import multiple B2B/VietExpress SKUs with HS codes and tiered pricing in seconds.',
      'Super Admins can verify storefronts, resolve Escrow disputes, sync showcase catalogs, and approve Trade Credit or Factoring requests in Admin CMS.',
    ],
    tipVi:
      'Gian hàng có đầy đủ chứng chỉ xuất khẩu, ảnh thực tế nhà xưởng và giá FOB minh bạch sẽ được thuật toán chấm điểm ưu tiên nhận thông báo RFQ sớm hơn.',
    tipEn:
      'Storefronts with complete certifications, real factory photos, and transparent FOB tiers rank higher in automated RFQ matching.',
    actions: [
      { target: 'workspace', labelVi: 'Mở Trung tâm Quản trị', labelEn: 'Open Workspace Console' },
      { target: 'suppliers', labelVi: 'Xem Danh bạ Nhà máy', labelEn: 'Browse Verified Factories' },
    ],
  },
  {
    id: 'enterprise-suite',
    roles: ['buyer', 'supplier', 'finance', 'admin'],
    icon: Container,
    accent: 'text-[#0284C7]',
    tagVi: 'Chương 8 · Công cụ Doanh nghiệp Nâng cao',
    tagEn: 'Chapter 8 · Enterprise Trade Suite',
    titleVi: 'Xếp Container 3D, Hợp đồng Khung (PO), Kho Chứng chỉ & Cước Đa Phương thức',
    titleEn: '3D Container Optimizer, Blanket POs, Compliance Vault & Multimodal Freight',
    summaryVi:
      'Bộ 4 công cụ xuất nhập khẩu chuyên sâu giúp tối ưu thể tích đóng container, khóa giá nguyên năm, theo dõi hạn chứng chỉ ISO/FSC/FDA và chọn tuyến vận tải kèm bảo hiểm 110% CIF.',
    summaryEn:
      'Four advanced enterprise modules to pack containers in 3D, lock 6–12 month FOB pricing, monitor factory certificates, and compare Sea/Rail/Sea-Air/Air freight with 110% CIF insurance.',
    stepsVi: [
      'Mở "Nhà máy Việt Nam" → "Xếp Container 3D": chọn loại container (20DC, 40DC, 40HC), nhập kích thước thùng carton & khối lượng để xem sơ đồ xếp lớp 3D, tỷ lệ lấp đầy (%) và cước ước tính trên từng thùng.',
      'Mở "Báo giá (RFQ)" → "Hợp đồng Khung (PO)": ký hợp đồng giao định kỳ 6 hoặc 12 đợt với nhà máy Việt Nam để khóa giá FOB chống biến động nguyên liệu, sau đó nhấn "Xuất đợt tiếp theo" để tạo đơn Ký quỹ chỉ trong 1 chạm.',
      'Mở "Nhà máy Việt Nam" → "Kho Chứng chỉ": kiểm tra hiệu lực và số ngày còn lại của các chứng chỉ ISO 9001, FSC 100%, BRCGS, OEKO-TEX, FDA/LFGB và nhận cảnh báo gia hạn trước 60 ngày.',
      'Mở "Báo giá (RFQ)" → "Cước Đa Phương thức & BH": đối chiếu đồng thời 4 tuyến Đường biển, Đường sắt Á–Âu, Kết hợp Biển–Bay (Sea-Air) và Hàng không, kèm tính phí bảo hiểm hàng hải 110% CIF (ICC Clause A).',
    ],
    stepsEn: [
      'Open "Factories" → "3D Container": pick 20DC/40DC/40HC, adjust carton dimensions and quantity to visualize 3D bay packing, fill ratio, payload safety, and per-carton ocean freight.',
      'Open "RFQ Exchange" → "Blanket PO": lock 6- or 12-month recurring FOB rates with verified factories and release individual Escrow call-off shipments in one click.',
      'Open "Factories" → "Cert Vault": audit ISO, FSC, BRCGS, OEKO-TEX, and FDA/LFGB certificate validity with 60-day expiry warnings and printable dossiers.',
      'Open "RFQ Exchange" → "Freight & 110% Insurance": compare Sea, Rail, Sea-Air, and Air freight costs, transit days, CO2 emissions, and 110% CIF All-Risks insurance.',
    ],
    tipVi:
      'Khi xếp thùng ở công cụ "Xếp Container 3D" dưới 50% sức chứa 20DC, hệ thống tự động gợi ý chuyển sang "Ghép Container LCL" để tránh lãng phí cước rỗng.',
    tipEn:
      'When a 20DC container fills below 50% in the 3D Optimizer, click the built-in shortcut to pool your cargo via LCL and eliminate dead freight.',
    actions: [
      { target: 'container_3d', labelVi: 'Mở Xếp Container 3D', labelEn: 'Open 3D Container' },
      { target: 'blanket_po', labelVi: 'Mở Hợp đồng Khung (PO)', labelEn: 'Open Blanket PO' },
      { target: 'compliance', labelVi: 'Mở Kho Chứng chỉ', labelEn: 'Open Cert Vault' },
      { target: 'multimodal', labelVi: 'So sánh Cước & Bảo hiểm', labelEn: 'Compare Freight & CIF' },
    ],
  },
];

const GLOSSARY = [
  {
    term: 'EXW (Ex Works)',
    vi: 'Giao hàng tại xưởng Việt Nam — người mua tự thu xếp vận chuyển nội địa, thủ tục hải quan xuất khẩu và cước quốc tế.',
    en: 'Ex Works — Buyer collects cargo at the Vietnamese factory gate and handles export customs and all freight.',
  },
  {
    term: 'FOB (Free On Board)',
    vi: 'Giao lên tàu tại cảng Việt Nam (Cát Lái, Hải Phòng, Cái Mép, Đà Nẵng) — điều kiện phổ biến nhất cho đơn xuất khẩu B2B.',
    en: 'Free On Board — Factory clears Vietnam export customs and loads cargo onto the vessel at Cat Lai, Hai Phong, or Cai Mep.',
  },
  {
    term: 'CIF (Cost, Insurance & Freight)',
    vi: 'Nhà máy lo cước biển và bảo hiểm tới cảng đích quốc tế (Rotterdam, Los Angeles, Tokyo...).',
    en: 'Cost, Insurance & Freight — Supplier pays ocean freight and marine insurance to the destination port.',
  },
  {
    term: 'DDP (Delivered Duty Paid)',
    vi: 'Giao hàng tận kho người mua đã bao gồm toàn bộ thuế nhập khẩu — áp dụng sẵn tại Kho Ngoại quan 48h & VietExpress.',
    en: 'Delivered Duty Paid — Door-to-door delivery with import duties cleared, used on VietExpress & 48h Bonded Hubs.',
  },
  {
    term: 'Escrow (Ký quỹ 30/70)',
    vi: 'Người mua đặt cọc 30% để xưởng sản xuất; 70% còn lại chỉ giải ngân sau khi có chứng thư kiểm định QC & vận đơn B/L.',
    en: 'Milestone Escrow — 30% deposit initiates production; 70% balance releases only after QC pass and Bill of Lading.',
  },
  {
    term: 'C/O Form EUR.1 / REX',
    vi: 'Chứng nhận xuất xứ hàng hóa Việt Nam giúp hưởng thuế nhập khẩu ưu đãi 0% vào Liên minh Châu Âu theo hiệp định EVFTA.',
    en: 'Vietnam Certificate of Origin enabling 0% preferential tariffs into the European Union under EVFTA.',
  },
  {
    term: 'CBAM & EUDR',
    vi: 'Quy định mới của EU yêu cầu báo cáo phát thải Carbon (CBAM) và tọa độ GPS chứng minh không gây phá rừng (EUDR) — tích hợp sẵn trong Hộ chiếu QR VietSource.',
    en: 'EU Carbon Border Adjustment (CBAM) and Deforestation Regulation (EUDR) compliance — built into VietSource QR Passports.',
  },
  {
    term: 'LCL (Less than Container Load)',
    vi: 'Ghép nhiều lô hàng nhỏ (tính theo mét khối CBM) vào chung 1 container xuất khẩu để tiết kiệm 25%–42% chi phí cước biển.',
    en: 'Shared ocean container consolidation billed per cubic meter (CBM), cutting freight costs by 25%–42%.',
  },
];

const FAQS = [
  {
    qVi: 'Khách hàng mua lẻ có cần đặt số lượng lớn (MOQ) không?',
    qEn: 'Do retail buyers need to meet factory MOQ?',
    aVi: 'Không. Bạn chỉ cần chuyển sang mục "Mua lẻ VietExpress" hoặc chọn "Kho Ngoại quan 48h" để đặt từ 1 sản phẩm, hoặc tham gia "Gom mua chung MOQ" để ghép đơn cùng người mua khác và hưởng giá sỉ tận xưởng.',
    aEn: 'No. Switch to VietExpress Retail or 48h Bonded Hubs to order single units, or join an MOQ Group-Buy pool to unlock wholesale factory pricing together.',
  },
  {
    qVi: 'Tiền thanh toán trên VietSource được bảo vệ như thế nào?',
    qEn: 'How are buyer payments protected on VietSource?',
    aVi: 'Mọi đơn hàng sỉ B2B đều đi qua Quỹ Ký quỹ Escrow (hỗ trợ 100%, chia mốc 30/70 hoặc L/C). Tiền chỉ được giải ngân cho nhà máy sau khi hàng đạt kiểm định QC độc lập (SGS/Intertek) và người mua xác nhận nhận hàng đúng hợp đồng.',
    aEn: 'Every B2B order is protected by Milestone Escrow (100%, 30/70, or L/C). Funds are released to the factory only after independent QC inspection and delivery confirmation.',
  },
  {
    qVi: 'Làm sao nhà máy nhận được thông báo ngay khi có khách đăng Báo giá (RFQ)?',
    qEn: 'How do factories receive instant RFQ push alerts?',
    aVi: 'Ngay khi khách đăng RFQ, bộ máy ghép nhu cầu sẽ tự động chấm điểm tất cả gian hàng theo ngành hàng, năng lực MOQ, chứng chỉ và cảng xuất khẩu, sau đó gửi thông báo đẩy trực tiếp lên Chuông Thông báo trên thanh tiện ích.',
    aEn: 'When a buyer posts an RFQ, the matching engine scores every factory storefront by category, MOQ, certifications, and export port, pushing instant alerts to the Notification Bell.',
  },
  {
    qVi: 'File thiết kế từ Phòng Mẫu OEM 3D có tải về để in ấn thực tế được không?',
    qEn: 'Can I download OEM 3D Studio mockups for real printing?',
    aVi: 'Có. Nút "Tải Mockup PNG (1200px)" xuất trực tiếp ảnh độ phân giải cao 1200×1200px ngay trên trình duyệt, đồng thời nút "Gửi Yêu cầu In mẫu OEM" đính kèm đầy đủ thông số chất liệu, màu sắc và định lượng gửi tới xưởng bao bì Việt Nam.',
    aEn: 'Yes. "Download PNG (1200px)" exports a studio-lit 1200×1200px proof client-side, and "Send OEM Sample RFQ" forwards exact specs to certified Vietnamese packaging factories.',
  },
  {
    qVi: 'Điều kiện để nhà máy ứng vốn 80% qua Sàn Chiết khấu Hóa đơn là gì?',
    qEn: 'What qualifies a factory for 80% Export Invoice Factoring?',
    aVi: 'Đơn hàng cần được tạo qua Ký quỹ Escrow (hoặc hợp đồng xuất khẩu xác thực), có Vận đơn đường biển/hàng không (B/L hoặc AWB) và đạt biên bản kiểm định QC trước giao hàng. Phí chiết khấu minh bạch 1.2%/30 ngày hoặc 2.1%/60 ngày.',
    aEn: 'Eligible orders require a verified Escrow contract, Bill of Lading (B/L or AWB), and passed pre-shipment QC. Transparent fees are 1.2% for 30 days or 2.1% for 60 days.',
  },
];

export function WikiGuideView({ lang, onJumpToFeature }: WikiGuideViewProps) {
  const isVi = lang === 'vi';
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<RoleFilter>('all');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHAPTERS.filter((ch) => {
      if (role !== 'all' && !ch.roles.includes(role)) return false;
      if (!q) return true;
      const haystack = [
        ch.tagVi,
        ch.tagEn,
        ch.titleVi,
        ch.titleEn,
        ch.summaryVi,
        ch.summaryEn,
        ch.tipVi,
        ch.tipEn,
        ...ch.stepsVi,
        ...ch.stepsEn,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [search, role]);

  const filteredGlossary = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.vi.toLowerCase().includes(q) ||
        g.en.toLowerCase().includes(q),
    );
  }, [search]);

  const roleTabs: { id: RoleFilter; labelVi: string; labelEn: string }[] = [
    { id: 'all', labelVi: 'Tất cả hướng dẫn', labelEn: 'All Guides' },
    { id: 'buyer', labelVi: 'Người mua B2B & Lẻ', labelEn: 'Buyers & Retail' },
    { id: 'supplier', labelVi: 'Nhà máy Việt Nam', labelEn: 'Vietnam Factories' },
    { id: 'finance', labelVi: 'Tài chính · Hải quan', labelEn: 'Finance & Customs' },
    { id: 'admin', labelVi: 'Quản trị viên', labelEn: 'Admin CMS' },
  ];

  return (
    <div className="space-y-8 vs-view-enter">
      {/* Luminous Executive Wiki Header */}
      <section className="vs-hero-surface border border-[#DCE7F7] rounded-2xl p-6 sm:p-8 space-y-5 shadow-[0_8px_30px_rgba(15,41,74,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8]">
              <BookOpen className="w-4 h-4" />
              {isVi
                ? 'Cẩm nang Vận hành & Trung tâm Wiki VietSource Global'
                : 'VietSource Global Interactive Knowledge Base & Playbook'}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#0F294A]">
              {isVi
                ? 'Hướng dẫn sử dụng chi tiết từ A–Z cho Người mua & Nhà máy Việt Nam'
                : 'Complete A–Z Platform Guide for Global Buyers & Vietnamese Factories'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isVi
                ? 'Tra cứu nhanh mọi quy trình giao thương xuất khẩu: Mua sỉ B2B, Mua lẻ VietExpress, Báo giá tự động, Đấu giá ngược, OEM 3D, Radar Thuế HS, Ghép LCL, Hộ chiếu QR và Chiết khấu Hóa đơn 80%.'
                : 'Step-by-step playbooks covering B2B Wholesale, VietExpress Retail, Auto-Matched RFQs, Reverse Auctions, OEM 3D Mockups, HS Tariff Radar, LCL Pooling, QR Passports, and 80% Invoice Factoring.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F294A] bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap self-start lg:self-auto shadow-xs"
          >
            <Printer className="w-4 h-4 text-[#1D4ED8]" />
            {isVi ? 'In / Lưu PDF Tài liệu' : 'Print / Save PDF Guide'}
          </button>
        </div>

        {/* Instant Wiki Search + Role Filters */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 pt-1">
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isVi
                  ? 'Tìm kiếm nhanh: Escrow, OEM 3D, EVFTA, LCL, CSV, Chiết khấu 80%, C/O...'
                  : 'Search guides: Escrow, OEM 3D, EVFTA, LCL, CSV, Factoring, C/O...'
              }
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#1D4ED8] shadow-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 min-w-0 max-w-full">
            {roleTabs.map((tab) => {
              const active = role === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRole(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#93C5FD]'
                  }`}
                >
                  {isVi ? tab.labelVi : tab.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 2-Column Wiki Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sticky Left Table of Contents */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_4px_16px_rgba(15,41,74,0.03)]">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {isVi ? 'Mục lục Hướng dẫn' : 'Table of Contents'}
          </div>
          <nav className="space-y-1">
            {filteredChapters.map((ch) => (
              <a
                key={ch.id}
                href={`#wiki-${ch.id}`}
                className="block px-3 py-2 text-xs font-medium text-slate-700 hover:text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg transition-colors leading-snug"
              >
                <span className="font-semibold text-[#1D4ED8] block text-[11px]">
                  {isVi ? ch.tagVi : ch.tagEn}
                </span>
                <span className="line-clamp-1">{isVi ? ch.titleVi : ch.titleEn}</span>
              </a>
            ))}
            <a
              href="#wiki-glossary"
              className="block px-3 py-2 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg transition-colors"
            >
              {isVi ? 'Thuật ngữ Incoterms & Xuất khẩu' : 'Incoterms & Export Glossary'}
            </a>
            <a
              href="#wiki-faq"
              className="block px-3 py-2 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] hover:bg-[#EFF6FF] rounded-lg transition-colors"
            >
              {isVi ? 'Câu hỏi Thường gặp (FAQ)' : 'Frequently Asked Questions'}
            </a>
          </nav>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-[11px] font-semibold text-[#0F294A] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0284C7]" />
              {isVi ? 'Cần thực hành ngay?' : 'Ready to try live?'}
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {isVi
                ? 'Mỗi chương đều có nút mở thẳng công cụ thật trên nền tảng để bạn thao tác ngay.'
                : 'Every chapter includes one-click launch buttons to jump straight into the live tool.'}
            </p>
          </div>
        </aside>

        {/* Right: Playbook Chapters + Glossary + FAQ */}
        <div className="lg:col-span-9 space-y-6">
          {filteredChapters.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#0F294A]">
                {isVi
                  ? 'Không tìm thấy mục hướng dẫn nào khớp với từ khóa.'
                  : 'No wiki chapters match your search query.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setRole('all');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-lg"
              >
                {isVi ? 'Hiện tất cả hướng dẫn' : 'Show all guides'}
              </button>
            </div>
          ) : (
            filteredChapters.map((ch) => {
              const Icon = ch.icon;
              const steps = isVi ? ch.stepsVi : ch.stepsEn;
              return (
                <article
                  key={ch.id}
                  id={`wiki-${ch.id}`}
                  className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5 shadow-[0_4px_20px_rgba(15,41,74,0.03)] vs-card-luxury scroll-mt-24"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ch.accent}`}>
                        <Icon className="w-4 h-4" />
                        {isVi ? ch.tagVi : ch.tagEn}
                      </div>
                      <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
                        {isVi ? ch.titleVi : ch.titleEn}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {isVi ? ch.summaryVi : ch.summaryEn}
                      </p>
                    </div>
                  </div>

                  {/* Numbered Step-by-Step Playbook */}
                  <ol className="space-y-3">
                    {steps.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-100"
                      >
                        <span className="w-6 h-6 rounded-lg bg-[#1D4ED8] text-white text-xs font-mono-num font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                        <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                          {step}
                        </span>
                      </li>
                    ))}
                  </ol>

                  {/* Practical Pro Tip */}
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#0F294A]">
                    <Sparkles className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{isVi ? ch.tipVi : ch.tipEn}</span>
                  </div>

                  {/* Direct Action Launchers */}
                  <div className="no-print flex flex-wrap items-center gap-2.5 pt-1">
                    {ch.actions.map((act) => (
                      <button
                        key={act.target}
                        type="button"
                        onClick={() => onJumpToFeature(act.target)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white vs-btn-royal rounded-xl whitespace-nowrap"
                      >
                        {isVi ? act.labelVi : act.labelEn}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </article>
              );
            })
          )}

          {/* Incoterms & Export Trade Glossary */}
          <section
            id="wiki-glossary"
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.03)] scroll-mt-24"
          >
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284C7]">
                <Container className="w-4 h-4" />
                {isVi ? 'Từ điển Nghiệp vụ Xuất nhập khẩu' : 'Export & Logistics Quick Glossary'}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
                {isVi
                  ? 'Giải thích nhanh Incoterms, Chứng từ C/O & Chuẩn Xanh EU'
                  : 'Incoterms, C/O Forms & EU Green Compliance Cheat Sheet'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 space-y-1"
                >
                  <div className="text-xs font-mono-num font-bold text-[#1D4ED8]">
                    {item.term}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isVi ? item.vi : item.en}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Interactive FAQ Accordion */}
          <section
            id="wiki-faq"
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-4 shadow-[0_4px_20px_rgba(15,41,74,0.03)] scroll-mt-24"
          >
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                <HelpCircle className="w-4 h-4" />
                {isVi ? 'Giải đáp Nhanh' : 'Quick Answers'}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#0F294A]">
                {isVi ? 'Câu hỏi Thường gặp (FAQ)' : 'Frequently Asked Questions'}
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx} className="bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-4 sm:px-5 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#0F294A]">
                        {isVi ? faq.qVi : faq.qEn}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{isVi ? faq.aVi : faq.aEn}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

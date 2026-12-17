import { CurrencyCode, LangCode, ProductCategory } from '../types';

export const LANG_DEFAULT_CURRENCY: Record<LangCode, CurrencyCode> = {
  vi: 'VND',
  en: 'USD',
  zh: 'CNY',
  ja: 'JPY',
  ko: 'KRW',
};

export const CURRENCY_RATES: Record<
  CurrencyCode,
  { symbol: string; rate: number; decimals: number; locale: string; suffix?: boolean; label: string }
> = {
  VND: { symbol: '₫', rate: 25400, decimals: 0, locale: 'vi-VN', suffix: true, label: 'VND (₫)' },
  USD: { symbol: '$', rate: 1, decimals: 2, locale: 'en-US', label: 'USD ($)' },
  CNY: { symbol: '¥', rate: 7.25, decimals: 2, locale: 'zh-CN', label: 'CNY (¥)' },
  JPY: { symbol: '¥', rate: 154, decimals: 0, locale: 'ja-JP', label: 'JPY (¥)' },
  KRW: { symbol: '₩', rate: 1385, decimals: 0, locale: 'ko-KR', label: 'KRW (₩)' },
  EUR: { symbol: '€', rate: 0.92, decimals: 2, locale: 'de-DE', label: 'EUR (€)' },
};

export function formatMoney(usdAmount: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_RATES[currency] || CURRENCY_RATES.VND;
  const converted = usdAmount * cfg.rate;
  const formatted = converted.toLocaleString(cfg.locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  });
  return cfg.suffix ? `${formatted} ${cfg.symbol}` : `${cfg.symbol}${formatted}`;
}

export const CATEGORY_LABELS: Record<LangCode, Record<ProductCategory, string>> = {
  vi: {
    agri_coffee: 'Nông sản & Cà phê xuất khẩu',
    wood_furniture: 'Đồ gỗ & Nội thất xuất khẩu',
    garment_textile: 'Dệt may & Thời trang gia công',
    cnc_electronics: 'Cơ khí CNC & Linh kiện điện tử',
    ceramics_craft: 'Gốm sứ & Thủ công mỹ nghệ',
    packaging_logistics: 'Bao bì xanh & Vật tư công nghiệp',
  },
  en: {
    agri_coffee: 'Agri-Food & Specialty Coffee',
    wood_furniture: 'Wood & Export Furniture',
    garment_textile: 'Garments & OEM Textiles',
    cnc_electronics: 'CNC Machining & Electronics',
    ceramics_craft: 'Ceramics & Artisan Craft',
    packaging_logistics: 'Eco Packaging & Industrial',
  },
  zh: {
    agri_coffee: '农产品与越南精品咖啡',
    wood_furniture: '实木与出口家具',
    garment_textile: '服装与OEM纺织品',
    cnc_electronics: 'CNC精密加工与电子组件',
    ceramics_craft: '陶瓷与手工艺品',
    packaging_logistics: '环保包装与工业耗材',
  },
  ja: {
    agri_coffee: '農産物・スペシャルティコーヒー',
    wood_furniture: '木工・輸出用家具',
    garment_textile: 'アパレル・OEM繊維',
    cnc_electronics: 'CNC精密加工・電子部品',
    ceramics_craft: '陶磁器・伝統工芸',
    packaging_logistics: 'エコ包装・産業資材',
  },
  ko: {
    agri_coffee: '농산물 및 스페셜티 커피',
    wood_furniture: '원목 및 수출 가구',
    garment_textile: '의류 및 OEM 섬유',
    cnc_electronics: 'CNC 정밀가공 및 전자부품',
    ceramics_craft: '도자기 및 수공예품',
    packaging_logistics: '친환경 포장 및 산업자재',
  },
};

export interface Dictionary {
  navB2B: string;
  navRetail: string;
  navSuppliers: string;
  navRfq: string;
  navWorkspace: string;
  signIn: string;
  signOut: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaPrimary: string;
  heroCtaSecondary: string;
  searchPlaceholder: string;
  allCategories: string;
  verifiedOnly: string;
  oemOnly: string;
  escrowProtected: string;
  moqLabel: string;
  fobLabel: string;
  retailPriceLabel: string;
  leadTimeLabel: string;
  daysUnit: string;
  viewDetails: string;
  compareBtn: string;
  comparedBtn: string;
  addToCart: string;
  buyWholesaleEscrow: string;
  orderSample: string;
  sendInquiry: string;
  shopRetailLink: string;
  switchToWholesale: string;
  postRfq: string;
  submitQuote: string;
  escrowVaultTitle: string;
  escrowVaultDesc: string;
  landedCostTitle: string;
  retailHeroTitle: string;
  retailHeroSub: string;
  suppliersHeroTitle: string;
  suppliersHeroSub: string;
  rfqHeroTitle: string;
  rfqHeroSub: string;
  cartTitle: string;
  checkoutEscrow: string;
  roleBuyer: string;
  roleSupplier: string;
  roleAdmin: string;
  openStorefront: string;
}

export const TRANSLATIONS: Record<LangCode, Dictionary> = {
  vi: {
    navB2B: 'Chợ sỉ xuất khẩu',
    navRetail: 'Mua lẻ trực tiếp',
    navSuppliers: 'Nhà máy Việt Nam',
    navRfq: 'Yêu cầu báo giá',
    navWorkspace: 'Quản trị',
    signIn: 'Đăng nhập',
    signOut: 'Đăng xuất',
    heroTitle: 'Kết nối trực tiếp nhà sản xuất Việt Nam với người mua toàn cầu',
    heroSubtitle:
      'Sàn giao dịch xuất khẩu bán sỉ tích hợp kênh mua lẻ trực tiếp từ xưởng, thanh toán ký quỹ an toàn nhiều đợt và hệ thống kiểm định nhà máy tại Việt Nam.',
    heroCtaPrimary: 'Đăng yêu cầu báo giá',
    heroCtaSecondary: 'Mở gian hàng nhà máy',
    searchPlaceholder: 'Tìm sản phẩm xuất khẩu, mã hàng hóa, nhà máy Việt Nam, gia công theo yêu cầu...',
    allCategories: 'Tất cả ngành hàng',
    verifiedOnly: 'Nhà máy đã kiểm định',
    oemOnly: 'Nhận gia công theo mẫu',
    escrowProtected: 'Bảo vệ thanh toán ký quỹ 100%',
    moqLabel: 'Đặt tối thiểu',
    fobLabel: 'Giá xuất tại cảng',
    retailPriceLabel: 'Giá mua lẻ tại xưởng',
    leadTimeLabel: 'Thời gian giao',
    daysUnit: 'ngày',
    viewDetails: 'Xem báo giá & đặt sỉ',
    compareBtn: 'So sánh',
    comparedBtn: 'Đang so sánh',
    addToCart: 'Thêm vào giỏ lẻ',
    buyWholesaleEscrow: 'Đặt sỉ có ký quỹ an toàn',
    orderSample: 'Đặt hàng mẫu',
    sendInquiry: 'Nhắn trực tiếp nhà máy',
    shopRetailLink: 'Mua lẻ từ 1 sản phẩm trên kênh bán lẻ',
    switchToWholesale: 'Cần nhập sỉ nguyên container? Xem giá bán sỉ',
    postRfq: 'Tạo yêu cầu báo giá mới',
    submitQuote: 'Gửi báo giá cạnh tranh',
    escrowVaultTitle: 'Cơ chế thanh toán ký quỹ bảo vệ giao dịch xuất khẩu',
    escrowVaultDesc:
      'Tiền hàng được khóa an toàn tại Kho Ký Quỹ trung gian và chỉ giải ngân cho nhà sản xuất sau khi người mua kiểm định chất lượng và xác nhận nhận hàng.',
    landedCostTitle: 'Ước tính chi phí nhập khẩu, cước tàu & thanh toán',
    retailHeroTitle: 'VietExpress — Mua lẻ trực tiếp từ xưởng sản xuất Việt Nam',
    retailHeroSub:
      'Đặt từ 1 sản phẩm với giá gốc nhà máy, gom đơn mua chung để hưởng giá sỉ hoặc đồng bộ bán hàng không cần tồn kho.',
    suppliersHeroTitle: 'Danh bạ nhà máy xuất khẩu & bản đồ cụm công nghiệp Việt Nam',
    suppliersHeroSub:
      'Tra cứu năng lực xưởng, bản đồ khoảng cách tới cảng biển, chứng chỉ kiểm định quốc tế và đặt lịch tham quan nhà máy trực tuyến.',
    rfqHeroTitle: 'Sàn Yêu Cầu Báo Giá Xuất Khẩu Toàn Cầu',
    rfqHeroSub:
      'Người mua quốc tế đăng nhu cầu thu mua số lượng lớn — nhà máy Việt Nam gửi báo giá trực tiếp và chốt hợp đồng qua Kho Ký Quỹ.',
    cartTitle: 'Giỏ hàng lẻ trực tiếp',
    checkoutEscrow: 'Thanh toán qua Kho Ký Quỹ',
    roleBuyer: 'Tài khoản Người mua',
    roleSupplier: 'Quản trị Gian hàng Nhà máy',
    roleAdmin: 'Quản trị Hệ thống Tổng',
    openStorefront: 'Đăng ký mở Gian hàng Nhà máy',
  },
  en: {
    navB2B: 'B2B Wholesale',
    navRetail: 'VietExpress',
    navSuppliers: 'VN Factories',
    navRfq: 'RFQ Market',
    navWorkspace: 'Console',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    heroTitle: 'Direct B2B sourcing from verified Vietnamese manufacturers',
    heroSubtitle:
      'Global wholesale export hub with a linked VietExpress retail channel, milestone Escrow Trade Assurance, and audited Vietnamese factory storefronts.',
    heroCtaPrimary: 'Post Global RFQ',
    heroCtaSecondary: 'Open Factory Storefront',
    searchPlaceholder: 'Search export products, HS codes, Vietnam factories, OEM/ODM...',
    allCategories: 'All Categories',
    verifiedOnly: 'Verified Factories',
    oemOnly: 'OEM / ODM Ready',
    escrowProtected: '100% Escrow Protected',
    moqLabel: 'Min. Order',
    fobLabel: 'FOB Price',
    retailPriceLabel: 'VietExpress Retail',
    leadTimeLabel: 'Lead Time',
    daysUnit: 'days',
    viewDetails: 'Pricing & Order',
    compareBtn: 'Compare',
    comparedBtn: 'Comparing',
    addToCart: 'Add to Bag',
    buyWholesaleEscrow: 'Start Escrow Order',
    orderSample: 'Order Sample',
    sendInquiry: 'Contact Factory',
    shopRetailLink: 'Buy 1pc Retail on VietExpress',
    switchToWholesale: 'Buying bulk containers? View B2B Pricing',
    postRfq: 'Post New RFQ',
    submitQuote: 'Submit Factory Quote',
    escrowVaultTitle: 'Milestone Escrow Trade Assurance',
    escrowVaultDesc:
      'Buyer funds are locked in the VietSource Escrow Vault and released to the Vietnamese supplier only after inspection and confirmed delivery.',
    landedCostTitle: 'Landed Cost & Freight Estimator',
    retailHeroTitle: 'VietExpress — Direct-from-Factory Vietnamese Retail',
    retailHeroSub:
      'Order single units direct from audited Vietnamese manufacturers with worldwide air express and Escrow buyer protection.',
    suppliersHeroTitle: 'Verified Vietnamese Manufacturers & Export Factories',
    suppliersHeroSub:
      'Inspect export capacity, ISO/FSC/BSCI/HACCP certifications, departure ports, and message dedicated company storefront admins.',
    rfqHeroTitle: 'Global RFQ Sourcing Board',
    rfqHeroSub:
      'International buyers post bulk sourcing targets — Vietnamese suppliers compete with structured FOB/CIF quotes.',
    cartTitle: 'VietExpress Retail Bag',
    checkoutEscrow: 'Checkout with Escrow Protection',
    roleBuyer: 'Buyer Account',
    roleSupplier: 'Supplier Storefront Admin',
    roleAdmin: 'Platform Admin CMS',
    openStorefront: 'Register Vietnam Factory',
  },
  zh: {
    navB2B: 'B2B批发',
    navRetail: 'VietExpress零售',
    navSuppliers: '越南工厂',
    navRfq: '全球采购RFQ',
    navWorkspace: '管理中心',
    signIn: '登录',
    signOut: '退出',
    heroTitle: '直连越南认证源头工厂与全球采购商',
    heroSubtitle:
      '集B2B大宗出口贸易、VietExpress跨境零售频道、分阶段资金托管(Escrow)与越南验厂体系于一体的国际采购平台。',
    heroCtaPrimary: '发布采购需求 (RFQ)',
    heroCtaSecondary: '开通工厂旗舰店',
    searchPlaceholder: '搜索越南出口产品、HS编码、工厂名称、OEM定制...',
    allCategories: '全部分类',
    verifiedOnly: '实地验厂认证',
    oemOnly: '支持OEM/ODM',
    escrowProtected: '100% 资金托管保障',
    moqLabel: '起订量',
    fobLabel: 'FOB单价',
    retailPriceLabel: '零售价',
    leadTimeLabel: '交货周期',
    daysUnit: '天',
    viewDetails: '查看阶梯价',
    compareBtn: '对比',
    comparedBtn: '已选对比',
    addToCart: '加入零售袋',
    buyWholesaleEscrow: '发起托管担保订单',
    orderSample: '订购样品',
    sendInquiry: '联系工厂',
    shopRetailLink: '在VietExpress单件直购',
    switchToWholesale: '需要大宗批发？切换至B2B阶梯价',
    postRfq: '发布新RFQ',
    submitQuote: '提交工厂报价',
    escrowVaultTitle: '安全资金托管担保机制 (Escrow)',
    escrowVaultDesc: '货款安全锁定在VietSource托管账户，买家验货确认收货后才自动放款给越南工厂。',
    landedCostTitle: '到岸成本与海空运费估算器',
    retailHeroTitle: 'VietExpress — 越南工厂直供跨境零售馆',
    retailHeroSub: '1件起购，享受越南源头工厂直发价与全程资金托管保护。',
    suppliersHeroTitle: '越南认证制造商与出口工厂名录',
    suppliersHeroSub: '核验工厂资质、ISO/FSC/BSCI/HACCP认证与出口港口，直接对接企业店铺管理员。',
    rfqHeroTitle: '全球买家采购需求板 (RFQ)',
    rfqHeroSub: '全球买家发布批量采购目标，越南工厂在线竞标报价并一键转担保交易。',
    cartTitle: 'VietExpress 零售购物袋',
    checkoutEscrow: '通过托管担保结账',
    roleBuyer: '买家账户',
    roleSupplier: '企业店铺管理',
    roleAdmin: '平台总控 CMS',
    openStorefront: '入驻成为越南供应商',
  },
  ja: {
    navB2B: 'B2B卸売',
    navRetail: 'VietExpress小売',
    navSuppliers: 'ベトナム工場',
    navRfq: 'RFQ見積',
    navWorkspace: '管理画面',
    signIn: 'ログイン',
    signOut: 'ログアウト',
    heroTitle: '認証済みベトナム製造工場と世界のバイヤーを直結',
    heroSubtitle:
      'B2B輸出卸売、VietExpress小売モール、マイルストーン型エスクロー決済、工場認証を統合したベトナム貿易プラットフォーム。',
    heroCtaPrimary: '一括見積り(RFQ)を投稿',
    heroCtaSecondary: '工場ストアを開設',
    searchPlaceholder: '製品名、HSコード、ベトナム工場、OEM対応で検索...',
    allCategories: '全カテゴリー',
    verifiedOnly: '認証済み工場のみ',
    oemOnly: 'OEM / ODM対応',
    escrowProtected: 'エスクロー決済100%保護',
    moqLabel: '最小ロット',
    fobLabel: 'FOB単価',
    retailPriceLabel: '小売価格',
    leadTimeLabel: '納期',
    daysUnit: '日',
    viewDetails: '詳細・見積注文',
    compareBtn: '比較',
    comparedBtn: '比較中',
    addToCart: 'カート追加',
    buyWholesaleEscrow: 'エスクロー注文を開始',
    orderSample: 'サンプル注文',
    sendInquiry: '工場へ問い合わせ',
    shopRetailLink: 'VietExpressで1個から購入',
    switchToWholesale: '大量仕入れですか？B2B卸売価格を見る',
    postRfq: '新規RFQを作成',
    submitQuote: '工場見積りを提出',
    escrowVaultTitle: 'エスクロー貿易保証 (Escrow)',
    escrowVaultDesc: '代金はVietSourceエスクロー口座で安全に保全され、検品・納品確認後に工場へ送金されます。',
    landedCostTitle: '輸入総コスト・輸送費シミュレーター',
    retailHeroTitle: 'VietExpress — ベトナム工場直送リテール',
    retailHeroSub: '1点から工場直販価格で購入可能。エスクロー保護付きで世界へ配送します。',
    suppliersHeroTitle: '認証済みベトナム製造メーカー・輸出工場一覧',
    suppliersHeroSub: 'ISO/FSC/BSCI/HACCP認証や輸出実績を確認し、各社ストア管理者と直接商談できます。',
    rfqHeroTitle: 'グローバルRFQ調達マーケット',
    rfqHeroSub: '世界のバイヤーの調達案件に対し、ベトナム工場が直接FOB/CIF見積りを提案します。',
    cartTitle: 'VietExpress カート',
    checkoutEscrow: 'エスクロー保護で決済',
    roleBuyer: 'バイヤーアカウント',
    roleSupplier: '企業ストア管理',
    roleAdmin: 'プラットフォームCMS',
    openStorefront: 'ベトナム工場を登録',
  },
  ko: {
    navB2B: 'B2B 도매',
    navRetail: 'VietExpress 소매',
    navSuppliers: '베트남 공장',
    navRfq: 'RFQ 견적',
    navWorkspace: '관리 콘솔',
    signIn: '로그인',
    signOut: '로그아웃',
    heroTitle: '검증된 베트남 제조 공장과 글로벌 바이어의 직접 연결',
    heroSubtitle:
      'B2B 수출 도매, VietExpress 소매 채널, 마일스톤 에스크로 안전결제 및 공장 실사 인증을 통합한 베트남 무역 플랫폼입니다.',
    heroCtaPrimary: '글로벌 RFQ 등록',
    heroCtaSecondary: '공장 스토어 개설',
    searchPlaceholder: '수출 제품, HS 코드, 베트남 공장, OEM/ODM 검색...',
    allCategories: '전체 카테고리',
    verifiedOnly: '인증 공장만 보기',
    oemOnly: 'OEM / ODM 가능',
    escrowProtected: '100% 에스크로 결제 보호',
    moqLabel: '최소주문량',
    fobLabel: 'FOB 가격',
    retailPriceLabel: '소매가',
    leadTimeLabel: '리드타임',
    daysUnit: '일',
    viewDetails: '단가 및 주문',
    compareBtn: '비교',
    comparedBtn: '비교 중',
    addToCart: '장바구니 담기',
    buyWholesaleEscrow: '에스크로 도매 주문',
    orderSample: '샘플 주문',
    sendInquiry: '공장에 문의하기',
    shopRetailLink: 'VietExpress에서 1개부터 소매 구매',
    switchToWholesale: '대량 수입이 필요하신가요? B2B 도매가 보기',
    postRfq: '새 RFQ 등록',
    submitQuote: '공장 견적 제출',
    escrowVaultTitle: '마일스톤 에스크로 무역 보호 (Escrow)',
    escrowVaultDesc: '결제 대금은 VietSource 에스크로에 안전하게 예치되며, 바이어 검수 및 수령 확인 후 공장에 정산됩니다.',
    landedCostTitle: '수입 원가 및 해상/항공 운임 계산기',
    retailHeroTitle: 'VietExpress — 베트남 공장 직송 소매관',
    retailHeroSub: '단 1개부터 공장 직거래 가격으로 구매하고 에스크로 보호를 받으세요.',
    suppliersHeroTitle: '인증된 베트남 제조업체 및 수출 공장 디렉토리',
    suppliersHeroSub: 'ISO/FSC/BSCI/HACCP 인증 및 수출 항구를 확인하고 기업 스토어 관리자와 직접 소통하세요.',
    rfqHeroTitle: '글로벌 RFQ 소싱 마켓',
    rfqHeroSub: '글로벌 바이어가 대량 구매 요청을 등록하면 베트남 공장이 FOB/CIF 견적을 제안합니다.',
    cartTitle: 'VietExpress 소매 장바구니',
    checkoutEscrow: '에스크로 안전결제 진행',
    roleBuyer: '바이어 계정',
    roleSupplier: '기업 스토어 관리',
    roleAdmin: '플랫폼 관리자 CMS',
    openStorefront: '베트남 공장 입점 신청',
  },
};

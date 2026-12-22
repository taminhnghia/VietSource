export type LangCode = 'vi' | 'en' | 'zh' | 'ja' | 'ko';
export type CurrencyCode = 'VND' | 'USD' | 'CNY' | 'JPY' | 'KRW' | 'EUR';
export type UserRole = 'buyer' | 'supplier_admin' | 'admin';

export type ProductCategory =
  | 'agri_coffee'
  | 'wood_furniture'
  | 'garment_textile'
  | 'cnc_electronics'
  | 'ceramics_craft'
  | 'packaging_logistics';

export type ProductChannel = 'b2b' | 'retail' | 'both';
export type Incoterm = 'FOB' | 'CIF' | 'DDP' | 'EXW';
export type OrderIncoterm = Incoterm | 'AIR_EXPRESS';

export type SupplierStatus = 'pending_verification' | 'verified' | 'suspended';
export type SupplierTier = 'standard' | 'verified_factory' | 'gold_exporter';
export type SupplierType =
  | 'direct_manufacturer'
  | 'oem_odm_factory'
  | 'cooperative'
  | 'brand_owner'
  | 'trading_company'
  | 'distributor'
  | 'exporter'
  | 'sourcing_agent';
export type DataProvenance = 'live_verified' | 'estimated' | 'demo_sample' | 'sandbox';
export type ProductStatus = 'active' | 'paused' | 'pending_review';
export type RfqStatus = 'open' | 'awarded' | 'closed';
export type QuoteStatus = 'submitted' | 'accepted' | 'rejected';

export type OrderStatus =
  | 'pending_deposit'
  | 'escrow_funded'
  | 'in_production'
  | 'shipped'
  | 'completed'
  | 'disputed'
  | 'refunded';

export type EscrowStatus =
  | 'awaiting_funds'
  | 'partial_30_held'
  | 'held_in_vault'
  | 'released_to_supplier'
  | 'dispute_hold'
  | 'refunded_to_buyer';

export type PaymentPlan = 'full_100' | 'split_30_70';
export type SettlementMethod = 'escrow_vault' | 'escrow_30_70' | 'lc_sight' | 'net_30' | 'net_60';
export type WatchlistTag = 'priority' | 'evaluating' | 'strategic_partner' | 'price_watch';

export type QcAgency =
  | 'SGS Việt Nam'
  | 'Intertek Việt Nam'
  | 'TÜV Rheinland'
  | 'Bureau Veritas'
  | 'Vinacontrol';

export type QcInspectionType = 'psi_aql_25' | 'loading_supervision' | 'during_production';

export type StaffDepartmentRole =
  | 'sales_export'
  | 'finance_escrow'
  | 'warehouse_ops'
  | 'store_manager';

export type TourFocusArea =
  | 'production_line'
  | 'qc_lab'
  | 'container_loading'
  | 'sample_showroom';

export type DropshipChannel = 'Shopify' | 'WooCommerce' | 'Amazon' | 'TikTok Shop';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  companyName: string;
  country: string;
  phone: string;
  role: UserRole;
  supplierId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StorefrontThemePreset =
  | 'royal_sapphire'
  | 'azure_maritime'
  | 'pearl_minimal'
  | 'navy_export'
  | 'terracotta_craft'
  | 'forest_eco'
  | 'graphite_cnc'
  | 'crimson_heritage';

export type StorefrontLayoutStyle =
  | 'industrial'
  | 'showcase'
  | 'minimal'
  | 'oem_factory'
  | 'export_catalog'
  | 'heritage_brand';

export type StorefrontMembershipPlan = 'starter' | 'verified_pro' | 'gold_global';
export type ShowcaseDisplayStyle = 'featured_grid' | 'editorial_split' | 'wholesale_table';

export interface SupplierStorefront {
  id: string;
  ownerUid: string;
  companyName: string;
  province: string;
  industrialZone: string;
  mainCategory: ProductCategory;
  supplierType?: SupplierType;
  exportPorts: string[];
  certifications: string[];
  oemOdm: boolean;
  retailEnabled: boolean;
  yearEstablished: number;
  employeeRange: string;
  annualExportUsd: string;
  responseRatePct: number;
  status: SupplierStatus;
  tier: SupplierTier;
  description: string;
  coverImage: string;
  themePreset?: StorefrontThemePreset;
  layoutStyle?: StorefrontLayoutStyle;
  tagline?: string;
  announcementBar?: string;
  heroCtaText?: string;
  membershipPlan?: StorefrontMembershipPlan;
  membershipDurationMonths?: number;
  membershipExpiresAt?: string;
  showcaseProductIds?: string[];
  showcaseStyle?: ShowcaseDisplayStyle;
  visibleSections?: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface SupplierStaff {
  id: string;
  supplierId: string;
  ownerUid: string;
  staffName: string;
  staffEmail: string;
  departmentRole: StaffDepartmentRole;
  status: 'active' | 'revoked';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProductListing {
  id: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  supplierProvince: string;
  title: string;
  category: ProductCategory;
  channel: ProductChannel;
  moq: number;
  unit: string;
  fobPriceMinUsd: number;
  fobPriceMaxUsd: number;
  retailPriceUsd: number;
  tier1Qty: number;
  tier1PriceUsd: number;
  tier2Qty: number;
  tier2PriceUsd: number;
  tier3Qty: number;
  tier3PriceUsd: number;
  stockQty: number;
  leadTimeDays: number;
  fobPort: string;
  hsCode: string;
  oemAvailable: boolean;
  sampleAvailable: boolean;
  samplePriceUsd: number;
  certifications: string[];
  specsSummary: string;
  imageUrl: string;
  status: ProductStatus;
  featured: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface RfqRequest {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerCountry: string;
  title: string;
  category: ProductCategory;
  targetQty: number;
  unit: string;
  targetPriceUsd: number;
  incoterm: Incoterm;
  destinationPort: string;
  details: string;
  status: RfqStatus;
  quoteCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface RfqQuote {
  id: string;
  rfqId: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  unitPriceUsd: number;
  moq: number;
  leadTimeDays: number;
  incoterm: Incoterm;
  notes: string;
  status: QuoteStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EscrowOrder {
  id: string;
  orderCode: string;
  orderType: 'b2b_wholesale' | 'retail_express' | 'sample';
  paymentPlan?: PaymentPlan;
  settlementMethod?: SettlementMethod;
  fxLockedCurrency?: CurrencyCode;
  fxLockedRate?: number;
  tradeDocs?: string[];
  depositPaidUsd?: number;
  balancePaidUsd?: number;
  sampleCreditDeductedUsd?: number;
  creditDueDate?: string;
  buyerUid: string;
  buyerName: string;
  buyerCountry: string;
  shippingAddress: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  productId: string;
  productTitle: string;
  quantity: number;
  unitPriceUsd: number;
  freightUsd: number;
  escrowFeeUsd: number;
  totalUsd: number;
  incoterm: OrderIncoterm;
  status: OrderStatus;
  escrowStatus: EscrowStatus;
  trackingNumber: string;
  disputeReason: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QcInspection {
  id: string;
  orderId: string;
  orderCode: string;
  buyerUid: string;
  buyerName: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  agency: QcAgency;
  inspectionType: QcInspectionType;
  scheduledDate: string;
  feeUsd: number;
  status: 'booked' | 'passed' | 'action_required';
  reportRef: string;
  defectSummary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TradeInquiry {
  id: string;
  buyerUid: string;
  buyerName: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  productId: string;
  productTitle: string;
  subject: string;
  message: string;
  supplierReply: string;
  status: 'open' | 'replied' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InquiryMessage {
  id: string;
  inquiryId: string;
  senderUid: string;
  senderName: string;
  senderRole: 'buyer' | 'supplier' | 'admin';
  body: string;
  offerUnitPriceUsd: number;
  offerQty: number;
  createdAt?: unknown;
}

export interface FactoryTour {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerCountry: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  preferredDate: string;
  preferredSlot: string;
  focusArea: TourFocusArea;
  notes: string;
  meetingCode: string;
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupBuyPool {
  id: string;
  creatorUid: string;
  productId: string;
  productTitle: string;
  supplierId: string;
  supplierName: string;
  imageUrl: string;
  targetMoq: number;
  pledgedQty: number;
  participantCount: number;
  unit: string;
  retailPriceUsd: number;
  groupPriceUsd: number;
  status: 'open' | 'moq_reached' | 'closed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface DropshipListing {
  id: string;
  resellerUid: string;
  productId: string;
  productTitle: string;
  supplierName: string;
  imageUrl: string;
  factoryCostUsd: number;
  markupPct: number;
  resellPriceUsd: number;
  storeChannel: DropshipChannel;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RetailCartItem {
  product: ProductListing;
  quantity: number;
}

export interface SampleBasketItem {
  product: ProductListing;
  courier: 'DHL Express' | 'FedEx IE' | 'UPS Worldwide';
  airFreightUsd: number;
}

export interface TradeCreditLine {
  id: string;
  buyerUid: string;
  buyerName: string;
  companyName: string;
  country: string;
  taxId: string;
  annualImportUsd: string;
  requestedLimitUsd: number;
  approvedLimitUsd: number;
  usedLimitUsd: number;
  termDays: 30 | 60;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  reviewNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupplierWatchlistItem {
  id: string;
  buyerUid: string;
  supplierId: string;
  supplierName: string;
  supplierProvince: string;
  mainCategory: ProductCategory;
  tag: WatchlistTag;
  privateNotes: string;
  priceAlertEnabled: boolean;
  targetFobUsd: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RfqSupplierMatch {
  id: string;
  rfqId: string;
  rfqTitle: string;
  rfqCategory: ProductCategory;
  buyerUid: string;
  buyerName: string;
  buyerCountry: string;
  targetQty: number;
  unit: string;
  targetPriceUsd: number;
  incoterm: Incoterm;
  destinationPort: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  matchScore: number;
  matchReasons: string[];
  status: 'pushed' | 'viewed' | 'quoted' | 'dismissed';
  isRead: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReverseAuction {
  id: string;
  buyerUid: string;
  buyerName: string;
  buyerCountry: string;
  title: string;
  category: ProductCategory;
  targetQty: number;
  unit: string;
  incoterm: Incoterm;
  destinationPort: string;
  startCeilingUsd: number;
  currentBestUsd: number;
  leadingSupplierId: string;
  leadingSupplierOwnerUid: string;
  leadingSupplierName: string;
  bidCount: number;
  endsAtMs: number;
  status: 'live' | 'awarded' | 'closed';
  specsSummary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface ReverseAuctionBid {
  id: string;
  auctionId: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  bidPriceUsd: number;
  leadTimeDays: number;
  notes: string;
  createdAt?: unknown;
}

export type BondedHubName =
  | 'Rotterdam (EU)'
  | 'Los Angeles (US)'
  | 'Osaka (JP)'
  | 'Busan (KR)';

export interface LclConsolidationPool {
  id: string;
  creatorUid: string;
  originPort: string;
  destinationPort: string;
  destinationRegion: string;
  containerType: '20GP' | '40HC';
  capacityCbm: number;
  bookedCbm: number;
  participantCount: number;
  soloRatePerCbmUsd: number;
  sharedRatePerCbmUsd: number;
  departureDate: string;
  transitDays: number;
  vesselName: string;
  status: 'open' | 'filling_fast' | 'sealed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface LclSlotBooking {
  id: string;
  poolId: string;
  buyerUid: string;
  buyerName: string;
  cargoSummary: string;
  hsCode: string;
  cbm: number;
  estimatedFreightUsd: number;
  createdAt?: unknown;
}

export interface DigitalProductPassport {
  id: string;
  batchCode: string;
  issuerUid: string;
  supplierId: string;
  supplierName: string;
  productId: string;
  productTitle: string;
  originProvince: string;
  originGeo: string;
  harvestOrProdDate: string;
  carbonKgPerUnit: number;
  cbamCompliant: boolean;
  eudrVerified: boolean;
  qcReportRef: string;
  certifications: string[];
  traceSteps: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface BondedWarehouseStock {
  id: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  productId: string;
  productTitle: string;
  category: ProductCategory;
  imageUrl: string;
  warehouseHub: BondedHubName;
  deliveryHours: 24 | 48;
  unitPriceUsd: number;
  minOrderQty: number;
  availableUnits: number;
  unit: string;
  hsCode: string;
  customsCleared: boolean;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export type FactoringStatus = 'pending' | 'approved' | 'disbursed' | 'settled' | 'rejected';

export interface InvoiceFactoringRequest {
  id: string;
  orderId: string;
  orderCode: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  buyerName: string;
  invoiceTotalUsd: number;
  advancePct: number;
  advanceAmountUsd: number;
  termDays: 30 | 60;
  feePct: number;
  feeUsd: number;
  netDisbursementUsd: number;
  blTrackingRef: string;
  qcPassed: boolean;
  status: FactoringStatus;
  reviewNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface BlanketContract {
  id: string;
  contractCode: string;
  buyerUid: string;
  buyerName: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  productTitle: string;
  category: ProductCategory;
  lockedUnitPriceUsd: number;
  spotPriceUsd: number;
  qtyPerShipment: number;
  unit: string;
  totalShipments: 6 | 12;
  releasedShipments: number;
  incoterm: Incoterm;
  destinationPort: string;
  nextShipmentDate: string;
  status: 'active' | 'paused' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface FactoryComplianceCert {
  id: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  standardName: string;
  certNumber: string;
  issuer: string;
  scope: string;
  issueDate: string;
  expiryDate: string;
  verifiedByAdmin: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export type ActivePage =
  | 'b2b'
  | 'retail'
  | 'suppliers'
  | 'rfq'
  | 'workspace'
  | 'wiki';

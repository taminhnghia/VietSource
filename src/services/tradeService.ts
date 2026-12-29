import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { clampString, handleFirestoreError, OperationType, sanitizeId } from '../lib/firestoreError';
import { ACTIVE_APP_ENV, getActiveSessionUid, isUsingSupabase } from '../lib/supabase';
import {
  sbDeleteDoc,
  sbQueryDocs,
  sbRpc,
  sbSubscribeQuery,
  sbUpdateDoc,
  sbUpsertDoc,
  type DbQueryOptions,
} from '../lib/supabaseDb';
import { DEMO_PRODUCTS, DEMO_RFQS, DEMO_SUPPLIERS, PRODUCT_IMAGES } from '../data/seedCatalog';
import {
  BlanketContract,
  BondedHubName,
  BondedWarehouseStock,
  CurrencyCode,
  DigitalProductPassport,
  DropshipChannel,
  DropshipListing,
  EscrowOrder,
  FactoryComplianceCert,
  FactoryTour,
  GroupBuyPool,
  Incoterm,
  InquiryMessage,
  InvoiceFactoringRequest,
  LclConsolidationPool,
  LclSlotBooking,
  OrderIncoterm,
  PaymentPlan,
  ProductCategory,
  ProductChannel,
  ProductListing,
  ProductStatus,
  QcAgency,
  QcInspection,
  QcInspectionType,
  ReverseAuction,
  ReverseAuctionBid,
  RfqQuote,
  RfqRequest,
  RfqSupplierMatch,
  SettlementMethod,
  StaffDepartmentRole,
  SupplierStaff,
  SupplierStatus,
  SupplierStorefront,
  SupplierTier,
  SupplierWatchlistItem,
  TourFocusArea,
  TradeCreditLine,
  TradeInquiry,
  UserProfile,
  UserRole,
  WatchlistTag,
} from '../types';

function getActiveUid(): string | undefined {
  return isUsingSupabase() ? getActiveSessionUid() ?? undefined : auth.currentUser?.uid;
}

async function vsSet(pathSegments: string[], payload: Record<string, unknown>): Promise<void> {
  if (isUsingSupabase()) {
    await sbUpsertDoc(pathSegments, payload);
    return;
  }
  const ref = doc(db, pathSegments[0], ...pathSegments.slice(1));
  await setDoc(ref, {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

async function vsUpdate(pathSegments: string[], patch: Record<string, unknown>): Promise<void> {
  if (isUsingSupabase()) {
    await sbUpdateDoc(pathSegments, patch);
    return;
  }
  const ref = doc(db, pathSegments[0], ...pathSegments.slice(1));
  await updateDoc(ref, {
    ...patch,
    updatedAt: serverTimestamp(),
  });
}

async function vsDelete(pathSegments: string[]): Promise<void> {
  if (isUsingSupabase()) {
    await sbDeleteDoc(pathSegments);
    return;
  }
  const ref = doc(db, pathSegments[0], ...pathSegments.slice(1));
  await deleteDoc(ref);
}

async function vsQuery<T>(
  pathSegments: string[],
  options: DbQueryOptions,
  fbQuery: ReturnType<typeof query>,
): Promise<T[]> {
  if (isUsingSupabase()) {
    return await sbQueryDocs<T>(pathSegments, options);
  }
  const snap = await getDocs(fbQuery);
  return snap.docs.map((d) => d.data() as T);
}

export const DEMO_GROUP_BUYS: GroupBuyPool[] = [
  {
    id: 'gb_vn_coffee_eu',
    creatorUid: 'demo_pool_creator',
    productId: 'prod_trungnguyen_specialty_coffee',
    productTitle: 'Cà phê Nhân Xanh & Rang Xay Trung Nguyên Legend Buôn Ma Thuột (Túi 1kg Xuất khẩu)',
    supplierId: 'sup_trungnguyen_legend',
    supplierName: 'Tập đoàn Trung Nguyên Legend',
    imageUrl: PRODUCT_IMAGES.coffee,
    targetMoq: 100,
    pledgedQty: 74,
    participantCount: 9,
    unit: 'kg',
    retailPriceUsd: 18.5,
    groupPriceUsd: 10.8,
    status: 'open',
    isDemo: true,
  },
  {
    id: 'gb_battrang_ceramic_set',
    creatorUid: 'demo_pool_creator',
    productId: 'prod_quangvinh_stoneware',
    productTitle: 'Bộ đồ ăn Gốm Sứ Men Hỏa Biến Bát Tràng Quang Vinh (12 Món Xuất khẩu)',
    supplierId: 'sup_quangvinh_battrang',
    supplierName: 'Công ty TNHH Gốm Sứ Quang Vinh Bát Tràng',
    imageUrl: PRODUCT_IMAGES.ceramic,
    targetMoq: 60,
    pledgedQty: 46,
    participantCount: 11,
    unit: 'set',
    retailPriceUsd: 54,
    groupPriceUsd: 24.5,
    status: 'open',
    isDemo: true,
  },
  {
    id: 'gb_bamboo_linen_shirt',
    creatorUid: 'demo_pool_creator',
    productId: 'prod_tcm_bamboo_shirt',
    productTitle: 'Áo sơ mi Sợi Tre & Cotton Hữu Cơ Thành Công (TCM) Xuất khẩu Mỹ/EU',
    supplierId: 'sup_thanhcong_tcm',
    supplierName: 'CTCP Dệt May – Đầu Tư – Thương Mại Thành Công (TCM)',
    imageUrl: PRODUCT_IMAGES.garment,
    targetMoq: 150,
    pledgedQty: 118,
    participantCount: 14,
    unit: 'pcs',
    retailPriceUsd: 38,
    groupPriceUsd: 12.5,
    status: 'open',
    isDemo: true,
  },
];

export async function fetchPublicCatalog(): Promise<{
  suppliers: SupplierStorefront[];
  products: ProductListing[];
  rfqs: RfqRequest[];
  groupBuys: GroupBuyPool[];
  hasLiveSuppliers: boolean;
}> {
  let liveSuppliers: SupplierStorefront[] = [];
  let liveProducts: ProductListing[] = [];
  let liveRfqs: RfqRequest[] = [];
  let liveGroupBuys: GroupBuyPool[] = [];

  try {
    liveSuppliers = await vsQuery<SupplierStorefront>(
      ['suppliers'],
      { filters: [{ field: 'status', op: '==', value: 'verified' }], limit: 100 },
      query(collection(db, 'suppliers'), where('status', '==', 'verified'), limit(100)),
    );
  } catch (err) {
    console.warn('Public suppliers fetch skipped/fallback:', err);
  }

  try {
    liveProducts = await vsQuery<ProductListing>(
      ['products'],
      { filters: [{ field: 'status', op: '==', value: 'active' }], limit: 200 },
      query(collection(db, 'products'), where('status', '==', 'active'), limit(200)),
    );
  } catch (err) {
    console.warn('Public products fetch skipped/fallback:', err);
  }

  try {
    liveRfqs = await vsQuery<RfqRequest>(
      ['rfqs'],
      { filters: [{ field: 'status', op: '==', value: 'open' }], limit: 30 },
      query(collection(db, 'rfqs'), where('status', '==', 'open'), limit(30)),
    );
  } catch (err) {
    console.warn('Public RFQs fetch skipped/fallback:', err);
  }

  try {
    liveGroupBuys = await vsQuery<GroupBuyPool>(
      ['group_buys'],
      { filters: [{ field: 'status', op: 'in', value: ['open', 'moq_reached'] }], limit: 30 },
      query(collection(db, 'group_buys'), where('status', 'in', ['open', 'moq_reached']), limit(30)),
    );
  } catch (err) {
    console.warn('Public group buys fetch skipped/fallback:', err);
  }

  const liveSupIds = new Set(liveSuppliers.map((s) => s.id));
  const mergedSuppliers = [
    ...liveSuppliers,
    ...DEMO_SUPPLIERS.filter((s) => !liveSupIds.has(s.id)),
  ];

  const liveProdIds = new Set(liveProducts.map((p) => p.id));
  const mergedProducts = [
    ...liveProducts,
    ...DEMO_PRODUCTS.filter((p) => !liveProdIds.has(p.id)),
  ];

  const liveRfqIds = new Set(liveRfqs.map((r) => r.id));
  const mergedRfqs = [...liveRfqs, ...DEMO_RFQS.filter((r) => !liveRfqIds.has(r.id))];

  const liveGbIds = new Set(liveGroupBuys.map((g) => g.id));
  const mergedGroupBuys = [
    ...liveGroupBuys,
    ...DEMO_GROUP_BUYS.filter((g) => !liveGbIds.has(g.id)),
  ];

  return {
    suppliers: mergedSuppliers,
    products: mergedProducts,
    rfqs: mergedRfqs,
    groupBuys: mergedGroupBuys,
    hasLiveSuppliers: liveSuppliers.length > 0,
  };
}

export async function seedCatalogAsAdmin(): Promise<void> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');

  try {
    if (isUsingSupabase()) {
      for (const sup of DEMO_SUPPLIERS) {
        const { isDemo: _d, ...clean } = sup;
        await sbUpsertDoc(['suppliers', sup.id], { ...clean, ownerUid: uid });
      }
      for (const prod of DEMO_PRODUCTS) {
        const { isDemo: _d, ...clean } = prod;
        await sbUpsertDoc(['products', prod.id], { ...clean, supplierOwnerUid: uid });
      }
      for (const rfq of DEMO_RFQS) {
        const { isDemo: _d, ...clean } = rfq;
        await sbUpsertDoc(['rfqs', rfq.id], { ...clean, buyerUid: uid, quoteCount: 0 });
      }
      for (const gb of DEMO_GROUP_BUYS) {
        const { isDemo: _d, ...clean } = gb;
        await sbUpsertDoc(['group_buys', gb.id], { ...clean, creatorUid: uid, participantCount: 1 });
      }
      return;
    }
    const ops: Array<() => { ref: ReturnType<typeof doc>; payload: Record<string, unknown> }> = [];

    for (const sup of DEMO_SUPPLIERS) {
      const { isDemo: _d, ...clean } = sup;
      ops.push(() => ({
        ref: doc(db, 'suppliers', sup.id),
        payload: {
          ...clean,
          ownerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      }));
    }

    for (const prod of DEMO_PRODUCTS) {
      const { isDemo: _d, ...clean } = prod;
      ops.push(() => ({
        ref: doc(db, 'products', prod.id),
        payload: {
          ...clean,
          supplierOwnerUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      }));
    }

    for (const rfq of DEMO_RFQS) {
      const { isDemo: _d, ...clean } = rfq;
      ops.push(() => ({
        ref: doc(db, 'rfqs', rfq.id),
        payload: {
          ...clean,
          buyerUid: uid,
          quoteCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      }));
    }

    for (const gb of DEMO_GROUP_BUYS) {
      const { isDemo: _d, ...clean } = gb;
      ops.push(() => ({
        ref: doc(db, 'group_buys', gb.id),
        payload: {
          ...clean,
          creatorUid: uid,
          participantCount: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      }));
    }

    // Commit in safe chunks of 45 writes per Firestore batch
    const CHUNK_SIZE = 45;
    for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
      const chunk = ops.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const buildOp of chunk) {
        const { ref, payload } = buildOp();
        batch.set(ref, payload);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'suppliers/products/rfqs/group_buys');
  }
}

export async function registerSupplierStorefront(input: {
  companyName: string;
  province: string;
  industrialZone: string;
  mainCategory: ProductCategory;
  exportPorts: string[];
  certifications: string[];
  oemOdm: boolean;
  retailEnabled: boolean;
  yearEstablished: number;
  employeeRange: string;
  annualExportUsd: string;
  description: string;
  isAdminUser: boolean;
  themePreset?: NonNullable<SupplierStorefront['themePreset']>;
  layoutStyle?: NonNullable<SupplierStorefront['layoutStyle']>;
  tagline?: string;
  announcementBar?: string;
  heroCtaText?: string;
  membershipPlan?: NonNullable<SupplierStorefront['membershipPlan']>;
  membershipDurationMonths?: number;
  membershipExpiresAt?: string;
  coverImage?: string;
}): Promise<SupplierStorefront> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('sup');
  const path = `suppliers/${id}`;

  const coverMap: Record<ProductCategory, string> = {
    agri_coffee: PRODUCT_IMAGES.coffee,
    wood_furniture: PRODUCT_IMAGES.furniture,
    garment_textile: PRODUCT_IMAGES.garment,
    cnc_electronics: PRODUCT_IMAGES.cnc,
    ceramics_craft: PRODUCT_IMAGES.ceramic,
    packaging_logistics: PRODUCT_IMAGES.packaging,
  };

  const durationMonths = Math.min(60, Math.max(1, Math.round(input.membershipDurationMonths || 12)));
  const expDate = new Date();
  expDate.setMonth(expDate.getMonth() + durationMonths);
  const expiresIso = input.membershipExpiresAt || expDate.toISOString().slice(0, 10);

  const record: SupplierStorefront = {
    id,
    ownerUid: uid,
    companyName: clampString(input.companyName, 160),
    province: clampString(input.province, 80),
    industrialZone: clampString(input.industrialZone, 140),
    mainCategory: input.mainCategory,
    exportPorts: input.exportPorts.slice(0, 5).map((s) => clampString(s, 80)),
    certifications: input.certifications.slice(0, 8).map((s) => clampString(s, 80)),
    oemOdm: input.oemOdm,
    retailEnabled: input.retailEnabled,
    yearEstablished: Math.min(2030, Math.max(1950, Number(input.yearEstablished) || 2018)),
    employeeRange: clampString(input.employeeRange || '50–150 nhân sự', 60),
    annualExportUsd: clampString(input.annualExportUsd || '$2M – $5M', 60),
    responseRatePct: 96,
    status: input.isAdminUser ? 'verified' : 'pending_verification',
    tier: input.isAdminUser ? 'verified_factory' : 'standard',
    description: clampString(input.description, 1200),
    coverImage: clampString(input.coverImage || coverMap[input.mainCategory], 300),
    themePreset: input.themePreset || 'royal_sapphire',
    layoutStyle: input.layoutStyle || 'showcase',
    tagline: clampString(input.tagline || '', 160),
    announcementBar: clampString(input.announcementBar || '', 180),
    heroCtaText: clampString(input.heroCtaText || '', 60),
    membershipPlan: input.membershipPlan || 'verified_pro',
    membershipDurationMonths: durationMonths,
    membershipExpiresAt: clampString(expiresIso, 30),
    showcaseProductIds: [],
    showcaseStyle: 'featured_grid',
    visibleSections: [
      'hero_banner',
      'product_showcase',
      'trust_scorecard',
      'logistics_map',
      'compliance_dossier',
      'full_catalog',
      'direct_inquiry',
    ],
  };

  try {
    await vsSet(['suppliers', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupplierByOwner(
  supplierId: string,
  patch: Partial<SupplierStorefront>,
): Promise<void> {
  const path = `suppliers/${supplierId}`;
  try {
    await vsUpdate(['suppliers', supplierId], {
      companyName: clampString(patch.companyName || '', 160),
      province: clampString(patch.province || '', 80),
      industrialZone: clampString(patch.industrialZone || '', 140),
      retailEnabled: Boolean(patch.retailEnabled),
      oemOdm: Boolean(patch.oemOdm),
      description: clampString(patch.description || '', 1200),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateSupplierDecoration(
  supplierId: string,
  decoration: {
    themePreset?: NonNullable<SupplierStorefront['themePreset']>;
    layoutStyle?: NonNullable<SupplierStorefront['layoutStyle']>;
    tagline?: string;
    coverImage?: string;
    announcementBar?: string;
    heroCtaText?: string;
    membershipPlan?: NonNullable<SupplierStorefront['membershipPlan']>;
    membershipDurationMonths?: number;
    membershipExpiresAt?: string;
    showcaseProductIds?: string[];
    showcaseStyle?: NonNullable<SupplierStorefront['showcaseStyle']>;
    visibleSections?: string[];
  },
): Promise<void> {
  const path = `suppliers/${supplierId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (decoration.themePreset !== undefined) payload.themePreset = decoration.themePreset;
  if (decoration.layoutStyle !== undefined) payload.layoutStyle = decoration.layoutStyle;
  if (decoration.tagline !== undefined) payload.tagline = clampString(decoration.tagline, 160);
  if (decoration.coverImage !== undefined) payload.coverImage = clampString(decoration.coverImage, 300);
  if (decoration.announcementBar !== undefined) payload.announcementBar = clampString(decoration.announcementBar, 180);
  if (decoration.heroCtaText !== undefined) payload.heroCtaText = clampString(decoration.heroCtaText, 60);
  if (decoration.membershipPlan !== undefined) payload.membershipPlan = decoration.membershipPlan;
  if (decoration.membershipDurationMonths !== undefined) {
    payload.membershipDurationMonths = Math.min(60, Math.max(1, Math.round(decoration.membershipDurationMonths)));
  }
  if (decoration.membershipExpiresAt !== undefined) {
    payload.membershipExpiresAt = clampString(decoration.membershipExpiresAt, 30);
  }
  if (decoration.showcaseProductIds !== undefined) {
    payload.showcaseProductIds = decoration.showcaseProductIds.slice(0, 6).map((s) => clampString(s, 80));
  }
  if (decoration.showcaseStyle !== undefined) payload.showcaseStyle = decoration.showcaseStyle;
  if (decoration.visibleSections !== undefined) {
    payload.visibleSections = decoration.visibleSections.slice(0, 8).map((s) => clampString(s, 80));
  }

  try {
    await vsUpdate(['suppliers', supplierId], payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bulkCreateProductListings(
  supplier: SupplierStorefront,
  rows: {
    title: string;
    category: ProductCategory;
    channel: ProductChannel;
    moq: number;
    unit: string;
    tier1PriceUsd: number;
    retailPriceUsd: number;
    stockQty: number;
    leadTimeDays: number;
    fobPort: string;
    hsCode: string;
    specsSummary: string;
  }[],
): Promise<number> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để đăng hàng loạt.');
  if (rows.length === 0) return 0;

  const imageMap: Record<ProductCategory, string> = {
    agri_coffee: PRODUCT_IMAGES.coffee,
    wood_furniture: PRODUCT_IMAGES.furniture,
    garment_textile: PRODUCT_IMAGES.garment,
    cnc_electronics: PRODUCT_IMAGES.cnc,
    ceramics_craft: PRODUCT_IMAGES.ceramic,
    packaging_logistics: PRODUCT_IMAGES.coffee,
  };

  const limited = rows.slice(0, 25);
  try {
    if (isUsingSupabase()) {
      for (const row of limited) {
        const id = sanitizeId('prod');
        const moq = Math.max(1, Math.round(Number(row.moq) || 50));
        const p1 = Math.max(0.1, Number(row.tier1PriceUsd) || 10);
        const p2 = Number((p1 * 0.92).toFixed(2));
        const p3 = Number((p1 * 0.85).toFixed(2));
        const retail = Math.max(p1, Number(row.retailPriceUsd) || Number((p1 * 1.65).toFixed(2)));
        const record: ProductListing = {
          id,
          supplierId: supplier.id,
          supplierOwnerUid: supplier.ownerUid,
          supplierName: clampString(supplier.companyName, 160),
          supplierProvince: clampString(supplier.province, 80),
          title: clampString(row.title, 180),
          category: row.category,
          channel: row.channel,
          moq,
          unit: clampString(row.unit || 'sp', 30),
          fobPriceMinUsd: p3,
          fobPriceMaxUsd: Number(p1.toFixed(2)),
          retailPriceUsd: Number(retail.toFixed(2)),
          tier1Qty: moq,
          tier1PriceUsd: Number(p1.toFixed(2)),
          tier2Qty: moq * 5,
          tier2PriceUsd: p2,
          tier3Qty: moq * 15,
          tier3PriceUsd: p3,
          stockQty: Math.max(10, Math.round(Number(row.stockQty) || 2000)),
          leadTimeDays: Math.max(1, Math.min(365, Math.round(Number(row.leadTimeDays) || 14))),
          fobPort: clampString(row.fobPort || supplier.exportPorts[0] || 'Cảng Cát Lái (TP.HCM)', 80),
          hsCode: clampString(row.hsCode || '8479.89.00', 30),
          oemAvailable: supplier.oemOdm,
          sampleAvailable: true,
          samplePriceUsd: Number(Math.max(12, retail).toFixed(2)),
          certifications: supplier.certifications.slice(0, 8),
          specsSummary: clampString(row.specsSummary || row.title, 800),
          imageUrl: imageMap[row.category] || PRODUCT_IMAGES.coffee,
          status: 'active',
          featured: false,
        };
        await sbUpsertDoc(['products', id], { ...record });
      }
      return limited.length;
    }
    const batch = writeBatch(db);
    for (const row of limited) {
      const id = sanitizeId('prod');
      const moq = Math.max(1, Math.round(Number(row.moq) || 50));
      const p1 = Math.max(0.1, Number(row.tier1PriceUsd) || 10);
      const p2 = Number((p1 * 0.92).toFixed(2));
      const p3 = Number((p1 * 0.85).toFixed(2));
      const retail = Math.max(p1, Number(row.retailPriceUsd) || Number((p1 * 1.65).toFixed(2)));
      const record: ProductListing = {
        id,
        supplierId: supplier.id,
        supplierOwnerUid: supplier.ownerUid,
        supplierName: clampString(supplier.companyName, 160),
        supplierProvince: clampString(supplier.province, 80),
        title: clampString(row.title, 180),
        category: row.category,
        channel: row.channel,
        moq,
        unit: clampString(row.unit || 'sp', 30),
        fobPriceMinUsd: p3,
        fobPriceMaxUsd: Number(p1.toFixed(2)),
        retailPriceUsd: Number(retail.toFixed(2)),
        tier1Qty: moq,
        tier1PriceUsd: Number(p1.toFixed(2)),
        tier2Qty: moq * 5,
        tier2PriceUsd: p2,
        tier3Qty: moq * 15,
        tier3PriceUsd: p3,
        stockQty: Math.max(10, Math.round(Number(row.stockQty) || 2000)),
        leadTimeDays: Math.max(1, Math.min(365, Math.round(Number(row.leadTimeDays) || 14))),
        fobPort: clampString(row.fobPort || supplier.exportPorts[0] || 'Cảng Cát Lái (TP.HCM)', 80),
        hsCode: clampString(row.hsCode || '8479.89.00', 30),
        oemAvailable: supplier.oemOdm,
        sampleAvailable: true,
        samplePriceUsd: Number(Math.max(12, retail).toFixed(2)),
        certifications: supplier.certifications.slice(0, 8),
        specsSummary: clampString(row.specsSummary || row.title, 800),
        imageUrl: imageMap[row.category] || PRODUCT_IMAGES.coffee,
        status: 'active',
        featured: false,
      };
      batch.set(doc(db, 'products', id), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return limited.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products/bulk');
  }
}

export async function moderateSupplierAsAdmin(
  supplierId: string,
  status: SupplierStatus,
  tier: SupplierTier,
): Promise<void> {
  const path = `suppliers/${supplierId}`;
  try {
    await vsUpdate(['suppliers', supplierId], { status, tier });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Company Sub-Account Staff RBAC
// =========================================================================
export async function fetchSupplierStaff(supplierId: string, ownerUid: string): Promise<SupplierStaff[]> {
  const path = `suppliers/${supplierId}/staff`;
  try {
    return await vsQuery<SupplierStaff>(
      ['suppliers', supplierId, 'staff'],
      { filters: [{ field: 'ownerUid', op: '==', value: ownerUid }], limit: 30 },
      query(collection(db, 'suppliers', supplierId, 'staff'), where('ownerUid', '==', ownerUid), limit(30)),
    );
  } catch (error) {
    console.warn('Could not fetch supplier staff:', error);
    return [];
  }
}

export async function addSupplierStaff(input: {
  supplierId: string;
  staffName: string;
  staffEmail: string;
  departmentRole: StaffDepartmentRole;
}): Promise<SupplierStaff> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('stf');
  const path = `suppliers/${input.supplierId}/staff/${id}`;
  const record: SupplierStaff = {
    id,
    supplierId: input.supplierId,
    ownerUid: uid,
    staffName: clampString(input.staffName, 120),
    staffEmail: clampString(input.staffEmail, 180),
    departmentRole: input.departmentRole,
    status: 'active',
  };
  try {
    await vsSet(['suppliers', input.supplierId, 'staff', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupplierStaff(
  supplierId: string,
  staffId: string,
  departmentRole: StaffDepartmentRole,
  status: 'active' | 'revoked',
): Promise<void> {
  const path = `suppliers/${supplierId}/staff/${staffId}`;
  try {
    await vsUpdate(['suppliers', supplierId, 'staff', staffId], { departmentRole, status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeSupplierStaff(supplierId: string, staffId: string): Promise<void> {
  const path = `suppliers/${supplierId}/staff/${staffId}`;
  try {
    await vsDelete(['suppliers', supplierId, 'staff', staffId]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// Products
// =========================================================================
export async function createProductListing(input: {
  supplier: SupplierStorefront;
  title: string;
  category: ProductCategory;
  channel: ProductChannel;
  moq: number;
  unit: string;
  tier1PriceUsd: number;
  tier2Qty: number;
  tier2PriceUsd: number;
  tier3Qty: number;
  tier3PriceUsd: number;
  retailPriceUsd: number;
  stockQty: number;
  leadTimeDays: number;
  fobPort: string;
  hsCode: string;
  oemAvailable: boolean;
  sampleAvailable: boolean;
  samplePriceUsd: number;
  certifications: string[];
  specsSummary: string;
}): Promise<ProductListing> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('prod');
  const path = `products/${id}`;

  const imageMap: Record<ProductCategory, string> = {
    agri_coffee: PRODUCT_IMAGES.coffee,
    wood_furniture: PRODUCT_IMAGES.furniture,
    garment_textile: PRODUCT_IMAGES.garment,
    cnc_electronics: PRODUCT_IMAGES.cnc,
    ceramics_craft: PRODUCT_IMAGES.ceramic,
    packaging_logistics: PRODUCT_IMAGES.coffee,
  };

  const t1Qty = Math.max(1, Number(input.moq) || 10);
  const t2Qty = Math.max(t1Qty, Number(input.tier2Qty) || t1Qty * 5);
  const t3Qty = Math.max(t2Qty, Number(input.tier3Qty) || t2Qty * 4);
  const p1 = Math.max(0.1, Number(input.tier1PriceUsd) || 10);
  const p2 = Math.max(0.1, Number(input.tier2PriceUsd) || p1 * 0.9);
  const p3 = Math.max(0.1, Number(input.tier3PriceUsd) || p2 * 0.85);
  const minP = Math.min(p1, p2, p3);
  const maxP = Math.max(p1, p2, p3);

  const record: ProductListing = {
    id,
    supplierId: input.supplier.id,
    supplierOwnerUid: input.supplier.ownerUid,
    supplierName: clampString(input.supplier.companyName, 160),
    supplierProvince: clampString(input.supplier.province, 80),
    title: clampString(input.title, 180),
    category: input.category,
    channel: input.channel,
    moq: t1Qty,
    unit: clampString(input.unit || 'pcs', 30),
    fobPriceMinUsd: Number(minP.toFixed(2)),
    fobPriceMaxUsd: Number(maxP.toFixed(2)),
    retailPriceUsd: Number(Math.max(0, Number(input.retailPriceUsd) || maxP * 1.6).toFixed(2)),
    tier1Qty: t1Qty,
    tier1PriceUsd: Number(p1.toFixed(2)),
    tier2Qty: t2Qty,
    tier2PriceUsd: Number(p2.toFixed(2)),
    tier3Qty: t3Qty,
    tier3PriceUsd: Number(p3.toFixed(2)),
    stockQty: Math.max(0, Number(input.stockQty) || 1000),
    leadTimeDays: Math.max(1, Number(input.leadTimeDays) || 15),
    fobPort: clampString(input.fobPort || 'Cat Lai (HCMC)', 80),
    hsCode: clampString(input.hsCode || '8479.89.00', 30),
    oemAvailable: input.oemAvailable,
    sampleAvailable: input.sampleAvailable,
    samplePriceUsd: Math.max(0, Number(input.samplePriceUsd) || 35),
    certifications: input.certifications.slice(0, 8).map((c) => clampString(c, 80)),
    specsSummary: clampString(input.specsSummary, 800),
    imageUrl: imageMap[input.category],
    status: 'active',
    featured: false,
  };

  try {
    await vsSet(['products', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductStatus(
  productId: string,
  status: ProductStatus,
  featured?: boolean,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const payload: Record<string, unknown> = { status };
    if (typeof featured === 'boolean') {
      payload.featured = featured;
    }
    await vsUpdate(['products', productId], payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductListing(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await vsDelete(['products', productId]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// RFQs & Quotes
// =========================================================================
export async function createRfqRequest(input: {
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
}): Promise<RfqRequest> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('rfq');
  const path = `rfqs/${id}`;

  const record: RfqRequest = {
    id,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Global Buyer', 120),
    buyerCountry: clampString(input.buyerCountry || 'United States', 80),
    title: clampString(input.title, 180),
    category: input.category,
    targetQty: Math.max(1, Number(input.targetQty) || 100),
    unit: clampString(input.unit || 'pcs', 30),
    targetPriceUsd: Math.max(0, Number(input.targetPriceUsd) || 10),
    incoterm: input.incoterm,
    destinationPort: clampString(input.destinationPort || 'Rotterdam', 120),
    details: clampString(input.details, 1200),
    status: 'open',
    quoteCount: 0,
  };

  try {
    await vsSet(['rfqs', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitRfqQuote(input: {
  rfqId: string;
  supplier: SupplierStorefront;
  unitPriceUsd: number;
  moq: number;
  leadTimeDays: number;
  incoterm: Incoterm;
  notes: string;
}): Promise<RfqQuote> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('quote');
  const path = `rfqs/${input.rfqId}/quotes/${id}`;

  const record: RfqQuote = {
    id,
    rfqId: input.rfqId,
    supplierId: input.supplier.id,
    supplierOwnerUid: input.supplier.ownerUid,
    supplierName: clampString(input.supplier.companyName, 160),
    unitPriceUsd: Math.max(0, Number(input.unitPriceUsd) || 1),
    moq: Math.max(1, Number(input.moq) || 50),
    leadTimeDays: Math.max(1, Number(input.leadTimeDays) || 15),
    incoterm: input.incoterm,
    notes: clampString(input.notes, 800),
    status: 'submitted',
  };

  try {
    await vsSet(['rfqs', input.rfqId, 'quotes', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchQuotesForRfq(rfqId: string): Promise<RfqQuote[]> {
  try {
    return await vsQuery<RfqQuote>(
      ['rfqs', rfqId, 'quotes'],
      { limit: 30 },
      query(collection(db, 'rfqs', rfqId, 'quotes'), limit(30)),
    );
  } catch (error) {
    console.warn('Could not load RFQ quotes:', error);
    return [];
  }
}

export async function acceptRfqQuote(rfqId: string, quoteId: string): Promise<void> {
  const quotePath = `rfqs/${rfqId}/quotes/${quoteId}`;
  try {
    await vsUpdate(['rfqs', rfqId, 'quotes', quoteId], { status: 'accepted' });
    await vsUpdate(['rfqs', rfqId], { status: 'awarded' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, quotePath);
  }
}

// =========================================================================
// Escrow Orders (Full 100% & 30/70 Split Payment B2B Milestones)
// =========================================================================
export async function createEscrowOrder(input: {
  orderType: 'b2b_wholesale' | 'retail_express' | 'sample';
  paymentPlan?: PaymentPlan;
  settlementMethod?: SettlementMethod;
  fxLockedCurrency?: CurrencyCode;
  fxLockedRate?: number;
  sampleCreditDeductedUsd?: number;
  creditDueDate?: string;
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
  incoterm: OrderIncoterm;
}): Promise<EscrowOrder> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để tạo đơn hàng.');
  const id = sanitizeId('ord');
  const orderCode = `VS-${Math.floor(100000 + Math.random() * 900000)}`;
  const subtotal = Number((input.quantity * input.unitPriceUsd).toFixed(2));
  const escrowFeeUsd = Number((subtotal * 0.015).toFixed(2));
  const sampleDeduct = Math.max(0, Math.min(subtotal, Number((input.sampleCreditDeductedUsd || 0).toFixed(2))));
  const totalUsd = Number(Math.max(0, subtotal - sampleDeduct + input.freightUsd + escrowFeeUsd).toFixed(2));
  const paymentPlan: PaymentPlan =
    input.paymentPlan || (input.orderType === 'b2b_wholesale' ? 'split_30_70' : 'full_100');
  const settlementMethod: SettlementMethod =
    input.settlementMethod || (paymentPlan === 'split_30_70' ? 'escrow_30_70' : 'escrow_vault');

  const record: EscrowOrder = {
    id,
    orderCode,
    orderType: input.orderType,
    paymentPlan,
    settlementMethod,
    fxLockedCurrency: input.fxLockedCurrency || 'USD',
    fxLockedRate: input.fxLockedRate && input.fxLockedRate > 0 ? input.fxLockedRate : 1,
    tradeDocs: [],
    depositPaidUsd: 0,
    balancePaidUsd: 0,
    sampleCreditDeductedUsd: sampleDeduct,
    creditDueDate: clampString(input.creditDueDate || '', 40),
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Khách mua hàng', 120),
    buyerCountry: clampString(input.buyerCountry || 'Việt Nam', 80),
    shippingAddress: clampString(input.shippingAddress || 'Giao tại cảng / kho nhận', 300),
    supplierId: input.supplierId,
    supplierOwnerUid: input.supplierOwnerUid,
    supplierName: clampString(input.supplierName, 160),
    productId: input.productId,
    productTitle: clampString(input.productTitle, 180),
    quantity: Math.max(1, Math.round(input.quantity)),
    unitPriceUsd: Number(input.unitPriceUsd.toFixed(2)),
    freightUsd: Number(input.freightUsd.toFixed(2)),
    escrowFeeUsd,
    totalUsd,
    incoterm: input.incoterm,
    status: 'pending_deposit',
    escrowStatus: 'awaiting_funds',
    trackingNumber: '',
    disputeReason: '',
  };

  try {
    await vsSet(['orders', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
  }
}

export async function attachOrderTradeDoc(
  order: EscrowOrder,
  docEntry: string,
): Promise<void> {
  const path = `orders/${order.id}`;
  const cleanEntry = clampString(docEntry, 80);
  if (!cleanEntry) return;
  const currentDocs = Array.isArray(order.tradeDocs) ? order.tradeDocs : [];
  const nextDocs = [...currentDocs.filter((d) => d !== cleanEntry), cleanEntry].slice(0, 8);
  try {
    await vsUpdate(['orders', order.id], { tradeDocs: nextDocs });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function bookQcInspection(input: {
  order: EscrowOrder;
  buyerName: string;
  agency: QcAgency;
  inspectionType: QcInspectionType;
  scheduledDate: string;
}): Promise<QcInspection> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để đặt lịch kiểm định.');
  const id = sanitizeId('qc');
  const path = `qc_inspections/${id}`;
  const feeMap: Record<QcInspectionType, number> = {
    psi_aql_25: 298,
    loading_supervision: 248,
    during_production: 268,
  };

  const record: QcInspection = {
    id,
    orderId: input.order.id,
    orderCode: input.order.orderCode,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || input.order.buyerName, 120),
    supplierId: input.order.supplierId,
    supplierOwnerUid: input.order.supplierOwnerUid,
    supplierName: clampString(input.order.supplierName, 160),
    agency: input.agency,
    inspectionType: input.inspectionType,
    scheduledDate: clampString(input.scheduledDate, 40),
    feeUsd: feeMap[input.inspectionType],
    status: 'booked',
    reportRef: '',
    defectSummary: '',
  };

  try {
    await vsSet(['qc_inspections', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQcInspectionResult(
  inspectionId: string,
  status: 'passed' | 'action_required',
  reportRef: string,
  defectSummary: string,
): Promise<void> {
  const path = `qc_inspections/${inspectionId}`;
  try {
    await vsUpdate(['qc_inspections', inspectionId], {
      status,
      reportRef: clampString(reportRef, 120),
      defectSummary: clampString(defectSummary, 600),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function advanceEscrowOrder(
  order: EscrowOrder,
  action:
    | { type: 'fund_full' }
    | { type: 'fund_30_deposit' }
    | { type: 'fund_70_balance' }
    | { type: 'start_production' }
    | { type: 'ship'; trackingNumber: string }
    | { type: 'confirm_release' }
    | { type: 'dispute'; reason: string }
    | { type: 'admin_resolve'; resolution: 'completed' | 'refunded' },
): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    if (action.type === 'fund_full') {
      await vsUpdate(['orders', order.id], {
        status: 'escrow_funded',
        escrowStatus: 'held_in_vault',
        depositPaidUsd: order.totalUsd,
        balancePaidUsd: 0,
      });
    } else if (action.type === 'fund_30_deposit') {
      const dep30 = Number((order.totalUsd * 0.3).toFixed(2));
      await vsUpdate(['orders', order.id], {
        status: 'escrow_funded',
        escrowStatus: 'partial_30_held',
        depositPaidUsd: dep30,
        balancePaidUsd: 0,
      });
    } else if (action.type === 'fund_70_balance') {
      const bal70 = Number((order.totalUsd - (order.depositPaidUsd || order.totalUsd * 0.3)).toFixed(2));
      await vsUpdate(['orders', order.id], {
        escrowStatus: 'held_in_vault',
        balancePaidUsd: Math.max(0, bal70),
      });
    } else if (action.type === 'start_production') {
      await vsUpdate(['orders', order.id], { status: 'in_production' });
    } else if (action.type === 'ship') {
      await vsUpdate(['orders', order.id], {
        status: 'shipped',
        trackingNumber: clampString(action.trackingNumber, 100),
      });
    } else if (action.type === 'confirm_release') {
      await vsUpdate(['orders', order.id], {
        status: 'completed',
        escrowStatus: 'released_to_supplier',
      });
    } else if (action.type === 'dispute') {
      await vsUpdate(['orders', order.id], {
        status: 'disputed',
        escrowStatus: 'dispute_hold',
        disputeReason: clampString(action.reason, 500),
      });
    } else if (action.type === 'admin_resolve') {
      await vsUpdate(['orders', order.id], {
        status: action.resolution,
        escrowStatus:
          action.resolution === 'completed' ? 'released_to_supplier' : 'refunded_to_buyer',
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Inquiries & Live Trade Negotiation Chat Room
// =========================================================================
export async function createTradeInquiry(input: {
  buyerName: string;
  supplierId: string;
  supplierOwnerUid: string;
  supplierName: string;
  productId: string;
  productTitle: string;
  subject: string;
  message: string;
}): Promise<TradeInquiry> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('inq');
  const record: TradeInquiry = {
    id,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Global Buyer', 120),
    supplierId: input.supplierId,
    supplierOwnerUid: input.supplierOwnerUid,
    supplierName: clampString(input.supplierName, 160),
    productId: clampString(input.productId, 128),
    productTitle: clampString(input.productTitle, 180),
    subject: clampString(input.subject, 180),
    message: clampString(input.message, 1200),
    supplierReply: '',
    status: 'open',
  };

  try {
    await vsSet(['inquiries', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
  }
}

export async function replyToInquiry(inquiryId: string, reply: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await vsUpdate(['inquiries', inquiryId], {
      supplierReply: clampString(reply, 1200),
      status: 'replied',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToInquiryMessages(
  inquiryId: string,
  onMessages: (msgs: InquiryMessage[]) => void,
): () => void {
  const path = `inquiries/${inquiryId}/messages`;
  if (isUsingSupabase()) {
    return sbSubscribeQuery<InquiryMessage>(
      ['inquiries', inquiryId, 'messages'],
      { orderBy: [{ field: 'createdAt', direction: 'asc' }], limit: 50 },
      onMessages,
      (error) => console.warn('Inquiry messages subscription warning:', error),
    );
  }
  const q = query(
    collection(db, 'inquiries', inquiryId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onMessages(snap.docs.map((d) => d.data() as InquiryMessage));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function sendInquiryMessage(input: {
  inquiryId: string;
  senderName: string;
  senderRole: 'buyer' | 'supplier' | 'admin';
  body: string;
  offerUnitPriceUsd?: number;
  offerQty?: number;
}): Promise<void> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('msg');
  const path = `inquiries/${input.inquiryId}/messages/${id}`;

  try {
    await vsSet(['inquiries', input.inquiryId, 'messages', id], {
      id,
      inquiryId: input.inquiryId,
      senderUid: uid,
      senderName: clampString(input.senderName, 120),
      senderRole: input.senderRole,
      body: clampString(input.body, 1200),
      offerUnitPriceUsd: Math.max(0, Number(input.offerUnitPriceUsd) || 0),
      offerQty: Math.max(0, Number(input.offerQty) || 0),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// =========================================================================
// Live Video Factory Audit Tours
// =========================================================================
export async function bookFactoryTour(input: {
  buyerName: string;
  buyerCountry: string;
  supplier: SupplierStorefront;
  preferredDate: string;
  preferredSlot: string;
  focusArea: TourFocusArea;
  notes: string;
}): Promise<FactoryTour> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('tour');
  const path = `factory_tours/${id}`;

  const record: FactoryTour = {
    id,
    buyerUid: uid,
    buyerName: clampString(input.buyerName, 120),
    buyerCountry: clampString(input.buyerCountry || 'International', 80),
    supplierId: input.supplier.id,
    supplierOwnerUid: input.supplier.ownerUid,
    supplierName: clampString(input.supplier.companyName, 160),
    preferredDate: clampString(input.preferredDate, 40),
    preferredSlot: clampString(input.preferredSlot, 60),
    focusArea: input.focusArea,
    notes: clampString(input.notes, 600),
    meetingCode: '',
    status: 'requested',
  };

  try {
    await vsSet(['factory_tours', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFactoryTour(
  tourId: string,
  status: 'confirmed' | 'completed' | 'cancelled',
  meetingCode?: string,
): Promise<void> {
  const path = `factory_tours/${tourId}`;
  try {
    const payload: Record<string, unknown> = { status };
    if (typeof meetingCode === 'string') {
      payload.meetingCode = clampString(meetingCode, 160);
    }
    await vsUpdate(['factory_tours', tourId], payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Group-Buy MOQ Pools & Dropshipping Sync
// =========================================================================
export async function createGroupBuyPool(product: ProductListing, initialQty: number): Promise<GroupBuyPool> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('gb');
  const path = `group_buys/${id}`;
  const qty = Math.max(1, Math.min(product.moq - 1, initialQty));

  const record: GroupBuyPool = {
    id,
    creatorUid: uid,
    productId: product.id,
    productTitle: clampString(product.title, 180),
    supplierId: product.supplierId,
    supplierName: clampString(product.supplierName, 160),
    imageUrl: product.imageUrl,
    targetMoq: Math.max(2, product.moq),
    pledgedQty: qty,
    participantCount: 1,
    unit: clampString(product.unit, 30),
    retailPriceUsd: product.retailPriceUsd,
    groupPriceUsd: Math.min(product.retailPriceUsd, product.tier1PriceUsd),
    status: 'open',
  };

  try {
    await vsSet(['group_buys', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinGroupBuyPool(pool: GroupBuyPool, addQty: number): Promise<void> {
  const path = `group_buys/${pool.id}`;
  const nextQty = pool.pledgedQty + Math.max(1, addQty);
  const nextStatus = nextQty >= pool.targetMoq ? 'moq_reached' : 'open';
  try {
    await vsUpdate(['group_buys', pool.id], {
      pledgedQty: nextQty,
      participantCount: pool.participantCount + 1,
      status: nextStatus,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveDropshipListing(
  product: ProductListing,
  markupPct: number,
  storeChannel: DropshipChannel,
): Promise<DropshipListing> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Sign in required');
  const id = sanitizeId('ds');
  const path = `dropship_listings/${id}`;
  const clampedMarkup = Math.min(500, Math.max(0, Number(markupPct) || 40));
  const resellPriceUsd = Number((product.retailPriceUsd * (1 + clampedMarkup / 100)).toFixed(2));

  const record: DropshipListing = {
    id,
    resellerUid: uid,
    productId: product.id,
    productTitle: clampString(product.title, 180),
    supplierName: clampString(product.supplierName, 160),
    imageUrl: product.imageUrl,
    factoryCostUsd: product.retailPriceUsd,
    markupPct: clampedMarkup,
    resellPriceUsd,
    storeChannel,
  };

  try {
    await vsSet(['dropship_listings', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDropshipListing(listingId: string): Promise<void> {
  const path = `dropship_listings/${listingId}`;
  try {
    await vsDelete(['dropship_listings', listingId]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// Net-30 / Net-60 Verified Buyer Trade Credit Line
// =========================================================================
export async function applyTradeCreditLine(input: {
  existingCredit: TradeCreditLine | null;
  buyerName: string;
  companyName: string;
  country: string;
  taxId: string;
  annualImportUsd: string;
  requestedLimitUsd: number;
  termDays: 30 | 60;
}): Promise<TradeCreditLine> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để đăng ký hạn mức công nợ.');
  const path = `credit_lines/${uid}`;
  const reqLimit = Math.min(5000000, Math.max(1000, Math.round(Number(input.requestedLimitUsd) || 25000)));

  const record: TradeCreditLine = {
    id: uid,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Doanh nghiệp mua hàng', 120),
    companyName: clampString(input.companyName, 160),
    country: clampString(input.country || 'Việt Nam', 80),
    taxId: clampString(input.taxId, 60),
    annualImportUsd: clampString(input.annualImportUsd || '$200k – $1M', 60),
    requestedLimitUsd: reqLimit,
    approvedLimitUsd: 0,
    usedLimitUsd: 0,
    termDays: input.termDays,
    status: 'pending',
    reviewNotes: '',
  };

  try {
    if (input.existingCredit) {
      await vsUpdate(['credit_lines', uid], {
        companyName: record.companyName,
        country: record.country,
        taxId: record.taxId,
        annualImportUsd: record.annualImportUsd,
        requestedLimitUsd: record.requestedLimitUsd,
        termDays: record.termDays,
        status: 'pending',
        approvedLimitUsd: 0,
        usedLimitUsd: 0,
      });
    } else {
      await vsSet(['credit_lines', uid], { ...record });
    }
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function drawTradeCredit(creditLine: TradeCreditLine, amountUsd: number): Promise<void> {
  const path = `credit_lines/${creditLine.id}`;
  const nextUsed = Number((creditLine.usedLimitUsd + Math.max(0, amountUsd)).toFixed(2));
  if (nextUsed > creditLine.approvedLimitUsd) {
    throw new Error('Giá trị đơn hàng vượt quá hạn mức công nợ khả dụng.');
  }
  try {
    await vsUpdate(['credit_lines', creditLine.id], { usedLimitUsd: nextUsed });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reviewTradeCreditAsAdmin(
  creditId: string,
  input: {
    approvedLimitUsd: number;
    usedLimitUsd: number;
    termDays: 30 | 60;
    status: TradeCreditLine['status'];
    reviewNotes: string;
  },
): Promise<void> {
  const path = `credit_lines/${creditId}`;
  try {
    await vsUpdate(['credit_lines', creditId], {
      approvedLimitUsd: Math.min(5000000, Math.max(0, Math.round(input.approvedLimitUsd))),
      usedLimitUsd: Math.min(5000000, Math.max(0, Number(input.usedLimitUsd.toFixed(2)))),
      termDays: input.termDays,
      status: input.status,
      reviewNotes: clampString(input.reviewNotes, 400),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Private Saved Supplier Watchlist & Price Alert Notebook
// =========================================================================
export async function saveSupplierToWatchlist(input: {
  supplier: SupplierStorefront;
  tag?: WatchlistTag;
  privateNotes?: string;
  priceAlertEnabled?: boolean;
  targetFobUsd?: number;
}): Promise<SupplierWatchlistItem> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để lưu nhà cung cấp vào sổ tay.');
  const id = sanitizeId('wl');
  const path = `supplier_watchlist/${id}`;

  const record: SupplierWatchlistItem = {
    id,
    buyerUid: uid,
    supplierId: input.supplier.id,
    supplierName: clampString(input.supplier.companyName, 160),
    supplierProvince: clampString(input.supplier.province, 80),
    mainCategory: input.supplier.mainCategory,
    tag: input.tag || 'priority',
    privateNotes: clampString(input.privateNotes || '', 600),
    priceAlertEnabled: Boolean(input.priceAlertEnabled),
    targetFobUsd: Math.max(0, Number(input.targetFobUsd) || 0),
  };

  try {
    await vsSet(['supplier_watchlist', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSupplierWatchlistItem(
  watchId: string,
  patch: {
    tag: WatchlistTag;
    privateNotes: string;
    priceAlertEnabled: boolean;
    targetFobUsd: number;
  },
): Promise<void> {
  const path = `supplier_watchlist/${watchId}`;
  try {
    await vsUpdate(['supplier_watchlist', watchId], {
      tag: patch.tag,
      privateNotes: clampString(patch.privateNotes, 600),
      priceAlertEnabled: Boolean(patch.priceAlertEnabled),
      targetFobUsd: Math.max(0, Number(patch.targetFobUsd) || 0),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeSupplierWatchlistItem(watchId: string): Promise<void> {
  const path = `supplier_watchlist/${watchId}`;
  try {
    await vsDelete(['supplier_watchlist', watchId]);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// Consolidated Workspace Fetcher
// =========================================================================
export async function fetchWorkspaceData(uid: string, isAdmin: boolean): Promise<{
  myBuyerOrders: EscrowOrder[];
  mySupplierOrders: EscrowOrder[];
  allOrders: EscrowOrder[];
  mySuppliers: SupplierStorefront[];
  allSuppliers: SupplierStorefront[];
  myProducts: ProductListing[];
  allProducts: ProductListing[];
  myRfqs: RfqRequest[];
  myBuyerInquiries: TradeInquiry[];
  mySupplierInquiries: TradeInquiry[];
  myBuyerTours: FactoryTour[];
  mySupplierTours: FactoryTour[];
  myBuyerQc: QcInspection[];
  mySupplierQc: QcInspection[];
  allQc: QcInspection[];
  myDropshipListings: DropshipListing[];
  myCreditLine: TradeCreditLine | null;
  allCreditLines: TradeCreditLine[];
  myWatchlist: SupplierWatchlistItem[];
  allUsers: UserProfile[];
}> {
  if (!isUsingSupabase() && auth.currentUser?.uid !== uid) {
    return {
      myBuyerOrders: [],
      mySupplierOrders: [],
      allOrders: [],
      mySuppliers: [],
      allSuppliers: [],
      myProducts: [],
      allProducts: [],
      myRfqs: [],
      myBuyerInquiries: [],
      mySupplierInquiries: [],
      myBuyerTours: [],
      mySupplierTours: [],
      myBuyerQc: [],
      mySupplierQc: [],
      allQc: [],
      myDropshipListings: [],
      myCreditLine: null,
      allCreditLines: [],
      myWatchlist: [],
      allUsers: [],
    };
  }

  const safeWorkspaceQuery = async <T,>(
    pathSegments: string[],
    options: DbQueryOptions,
    fbQuery: ReturnType<typeof query>,
  ): Promise<T[]> => {
    try {
      return await vsQuery<T>(pathSegments, options, fbQuery);
    } catch (error) {
      if (isUsingSupabase()) {
        console.error('Workspace Supabase query error:', pathSegments.join('/'), error);
      } else {
        try {
          handleFirestoreError(error, OperationType.LIST, pathSegments.join('/'));
        } catch {
          // Structured FirestoreErrorInfo already logged inside handleFirestoreError;
          // degrade gracefully for this collection so the rest of the workspace loads.
        }
      }
      return [];
    }
  };

  const [
    myBuyerOrders,
    mySupplierOrders,
    mySuppliers,
    myProducts,
    myRfqs,
    myBuyerInquiries,
    mySupplierInquiries,
    myBuyerTours,
    mySupplierTours,
    myBuyerQc,
    mySupplierQc,
    myDropshipListings,
    myCreditRows,
    myWatchlist,
  ] = await Promise.all([
    safeWorkspaceQuery<EscrowOrder>(['orders'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 40 }, query(collection(db, 'orders'), where('buyerUid', '==', uid), limit(40))),
    safeWorkspaceQuery<EscrowOrder>(['orders'], { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 40 }, query(collection(db, 'orders'), where('supplierOwnerUid', '==', uid), limit(40))),
    safeWorkspaceQuery<SupplierStorefront>(['suppliers'], { filters: [{ field: 'ownerUid', op: '==', value: uid }], limit: 20 }, query(collection(db, 'suppliers'), where('ownerUid', '==', uid), limit(20))),
    safeWorkspaceQuery<ProductListing>(['products'], { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 50 }, query(collection(db, 'products'), where('supplierOwnerUid', '==', uid), limit(50))),
    safeWorkspaceQuery<RfqRequest>(['rfqs'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 30 }, query(collection(db, 'rfqs'), where('buyerUid', '==', uid), limit(30))),
    safeWorkspaceQuery<TradeInquiry>(['inquiries'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 30 }, query(collection(db, 'inquiries'), where('buyerUid', '==', uid), limit(30))),
    safeWorkspaceQuery<TradeInquiry>(['inquiries'], { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 30 }, query(collection(db, 'inquiries'), where('supplierOwnerUid', '==', uid), limit(30))),
    safeWorkspaceQuery<FactoryTour>(['factory_tours'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 25 }, query(collection(db, 'factory_tours'), where('buyerUid', '==', uid), limit(25))),
    safeWorkspaceQuery<FactoryTour>(['factory_tours'], { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 25 }, query(collection(db, 'factory_tours'), where('supplierOwnerUid', '==', uid), limit(25))),
    safeWorkspaceQuery<QcInspection>(['qc_inspections'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 30 }, query(collection(db, 'qc_inspections'), where('buyerUid', '==', uid), limit(30))),
    safeWorkspaceQuery<QcInspection>(['qc_inspections'], { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 30 }, query(collection(db, 'qc_inspections'), where('supplierOwnerUid', '==', uid), limit(30))),
    safeWorkspaceQuery<DropshipListing>(['dropship_listings'], { filters: [{ field: 'resellerUid', op: '==', value: uid }], limit: 40 }, query(collection(db, 'dropship_listings'), where('resellerUid', '==', uid), limit(40))),
    safeWorkspaceQuery<TradeCreditLine>(['credit_lines'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 1 }, query(collection(db, 'credit_lines'), where('buyerUid', '==', uid), limit(1))),
    safeWorkspaceQuery<SupplierWatchlistItem>(['supplier_watchlist'], { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 40 }, query(collection(db, 'supplier_watchlist'), where('buyerUid', '==', uid), limit(40))),
  ]);

  let allOrders: EscrowOrder[] = [];
  let allSuppliers: SupplierStorefront[] = [];
  let allProducts: ProductListing[] = [];
  let allUsers: UserProfile[] = [];
  let allQc: QcInspection[] = [];
  let allCreditLines: TradeCreditLine[] = [];

  if (isAdmin) {
    [allOrders, allSuppliers, allProducts, allUsers, allQc, allCreditLines] = await Promise.all([
      safeWorkspaceQuery<EscrowOrder>(['orders'], { limit: 60 }, query(collection(db, 'orders'), limit(60))),
      safeWorkspaceQuery<SupplierStorefront>(['suppliers'], { limit: 60 }, query(collection(db, 'suppliers'), limit(60))),
      safeWorkspaceQuery<ProductListing>(['products'], { limit: 60 }, query(collection(db, 'products'), limit(60))),
      safeWorkspaceQuery<UserProfile>(['users'], { limit: 60 }, query(collection(db, 'users'), limit(60))),
      safeWorkspaceQuery<QcInspection>(['qc_inspections'], { limit: 60 }, query(collection(db, 'qc_inspections'), limit(60))),
      safeWorkspaceQuery<TradeCreditLine>(['credit_lines'], { limit: 60 }, query(collection(db, 'credit_lines'), limit(60))),
    ]);
  }

  return {
    myBuyerOrders,
    mySupplierOrders,
    allOrders,
    mySuppliers,
    allSuppliers,
    myProducts,
    allProducts,
    myRfqs,
    myBuyerInquiries,
    mySupplierInquiries,
    myBuyerTours,
    mySupplierTours,
    myBuyerQc,
    mySupplierQc,
    allQc,
    myDropshipListings,
    myCreditLine: myCreditRows[0] ?? null,
    allCreditLines,
    myWatchlist,
    allUsers,
  };
}

export async function updateUserRoleAsAdmin(
  targetUser: UserProfile,
  newRole: UserRole,
): Promise<void> {
  const uid = getActiveUid();
  if (!uid) return;
  try {
    await vsUpdate(['users', targetUser.uid], { role: newRole });
    if (newRole === 'admin') {
      await vsSet(['admins', targetUser.uid], {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedBy: uid,
      });
    } else if (targetUser.uid !== uid) {
      try {
        await vsDelete(['admins', targetUser.uid]);
      } catch {
        // Admin record might not exist
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
  }
}

// =========================================================================
// Real-Time RFQ-to-Qualified-Supplier Routing & Push Notifications
// =========================================================================
export async function dispatchRfqMatchesToSuppliers(
  rfq: RfqRequest,
  matches: Array<{
    supplier: SupplierStorefront;
    score: number;
    reasons: string[];
  }>,
): Promise<RfqSupplierMatch[]> {
  const uid = getActiveUid();
  if (!uid || matches.length === 0) return [];

  const records: RfqSupplierMatch[] = [];
  for (const m of matches.slice(0, 10)) {
    const cleanRfq = rfq.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const cleanSup = m.supplier.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const id = `match_${cleanRfq}_${cleanSup}`;
    records.push({
      id,
      rfqId: rfq.id,
      rfqTitle: clampString(rfq.title, 200),
      rfqCategory: rfq.category,
      buyerUid: rfq.buyerUid || uid,
      buyerName: clampString(rfq.buyerName || 'Doanh nghiệp mua hàng', 120),
      buyerCountry: clampString(rfq.buyerCountry || 'Việt Nam', 80),
      targetQty: Math.max(1, Math.round(rfq.targetQty)),
      unit: clampString(rfq.unit || 'kg', 30),
      targetPriceUsd: Math.max(0, Number(rfq.targetPriceUsd) || 0),
      incoterm: rfq.incoterm,
      destinationPort: clampString(rfq.destinationPort || '', 120),
      supplierId: m.supplier.id,
      supplierOwnerUid: m.supplier.ownerUid,
      supplierName: clampString(m.supplier.companyName, 160),
      matchScore: Math.min(100, Math.max(0, Math.round(m.score))),
      matchReasons: m.reasons.slice(0, 6).map((r) => clampString(r, 120)),
      status: 'pushed',
      isRead: false,
    });
  }

  try {
    if (isUsingSupabase()) {
      for (const record of records) {
        await sbUpsertDoc(['rfq_matches', record.id], { ...record });
      }
      return records;
    }
    const batch = writeBatch(db);
    for (const record of records) {
      batch.set(doc(db, 'rfq_matches', record.id), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'rfq_matches');
  }
}

export function subscribeToIncomingRfqMatches(
  uid: string,
  isAdmin: boolean,
  onMatches: (items: RfqSupplierMatch[]) => void,
  onNewAlert?: (item: RfqSupplierMatch) => void,
): () => void {
  const seenIds = new Set<string>();
  let initialized = false;

  if (isUsingSupabase()) {
    return sbSubscribeQuery<RfqSupplierMatch>(
      ['rfq_matches'],
      isAdmin
        ? { orderBy: [{ field: 'createdAt', direction: 'desc' }], limit: 40 }
        : {
            filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }],
            orderBy: [{ field: 'createdAt', direction: 'desc' }],
            limit: 30,
          },
      (list) => {
        if (initialized && onNewAlert) {
          for (const item of list) {
            if (!seenIds.has(item.id) && !item.isRead) {
              onNewAlert(item);
            }
          }
        }
        list.forEach((item) => seenIds.add(item.id));
        initialized = true;
        onMatches(list);
      },
      (err) => console.warn('RFQ matches subscription warning:', err),
    );
  }

  const q = isAdmin
    ? query(collection(db, 'rfq_matches'), limit(40))
    : query(collection(db, 'rfq_matches'), where('supplierOwnerUid', '==', uid), limit(30));

  const unsubPrimary = onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as RfqSupplierMatch);
      list.sort((a, b) => {
        const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
        const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
        return tb - ta;
      });

      if (initialized && onNewAlert) {
        for (const change of snap.docChanges()) {
          if (change.type === 'added') {
            const item = change.doc.data() as RfqSupplierMatch;
            if (!seenIds.has(item.id) && !item.isRead) {
              onNewAlert(item);
            }
          }
        }
      }

      list.forEach((item) => seenIds.add(item.id));
      initialized = true;
      onMatches(list);
    },
    (err) => {
      console.warn('RFQ matches subscription warning:', err);
    },
  );

  return () => unsubPrimary();
}

export async function markRfqMatchStatus(
  matchId: string,
  status: RfqSupplierMatch['status'],
  isRead: boolean,
): Promise<void> {
  const path = `rfq_matches/${matchId}`;
  try {
    await vsUpdate(['rfq_matches', matchId], { status, isRead });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// =========================================================================
// Live Timed Reverse Auctions (Đấu giá ngược theo khung giờ)
// =========================================================================
export function getDemoReverseAuctions(): ReverseAuction[] {
  const now = Date.now();
  return [
    {
      id: 'auc_demo_coffee_30m',
      buyerUid: 'demo_buyer_eu',
      buyerName: 'Nordic Roasters GmbH',
      buyerCountry: 'Đức (EU)',
      title: '18.000 kg Cà phê Robusta Fine Đắk Lắk Sàn 18 · Chuẩn EUDR & HACCP',
      category: 'agri_coffee',
      targetQty: 18000,
      unit: 'kg',
      incoterm: 'FOB',
      destinationPort: 'Cảng Hamburg, Đức',
      startCeilingUsd: 5.4,
      currentBestUsd: 4.92,
      leadingSupplierId: 'sup_trungnguyen_legend',
      leadingSupplierOwnerUid: 'seed_owner_trungnguyen',
      leadingSupplierName: 'Tập đoàn Trung Nguyên Legend',
      bidCount: 5,
      endsAtMs: now + 26 * 60 * 1000,
      status: 'live',
      specsSummary: 'Độ ẩm <=12.5%, tỷ lệ đen vỡ <=0.5%, đóng bao đay 60kg hoặc túi kraft van 1 chiều.',
      isDemo: true,
    },
    {
      id: 'auc_demo_acacia_45m',
      buyerUid: 'demo_buyer_us',
      buyerName: 'Pacific Living Hospitality LLC',
      buyerCountry: 'Hoa Kỳ',
      title: '450 Bộ bàn ăn gỗ Keo (Acacia) chuẩn FSC 100% đóng container 40HC',
      category: 'wood_furniture',
      targetQty: 450,
      unit: 'bộ',
      incoterm: 'FOB',
      destinationPort: 'Los Angeles, Hoa Kỳ',
      startCeilingUsd: 198,
      currentBestUsd: 179.5,
      leadingSupplierId: 'sup_phutai_wood',
      leadingSupplierOwnerUid: 'seed_owner_phutai',
      leadingSupplierName: 'Công ty Cổ phần Phú Tài (PTB)',
      bidCount: 4,
      endsAtMs: now + 42 * 60 * 1000,
      status: 'live',
      specsSummary: 'Gỗ sấy độ ẩm 10–12%, sơn dầu thực vật ngoài trời, đóng gói phẳng KD xuất Mỹ.',
      isDemo: true,
    },
    {
      id: 'auc_demo_cnc_60m',
      buyerUid: 'demo_buyer_jp',
      buyerName: 'Kansai Mechatronics Co., Ltd.',
      buyerCountry: 'Nhật Bản',
      title: '2.500 Vỏ tản nhiệt nhôm 6061 phay CNC 5 trục dung sai +/-0.005mm',
      category: 'cnc_electronics',
      targetQty: 2500,
      unit: 'chiếc',
      incoterm: 'CIF',
      destinationPort: 'Tokyo / Yokohama, Nhật Bản',
      startCeilingUsd: 26.5,
      currentBestUsd: 23.8,
      leadingSupplierId: 'sup_thaco_industries',
      leadingSupplierOwnerUid: 'seed_owner_thaco',
      leadingSupplierName: 'Tập đoàn Công nghiệp Trường Hải (THACO Industries)',
      bidCount: 3,
      endsAtMs: now + 54 * 60 * 1000,
      status: 'live',
      specsSummary: 'Anodize đen mờ tiêu chuẩn RoHS, kèm biên bản đo tọa độ CMM từng lô.',
      isDemo: true,
    },
  ];
}

export async function createReverseAuction(input: {
  buyerName: string;
  buyerCountry: string;
  title: string;
  category: ProductCategory;
  targetQty: number;
  unit: string;
  incoterm: Incoterm;
  destinationPort: string;
  startCeilingUsd: number;
  durationMinutes: number;
  specsSummary: string;
}): Promise<ReverseAuction> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để mở phiên đấu giá ngược.');
  const id = sanitizeId('auc');
  const ceiling = Number(Math.max(0.01, Number(input.startCeilingUsd) || 10).toFixed(2));
  const durationMs = Math.min(180, Math.max(10, Number(input.durationMinutes) || 30)) * 60 * 1000;

  const record: ReverseAuction = {
    id,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Doanh nghiệp mua hàng', 120),
    buyerCountry: clampString(input.buyerCountry || 'Việt Nam', 80),
    title: clampString(input.title, 200),
    category: input.category,
    targetQty: Math.max(1, Math.round(input.targetQty)),
    unit: clampString(input.unit || 'kg', 30),
    incoterm: input.incoterm,
    destinationPort: clampString(input.destinationPort || '', 120),
    startCeilingUsd: ceiling,
    currentBestUsd: ceiling,
    leadingSupplierId: '',
    leadingSupplierOwnerUid: '',
    leadingSupplierName: '',
    bidCount: 0,
    endsAtMs: Date.now() + durationMs,
    status: 'live',
    specsSummary: clampString(input.specsSummary || '', 600),
  };

  try {
    await vsSet(['reverse_auctions', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reverse_auctions/${id}`);
  }
}

export async function placeReverseAuctionBid(input: {
  auction: ReverseAuction;
  supplier: SupplierStorefront;
  bidPriceUsd: number;
  leadTimeDays: number;
  notes: string;
}): Promise<ReverseAuctionBid> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Vui lòng đăng nhập để tham gia hạ giá.');
  const nextPrice = Number(input.bidPriceUsd.toFixed(2));
  if (nextPrice <= 0 || nextPrice >= input.auction.currentBestUsd) {
    throw new Error('Mức giá mới phải thấp hơn giá dẫn đầu hiện tại.');
  }

  const bidId = sanitizeId('bid');
  const bidRecord: ReverseAuctionBid = {
    id: bidId,
    auctionId: input.auction.id,
    supplierId: input.supplier.id,
    supplierOwnerUid: uid,
    supplierName: clampString(input.supplier.companyName, 160),
    bidPriceUsd: nextPrice,
    leadTimeDays: Math.min(365, Math.max(1, Math.round(input.leadTimeDays || 14))),
    notes: clampString(input.notes || '', 300),
  };

  try {
    if (isUsingSupabase()) {
      const result = await sbRpc<ReverseAuctionBid>('place_reverse_auction_bid', {
        p_auction_id: input.auction.id,
        p_bid_id: bidId,
        p_supplier_id: input.supplier.id,
        p_supplier_name: bidRecord.supplierName,
        p_bid_price_usd: bidRecord.bidPriceUsd,
        p_lead_time_days: bidRecord.leadTimeDays,
        p_notes: bidRecord.notes,
        p_app_env: ACTIVE_APP_ENV,
      });
      return result ?? bidRecord;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'reverse_auctions', input.auction.id, 'bids', bidId), {
      ...bidRecord,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'reverse_auctions', input.auction.id), {
      currentBestUsd: nextPrice,
      leadingSupplierId: input.supplier.id,
      leadingSupplierOwnerUid: uid,
      leadingSupplierName: clampString(input.supplier.companyName, 160),
      bidCount: input.auction.bidCount + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return bidRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reverse_auctions/${input.auction.id}/bids/${bidId}`);
  }
}

export async function awardReverseAuction(auctionId: string): Promise<void> {
  const path = `reverse_auctions/${auctionId}`;
  try {
    await vsUpdate(['reverse_auctions', auctionId], {
      status: 'awarded',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToReverseAuctions(
  onUpdate: (items: ReverseAuction[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<ReverseAuction>(
      ['reverse_auctions'],
      { limit: 25 },
      (liveItems) => {
        const sorted = [...liveItems].sort((a, b) => b.endsAtMs - a.endsAtMs);
        onUpdate(sorted);
      },
      (err) => {
        console.warn('Reverse auctions subscription warning:', err);
      },
    );
  }
  const q = query(collection(db, 'reverse_auctions'), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const liveItems = snap.docs.map((d) => d.data() as ReverseAuction);
      liveItems.sort((a, b) => b.endsAtMs - a.endsAtMs);
      onUpdate(liveItems);
    },
    (err) => {
      console.warn('Reverse auctions subscription warning:', err);
    },
  );
}

export function subscribeToAuctionBids(
  auctionId: string,
  onBids: (bids: ReverseAuctionBid[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<ReverseAuctionBid>(
      ['reverse_auctions', auctionId, 'bids'],
      { orderBy: [{ field: 'createdAt', direction: 'desc' }], limit: 20 },
      onBids,
      (err) => {
        console.warn('Auction bids subscription warning:', err);
      },
    );
  }
  const q = query(
    collection(db, 'reverse_auctions', auctionId, 'bids'),
    orderBy('createdAt', 'desc'),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      onBids(snap.docs.map((d) => d.data() as ReverseAuctionBid));
    },
    (err) => {
      console.warn('Auction bids subscription warning:', err);
    },
  );
}

// =========================================================================
// 15. LCL Container Consolidation Hub (/lcl_pools/{poolId})
// =========================================================================
export function getDemoLclPools(): LclConsolidationPool[] {
  return [
    {
      id: 'demo_lcl_rotterdam',
      creatorUid: 'demo_buyer_eu',
      originPort: 'Cảng Cát Lái (TP.HCM)',
      destinationPort: 'Cảng Rotterdam (Hà Lan)',
      destinationRegion: 'Châu Âu (EVFTA)',
      containerType: '40HC',
      capacityCbm: 68,
      bookedCbm: 48.5,
      participantCount: 6,
      soloRatePerCbmUsd: 168,
      sharedRatePerCbmUsd: 102,
      departureDate: '2026-12-26',
      transitDays: 28,
      vesselName: 'MSC ANNA · Voy 652W',
      status: 'filling_fast',
      isDemo: true,
    },
    {
      id: 'demo_lcl_la',
      creatorUid: 'demo_buyer_us',
      originPort: 'Cảng Cái Mép – Thị Vải',
      destinationPort: 'Cảng Los Angeles (Mỹ)',
      destinationRegion: 'Bắc Mỹ (US West)',
      containerType: '40HC',
      capacityCbm: 68,
      bookedCbm: 39,
      participantCount: 4,
      soloRatePerCbmUsd: 195,
      sharedRatePerCbmUsd: 124,
      departureDate: '2026-12-28',
      transitDays: 19,
      vesselName: 'ONE INNOVATION · Voy 108E',
      status: 'open',
      isDemo: true,
    },
    {
      id: 'demo_lcl_tokyo',
      creatorUid: 'demo_buyer_jp',
      originPort: 'Cảng Lạch Huyện (Hải Phòng)',
      destinationPort: 'Cảng Tokyo (Nhật Bản)',
      destinationRegion: 'Đông Á (CPTPP)',
      containerType: '20GP',
      capacityCbm: 28,
      bookedCbm: 21.5,
      participantCount: 5,
      soloRatePerCbmUsd: 112,
      sharedRatePerCbmUsd: 72,
      departureDate: '2026-12-24',
      transitDays: 9,
      vesselName: 'WAN HAI 325 · Voy N044',
      status: 'filling_fast',
      isDemo: true,
    },
  ];
}

export function subscribeToLclPools(
  onUpdate: (items: LclConsolidationPool[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<LclConsolidationPool>(
      ['lcl_pools'],
      { limit: 25 },
      onUpdate,
      (err) => {
        console.warn('LCL pools subscription warning:', err);
      },
    );
  }
  const q = query(collection(db, 'lcl_pools'), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as LclConsolidationPool));
    },
    (err) => {
      console.warn('LCL pools subscription warning:', err);
    },
  );
}

export async function createLclPool(input: {
  originPort: string;
  destinationPort: string;
  destinationRegion: string;
  containerType: '20GP' | '40HC';
  initialCbm: number;
  soloRatePerCbmUsd: number;
  departureDate: string;
  transitDays: number;
  vesselName: string;
}): Promise<LclConsolidationPool> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `lcl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const capacityCbm = input.containerType === '40HC' ? 68 : 28;
  const bookedCbm = Math.min(capacityCbm, Math.max(1, Number(input.initialCbm) || 2));
  const soloRate = Math.max(40, Number(input.soloRatePerCbmUsd) || 140);
  const sharedRate = Number((soloRate * 0.68).toFixed(2));
  const fillPct = bookedCbm / capacityCbm;
  const status: LclConsolidationPool['status'] = fillPct >= 0.7 ? 'filling_fast' : 'open';

  const record: LclConsolidationPool = {
    id,
    creatorUid: uid,
    originPort: clampString(input.originPort, 120),
    destinationPort: clampString(input.destinationPort, 120),
    destinationRegion: clampString(input.destinationRegion, 80),
    containerType: input.containerType,
    capacityCbm,
    bookedCbm,
    participantCount: 1,
    soloRatePerCbmUsd: soloRate,
    sharedRatePerCbmUsd: sharedRate,
    departureDate: clampString(input.departureDate, 40),
    transitDays: Math.max(1, Math.min(120, Math.round(input.transitDays || 18))),
    vesselName: clampString(input.vesselName, 120),
    status,
  };

  try {
    await vsSet(['lcl_pools', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lcl_pools/${id}`);
  }
}

export async function bookLclSlot(input: {
  pool: LclConsolidationPool;
  buyerName: string;
  cargoSummary: string;
  hsCode: string;
  cbm: number;
}): Promise<LclSlotBooking> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');
  if (input.pool.isDemo) {
    throw new Error('Hãy mở chuyến ghép container mới hoặc chọn chuyến trực tiếp để đặt chỗ.');
  }

  const remaining = Number((input.pool.capacityCbm - input.pool.bookedCbm).toFixed(2));
  const cbm = Number(Math.max(0.5, Math.min(remaining, Number(input.cbm) || 1)).toFixed(2));
  if (cbm <= 0 || input.pool.bookedCbm + cbm > input.pool.capacityCbm) {
    throw new Error('Không đủ thể tích CBM trống trong container này.');
  }

  const nextBooked = Number((input.pool.bookedCbm + cbm).toFixed(2));
  const fillRatio = nextBooked / input.pool.capacityCbm;
  const discountFactor = fillRatio >= 0.8 ? 0.58 : fillRatio >= 0.55 ? 0.63 : 0.68;
  const nextSharedRate = Number(
    Math.min(input.pool.sharedRatePerCbmUsd, input.pool.soloRatePerCbmUsd * discountFactor).toFixed(2),
  );
  const nextStatus: LclConsolidationPool['status'] =
    nextBooked >= input.pool.capacityCbm - 0.5
      ? 'sealed'
      : fillRatio >= 0.7
        ? 'filling_fast'
        : 'open';

  const bookingId = `lclb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const booking: LclSlotBooking = {
    id: bookingId,
    poolId: input.pool.id,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Doanh nghiệp nhập khẩu', 120),
    cargoSummary: clampString(input.cargoSummary, 200),
    hsCode: clampString(input.hsCode || '0901.11', 24),
    cbm,
    estimatedFreightUsd: Number((cbm * nextSharedRate).toFixed(2)),
  };

  try {
    if (isUsingSupabase()) {
      const result = await sbRpc<LclSlotBooking>('book_lcl_slot', {
        p_pool_id: input.pool.id,
        p_booking_id: bookingId,
        p_buyer_name: booking.buyerName,
        p_cargo_summary: booking.cargoSummary,
        p_hs_code: booking.hsCode,
        p_cbm: booking.cbm,
        p_app_env: ACTIVE_APP_ENV,
      });
      return result ?? booking;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'lcl_pools', input.pool.id, 'bookings', bookingId), {
      ...booking,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'lcl_pools', input.pool.id), {
      bookedCbm: nextBooked,
      participantCount: input.pool.participantCount + 1,
      sharedRatePerCbmUsd: nextSharedRate,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return booking;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `lcl_pools/${input.pool.id}/bookings/${bookingId}`);
  }
}

// =========================================================================
// 16. QR Export Digital Product Passports (/product_passports/{passportId})
// =========================================================================
export function getDemoPassports(): DigitalProductPassport[] {
  return [
    {
      id: 'demo_dpp_coffee_eu',
      batchCode: 'VN-DPP-2026-DL089',
      issuerUid: 'demo_factory',
      supplierId: 'sup_highland_coffee',
      supplierName: 'Nông sản Xuất khẩu Cao Nguyên Đắk Lắk',
      productId: 'prod_robusta_honey',
      productTitle: 'Cà phê Nhân Robusta Chế biến Mật ong (Sàng 18 · Chuẩn EU)',
      originProvince: 'Cư M’gar, Đắk Lắk',
      originGeo: '12.8214° N, 108.0789° E',
      harvestOrProdDate: '2026-11-18',
      carbonKgPerUnit: 1.42,
      cbamCompliant: true,
      eudrVerified: true,
      qcReportRef: 'SGS-VN-2026-88412 (Độ ẩm 12.1%, Tạp chất 0.1%)',
      certifications: ['EUDR Polygon Verified', 'Rainforest Alliance', 'ISO 22000', 'EVFTA C/O EUR.1'],
      traceSteps: [
        'Thu hoạch trái chín 95% tại vùng trồng Cư M’gar (GPS đã định vị vệ tinh EUDR)',
        'Chế biến mật ong & phơi giàn năng lượng mặt trời 14 ngày',
        'Kiểm định độc lập SGS Việt Nam — đạt chuẩn độ ẩm 12.1% & không Ochratoxin A',
        'Đóng bao GrainPro 60kg, niêm phong container tại Cảng Cát Lái đi Rotterdam',
      ],
      isDemo: true,
    },
    {
      id: 'demo_dpp_wood_fsc',
      batchCode: 'VN-DPP-2026-BD412',
      issuerUid: 'demo_factory',
      supplierId: 'sup_binhduong_wood',
      supplierName: 'Nội thất Xuất khẩu Bình Dương FSC',
      productId: 'prod_acacia_dining',
      productTitle: 'Bộ Bàn Ăn Gỗ Keo Tràm FSC 100% Ngoài Trời Xuất Khẩu EU/Mỹ',
      originProvince: 'Tân Uyên, Bình Dương',
      originGeo: '11.0686° N, 106.7931° E',
      harvestOrProdDate: '2026-11-29',
      carbonKgPerUnit: 8.6,
      cbamCompliant: true,
      eudrVerified: true,
      qcReportRef: 'TUV-VN-2026-51903 (Độ ẩm gỗ 10.5%, AQL 2.5 Đạt)',
      certifications: ['FSC 100% CoC', 'EUDR Legal Timber', 'BSCI Audited', 'CARB Phase 2'],
      traceSteps: [
        'Rừng trồng gỗ keo tràm có chứng chỉ FSC-C149821 tại Đông Nam Bộ',
        'Sấy lò hơi sinh khối (tái sử dụng mùn cưa giúp giảm 38% phát thải CBAM)',
        'Gia công CNC, phủ dầu sinh học không VOC chuẩn an toàn Châu Âu EN-581',
        'Kiểm định AQL 2.5 bởi TÜV Rheinland trước khi đóng container 40HC',
      ],
      isDemo: true,
    },
  ];
}

export function subscribeToProductPassports(
  onUpdate: (items: DigitalProductPassport[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<DigitalProductPassport>(
      ['product_passports'],
      { limit: 30 },
      onUpdate,
      (err) => {
        console.warn('Product passports subscription warning:', err);
      },
    );
  }
  const q = query(collection(db, 'product_passports'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as DigitalProductPassport));
    },
    (err) => {
      console.warn('Product passports subscription warning:', err);
    },
  );
}

export async function createProductPassport(input: {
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
}): Promise<DigitalProductPassport> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `dpp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const batchCode = `VN-DPP-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

  const record: DigitalProductPassport = {
    id,
    batchCode,
    issuerUid: uid,
    supplierId: sanitizeId(input.supplierId || 'vn_factory'),
    supplierName: clampString(input.supplierName, 160),
    productId: sanitizeId(input.productId || id),
    productTitle: clampString(input.productTitle, 200),
    originProvince: clampString(input.originProvince, 100),
    originGeo: clampString(input.originGeo, 80),
    harvestOrProdDate: clampString(input.harvestOrProdDate, 40),
    carbonKgPerUnit: Math.max(0, Number(input.carbonKgPerUnit) || 0),
    cbamCompliant: Boolean(input.cbamCompliant),
    eudrVerified: Boolean(input.eudrVerified),
    qcReportRef: clampString(input.qcReportRef || 'SGS-VN-VERIFIED', 100),
    certifications: input.certifications.slice(0, 10),
    traceSteps: input.traceSteps.slice(0, 8),
  };

  try {
    await vsSet(['product_passports', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `product_passports/${id}`);
  }
}

// =========================================================================
// 17. Overseas Bonded Warehouse 48h Express Hub (/bonded_inventory/{itemId})
// =========================================================================
export function getDemoBondedStock(): BondedWarehouseStock[] {
  return [
    {
      id: 'demo_bonded_eu_coffee',
      supplierId: 'sup_highland_coffee',
      supplierOwnerUid: 'demo_factory_1',
      supplierName: 'Nông sản Xuất khẩu Cao Nguyên Đắk Lắk',
      productId: 'prod_robusta_honey',
      productTitle: 'Cà phê Robusta Honey Rang Xay & Nhân Xanh (Kho sẵn tại Châu Âu)',
      category: 'agri_coffee',
      imageUrl: PRODUCT_IMAGES.coffee,
      warehouseHub: 'Rotterdam (EU)',
      deliveryHours: 24,
      unitPriceUsd: 5.4,
      minOrderQty: 20,
      availableUnits: 4800,
      unit: 'kg',
      hsCode: '0901.11',
      customsCleared: true,
      status: 'in_stock',
      isDemo: true,
    },
    {
      id: 'demo_bonded_us_furniture',
      supplierId: 'sup_binhduong_wood',
      supplierOwnerUid: 'demo_factory_2',
      supplierName: 'Nội thất Xuất khẩu Bình Dương FSC',
      productId: 'prod_acacia_dining',
      productTitle: 'Ghế Thư Giãn Gỗ Keo Tràm FSC Gấp Gọn (Sẵn kho Los Angeles)',
      category: 'wood_furniture',
      imageUrl: PRODUCT_IMAGES.furniture,
      warehouseHub: 'Los Angeles (US)',
      deliveryHours: 48,
      unitPriceUsd: 46,
      minOrderQty: 10,
      availableUnits: 620,
      unit: 'chiếc',
      hsCode: '9401.69',
      customsCleared: true,
      status: 'in_stock',
      isDemo: true,
    },
    {
      id: 'demo_bonded_jp_ceramic',
      supplierId: 'sup_battrang_ceramic',
      supplierOwnerUid: 'demo_factory_3',
      supplierName: 'Gốm Sứ Mỹ Nghệ Xuất Khẩu Bát Tràng',
      productId: 'prod_battrang_vase',
      productTitle: 'Bộ Trà & Bình Gốm Men Hỏa Biến Thủ Công (Sẵn kho Osaka)',
      category: 'ceramics_craft',
      imageUrl: PRODUCT_IMAGES.ceramic,
      warehouseHub: 'Osaka (JP)',
      deliveryHours: 24,
      unitPriceUsd: 18.5,
      minOrderQty: 15,
      availableUnits: 1250,
      unit: 'bộ',
      hsCode: '6912.00',
      customsCleared: true,
      status: 'in_stock',
      isDemo: true,
    },
    {
      id: 'demo_bonded_kr_garment',
      supplierId: 'sup_danang_garment',
      supplierOwnerUid: 'demo_factory_4',
      supplierName: 'May Mặc Xuất Khẩu Hữu Cơ Đà Nẵng',
      productId: 'prod_linen_shirt',
      productTitle: 'Áo Sơ Mi Vải Lanh Hữu Cơ Chuẩn OEKO-TEX (Sẵn kho Busan)',
      category: 'garment_textile',
      imageUrl: PRODUCT_IMAGES.garment,
      warehouseHub: 'Busan (KR)',
      deliveryHours: 24,
      unitPriceUsd: 14.2,
      minOrderQty: 25,
      availableUnits: 180,
      unit: 'chiếc',
      hsCode: '6205.90',
      customsCleared: true,
      status: 'low_stock',
      isDemo: true,
    },
  ];
}

export function subscribeToBondedStock(
  onUpdate: (items: BondedWarehouseStock[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<BondedWarehouseStock>(
      ['bonded_inventory'],
      { limit: 30 },
      onUpdate,
      (err) => {
        console.warn('Bonded inventory subscription warning:', err);
      },
    );
  }
  const q = query(collection(db, 'bonded_inventory'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as BondedWarehouseStock));
    },
    (err) => {
      console.warn('Bonded inventory subscription warning:', err);
    },
  );
}

export async function consignBondedStock(input: {
  supplier: SupplierStorefront;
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
}): Promise<BondedWarehouseStock> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `bond_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const avail = Math.max(1, Math.round(input.availableUnits));
  const record: BondedWarehouseStock = {
    id,
    supplierId: input.supplier.id,
    supplierOwnerUid: uid,
    supplierName: clampString(input.supplier.companyName, 160),
    productId: id,
    productTitle: clampString(input.productTitle, 200),
    category: input.category,
    imageUrl: clampString(input.imageUrl || PRODUCT_IMAGES.coffee, 400),
    warehouseHub: input.warehouseHub,
    deliveryHours: input.deliveryHours,
    unitPriceUsd: Math.max(0.1, Number(input.unitPriceUsd) || 1),
    minOrderQty: Math.max(1, Math.round(input.minOrderQty || 10)),
    availableUnits: avail,
    unit: clampString(input.unit || 'chiếc', 30),
    hsCode: clampString(input.hsCode || '0901.11', 24),
    customsCleared: true,
    status: avail < 100 ? 'low_stock' : 'in_stock',
  };

  try {
    await vsSet(['bonded_inventory', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bonded_inventory/${id}`);
  }
}

export async function reserveBondedStock(
  item: BondedWarehouseStock,
  quantity: number,
): Promise<void> {
  if (item.isDemo) return;
  const nextUnits = Math.max(0, item.availableUnits - quantity);
  const nextStatus: BondedWarehouseStock['status'] =
    nextUnits === 0 ? 'out_of_stock' : nextUnits < 100 ? 'low_stock' : 'in_stock';
  try {
    await vsUpdate(['bonded_inventory', item.id], {
      availableUnits: nextUnits,
      status: nextStatus,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bonded_inventory/${item.id}`);
  }
}

// =========================================================================
// 18. Export Invoice Factoring Hub (/invoice_factorings/{factoringId})
// =========================================================================
export function getDemoFactoringRequests(): InvoiceFactoringRequest[] {
  return [
    {
      id: 'demo_fac_01',
      orderId: 'demo_ord_coffee_eu',
      orderCode: 'VS-2026-8841',
      supplierId: 'sup_highland_coffee',
      supplierOwnerUid: 'demo_factory_1',
      supplierName: 'Nông sản Xuất khẩu Cao Nguyên Đắk Lắk',
      buyerName: 'Nordic Roasters GmbH (Đức)',
      invoiceTotalUsd: 54000,
      advancePct: 80,
      advanceAmountUsd: 43200,
      termDays: 30,
      feePct: 1.2,
      feeUsd: 518.4,
      netDisbursementUsd: 42681.6,
      blTrackingRef: 'MAEU-2612-CATLAI-9941',
      qcPassed: true,
      status: 'disbursed',
      reviewNotes: 'Đã đối chiếu B/L gốc & Chứng thư kiểm định SGS · Giải ngân trong 18 giờ.',
      isDemo: true,
    },
    {
      id: 'demo_fac_02',
      orderId: 'demo_ord_wood_us',
      orderCode: 'VS-2026-8902',
      supplierId: 'sup_binhduong_wood',
      supplierOwnerUid: 'demo_factory_2',
      supplierName: 'Nội thất Xuất khẩu Bình Dương FSC',
      buyerName: 'Pacific Living Home Inc. (Hoa Kỳ)',
      invoiceTotalUsd: 38500,
      advancePct: 75,
      advanceAmountUsd: 28875,
      termDays: 60,
      feePct: 2.1,
      feeUsd: 606.38,
      netDisbursementUsd: 28268.62,
      blTrackingRef: 'ONEU-2612-CAIMEP-4410',
      qcPassed: true,
      status: 'approved',
      reviewNotes: 'Đủ điều kiện chiết khấu xuất khẩu · Đang chờ lệnh chuyển khoản ngân hàng.',
      isDemo: true,
    },
  ];
}

export function subscribeToInvoiceFactorings(
  uid: string,
  isAdmin: boolean,
  onUpdate: (items: InvoiceFactoringRequest[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<InvoiceFactoringRequest>(
      ['invoice_factorings'],
      isAdmin
        ? { limit: 50 }
        : { filters: [{ field: 'supplierOwnerUid', op: '==', value: uid }], limit: 30 },
      onUpdate,
      (err) => {
        console.warn('Invoice factoring subscription warning:', err);
      },
    );
  }
  const q = isAdmin
    ? query(collection(db, 'invoice_factorings'), limit(50))
    : query(
        collection(db, 'invoice_factorings'),
        where('supplierOwnerUid', '==', uid),
        limit(30),
      );

  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as InvoiceFactoringRequest));
    },
    (err) => {
      console.warn('Invoice factoring subscription warning:', err);
    },
  );
}

export async function createInvoiceFactoringRequest(input: {
  orderId: string;
  orderCode: string;
  supplierId: string;
  supplierName: string;
  buyerName: string;
  invoiceTotalUsd: number;
  advancePct: number;
  termDays: 30 | 60;
  blTrackingRef: string;
  qcPassed: boolean;
}): Promise<InvoiceFactoringRequest> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `fac_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const clampedTotal = Math.max(100, Number(input.invoiceTotalUsd) || 1000);
  const clampedPct = Math.max(10, Math.min(80, Math.round(input.advancePct || 80)));
  const advanceAmountUsd = Number(((clampedTotal * clampedPct) / 100).toFixed(2));
  const feePct = input.termDays === 60 ? 2.1 : 1.2;
  const feeUsd = Number(((advanceAmountUsd * feePct) / 100).toFixed(2));
  const netDisbursementUsd = Number((advanceAmountUsd - feeUsd).toFixed(2));

  const record: InvoiceFactoringRequest = {
    id,
    orderId: clampString(input.orderId || id, 128),
    orderCode: clampString(input.orderCode || 'VS-EXP-NEW', 60),
    supplierId: clampString(input.supplierId || 'sup_direct', 128),
    supplierOwnerUid: uid,
    supplierName: clampString(input.supplierName, 160),
    buyerName: clampString(input.buyerName, 140),
    invoiceTotalUsd: clampedTotal,
    advancePct: clampedPct,
    advanceAmountUsd,
    termDays: input.termDays,
    feePct,
    feeUsd,
    netDisbursementUsd,
    blTrackingRef: clampString(input.blTrackingRef || '', 120),
    qcPassed: Boolean(input.qcPassed),
    status: 'pending',
    reviewNotes: '',
  };

  try {
    await vsSet(['invoice_factorings', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invoice_factorings/${id}`);
  }
}

export async function reviewInvoiceFactoringAsAdmin(
  factoringId: string,
  status: 'approved' | 'disbursed' | 'settled' | 'rejected',
  reviewNotes: string,
): Promise<void> {
  try {
    await vsUpdate(['invoice_factorings', factoringId], {
      status,
      reviewNotes: clampString(reviewNotes, 500),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invoice_factorings/${factoringId}`);
  }
}

// =========================================================================
// 19. Blanket PO Recurring Contracts (/blanket_orders/{contractId})
// =========================================================================
export function getDemoBlanketContracts(): BlanketContract[] {
  return [
    {
      id: 'demo_bpo_01',
      contractCode: 'BPO-2026-EU-01',
      buyerUid: 'demo_buyer_eu',
      buyerName: 'Nordic Roast Imports GmbH (Đức)',
      supplierId: 'sup_intimex_group',
      supplierOwnerUid: 'seed_owner_intimex',
      supplierName: 'Công ty Cổ phần Tập đoàn Intimex (Intimex Group)',
      productTitle: 'Cà phê Nhân Xanh Robusta Sàng 18 Đắk Lắk (Khóa giá FOB 12 tháng)',
      category: 'agri_coffee',
      lockedUnitPriceUsd: 4.55,
      spotPriceUsd: 5.15,
      qtyPerShipment: 18000,
      unit: 'kg',
      totalShipments: 12,
      releasedShipments: 4,
      incoterm: 'FOB',
      destinationPort: 'Cảng Hamburg, Đức',
      nextShipmentDate: '2027-01-15',
      status: 'active',
      isDemo: true,
    },
    {
      id: 'demo_bpo_02',
      contractCode: 'BPO-2026-US-08',
      buyerUid: 'demo_buyer_us',
      buyerName: 'Pacific Living Home Inc. (Hoa Kỳ)',
      supplierId: 'sup_phutai_wood',
      supplierOwnerUid: 'seed_owner_phutai',
      supplierName: 'Công ty Cổ phần Phú Tài (Phu Tai Corp)',
      productTitle: 'Bộ Bàn Ghế Gỗ Keo Tràm Ngoài Trời FSC 100% (Giao định kỳ 6 tháng)',
      category: 'wood_furniture',
      lockedUnitPriceUsd: 72,
      spotPriceUsd: 81,
      qtyPerShipment: 320,
      unit: 'bộ',
      totalShipments: 6,
      releasedShipments: 2,
      incoterm: 'FOB',
      destinationPort: 'Cảng Los Angeles, Hoa Kỳ',
      nextShipmentDate: '2027-01-20',
      status: 'active',
      isDemo: true,
    },
  ];
}

export function subscribeToBlanketContracts(
  uid: string,
  isAdmin: boolean,
  onUpdate: (items: BlanketContract[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<BlanketContract>(
      ['blanket_orders'],
      isAdmin
        ? { limit: 40 }
        : { filters: [{ field: 'buyerUid', op: '==', value: uid }], limit: 30 },
      onUpdate,
      (err) => {
        console.warn('Blanket contracts subscription warning:', err);
      },
    );
  }
  const q = isAdmin
    ? query(collection(db, 'blanket_orders'), limit(40))
    : query(collection(db, 'blanket_orders'), where('buyerUid', '==', uid), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as BlanketContract));
    },
    (err) => {
      console.warn('Blanket contracts subscription warning:', err);
    },
  );
}

export async function createBlanketContract(input: {
  buyerName: string;
  supplier: SupplierStorefront;
  productTitle: string;
  category: ProductCategory;
  lockedUnitPriceUsd: number;
  spotPriceUsd: number;
  qtyPerShipment: number;
  unit: string;
  totalShipments: 6 | 12;
  incoterm: Incoterm;
  destinationPort: string;
  nextShipmentDate: string;
}): Promise<BlanketContract> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `bpo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const code = `BPO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
  const locked = Math.max(0.1, Number(input.lockedUnitPriceUsd) || 1);
  const spot = Math.max(locked, Number(input.spotPriceUsd) || locked * 1.1);

  const record: BlanketContract = {
    id,
    contractCode: code,
    buyerUid: uid,
    buyerName: clampString(input.buyerName || 'Global Buyer', 140),
    supplierId: input.supplier.id,
    supplierOwnerUid: input.supplier.ownerUid,
    supplierName: clampString(input.supplier.companyName, 160),
    productTitle: clampString(input.productTitle, 200),
    category: input.category,
    lockedUnitPriceUsd: Number(locked.toFixed(2)),
    spotPriceUsd: Number(spot.toFixed(2)),
    qtyPerShipment: Math.max(1, Math.round(input.qtyPerShipment || 100)),
    unit: clampString(input.unit || 'kg', 30),
    totalShipments: input.totalShipments,
    releasedShipments: 0,
    incoterm: input.incoterm,
    destinationPort: clampString(input.destinationPort || 'Cảng Rotterdam, EU', 120),
    nextShipmentDate: clampString(input.nextShipmentDate || '2027-01-15', 40),
    status: 'active',
  };

  try {
    await vsSet(['blanket_orders', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `blanket_orders/${id}`);
  }
}

export async function releaseNextBlanketTranche(contract: BlanketContract): Promise<void> {
  if (contract.isDemo) return;
  const nextCount = Math.min(contract.totalShipments, contract.releasedShipments + 1);
  const nextStatus: BlanketContract['status'] =
    nextCount >= contract.totalShipments ? 'completed' : 'active';
  const curDate = new Date(contract.nextShipmentDate || Date.now());
  curDate.setMonth(curDate.getMonth() + 1);
  const nextDateStr = Number.isNaN(curDate.getTime())
    ? '2027-02-15'
    : curDate.toISOString().slice(0, 10);

  try {
    await vsUpdate(['blanket_orders', contract.id], {
      releasedShipments: nextCount,
      nextShipmentDate: nextDateStr,
      status: nextStatus,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blanket_orders/${contract.id}`);
  }
}

// =========================================================================
// 20. Factory Compliance & Certificate Vault (/compliance_certs/{certId})
// =========================================================================
export function getDemoComplianceCerts(): FactoryComplianceCert[] {
  return [
    {
      id: 'demo_cert_trungnguyen',
      supplierId: 'sup_trungnguyen_legend',
      supplierOwnerUid: 'seed_owner_trungnguyen',
      supplierName: 'Công ty Cổ phần Tập đoàn Trung Nguyên Legend',
      standardName: 'BRCGS Food Safety Grade AA',
      certNumber: 'BRC-VN-2025-88412',
      issuer: 'SGS Việt Nam',
      scope: 'Chế biến cà phê rang xay, hòa tan & đóng gói xuất khẩu toàn cầu',
      issueDate: '2025-05-12',
      expiryDate: '2027-05-12',
      verifiedByAdmin: true,
      isDemo: true,
    },
    {
      id: 'demo_cert_phutai',
      supplierId: 'sup_phutai_wood',
      supplierOwnerUid: 'seed_owner_phutai',
      supplierName: 'Công ty Cổ phần Phú Tài (Phu Tai Corp)',
      standardName: 'FSC Chain-of-Custody (FSC 100%)',
      certNumber: 'FSC-C148920-VN',
      issuer: 'Bureau Veritas',
      scope: 'Sản xuất đồ gỗ nội ngoại thất xuất khẩu EU & Hoa Kỳ',
      issueDate: '2024-02-01',
      expiryDate: '2027-01-25',
      verifiedByAdmin: true,
      isDemo: true,
    },
    {
      id: 'demo_cert_may10',
      supplierId: 'sup_garco10',
      supplierOwnerUid: 'seed_owner_garco10',
      supplierName: 'Tổng Công ty May 10 (Garco 10)',
      standardName: 'OEKO-TEX Standard 100 & WRAP Gold',
      certNumber: 'OEKO-HN-2025-4410',
      issuer: 'Hohenstein / Intertek',
      scope: 'Áo sơ mi, veston & trang phục dệt may xuất khẩu EU, Mỹ, Nhật',
      issueDate: '2025-08-10',
      expiryDate: '2027-08-10',
      verifiedByAdmin: true,
      isDemo: true,
    },
    {
      id: 'demo_cert_minhlong',
      supplierId: 'sup_minhlong_ceramic',
      supplierOwnerUid: 'seed_owner_minhlong',
      supplierName: 'Công ty TNHH Minh Long I',
      standardName: 'LFGB (EU) & FDA Food-Contact Lead-Free',
      certNumber: 'TUV-BD-2025-9903',
      issuer: 'TÜV Rheinland Việt Nam',
      scope: 'Gốm sứ bàn ăn cao cấp nung 1380°C không chì & không cadimi',
      issueDate: '2025-03-18',
      expiryDate: '2027-03-18',
      verifiedByAdmin: true,
      isDemo: true,
    },
    {
      id: 'demo_cert_anphat',
      supplierId: 'sup_anphat_bio',
      supplierOwnerUid: 'seed_owner_anphat',
      supplierName: 'Công ty Cổ phần Nhựa An Phát Xanh (An Phat Bioplastics)',
      standardName: 'TÜV Austria OK Compost HOME (EN 13432)',
      certNumber: 'OKC-HD-2024-7719',
      issuer: 'TÜV Austria',
      scope: 'Túi & bao bì sinh học phân hủy hoàn toàn xuất khẩu Châu Âu & Mỹ',
      issueDate: '2024-01-10',
      expiryDate: '2027-01-10',
      verifiedByAdmin: true,
      isDemo: true,
    },
    {
      id: 'demo_cert_thaco',
      supplierId: 'sup_thaco_industries',
      supplierOwnerUid: 'seed_owner_thaco',
      supplierName: 'Tập đoàn Công nghiệp Trường Hải (THACO Industries)',
      standardName: 'IATF 16949 & ISO 9001:2015',
      certNumber: 'IATF-QN-2025-6102',
      issuer: 'TÜV SÜD',
      scope: 'Gia công CNC chính xác, khuôn mẫu & linh kiện cơ khí ô tô xuất khẩu',
      issueDate: '2025-06-01',
      expiryDate: '2028-06-01',
      verifiedByAdmin: true,
      isDemo: true,
    },
  ];
}

export function subscribeToComplianceCerts(
  onUpdate: (items: FactoryComplianceCert[]) => void,
): () => void {
  if (isUsingSupabase()) {
    return sbSubscribeQuery<FactoryComplianceCert>(
      ['compliance_certs'],
      { limit: 50 },
      onUpdate,
      (err) => {
        console.warn('Compliance certs subscription warning:', err);
      },
    );
  }
  const q = query(collection(db, 'compliance_certs'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as FactoryComplianceCert));
    },
    (err) => {
      console.warn('Compliance certs subscription warning:', err);
    },
  );
}

export async function registerComplianceCert(input: {
  supplier: SupplierStorefront;
  standardName: string;
  certNumber: string;
  issuer: string;
  scope: string;
  issueDate: string;
  expiryDate: string;
  isAdmin: boolean;
}): Promise<FactoryComplianceCert> {
  const uid = getActiveUid();
  if (!uid) throw new Error('Authentication required');

  const id = `cert_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const record: FactoryComplianceCert = {
    id,
    supplierId: input.supplier.id,
    supplierOwnerUid: uid,
    supplierName: clampString(input.supplier.companyName, 160),
    standardName: clampString(input.standardName, 80),
    certNumber: clampString(input.certNumber, 80),
    issuer: clampString(input.issuer, 120),
    scope: clampString(input.scope, 240),
    issueDate: clampString(input.issueDate, 40),
    expiryDate: clampString(input.expiryDate, 40),
    verifiedByAdmin: Boolean(input.isAdmin),
  };

  try {
    await vsSet(['compliance_certs', id], { ...record });
    return record;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `compliance_certs/${id}`);
  }
}

export async function renewComplianceCert(
  certId: string,
  nextCertNumber: string,
  nextIssueDate: string,
  nextExpiryDate: string,
): Promise<void> {
  try {
    await vsUpdate(['compliance_certs', certId], {
      certNumber: clampString(nextCertNumber, 80),
      issueDate: clampString(nextIssueDate, 40),
      expiryDate: clampString(nextExpiryDate, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `compliance_certs/${certId}`);
  }
}

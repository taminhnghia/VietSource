export type CommercialPlanId = 'starter' | 'verified' | 'pro' | 'enterprise';

export interface PlanEntitlements {
  id: CommercialPlanId;
  nameVi: string;
  nameEn: string;
  monthlyUsdReference: number; // Display estimate only; NO live billing in demo mode
  maxProducts: number;
  maxFeaturedSkus: number;
  maxStaffAccounts: number;
  aiSourcingPriority: boolean;
  customStorefrontThemes: boolean;
  exportDocsGenerator: boolean;
  ecosystemApiAccess: boolean;
  dedicatedAccountManager: boolean;
}

export const COMMERCIAL_PLANS: PlanEntitlements[] = [
  {
    id: 'starter',
    nameVi: 'Starter (Khởi tạo)',
    nameEn: 'Starter',
    monthlyUsdReference: 0,
    maxProducts: 20,
    maxFeaturedSkus: 2,
    maxStaffAccounts: 2,
    aiSourcingPriority: false,
    customStorefrontThemes: false,
    exportDocsGenerator: true,
    ecosystemApiAccess: false,
    dedicatedAccountManager: false,
  },
  {
    id: 'verified',
    nameVi: 'Verified (Xác thực)',
    nameEn: 'Verified',
    monthlyUsdReference: 49,
    maxProducts: 100,
    maxFeaturedSkus: 6,
    maxStaffAccounts: 5,
    aiSourcingPriority: true,
    customStorefrontThemes: true,
    exportDocsGenerator: true,
    ecosystemApiAccess: false,
    dedicatedAccountManager: false,
  },
  {
    id: 'pro',
    nameVi: 'Pro (Xuất khẩu)',
    nameEn: 'Pro Exporter',
    monthlyUsdReference: 149,
    maxProducts: 500,
    maxFeaturedSkus: 20,
    maxStaffAccounts: 15,
    aiSourcingPriority: true,
    customStorefrontThemes: true,
    exportDocsGenerator: true,
    ecosystemApiAccess: true,
    dedicatedAccountManager: false,
  },
  {
    id: 'enterprise',
    nameVi: 'Enterprise (Tập đoàn)',
    nameEn: 'Enterprise',
    monthlyUsdReference: 399,
    maxProducts: 10000,
    maxFeaturedSkus: 100,
    maxStaffAccounts: 100,
    aiSourcingPriority: true,
    customStorefrontThemes: true,
    exportDocsGenerator: true,
    ecosystemApiAccess: true,
    dedicatedAccountManager: true,
  },
];

export interface PaymentProviderAdapter {
  providerId: string;
  mode: 'disabled' | 'sandbox' | 'live';
  createCheckoutSession: (input: {
    planId: CommercialPlanId;
    orgId: string;
    idempotencyKey: string;
  }) => Promise<{ status: 'disabled_in_demo'; checkoutUrl: null }>;
}

/**
 * Payment-provider-independent entitlement resolver.
 * Never activates real billing during Vercel demonstration phase.
 */
export function resolvePlanEntitlements(planId?: string): PlanEntitlements {
  if (planId === 'gold_global' || planId === 'enterprise') return COMMERCIAL_PLANS[3];
  if (planId === 'verified_pro' || planId === 'pro') return COMMERCIAL_PLANS[2];
  if (planId === 'verified') return COMMERCIAL_PLANS[1];
  return COMMERCIAL_PLANS[0];
}

export const DEMO_PAYMENT_ADAPTER: PaymentProviderAdapter = {
  providerId: 'sandbox_noop_adapter',
  mode: 'disabled',
  async createCheckoutSession() {
    return { status: 'disabled_in_demo', checkoutUrl: null };
  },
};

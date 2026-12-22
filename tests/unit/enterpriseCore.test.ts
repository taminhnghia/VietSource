import { describe, expect, it } from 'bun:test';
import {
  canTransitionTradeRoomStage,
  resolveTradeRoomRole,
} from '../../src/services/tradeRoomService';
import {
  isPaidAiEnabled,
  validateAiSourcingOutput,
} from '../../server/aiSourcingHandler';
import {
  computeSupplierScorecard,
  validateSplitAwards,
} from '../../src/services/enterpriseService';
import {
  canTransitionServiceStage,
} from '../../src/services/platformOpsService';
import {
  calculateSandboxCommission,
  validatePartnerReferral,
} from '../../src/services/partnerService';
import { extractRequirementsByRules } from '../../src/lib/aiSourcingMatcher';
import type { EscrowOrder, SupplierStorefront } from '../../src/types';

describe('Trade Room Integrity & Role Guards', () => {
  it('blocks non-admin jumps exceeding 2 stages forward', () => {
    expect(canTransitionTradeRoomStage('rfq', 'sample', 'buyer')).toBe(false);
    expect(canTransitionTradeRoomStage('rfq', 'negotiation', 'buyer')).toBe(true);
    expect(canTransitionTradeRoomStage('rfq', 'completion', 'admin')).toBe(true);
  });

  it('prevents moving backward out of terminal review state for non-admins', () => {
    expect(canTransitionTradeRoomStage('review', 'completion', 'supplier')).toBe(false);
    expect(canTransitionTradeRoomStage('completion', 'production', 'buyer')).toBe(false);
    expect(canTransitionTradeRoomStage('completion', 'review', 'buyer')).toBe(true);
  });

  it('derives sender role strictly from order ownership', () => {
    const order = { buyerUid: 'u_buyer', supplierOwnerUid: 'u_sup' } as EscrowOrder;
    expect(resolveTradeRoomRole(order, 'u_buyer', false)).toBe('buyer');
    expect(resolveTradeRoomRole(order, 'u_sup', false)).toBe('supplier');
    expect(resolveTradeRoomRole(order, 'u_other', false)).toBe(null);
    expect(resolveTradeRoomRole(order, 'u_admin', true)).toBe('admin');
  });
});

describe('Server AI Sourcing Strict Validation & Safety Lock', () => {
  it('keeps paid AI disabled by default when AI_ENABLED is unset', () => {
    const prev = process.env.AI_ENABLED;
    delete process.env.AI_ENABLED;
    expect(isPaidAiEnabled()).toBe(false);
    if (prev !== undefined) process.env.AI_ENABLED = prev;
  });

  it('accepts strictly valid structured brief JSON', () => {
    const valid = validateAiSourcingOutput({
      category: 'agri_coffee',
      productKeywords: ['robusta', 'green coffee'],
      specifications: 'Screen 18 washed',
      quantity: 20,
      unit: 'tons',
      targetPriceUsd: 4.5,
      destinationCountry: 'Germany',
      deliveryDeadline: 'Q2 2027',
      requiredCertifications: ['EUDR'],
      oemOdmRequired: false,
      preferredIncoterm: 'FOB',
      summaryVi: 'Cà phê Robusta xuất khẩu Đức',
      summaryEn: 'Robusta coffee export to Germany',
    });
    expect(valid?.category).toBe('agri_coffee');
    expect(valid?.oemOdmRequired).toBe(false);
  });

  it('rejects coerced booleans, invalid enums, and out-of-range numbers', () => {
    const base = {
      category: 'agri_coffee',
      productKeywords: ['robusta'],
      specifications: '',
      quantity: 10,
      unit: 'kg',
      targetPriceUsd: 4,
      destinationCountry: '',
      deliveryDeadline: '',
      requiredCertifications: [],
      oemOdmRequired: false,
      preferredIncoterm: 'FOB',
      summaryVi: 'ok',
      summaryEn: 'ok',
    };
    expect(validateAiSourcingOutput({ ...base, oemOdmRequired: 'true' })).toBeNull();
    expect(validateAiSourcingOutput({ ...base, category: 'crypto' })).toBeNull();
    expect(validateAiSourcingOutput({ ...base, preferredIncoterm: 'INVALID' })).toBeNull();
    expect(validateAiSourcingOutput({ ...base, quantity: -5 })).toBeNull();
    expect(validateAiSourcingOutput({ ...base, productKeywords: [123] })).toBeNull();
  });
});

describe('Enterprise Procurement Split Award & Scorecard', () => {
  it('validates split awards summing to exactly 100%', () => {
    expect(
      validateSplitAwards([
        { supplierId: 's1', supplierName: 'A', sharePct: 60 },
        { supplierId: 's2', supplierName: 'B', sharePct: 40 },
      ]).valid,
    ).toBe(true);
    expect(
      validateSplitAwards([
        { supplierId: 's1', supplierName: 'A', sharePct: 50 },
        { supplierId: 's2', supplierName: 'B', sharePct: 30 },
      ]).error,
    ).toBe('MUST_EQUAL_100');
    expect(
      validateSplitAwards([
        { supplierId: 's1', supplierName: 'A', sharePct: 50 },
        { supplierId: 's1', supplierName: 'A', sharePct: 50 },
      ]).error,
    ).toBe('DUPLICATE_SUPPLIER');
  });

  it('scores verified suppliers with more certs and higher response rate higher', () => {
    const list = [
      { id: 'a', companyName: 'A', province: 'HCM', responseRatePct: 95, certifications: ['ISO', 'EUDR', 'FSC'], status: 'verified' },
      { id: 'b', companyName: 'B', province: 'HN', responseRatePct: 50, certifications: [], status: 'pending_verification' },
    ] as SupplierStorefront[];
    const rows = computeSupplierScorecard(list);
    expect(rows[0].supplierId).toBe('a');
    expect(rows[0].totalScore).toBeGreaterThan(rows[1].totalScore);
  });
});

describe('Trade Services 9-Stage Workflow', () => {
  it('enforces single-step forward transitions and blocks terminal exits', () => {
    expect(canTransitionServiceStage('requested', 'qualified')).toBe(true);
    expect(canTransitionServiceStage('requested', 'completed')).toBe(false);
    expect(canTransitionServiceStage('requested', 'cancelled')).toBe(true);
    expect(canTransitionServiceStage('completed', 'in_progress')).toBe(false);
  });
});

describe('Partner Referral Guards & Sandbox Commission', () => {
  it('blocks self-referrals and duplicate leads', () => {
    const selfRes = validatePartnerReferral({
      partnerOwnerUid: 'u1',
      referredOwnerUid: 'u1',
      companyName: 'Self Co',
      contactEmail: 'a@self.com',
      existingDedupeKeys: [],
    });
    expect(selfRes.valid).toBe(false);
    expect(selfRes.reason).toBe('SELF_REFERRAL');

    const first = validatePartnerReferral({
      partnerOwnerUid: 'u1',
      referredOwnerUid: 'u2',
      companyName: 'Roar Buyer',
      contactEmail: 'buy@roar.com',
      existingDedupeKeys: [],
    });
    expect(first.valid).toBe(true);

    const dup = validatePartnerReferral({
      partnerOwnerUid: 'u1',
      referredOwnerUid: 'u3',
      companyName: 'roar buyer',
      contactEmail: 'BUY@ROAR.COM',
      existingDedupeKeys: [first.dedupeKey],
    });
    expect(dup.valid).toBe(false);
    expect(dup.reason).toBe('DUPLICATE_LEAD');
  });

  it('caps sandbox commission strictly between 0% and 25%', () => {
    expect(calculateSandboxCommission(10000, 3)).toBe(300);
    expect(calculateSandboxCommission(10000, 80)).toBe(2500);
    expect(calculateSandboxCommission(-100, 5)).toBe(0);
  });
});

describe('Multilingual Non-AI Fallback Matcher', () => {
  it('extracts category and certifications deterministically in Vietnamese', () => {
    const res = extractRequirementsByRules('Cần 20 tấn cà phê Robusta có EUDR giao FOB Cát Lái');
    expect(res.category).toBe('agri_coffee');
    expect(res.preferredIncoterm).toBe('FOB');
    expect(res.requiredCertifications.some((c) => c.toUpperCase().includes('EUDR'))).toBe(true);
  });
});

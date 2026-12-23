import { describe, expect, test } from 'bun:test';
import {
  computeQuotePayloadFingerprint,
  evaluateIdempotentWrite,
} from '../../src/services/tradeRoomService';
import {
  canTransitionProcurementStage,
  evaluateBudgetApprovalPolicy,
  isActiveOrgMemberClient,
  PROCUREMENT_LIFECYCLE_STAGES,
} from '../../src/services/enterpriseService';
import { VIETNAM_18_INDUSTRIES } from '../../src/data/vietnamMasterData';
import {
  createImportSnapshot,
  previewProductCsvImport,
  sanitizeCsvCell,
} from '../../src/lib/csvImporter';
import { ECOSYSTEM_ADAPTERS, listEcosystemAdapters } from '../../src/lib/ecosystemAdapters';
import { APP_RELEASE_CANDIDATE, APP_SEMVER } from '../../src/lib/appVersion';
import {
  APP_VERSION as SERVER_APP_VERSION,
  buildVersionPayload,
} from '../../server/aiSourcingHandler';

describe('Mega Prompt 04 — V5.5 to V5.7 Verification', () => {
  test('aligns client, server, and release candidate version metadata', () => {
    const payload = buildVersionPayload();
    expect(APP_SEMVER).toBe(SERVER_APP_VERSION);
    expect(payload.semver).toBe(APP_SEMVER);
    expect(payload.releaseCandidate).toBe(APP_RELEASE_CANDIDATE);
  });

  test('computes deterministic quote payload fingerprints for idempotent replay vs conflict rejection', () => {
    const fp1 = computeQuotePayloadFingerprint({
      version: 'v2.0',
      unitPriceUsd: 4.5,
      incoterm: 'FOB',
      leadDays: 21,
      note: 'Updated packing',
    });
    const fpSame = computeQuotePayloadFingerprint({
      version: 'v2.0',
      unitPriceUsd: 4.5,
      incoterm: 'FOB',
      leadDays: 21,
      note: 'Updated packing',
    });
    const fpDifferent = computeQuotePayloadFingerprint({
      version: 'v2.0',
      unitPriceUsd: 4.9,
      incoterm: 'FOB',
      leadDays: 21,
      note: 'Updated packing',
    });
    expect(fp1).toBe(fpSame);
    expect(fp1).not.toBe(fpDifferent);
    expect(evaluateIdempotentWrite(undefined, fp1)).toBe('create');
    expect(evaluateIdempotentWrite(fp1, fpSame)).toBe('replay');
    expect(evaluateIdempotentWrite(fp1, fpDifferent)).toBe('conflict');
  });

  test('enforces 17-stage global procurement lifecycle transitions', () => {
    expect(PROCUREMENT_LIFECYCLE_STAGES.length).toBe(17);
    expect(canTransitionProcurementStage('requisition', 'budget_validation')).toBe(true);
    expect(canTransitionProcurementStage('requisition', 'contract')).toBe(false);
    expect(canTransitionProcurementStage('evaluation', 'repeat_order')).toBe(true);
    expect(canTransitionProcurementStage('repeat_order', 'rfq')).toBe(true);
  });

  test('checks active organization membership and budget approval policies', () => {
    const org = {
      id: 'org_1',
      ownerUid: 'owner_1',
      name: 'Acme Import GmbH',
      orgType: 'buyer_enterprise' as const,
      country: 'Germany',
      verificationStatus: 'unverified_demo' as const,
      departments: ['Procurement'],
      branches: ['Hamburg'],
      memberUids: ['owner_1', 'mem_active_1'],
    };
    expect(isActiveOrgMemberClient(org, 'owner_1')).toBe(true);
    expect(isActiveOrgMemberClient(org, 'mem_active_1')).toBe(true);
    expect(isActiveOrgMemberClient(org, 'outsider_99')).toBe(false);

    expect(
      evaluateBudgetApprovalPolicy({
        budgetUsd: 5000,
        approvalThresholdUsd: 10000,
        departmentRemainingUsd: 50000,
      }).policyLabel,
    ).toBe('auto_eligible');
    expect(
      evaluateBudgetApprovalPolicy({
        budgetUsd: 15000,
        approvalThresholdUsd: 10000,
        departmentRemainingUsd: 50000,
      }).policyLabel,
    ).toBe('executive_approval_required');
    expect(
      evaluateBudgetApprovalPolicy({
        budgetUsd: 60000,
        approvalThresholdUsd: 10000,
        departmentRemainingUsd: 50000,
      }).policyLabel,
    ).toBe('over_budget');
  });

  test('includes all 18 structured Vietnam export industries', () => {
    expect(VIETNAM_18_INDUSTRIES.length).toBe(18);
    const ids = VIETNAM_18_INDUSTRIES.map((i) => i.id);
    expect(ids).toContain('coffee_tea');
    expect(ids).toContain('seafood');
    expect(ids).toContain('renewable_energy');
    expect(ids).toContain('oem_odm_manufacturing');
  });

  test('sanitizes CSV formula injection, deduplicates SKUs, and creates rollback snapshots', () => {
    const safe = sanitizeCsvCell('=CMD|"/C calc"!A0');
    expect(safe.sanitized).toBe(true);
    expect(safe.value.startsWith("'=")).toBe(true);

    const csv = [
      'sku,title,industryCode,moq,unit,fobPriceUsd,province',
      'SKU-1,Arabica Beans,IND-02,500,kg,5.2,Lâm Đồng',
      'SKU-1,Duplicate Beans,IND-02,500,kg,5.2,Lâm Đồng',
      'SKU-2,=HYPERLINK("bad"),IND-07,10,set,120,Bình Dương',
      ',Missing SKU,IND-08,10,pcs,20,HCMC',
    ].join('\n');

    const preview = previewProductCsvImport(csv, ['SKU-EXISTING']);
    expect(preview.validRows.length).toBe(2);
    expect(preview.duplicates.length).toBe(1);
    expect(preview.sanitizedCount).toBe(1);
    expect(preview.validRows[1].title.startsWith("'=")).toBe(true);

    const snap = createImportSnapshot('b1', [{ sku: 'OLD' }], 2);
    expect(snap.previousState.length).toBe(1);
    expect(snap.importedCount).toBe(2);
  });

  test('exposes all 6 ecosystem adapters strictly in sandbox_disabled mode', () => {
    const adapters = listEcosystemAdapters();
    expect(adapters.length).toBe(6);
    for (const a of adapters) {
      expect(a.liveSyncEnabled).toBe(false);
      const res = a.simulateSync('org', 'org_1');
      expect(res.mode).toBe('sandbox_disabled');
      expect(res.accepted).toBe(true);
    }
    expect(ECOSYSTEM_ADAPTERS.roar_coffee.displayName).toBe('ROAR Coffee');
  });
});

import { describe, expect, test } from 'bun:test';
import {
  clearEcosystemSyncHistory,
  ECOSYSTEM_ADAPTERS,
  getEcosystemSyncHistory,
  listEcosystemAdapters,
} from '../../src/lib/ecosystemAdapters';
import { ECOSYSTEM_ADAPTERS as LEGACY_ADAPTERS } from '../../src/integrations/ecosystemAdapters';
import {
  computeListingDataQualityScore,
  MASTER_BUSINESS_ENTITY_TYPES,
  MASTER_HS_CODE_REFERENCES,
  VIETNAM_18_INDUSTRIES,
  VIETNAM_EXPORT_PROVINCES,
} from '../../src/data/vietnamMasterData';
import {
  assertImportBatchOwner,
  generateProductCsvTemplate,
  previewProductCsvImport,
} from '../../src/lib/csvImporter';
import {
  buildPilotProgressSnapshot,
  BUSINESS_LIFECYCLE_GATES,
  PILOT_TARGET_GOALS,
  ROAR_COFFEE_PILOT_TEMPLATE,
  validatePilotFeedback,
} from '../../src/lib/pilotGovernance';
import { APP_RELEASE_CANDIDATE } from '../../src/lib/appVersion';
import { buildVersionPayload } from '../../server/aiSourcingHandler';

describe('Mega Prompt 05 — V5.8 Business Acceptance & V5.9 Market Pilot', () => {
  test('aligns server and client release candidate to v5.9.0-rc.1', () => {
    expect(APP_RELEASE_CANDIDATE).toBe('v5.9.0-rc.1');
    expect(buildVersionPayload().releaseCandidate).toBe('v5.9.0-rc.1');
  });

  test('unifies ecosystem adapters with idempotent sync replay, health checks, and ROAR Coffee pilot flag', async () => {
    clearEcosystemSyncHistory();
    const list = listEcosystemAdapters();
    expect(list.length).toBe(6);
    expect(LEGACY_ADAPTERS.length).toBe(6);
    expect(ECOSYSTEM_ADAPTERS.roar_coffee.isPilotSupplier).toBe(true);

    const health = ECOSYSTEM_ADAPTERS.nexo_erp.checkHealth();
    expect(health.ok).toBe(true);
    expect(health.liveSyncEnabled).toBe(false);

    const legacyHealth = await LEGACY_ADAPTERS[0].testConnection();
    expect(legacyHealth.mode).toBe('sandbox_disabled');

    const first = ECOSYSTEM_ADAPTERS.nexo_erp.simulateSync('purchase_order', 'po_100', 'idem_po_100');
    const replay = ECOSYSTEM_ADAPTERS.nexo_erp.simulateSync('purchase_order', 'po_100', 'idem_po_100');
    expect(first.replayed).toBeUndefined();
    expect(replay.replayed).toBe(true);
    expect(replay.externalRefId).toBe(first.externalRefId);
    expect(getEcosystemSyncHistory().length).toBe(1);
  });

  test('expands Vietnam master data governance with provinces, HS codes, entity types, and quality scoring', () => {
    expect(VIETNAM_18_INDUSTRIES.length).toBe(18);
    expect(VIETNAM_EXPORT_PROVINCES.length).toBeGreaterThanOrEqual(12);
    expect(MASTER_HS_CODE_REFERENCES.length).toBeGreaterThanOrEqual(10);
    expect(MASTER_BUSINESS_ENTITY_TYPES.length).toBeGreaterThanOrEqual(8);

    const high = computeListingDataQualityScore({
      sku: 'COF-001',
      title: 'Specialty Robusta Green Coffee Grade 1',
      industryCode: 'IND-02',
      hsCode: '0901.11',
      moq: 1000,
      unit: 'kg',
      fobPriceUsd: 4.5,
      province: 'Đắk Lắk',
      certificationsCount: 2,
    });
    expect(high.score).toBe(100);
    expect(high.grade).toBe('A');

    const low = computeListingDataQualityScore({ sku: 'X', title: 'Hi' });
    expect(low.grade).toBe('C');
    expect(low.missingFields.length).toBeGreaterThan(4);
  });

  test('validates CSV template generation, HS code scoring, invalid industry mapping, and cross-tenant rollback protection', () => {
    const template = generateProductCsvTemplate();
    const preview = previewProductCsvImport(template, [], 'authorized_pilot');
    expect(preview.validRows.length).toBe(3);
    expect(preview.averageQualityScore).toBeGreaterThanOrEqual(85);
    expect(preview.validRows[0].provenance).toBe('authorized_pilot');

    const badIndustry = previewProductCsvImport(
      'sku,title,industryCode,hsCode,moq,unit,fobPriceUsd,province\nSKU-9,Widget Item,IND-99,8479.89,10,pcs,12,HCMC',
    );
    expect(badIndustry.validRows[0].industryCode).toBe('IND-18');
    expect(badIndustry.issues.some((i) => i.code === 'INVALID_INDUSTRY')).toBe(true);

    expect(
      assertImportBatchOwner({ ownerUid: 'u1', orgId: 'org_a' }, 'u1', 'org_a'),
    ).toBe(true);
    expect(
      assertImportBatchOwner({ ownerUid: 'u1', orgId: 'org_a' }, 'u2', 'org_a'),
    ).toBe(false);
    expect(
      assertImportBatchOwner({ ownerUid: 'u1', orgId: 'org_a' }, 'u1', 'org_b'),
    ).toBe(false);
  });

  test('defines complete 19-stage business lifecycle acceptance checklist and honest pilot targets', () => {
    expect(BUSINESS_LIFECYCLE_GATES.length).toBe(19);
    expect(BUSINESS_LIFECYCLE_GATES[0].key).toBe('buyer_registration');
    expect(BUSINESS_LIFECYCLE_GATES[18].key).toBe('repeat_order');

    const snap = buildPilotProgressSnapshot({
      suppliersCount: 2,
      manufacturersCount: 1,
      buyersCount: 3,
      serviceProvidersCount: 0,
      sourcingPartnersCount: 0,
      productsCount: 12,
      rfqsCount: 4,
      completedSandboxWorkflows: 1,
    });
    expect(snap.find((r) => r.id === 'suppliers')?.target).toBe(PILOT_TARGET_GOALS.suppliers);
    expect(snap.find((r) => r.id === 'suppliers')?.actual).toBe(2);
    expect(snap.find((r) => r.id === 'products')?.target).toBe(200);
    expect(ROAR_COFFEE_PILOT_TEMPLATE.verificationStatus).toBe('pending_verification');
    expect(ROAR_COFFEE_PILOT_TEMPLATE.provenance).toBe('sandbox');
  });

  test('validates and sanitizes pilot feedback entries', () => {
    expect(
      validatePilotFeedback({
        category: 'bug',
        severity: 'high',
        module: 'TradeRoom',
        summary: 'short',
        reporterUid: 'u1',
      }).ok,
    ).toBe(false);

    const ok = validatePilotFeedback({
      category: 'ux',
      severity: 'medium',
      module: 'EnterpriseCenter',
      summary: 'Need clearer <script> label on budget threshold',
      reporterUid: 'u1',
    });
    expect(ok.ok).toBe(true);
    expect(ok.entry?.summary).not.toContain('<');
    expect(ok.entry?.summary).not.toContain('>');
  });
});

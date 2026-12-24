import { describe, expect, it } from 'bun:test';
import { getCompanyLogoUrl } from '../../src/lib/companyLogos';
import {
  buildPilotProgressSnapshot,
  canTransitionFeedbackStatus,
  ROAR_COFFEE_PILOT_TEMPLATE,
  validatePilotFeedback,
} from '../../src/lib/pilotGovernance';
import { canSafelyRollbackBatch } from '../../src/lib/csvImporter';

describe('Mega Prompt 06 — Stabilization, Data Integrity & Pilot Readiness', () => {
  it('disables third-party Google favicon lookups to prevent public 404 errors', () => {
    expect(getCompanyLogoUrl('vinamilk.com.vn')).toBe('');
    expect(getCompanyLogoUrl('nonexistent-factory.vn')).toBe('');
  });

  it('never reports unavailable pilot metrics as zero or marks demo data as live', () => {
    const rows = buildPilotProgressSnapshot({
      suppliersCount: 5,
      manufacturersCount: 2,
      buyersCount: 3,
      serviceProvidersCount: null,
      sourcingPartnersCount: { count: null, source: 'unavailable', note: 'Admin required' },
      productsCount: { count: 20, source: 'demo_data' },
      rfqsCount: { count: 4, source: 'firestore_aggregate' },
      completedSandboxWorkflows: 2,
      lastUpdatedIso: '2026-12-24T00:00:00.000Z',
    });

    const services = rows.find((r) => r.id === 'services')!;
    expect(services.actual).toBeNull();
    expect(services.availability).toBe('unavailable');
    expect(services.pct).toBeNull();
    expect(services.isLiveSource).toBe(false);

    const partners = rows.find((r) => r.id === 'partners')!;
    expect(partners.actual).toBeNull();
    expect(partners.source).toBe('unavailable');
    expect(partners.isLiveSource).toBe(false);

    const products = rows.find((r) => r.id === 'products')!;
    expect(products.source).toBe('demo_data');
    expect(products.isLiveSource).toBe(false);

    const rfqs = rows.find((r) => r.id === 'rfqs')!;
    expect(rfqs.source).toBe('firestore_aggregate');
    expect(rfqs.isLiveSource).toBe(true);
    expect(rfqs.lastUpdatedIso).toBe('2026-12-24T00:00:00.000Z');
  });

  it('enforces ROAR Coffee pilot honesty without unverified ownership or certificate assumptions', () => {
    expect(ROAR_COFFEE_PILOT_TEMPLATE.verificationStatus).toBe('pending_verification');
    expect(ROAR_COFFEE_PILOT_TEMPLATE.provenance).toBe('sandbox');
    expect(ROAR_COFFEE_PILOT_TEMPLATE.unverifiedAssumptionsBlocked.length).toBeGreaterThanOrEqual(3);
  });

  it('validates pilot feedback HTTPS attachments and lifecycle state transitions', () => {
    const badScheme = validatePilotFeedback({
      category: 'bug',
      severity: 'high',
      module: 'B2B',
      summary: 'Button overlaps header on narrow mobile.',
      reporterUid: 'user_1',
      attachmentUrl: 'javascript:alert(1)',
    });
    expect(badScheme.ok).toBe(false);

    const httpOnly = validatePilotFeedback({
      category: 'bug',
      severity: 'medium',
      module: 'B2B',
      summary: 'Button overlaps header on narrow mobile.',
      reporterUid: 'user_1',
      attachmentUrl: 'http://example.com/screen.png',
    });
    expect(httpOnly.ok).toBe(false);

    const ok = validatePilotFeedback({
      category: 'ux',
      severity: 'critical',
      module: 'MarketPilotCenter',
      summary: '<script>Mobile table clipping detected.</script>',
      reporterUid: 'user_1',
      orgId: 'org_pilot_a',
      attachmentUrl: 'https://example.com/screen.png',
    });
    expect(ok.ok).toBe(true);
    expect(ok.entry!.status).toBe('submitted');
    expect(ok.entry!.auditHistory.length).toBe(1);
    expect(ok.entry!.summary).not.toContain('<');

    expect(canTransitionFeedbackStatus('submitted', 'reviewed')).toBe(true);
    expect(canTransitionFeedbackStatus('reviewed', 'assigned')).toBe(true);
    expect(canTransitionFeedbackStatus('assigned', 'in_progress')).toBe(true);
    expect(canTransitionFeedbackStatus('in_progress', 'resolved')).toBe(true);
    expect(canTransitionFeedbackStatus('resolved', 'closed')).toBe(true);
    expect(canTransitionFeedbackStatus('submitted', 'resolved')).toBe(false);
    expect(canTransitionFeedbackStatus('closed', 'submitted')).toBe(false);
  });

  it('blocks CSV rollback when already rolled back or when SKUs were edited later', () => {
    expect(canSafelyRollbackBatch({ status: 'rolled_back' }, ['SKU-1'], []).allowed).toBe(false);

    const conflict = canSafelyRollbackBatch(
      { status: 'committed' },
      ['SKU-1', 'SKU-2'],
      ['sku-2', 'SKU-9'],
    );
    expect(conflict.allowed).toBe(false);
    expect(conflict.conflictingSkus).toEqual(['sku-2']);

    const clean = canSafelyRollbackBatch({ status: 'committed' }, ['SKU-1'], ['SKU-9']);
    expect(clean.allowed).toBe(true);
    expect(clean.conflictingSkus).toEqual([]);
  });
});

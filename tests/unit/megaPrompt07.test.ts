import { describe, expect, it } from 'bun:test';
import fs from 'fs';
import {
  countDistinctApprovedPartners,
  countDistinctServiceProviderOrgs,
  filterSuppliersByCohortRecords,
  validatePilotCohortRecord,
  type PilotCohortRecord,
} from '../../src/lib/pilotGovernance';
import { APP_RELEASE_CANDIDATE, APP_SEMVER, APP_VERSION } from '../../src/lib/appVersion';
import { APP_VERSION as SERVER_APP_VERSION } from '../../server/aiSourcingHandler';

describe('Mega Prompt 07 — Explicit Pilot Cohorts, Distinct KPIs & Release Consistency', () => {
  it('filters suppliers strictly by explicit cohort records (ignores pilot_ ID prefixes)', () => {
    const suppliers = [
      { id: 'pilot_prefix_only', name: 'Fake Prefix Only' },
      { id: 'sup_real_approved', name: 'Approved Cohort Supplier' },
      { id: 'sup_pending', name: 'Pending Cohort Supplier' },
    ];
    const records: PilotCohortRecord[] = [
      {
        id: 'c1_sup_real_approved',
        pilotCohortId: 'v59_pilot',
        organizationId: 'sup_real_approved',
        participantType: 'supplier',
        invitationStatus: 'accepted',
        approvalStatus: 'approved',
        joinedAtIso: '2026-12-24T00:00:00Z',
        active: true,
        dataProvenance: 'pilot_cohort',
        verificationStatus: 'pending_verification',
        authorizedAdminUid: 'adminUid',
      },
      {
        id: 'c1_sup_pending',
        pilotCohortId: 'v59_pilot',
        organizationId: 'sup_pending',
        participantType: 'supplier',
        invitationStatus: 'invited',
        approvalStatus: 'pending',
        joinedAtIso: '2026-12-24T00:00:00Z',
        active: true,
        dataProvenance: 'pilot_cohort',
        verificationStatus: 'pending_verification',
        authorizedAdminUid: 'adminUid',
      },
    ];
    const matched = filterSuppliersByCohortRecords(suppliers, records);
    expect(matched.map((s) => s.id)).toEqual(['sup_real_approved']);
  });

  it('counts distinct service-provider organizations instead of service listings', () => {
    const count = countDistinctServiceProviderOrgs([
      { ownerUid: 'orgA', providerName: 'SGS Vietnam' },
      { ownerUid: 'orgA', providerName: 'SGS Vietnam' },
      { ownerUid: 'orgB', providerName: 'VietLog Freight' },
      { ownerUid: '', providerName: 'Customs Pro' },
    ]);
    expect(count).toBe(3);
  });

  it('counts distinct approved sourcing partners and excludes pending/rejected', () => {
    const count = countDistinctApprovedPartners([
      { id: 'p1', ownerUid: 'u1', approvalStatus: 'approved' },
      { id: 'p2', ownerUid: 'u1', approvalStatus: 'approved' },
      { id: 'p3', ownerUid: 'u2', approvalStatus: 'pending' },
      { id: 'p4', ownerUid: 'u3', approvalStatus: 'rejected' },
      { id: 'p5', ownerUid: 'u4', approvalStatus: 'approved' },
    ]);
    expect(count).toBe(2);
  });

  it('blocks marking unverified cohort record as real_verified', () => {
    const invalid = validatePilotCohortRecord({
      pilotCohortId: 'v59_pilot',
      organizationId: 'sup_1',
      participantType: 'supplier',
      invitationStatus: 'accepted',
      approvalStatus: 'approved',
      dataProvenance: 'real_verified',
      verificationStatus: 'pending_verification',
      authorizedAdminUid: 'admin1',
    });
    expect(invalid.ok).toBe(false);

    const valid = validatePilotCohortRecord({
      pilotCohortId: 'v59_pilot',
      organizationId: 'sup_1',
      participantType: 'supplier',
      invitationStatus: 'accepted',
      approvalStatus: 'approved',
      dataProvenance: 'real_verified',
      verificationStatus: 'verified',
      authorizedAdminUid: 'admin1',
    });
    expect(valid.ok).toBe(true);
    expect(valid.record?.id).toBe('v59_pilot_sup_1');
  });

  it('keeps package.json, appVersion.ts, and server handler version metadata aligned', () => {
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { version: string };
    expect(pkg.version).toBe(APP_SEMVER);
    expect(APP_VERSION).toBe(`v${APP_SEMVER}`);
    expect(SERVER_APP_VERSION).toBe(APP_SEMVER);
    expect(APP_RELEASE_CANDIDATE).toBe('v5.9.0-rc.1');
  });
});

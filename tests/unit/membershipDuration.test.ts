import { describe, expect, it } from 'bun:test';
import {
  computeExpiryDateIso,
  DEFAULT_MEMBERSHIP_DURATION,
  isMembershipDuration,
  normalizeMembershipDuration,
} from '../../src/lib/membershipDuration';

describe('SMP15 — Storefront membership term regression', () => {
  it('uses the same 12-month preview for no supplier and missing/invalid legacy terms', () => {
    const getTerm = (supplier: { membershipDurationMonths?: number } | null) => supplier?.membershipDurationMonths;
    const invalid: unknown[] = [getTerm(null), getTerm({}), undefined, null, NaN, Infinity, 0, -3, 1, 4, '6', '12 months', {}, true];
    for (const value of invalid) {
      expect(isMembershipDuration(value)).toBe(false);
      expect(normalizeMembershipDuration(value)).toBe(DEFAULT_MEMBERSHIP_DURATION);
      expect(computeExpiryDateIso(value, new Date('2026-01-15T12:00:00Z'))).toBe('2027-01-15');
    }
  });

  it('preserves every valid membership term and produces a valid ISO expiration date', () => {
    const expected = [[3, '2026-04-15'], [6, '2026-07-15'], [12, '2027-01-15'], [24, '2028-01-15'], [36, '2029-01-15']] as const;
    for (const [term, expiry] of expected) {
      expect(isMembershipDuration(term)).toBe(true);
      expect(normalizeMembershipDuration(term)).toBe(term);
      expect(computeExpiryDateIso(term, new Date('2026-01-15T12:00:00Z'))).toBe(expiry);
    }
  });

  it('clamps end-of-month dates and leap days instead of spilling into the following month', () => {
    expect(computeExpiryDateIso(3, new Date('2026-01-31T23:59:59Z'))).toBe('2026-04-30');
    expect(computeExpiryDateIso(6, new Date('2027-08-31T12:00:00Z'))).toBe('2028-02-29');
    expect(computeExpiryDateIso(12, new Date('2028-02-29T00:00:00Z'))).toBe('2029-02-28');
  });
});

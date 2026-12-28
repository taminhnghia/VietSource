/** Supported storefront renewal terms. This default is a preview, not a migration. */
export type MembershipDuration = 3 | 6 | 12 | 24 | 36;
export const DEFAULT_MEMBERSHIP_DURATION: MembershipDuration = 12;

export function isMembershipDuration(value: unknown): value is MembershipDuration {
  return value === 3 || value === 6 || value === 12 || value === 24 || value === 36;
}

export function normalizeMembershipDuration(value: unknown): MembershipDuration {
  return isMembershipDuration(value) ? value : DEFAULT_MEMBERSHIP_DURATION;
}

/** Calculate an ISO calendar date in UTC, clamping to the final day of short months. */
export function computeExpiryDateIso(value: unknown, now = new Date()): string {
  const months = normalizeMembershipDuration(value);
  const expires = new Date(now.getTime());
  const day = expires.getUTCDate();
  expires.setUTCDate(1);
  expires.setUTCMonth(expires.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(expires.getUTCFullYear(), expires.getUTCMonth() + 1, 0)).getUTCDate();
  expires.setUTCDate(Math.min(day, lastDay));
  return expires.toISOString().slice(0, 10);
}

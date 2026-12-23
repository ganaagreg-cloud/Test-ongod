import type { AdminSubscriptionDto } from '@ongod/shared';

/**
 * What a row of the payments list means for the member (ADR-0126). The stored status alone is
 * not enough: EXPIRED is both "never paid, the 15-minute payment time ran out" and "paid, the
 * access period is over". Access was granted exactly when startsAt is set.
 */
export type PaymentState =
  | 'PENDING_PAYMENT'
  | 'ACCESS_ACTIVE'
  | 'ACCESS_ENDED'
  | 'UNPAID_EXPIRED'
  | 'REVOKED'
  | 'CANCELLED'
  | 'PAYMENT_SUBMITTED'
  | 'REJECTED';

export function paymentState(s: Pick<AdminSubscriptionDto, 'status' | 'startsAt'>): PaymentState {
  switch (s.status) {
    case 'ACTIVE':
      return 'ACCESS_ACTIVE';
    case 'EXPIRED':
      return s.startsAt ? 'ACCESS_ENDED' : 'UNPAID_EXPIRED';
    default:
      return s.status;
  }
}

/**
 * How the access came. NONE covers three cases: an admin grant and an admin's free gift code
 * (both 0 ₮), and a gift a member bought with QPay and someone redeemed (the gift's price).
 */
export type PaymentSource = 'WIRE' | 'MOCK' | 'FREE' | 'GIFT';

export function paymentSource(
  s: Pick<AdminSubscriptionDto, 'paymentProvider' | 'amountMnt'>,
): PaymentSource {
  if (s.paymentProvider !== 'NONE') return s.paymentProvider;
  return s.amountMnt > 0 ? 'GIFT' : 'FREE';
}

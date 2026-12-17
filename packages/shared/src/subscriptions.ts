import { z } from 'zod';

// /v1/plans and /v1/subscriptions (SPEC D). Portal only: the mobile apps never call these.

/** An unpaid gift expires after this many days (SPEC J). */
export const PENDING_PAYMENT_TTL_DAYS = 7;
/**
 * An unpaid plan request (the payment page) expires after this many minutes (ADR-0119). The Wire
 * payment intent gets the same deadline, so the QPay invoice closes with it.
 */
export const PENDING_PAYMENT_TTL_MINUTES = 15;
export const REMINDER_DAYS_BEFORE_END = 14;

/**
 * Every status a row can have. PAYMENT_SUBMITTED and REJECTED belonged to the removed
 * bank-transfer path (ADR-0046): nothing creates them, but an old row still parses.
 */
export const subscriptionStatusSchema = z.enum([
  'PENDING_PAYMENT',
  'PAYMENT_SUBMITTED',
  'ACTIVE',
  'EXPIRED',
  'REJECTED',
  'CANCELLED',
  'REVOKED',
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const planSchema = z.object({
  id: z.string(),
  name: z.string(),
  durationDays: z.number().int().positive(),
  priceMnt: z.number().int().nonnegative(),
});
export type PlanDto = z.infer<typeof planSchema>;
export const plansResponseSchema = z.object({
  plans: z.array(planSchema),
  /** False while payments are off (store review before launch, ADR-0072): plans are shown, not sold. */
  paymentsOpen: z.boolean().default(true),
});

export const subscriptionSchema = z.object({
  id: z.string(),
  status: subscriptionStatusSchema,
  /** ONG-XXXXX: the request's reference code. */
  referenceCode: z.string(),
  amountMnt: z.number().int().nonnegative(),
  plan: planSchema.pick({ id: true, name: true, durationDays: true }),
  startsAt: z.iso.datetime().nullable(),
  endsAt: z.iso.datetime().nullable(),
  /** WIRE = QPay through Wire, MOCK = development checkout, NONE = a manual grant (or an old row). */
  paymentProvider: z.enum(['WIRE', 'MOCK', 'NONE']),
  /** Where to pay; only while the request is PENDING_PAYMENT. */
  checkoutUrl: z.string().nullable(),
  /** When an unpaid request stops being payable (ADR-0119); null once it is not PENDING_PAYMENT. */
  expiresAt: z.iso.datetime().nullable().optional(),
  createdAt: z.iso.datetime(),
});
export type SubscriptionDto = z.infer<typeof subscriptionSchema>;

export const createSubscriptionRequestSchema = z.object({ planId: z.string().min(1).max(64) });
export const createSubscriptionResponseSchema = z.object({ subscription: subscriptionSchema });

export const currentSubscriptionResponseSchema = z.object({
  /** The open request if there is one, else the latest subscription, else null. */
  subscription: subscriptionSchema.nullable(),
  accessUntil: z.iso.datetime().nullable(),
});

export const subscriptionParamsSchema = z.object({ id: z.string().min(1).max(64) });

/** POST /v1/subscriptions/:id/mock (development only): the mock checkout's two buttons. */
export const mockPaymentRequestSchema = z.object({ outcome: z.enum(['success', 'cancel']) });

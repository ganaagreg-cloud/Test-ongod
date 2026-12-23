import { z } from 'zod';

// ADR-0120: watch time for members, and the owner's running costs on the admin dashboard.

// ---- Renewals (VPS, domain, ...) typed in by hand ----

export const renewalKindSchema = z.enum(['SERVER', 'DOMAIN', 'SERVICE', 'OTHER']);
export type RenewalKind = z.infer<typeof renewalKindSchema>;

export const renewalSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: renewalKindSchema,
  costMnt: z.number().int().nullable(),
  /** Set instead of `costMnt` when the bill is in US dollars, in cents (ADR-0127). */
  costUsdCents: z.number().int().nullable(),
  periodMonths: z.number().int().nullable(),
  /**
   * The next date to pay. For an `autoPay` row whose stored date has passed, the server rolls it
   * forward by whole periods to the next one (ADR-0122).
   */
  dueAt: z.iso.datetime(),
  /** Charged by itself every period (card on file): never overdue, no "paid" button. */
  autoPay: z.boolean(),
  remindDaysBefore: z.number().int(),
  note: z.string().nullable(),
  /** Whole days until `dueAt` (negative = overdue), counted from now. */
  daysLeft: z.number().int(),
  /** ok, soon (inside the reminder window) or overdue. */
  state: z.enum(['ok', 'soon', 'overdue']),
});
export type RenewalDto = z.infer<typeof renewalSchema>;

export const renewalsResponseSchema = z.object({ renewals: z.array(renewalSchema) });
export const renewalResponseSchema = z.object({ renewal: renewalSchema });

const nullableText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(max).nullable(),
  );

/** A row has one price: in ₮ or in US cents, never both (ADR-0127). */
const costMntField = z.number().int().min(0).max(1_000_000_000).nullable();
const costUsdCentsField = z.number().int().min(0).max(100_000_000).nullable();
const onePrice = (v: { costMnt?: number | null; costUsdCents?: number | null }) =>
  v.costMnt == null || v.costUsdCents == null;
const onePriceError = { message: 'costMnt or costUsdCents, not both' };

export const createRenewalRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    kind: renewalKindSchema.default('OTHER'),
    costMnt: costMntField.default(null),
    costUsdCents: costUsdCentsField.default(null),
    periodMonths: z.number().int().min(1).max(120).nullable().default(12),
    /** A date (YYYY-MM-DD, Ulaanbaatar) or a full ISO time. */
    dueAt: z.union([z.iso.date(), z.iso.datetime()]),
    autoPay: z.boolean().default(false),
    remindDaysBefore: z.number().int().min(0).max(365).default(14),
    note: nullableText(500).default(null),
  })
  .refine(onePrice, onePriceError);
export type CreateRenewalRequest = z.input<typeof createRenewalRequestSchema>;

export const updateRenewalRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    kind: renewalKindSchema,
    costMnt: costMntField,
    costUsdCents: costUsdCentsField,
    periodMonths: z.number().int().min(1).max(120).nullable(),
    dueAt: z.union([z.iso.date(), z.iso.datetime()]),
    autoPay: z.boolean(),
    remindDaysBefore: z.number().int().min(0).max(365),
    note: nullableText(500),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'nothing to change' })
  .refine(onePrice, onePriceError);
export type UpdateRenewalRequest = z.input<typeof updateRenewalRequestSchema>;

// ---- GET /v1/admin/ops: Bunny billing, the server, renewals and the warnings ----

export const bunnyBillingSchema = z.object({
  /** USD, as Bunny reports it. */
  balanceUsd: z.number(),
  thisMonthChargesUsd: z.number(),
  /** Balance divided by this month's average daily charge; null when nothing was charged yet. */
  daysLeft: z.number().int().nullable(),
  /** Main parts of this month's charges, USD. */
  breakdown: z.object({
    trafficUsd: z.number(),
    storageUsd: z.number(),
    streamUsd: z.number(),
    otherUsd: z.number(),
  }),
  fetchedAt: z.iso.datetime(),
});
export type BunnyBillingDto = z.infer<typeof bunnyBillingSchema>;

export const serverStatsSchema = z.object({
  cpuCount: z.number().int(),
  /** 1, 5 and 15 minute load averages. */
  load: z.tuple([z.number(), z.number(), z.number()]),
  memTotalBytes: z.number(),
  memUsedBytes: z.number(),
  /** null when the disk could not be read. */
  diskTotalBytes: z.number().nullable(),
  diskUsedBytes: z.number().nullable(),
  uptimeSec: z.number().int(),
  appUptimeSec: z.number().int(),
});
export type ServerStatsDto = z.infer<typeof serverStatsSchema>;

export const opsAlertSchema = z.object({
  kind: z.enum(['bunnyLow', 'bunnyError', 'disk', 'memory', 'renewal']),
  level: z.enum(['warning', 'danger']),
  /** For renewals: the renewal id. */
  ref: z.string().nullable(),
});
export type OpsAlert = z.infer<typeof opsAlertSchema>;

export const opsResponseSchema = z.object({
  bunny: z.discriminatedUnion('status', [
    z.object({ status: z.literal('ok'), billing: bunnyBillingSchema }),
    /** BUNNY_ACCOUNT_API_KEY is not set. */
    z.object({ status: z.literal('notConfigured') }),
    /** Bunny did not answer, or refused the key. */
    z.object({ status: z.literal('error'), code: z.string() }),
  ]),
  /** Warn when the balance is under this (USD), from BUNNY_LOW_BALANCE_USD. */
  bunnyLowBalanceUsd: z.number(),
  /** ₮ per USD used for the ₮ figures (USD_TO_MNT), an owner-set rate, not a live one. */
  usdToMnt: z.number(),
  server: serverStatsSchema,
  renewals: z.array(renewalSchema),
  /** Members' playback in the last 30 days (ADR-0120). */
  listening: z.object({
    listeners30Days: z.number().int(),
    totalSec30Days: z.number().int(),
    /** Per listener and month (30 days); the Bunny cost model guessed 6 hours. */
    averagePerListenerSec: z.number().int(),
  }),
  alerts: z.array(opsAlertSchema),
});
export type OpsDto = z.infer<typeof opsResponseSchema>;

import { z } from 'zod';

/**
 * Bunny account billing, read-only (ADR-0120). Facts: docs/research/R-bunny-billing-api.md.
 *
 *   GET https://api.bunny.net/billing   header AccessKey = an account API key (Billing.Read)
 *
 * Answers in USD. Only the fields below are read; anything else Bunny adds is ignored.
 */

const num = z.number().catch(0);

const billingSchema = z.object({
  Balance: z.number(),
  ThisMonthCharges: num,
  MonthlyChargesEUTraffic: num,
  MonthlyChargesUSTraffic: num,
  MonthlyChargesASIATraffic: num,
  MonthlyChargesAFTraffic: num,
  MonthlyChargesSATraffic: num,
  MonthlyChargesStorage: num,
  MonthlyChargesTranscribe: num,
  MonthlyChargesPremiumEncoding: num,
  MonthlyChargesDrm: num,
});

export interface BunnyBilling {
  balanceUsd: number;
  thisMonthChargesUsd: number;
  trafficUsd: number;
  storageUsd: number;
  streamUsd: number;
}

export class BunnyBillingError extends Error {
  constructor(readonly code: 'BUNNY_UNAUTHORIZED' | 'BUNNY_UNAVAILABLE' | 'BUNNY_BAD_ANSWER') {
    super(code);
  }
}

export type BunnyBillingClient = () => Promise<BunnyBilling>;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function createBunnyBillingClient(opts: {
  apiKey: string;
  /** Only tests change these. */
  baseUrl?: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}): BunnyBillingClient {
  const base = opts.baseUrl ?? 'https://api.bunny.net';
  const doFetch = opts.fetch ?? fetch;
  return async () => {
    let res: Response;
    try {
      res = await doFetch(`${base}/billing`, {
        headers: { AccessKey: opts.apiKey, accept: 'application/json' },
        signal: AbortSignal.timeout(opts.timeoutMs ?? 8000),
      });
    } catch {
      throw new BunnyBillingError('BUNNY_UNAVAILABLE');
    }
    if (res.status === 401 || res.status === 403) throw new BunnyBillingError('BUNNY_UNAUTHORIZED');
    if (!res.ok) throw new BunnyBillingError('BUNNY_UNAVAILABLE');
    const parsed = billingSchema.safeParse(await res.json().catch(() => null));
    if (!parsed.success) throw new BunnyBillingError('BUNNY_BAD_ANSWER');
    const b = parsed.data;
    const trafficUsd =
      b.MonthlyChargesEUTraffic +
      b.MonthlyChargesUSTraffic +
      b.MonthlyChargesASIATraffic +
      b.MonthlyChargesAFTraffic +
      b.MonthlyChargesSATraffic;
    return {
      balanceUsd: round2(b.Balance),
      thisMonthChargesUsd: round2(b.ThisMonthCharges),
      trafficUsd: round2(trafficUsd),
      storageUsd: round2(b.MonthlyChargesStorage),
      streamUsd: round2(
        b.MonthlyChargesTranscribe + b.MonthlyChargesPremiumEncoding + b.MonthlyChargesDrm,
      ),
    };
  };
}

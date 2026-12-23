import { SIGNATURE_HEADER, Webhooks, Wire } from '@buildry-wire/wire';
import type { Env } from '../env';

/** Wire (api.wire.mn): the payment gateway; QPay is one of its operators (ADR-0041, [[R-wire-qpay-gateway]]). */

export { SIGNATURE_HEADER };

export interface WireIntent {
  id: string;
  status: string;
  /** In the unit `toMinor` produces. */
  amount: number;
  livemode: boolean;
}

export interface WireGateway {
  /** Creates the payment intent and the hosted checkout page; safe to repeat for one subscription. */
  createCheckout(input: {
    subscriptionId: string;
    amountMnt: number;
    description: string;
    successUrl: string;
    cancelUrl: string;
    /** The intent is cancelled by Wire at this moment if unpaid, which closes the QPay invoice (ADR-0119). */
    expiresAt?: Date;
  }): Promise<{ paymentIntentId: string; checkoutUrl: string }>;
  retrieveIntent(id: string): Promise<WireIntent>;
}

/**
 * TEMPORARY WORKAROUND (reported by the owner, 2026-09-25, on dearlove.mn): Wire's docs say MNT
 * amounts are minor units (x100), but a real live QPay checkout charged the raw number: 10000
 * sent for a 100 MNT price made a 10,000 MNT invoice. Until Wire confirms a fix we send whole
 * MNT so real charges match our prices. Used both when creating the intent and when checking the
 * amount of a paid one, so the two can never disagree.
 * LAUNCH GATE: make one small live payment and check the charged amount on the bank statement.
 * If Wire has fixed it, switch to `Math.round(mnt) * 100` (flipping it too early silently
 * undercharges 100 times).
 */
export const toMinor = (mnt: number) => Math.round(mnt);

export const isSucceeded = (intent: Pick<WireIntent, 'status'>) => intent.status === 'succeeded';
export const isDead = (intent: Pick<WireIntent, 'status'>) =>
  intent.status === 'canceled' || intent.status === 'failed';

/**
 * Wire accepts `expires_at` from 5 minutes to 24 hours ahead (else 400 expires_at_invalid,
 * docs.wire.mn, read 2026-12-17). A retry that comes late is moved to the earliest allowed time.
 */
const MIN_EXPIRY_MS = 5 * 60_000 + 30_000;
const MAX_EXPIRY_MS = 24 * 3_600_000 - 60_000;
export const wireExpiresAt = (deadline: Date, now = Date.now()) =>
  Math.floor(
    Math.min(Math.max(deadline.getTime(), now + MIN_EXPIRY_MS), now + MAX_EXPIRY_MS) / 1000,
  );

/** The real gateway, or null when no API key is set (development: the mock checkout is used). */
export function createWireGateway(
  env: Pick<Env, 'WIRE_API_KEY' | 'WIRE_ALLOWED_OPERATORS'>,
  log?: { warn: (obj: object, msg: string) => void },
): WireGateway | null {
  if (!env.WIRE_API_KEY) return null;
  const wire = new Wire(env.WIRE_API_KEY, { timeoutMs: 15_000, maxRetries: 2 });
  return {
    async createCheckout(input) {
      // `tag` keeps the idempotency keys of the fallback apart from the first try: the same key
      // with a different body would be refused by Wire.
      const createIntent = (expiresAt: Date | undefined, tag: string) =>
        wire.paymentIntents.create({
          amount: toMinor(input.amountMnt),
          currency: 'MNT',
          ...(env.WIRE_ALLOWED_OPERATORS.length > 0
            ? { allowed_operators: env.WIRE_ALLOWED_OPERATORS }
            : {}),
          metadata: {
            subscription_id: input.subscriptionId,
            description: input.description.slice(0, 200),
          },
          // Not in the SDK's types yet; the SDK sends every field of the body as given.
          ...(expiresAt ? { expires_at: wireExpiresAt(expiresAt) } : {}),
          idempotencyKey: `pi-${input.subscriptionId}${tag}`,
        } as Parameters<typeof wire.paymentIntents.create>[0]);

      let intent: Awaited<ReturnType<typeof createIntent>>;
      let tag = '';
      try {
        intent = await createIntent(input.expiresAt, '');
      } catch (err) {
        // ADR-0125: the 15-minute deadline must never stop a payment. If Wire refuses the intent
        // with `expires_at` (seen on the live key, 2026-12-21), try once more without it; Wire's
        // default lifetime (1 hour) applies and our own 15-minute limit still holds on our side.
        if (!input.expiresAt) throw err;
        log?.warn(
          { err, subscriptionId: input.subscriptionId },
          'wire refused expires_at; retrying without it',
        );
        tag = '-noexp';
        intent = await createIntent(undefined, tag);
      }
      const session = await wire.request<{ id: string; url: string }>(
        'POST',
        '/v1/checkout/sessions',
        {
          body: {
            payment_intent: intent.id,
            success_url: input.successUrl,
            cancel_url: input.cancelUrl,
          },
          idempotencyKey: `cs-${input.subscriptionId}${tag}`,
        },
      );
      return { paymentIntentId: intent.id, checkoutUrl: session.url };
    },
    async retrieveIntent(id) {
      const intent = await wire.paymentIntents.retrieve(id);
      return {
        id: intent.id,
        status: intent.status,
        amount: intent.amount,
        livemode: intent.livemode,
      };
    },
  };
}

export interface VerifiedWebhook {
  eventId: string;
  type: string;
  /** The payment intent the event is about, if the payload carries one. */
  intentId: string | null;
}

/** Checks the signature on the RAW body (the SDK does the HMAC), then reads what we need. Throws if it is wrong. */
export function verifyWebhook(rawBody: string, header: string, secret: string): VerifiedWebhook {
  const event = new Webhooks().verify(rawBody, header, secret);
  const object = (event.data as { object?: { id?: unknown } }).object ?? event.data;
  const id = (object as { id?: unknown }).id;
  return { eventId: event.id, type: event.type, intentId: typeof id === 'string' ? id : null };
}

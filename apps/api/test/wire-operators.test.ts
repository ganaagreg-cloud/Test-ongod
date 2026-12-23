import assert from 'node:assert/strict';
import { test } from 'vitest';
import { createWireGateway, wireExpiresAt } from '../src/payments/wire';

// ADR-0084: an empty WIRE_ALLOWED_OPERATORS sends no allowed_operators (Wire uses all enabled).
async function bodyOfFirstWireCall(operators: string[], expiresAt?: Date) {
  const realFetch = globalThis.fetch;
  let sent: Record<string, unknown> | undefined;
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    sent ??= JSON.parse(String(init?.body ?? '{}'));
    return new Response('{"error":{"message":"stop"}}', { status: 400 });
  }) as typeof fetch;
  try {
    const wire = createWireGateway({
      WIRE_API_KEY: 'sk_test_x',
      WIRE_ALLOWED_OPERATORS: operators,
    });
    await wire!
      .createCheckout({
        amountMnt: 100,
        subscriptionId: 's1',
        description: 'd',
        successUrl: 'https://x/s',
        cancelUrl: 'https://x/c',
        ...(expiresAt ? { expiresAt } : {}),
      })
      .catch(() => undefined);
  } finally {
    globalThis.fetch = realFetch;
  }
  return sent;
}

test('no operator list is sent when none is configured', async () => {
  const body = await bodyOfFirstWireCall([]);
  assert.ok(body, 'Wire was not called');
  assert.equal('allowed_operators' in body, false);
});

test('the configured operator ids are sent', async () => {
  const body = await bodyOfFirstWireCall(['qpay']);
  assert.deepEqual(body?.allowed_operators, ['qpay']);
});

// ADR-0119: the payment intent closes with our 15-minute limit, so the QPay invoice does too.
test('the payment deadline is sent as expires_at in unix seconds', async () => {
  const deadline = new Date(Date.now() + 15 * 60_000);
  const body = await bodyOfFirstWireCall([], deadline);
  assert.equal(body?.expires_at, Math.floor(deadline.getTime() / 1000));
});

test('expires_at stays inside what Wire accepts (5 minutes to 24 hours ahead)', () => {
  const now = Date.parse('2026-12-17T10:00:00Z');
  const s = (ms: number) => Math.floor(ms / 1000);
  // A late retry: the deadline is 2 minutes away, so the earliest allowed time is used.
  assert.equal(wireExpiresAt(new Date(now + 2 * 60_000), now), s(now + 5.5 * 60_000));
  assert.equal(wireExpiresAt(new Date(now + 15 * 60_000), now), s(now + 15 * 60_000));
  assert.equal(
    wireExpiresAt(new Date(now + 48 * 3_600_000), now),
    s(now + 24 * 3_600_000 - 60_000),
  );
});

// ADR-0125: Wire refusing `expires_at` must not stop the payment.
async function wireCalls(firstIntentStatus: number, expiresAt?: Date) {
  const realFetch = globalThis.fetch;
  const calls: { url: string; key: string | undefined; body: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (url: unknown, init?: { body?: unknown; headers?: unknown }) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({
      url: String(url),
      key: headers['Idempotency-Key'],
      body: JSON.parse(String(init?.body ?? '{}')),
    });
    if (String(url).endsWith('/v1/checkout/sessions')) {
      return new Response('{"id":"cs_1","url":"https://pay.example/cs_1"}', { status: 200 });
    }
    const intents = calls.filter((c) => c.url.endsWith('/v1/payment_intents')).length;
    if (intents === 1 && firstIntentStatus !== 200) {
      return new Response('{"error":{"type":"invalid_request_error","message":"bad"}}', {
        status: firstIntentStatus,
      });
    }
    return new Response(`{"id":"pi_${intents}","status":"requires_payment_method"}`, {
      status: 200,
    });
  }) as typeof fetch;
  let result: { paymentIntentId: string; checkoutUrl: string } | undefined;
  let error: unknown;
  const warnings: string[] = [];
  try {
    const wire = createWireGateway(
      { WIRE_API_KEY: 'sk_test_x', WIRE_ALLOWED_OPERATORS: [] },
      { warn: (_obj, msg) => warnings.push(msg) },
    );
    result = await wire!
      .createCheckout({
        amountMnt: 100,
        subscriptionId: 's1',
        description: 'd',
        successUrl: 'https://x/s',
        cancelUrl: 'https://x/c',
        ...(expiresAt ? { expiresAt } : {}),
      })
      .catch((err: unknown) => {
        error = err;
        return undefined;
      });
  } finally {
    globalThis.fetch = realFetch;
  }
  return { calls, result, error, warnings };
}

test('a refused expires_at is retried once without it, under new idempotency keys', async () => {
  const { calls, result, warnings } = await wireCalls(400, new Date(Date.now() + 15 * 60_000));
  assert.equal(calls.length, 3);
  assert.equal('expires_at' in calls[0]!.body, true);
  assert.equal('expires_at' in calls[1]!.body, false);
  assert.notEqual(calls[1]!.key, calls[0]!.key);
  assert.equal(calls[2]!.body.payment_intent, 'pi_2');
  assert.equal(calls[2]!.key, 'cs-s1-noexp');
  assert.deepEqual(result, { paymentIntentId: 'pi_2', checkoutUrl: 'https://pay.example/cs_1' });
  assert.equal(warnings.length, 1);
});

test('an accepted expires_at makes no second intent', async () => {
  const { calls, result, warnings } = await wireCalls(200, new Date(Date.now() + 15 * 60_000));
  assert.equal(calls.length, 2);
  assert.equal(calls[1]!.key, 'cs-s1');
  assert.equal(result?.paymentIntentId, 'pi_1');
  assert.equal(warnings.length, 0);
});

test('without a deadline a refused intent is not retried', async () => {
  const { calls, result, error } = await wireCalls(400);
  assert.equal(calls.length, 1);
  assert.equal(result, undefined);
  assert.ok(error);
});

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

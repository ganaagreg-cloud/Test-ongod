import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymentSource, paymentState } from '../src/lib/payment-state';

const at = '2026-12-21T06:20:00.000Z';

test('EXPIRED is split by whether access was ever granted', () => {
  assert.equal(paymentState({ status: 'EXPIRED', startsAt: null }), 'UNPAID_EXPIRED');
  assert.equal(paymentState({ status: 'EXPIRED', startsAt: at }), 'ACCESS_ENDED');
});

test('the other states keep their meaning', () => {
  assert.equal(paymentState({ status: 'ACTIVE', startsAt: at }), 'ACCESS_ACTIVE');
  assert.equal(paymentState({ status: 'PENDING_PAYMENT', startsAt: null }), 'PENDING_PAYMENT');
  assert.equal(paymentState({ status: 'REVOKED', startsAt: at }), 'REVOKED');
});

test('a manual row is free at 0 ₮ and a redeemed bought gift otherwise', () => {
  assert.equal(paymentSource({ paymentProvider: 'NONE', amountMnt: 0 }), 'FREE');
  assert.equal(paymentSource({ paymentProvider: 'NONE', amountMnt: 49_000 }), 'GIFT');
  assert.equal(paymentSource({ paymentProvider: 'WIRE', amountMnt: 19_000 }), 'WIRE');
});

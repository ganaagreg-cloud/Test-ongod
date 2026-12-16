import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// ADR-0109: the store build has no payment code. Metro replaces src/inpay and src/testpay with a
// stub unless EXPO_PUBLIC_PAYMENTS_CODE=true, so a server setting can never turn them on.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('metro.config.js stubs the payment folders unless the build asks for them', () => {
  const metro = read('../metro.config.js');
  assert.match(metro, /EXPO_PUBLIC_PAYMENTS_CODE !== 'true'/);
  assert.match(metro, /inpay\|testpay/);
  assert.ok(existsSync(new URL('../src/payments-off.js', import.meta.url)), 'the stub exists');
});

test('only the ios-payments EAS profile turns the payment code on (ADR-0113)', () => {
  const { build } = JSON.parse(read('../eas.json')) as {
    build: Record<string, { env?: Record<string, string> }>;
  };
  const on = Object.keys(build).filter((name) => build[name]?.env?.EXPO_PUBLIC_PAYMENTS_CODE);
  assert.deepEqual(on, ['ios-payments']);
});

test('the pay screen asks the endpoint that asks Wire, not /me', () => {
  assert.match(read('../src/testpay/PayScreen.tsx'), /'\/subscriptions\/current'/);
});

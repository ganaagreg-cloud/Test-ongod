import { expect, test } from '@playwright/test';

// ADR-0119: the payment page counts down 15 minutes, then says the time is up and offers a fresh
// start. The API is faked; the server-side expiry is covered by apps/api/test/subscriptions.test.ts.
const json = (body: unknown, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
});
const user = {
  id: 'u1',
  username: 'bat@example.com',
  email: 'bat@example.com',
  emailVerified: true,
  firstName: 'Бат',
  lastName: 'Эрдэнэ',
  phone: '99112233',
  status: 'ACTIVE',
  role: 'USER',
  accessUntil: null,
};
const START = new Date('2026-12-17T10:00:00.000Z');
const pending = {
  id: 's1',
  status: 'PENDING_PAYMENT',
  referenceCode: 'ONG-ABCDE',
  amountMnt: 19000,
  plan: { id: 'p1', name: '1 сар', durationDays: 30 },
  startsAt: null,
  endsAt: null,
  paymentProvider: 'WIRE',
  checkoutUrl: 'https://checkout.wire.test/pi_1',
  expiresAt: new Date(START.getTime() + 15 * 60_000).toISOString(),
  createdAt: START.toISOString(),
};

test('/pay counts down and then offers to start again', async ({ page }, info) => {
  await page.clock.install({ time: START });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('ongod:session', '1'));
  await page.route('**/v1/auth/refresh', (r) =>
    r.fulfill(json({ accessToken: 'a.b.c', expiresIn: 900, user })),
  );
  await page.route('**/v1/me', (r) => r.fulfill(json({ user })));
  let current: unknown = { subscription: pending, accessUntil: null };
  await page.route('**/v1/subscriptions/current', (r) => r.fulfill(json(current)));

  await page.goto('/pay');
  const timer = page.getByRole('timer');
  await expect(timer).toContainText('15:00');
  await page.clock.runFor(61_000);
  await expect(timer).toContainText('13:59');
  await page.screenshot({ path: info.outputPath('pay-countdown.png') });

  // Time is up: the server has closed the request.
  current = {
    subscription: { ...pending, status: 'EXPIRED', checkoutUrl: null, expiresAt: null },
    accessUntil: null,
  };
  await page.clock.runFor(14 * 60_000);
  await expect(page.getByRole('heading', { name: 'Төлбөрийн хугацаа дууслаа' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'QPay-ээр төлөх' })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('pay-expired.png') });
  await expect(page.getByRole('link', { name: 'Дахин эхлэх' })).toHaveAttribute('href', '/buy');
});

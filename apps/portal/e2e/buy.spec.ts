import { expect, test } from '@playwright/test';

// ADR-0114: the link members get. Login, then only the plans, then QPay. The API is faked here;
// the payment itself is covered by apps/api/test/payments.test.ts.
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
const plan = { id: 'p1', name: '1 сар', durationDays: 30, priceMnt: 150000 };
const subscription = {
  id: 's1',
  status: 'PENDING_PAYMENT',
  referenceCode: 'ONG-ABCDE',
  amountMnt: 150000,
  plan: { id: 'p1', name: '1 сар', durationDays: 30 },
  startsAt: null,
  endsAt: null,
  paymentProvider: 'WIRE',
  checkoutUrl: 'https://checkout.wire.test/pi_1',
  createdAt: '2026-12-16T00:00:00.000Z',
};

test('/buy: login, then only the plans, then the QPay checkout', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/v1/auth/login', (r) =>
    r.fulfill(json({ accessToken: 'a.b.c', expiresIn: 900, user })),
  );
  await page.route('**/v1/plans', (r) => r.fulfill(json({ plans: [plan], paymentsOpen: true })));
  await page.route('**/v1/subscriptions', (r) => r.fulfill(json({ subscription }, 201)));
  await page.route('https://checkout.wire.test/**', (r) => r.fulfill({ body: 'QPay' }));

  await page.goto('/buy');
  await expect(page.getByRole('heading', { name: 'Нэвтрэх' })).toBeVisible();
  await expect(page.locator('.portal-nav')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'light');
  await page.screenshot({ path: info.outputPath('login.png') });
  await page.locator('input[name=identifier]').fill(user.email);
  await page.locator('input[name=password]').fill('secret-password');
  await page.locator('button[type=submit]').click();

  await expect(page).toHaveURL(/\/buy$/);
  await expect(page.getByText('150,000₮')).toBeVisible();
  await expect(page.locator('.portal-nav')).toHaveCount(0);
  await expect(page.locator('a[href="/gift"]')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('plans.png') });

  await page.locator('.portal-plan button').click();
  await expect(page).toHaveURL('https://checkout.wire.test/pi_1');
});

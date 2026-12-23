import type { FastifyInstance } from 'fastify';
import type { ServerStatsDto } from '@ongod/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { addMonths, nextAutoDue } from '../src/admin/ops';
import {
  BunnyBillingError,
  createBunnyBillingClient,
  type BunnyBilling,
} from '../src/lib/bunnyBilling';
import { authApp } from './auth-helpers';
import { call, makeAdmin, makeMember } from './admin-helpers';
import { testDb } from './helpers';

// ADR-0120: Bunny balance, server numbers, renewals and the warnings on the dashboard.

let app: FastifyInstance;
afterEach(async () => {
  await app.close();
});

/** 2026-12-15 12:00 in Ulaanbaatar: day 15 of the month. */
const NOW = new Date('2026-12-15T04:00:00Z');
const GB = 1024 ** 3;

const server = (over: Partial<ServerStatsDto> = {}): ServerStatsDto => ({
  cpuCount: 2,
  load: [0.1, 0.2, 0.3],
  memTotalBytes: 4 * GB,
  memUsedBytes: 1 * GB,
  diskTotalBytes: 80 * GB,
  diskUsedBytes: 20 * GB,
  uptimeSec: 1000,
  appUptimeSec: 100,
  ...over,
});

const billing = (over: Partial<BunnyBilling> = {}): BunnyBilling => ({
  balanceUsd: 50,
  thisMonthChargesUsd: 15,
  trafficUsd: 10,
  storageUsd: 2,
  streamUsd: 1,
  ...over,
});

async function opsApp(
  opts: {
    bunny?: (() => Promise<BunnyBilling>) | null;
    stats?: ServerStatsDto;
    now?: Date;
  } = {},
) {
  let clock = opts.now ?? NOW;
  const calls = { bunny: 0 };
  const bunny = opts.bunny === undefined ? async () => billing() : opts.bunny;
  app = await authApp(
    {},
    {
      now: () => clock,
      bunnyBilling: bunny
        ? async () => {
            calls.bunny++;
            return bunny();
          }
        : null,
      serverStats: async () => opts.stats ?? server(),
    },
  );
  return { calls, setNow: (d: Date) => (clock = d) };
}

const ROUTES: Array<['GET' | 'POST' | 'PATCH' | 'DELETE', string, unknown?]> = [
  ['GET', '/v1/admin/ops'],
  ['GET', '/v1/admin/renewals'],
  ['POST', '/v1/admin/renewals', { name: 'VPS', dueAt: '2027-01-01' }],
  ['PATCH', '/v1/admin/renewals/x', { name: 'VPS' }],
  ['POST', '/v1/admin/renewals/x/renewed', { expectDueAt: NOW.toISOString() }],
  ['DELETE', '/v1/admin/renewals/x'],
];

describe('admin ops access', () => {
  it('needs an admin: 401 without a session, 403 for a member', async () => {
    await opsApp();
    for (const [method, url, body] of ROUTES) {
      expect((await call(app, method, url, undefined, body)).statusCode, `${method} ${url}`).toBe(
        401,
      );
    }
    const member = await makeMember(app);
    for (const [method, url, body] of ROUTES) {
      const res = await call(app, method, url, member.accessToken, body);
      expect(res.statusCode, `${method} ${url}`).toBe(403);
    }
  });
});

describe('GET /v1/admin/ops', () => {
  it('shows the Bunny balance, days left at this month pace, and no warnings when fine', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const res = await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('private, no-store');
    const body = res.json();
    expect(body.bunny).toMatchObject({
      status: 'ok',
      billing: {
        balanceUsd: 50,
        thisMonthChargesUsd: 15,
        daysLeft: 50, // 15 USD over 15 days = 1 USD a day
        breakdown: { trafficUsd: 10, storageUsd: 2, streamUsd: 1, otherUsd: 2 },
      },
    });
    expect(body.usdToMnt).toBe(3600);
    expect(body.bunnyLowBalanceUsd).toBe(20);
    expect(body.server.cpuCount).toBe(2);
    expect(body.alerts).toEqual([]);
  });

  it('warns when the balance is low, and is danger when it runs out within a week', async () => {
    await opsApp({ bunny: async () => billing({ balanceUsd: 15 }) });
    const admin = await makeAdmin(app);
    let alerts = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json().alerts;
    expect(alerts).toEqual([{ kind: 'bunnyLow', level: 'warning', ref: null }]);

    await app.close();
    await opsApp({ bunny: async () => billing({ balanceUsd: 5 }) });
    alerts = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json().alerts;
    expect(alerts).toEqual([{ kind: 'bunnyLow', level: 'danger', ref: null }]);
  });

  it('says notConfigured without a key, and error (not a 5xx) when Bunny fails', async () => {
    await opsApp({ bunny: null });
    const admin = await makeAdmin(app);
    let res = await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    expect(res.json().bunny).toEqual({ status: 'notConfigured' });
    expect(res.json().alerts).toEqual([]);

    await app.close();
    await opsApp({
      bunny: async () => {
        throw new BunnyBillingError('BUNNY_UNAUTHORIZED');
      },
    });
    res = await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    expect(res.statusCode).toBe(200);
    expect(res.json().bunny).toEqual({ status: 'error', code: 'BUNNY_UNAUTHORIZED' });
    expect(res.json().alerts).toEqual([{ kind: 'bunnyError', level: 'warning', ref: null }]);
  });

  it('keeps the Bunny answer for 10 minutes', async () => {
    const { calls, setNow } = await opsApp();
    const admin = await makeAdmin(app);
    await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    setNow(new Date(NOW.getTime() + 9 * 60_000));
    await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    expect(calls.bunny).toBe(1);
    setNow(new Date(NOW.getTime() + 11 * 60_000));
    await call(app, 'GET', '/v1/admin/ops', admin.accessToken);
    expect(calls.bunny).toBe(2);
  });

  it('warns about a full disk and memory', async () => {
    await opsApp({
      stats: server({ diskUsedBytes: 75 * GB, memUsedBytes: 3.8 * GB }),
    });
    const admin = await makeAdmin(app);
    const { alerts } = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json();
    expect(alerts).toEqual([
      { kind: 'disk', level: 'danger', ref: null },
      { kind: 'memory', level: 'warning', ref: null },
    ]);
  });

  it('sums the members listening of the last 30 days', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const a = await makeMember(app, 'a@example.com');
    const b = await makeMember(app, 'b@example.com');
    await testDb.listenDay.createMany({
      data: [
        { userId: a.userId, day: '2026-12-15', seconds: 3600 },
        { userId: a.userId, day: '2026-12-01', seconds: 3600 },
        { userId: b.userId, day: '2026-12-10', seconds: 1800 },
        { userId: b.userId, day: '2026-10-01', seconds: 99_999 }, // too old
      ],
    });
    const { listening } = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json();
    expect(listening).toEqual({
      listeners30Days: 2,
      totalSec30Days: 9000,
      averagePerListenerSec: 4500,
    });
  });
});

describe('renewals', () => {
  it('creates, lists with days left and state, warns inside the window, and is audited', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const create = (body: object) =>
      call(app, 'POST', '/v1/admin/renewals', admin.accessToken, body);

    const domain = await create({
      name: 'zuwuutawuu.mn домэйн',
      kind: 'DOMAIN',
      costMnt: 66_000,
      dueAt: '2026-12-25', // 10 days, inside 30
      remindDaysBefore: 30,
    });
    expect(domain.statusCode).toBe(201);
    expect(domain.json().renewal).toMatchObject({
      name: 'zuwuutawuu.mn домэйн',
      kind: 'DOMAIN',
      costMnt: 66_000,
      periodMonths: 12,
      dueAt: '2026-12-24T16:00:00.000Z', // start of Dec 25 in Ulaanbaatar
      daysLeft: 10,
      state: 'soon',
      note: null,
    });
    await create({
      name: 'VPS',
      kind: 'SERVER',
      costMnt: 19_000,
      periodMonths: 1,
      dueAt: '2027-03-01',
    });
    await create({ name: 'Хуучин', dueAt: '2026-12-10', periodMonths: null });

    const list = (await call(app, 'GET', '/v1/admin/renewals', admin.accessToken)).json().renewals;
    expect(list.map((r: { name: string; state: string }) => [r.name, r.state])).toEqual([
      ['Хуучин', 'overdue'],
      ['zuwuutawuu.mn домэйн', 'soon'],
      ['VPS', 'ok'],
    ]);

    const ops = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json();
    expect(ops.alerts).toEqual([
      { kind: 'renewal', level: 'danger', ref: list[0].id },
      { kind: 'renewal', level: 'warning', ref: list[1].id },
    ]);
    expect(await testDb.auditLog.count({ where: { action: 'renewal.create' } })).toBe(3);
  });

  it('keeps a price in dollars, and a new price in ₮ replaces it (ADR-0127)', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const created = await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, {
      name: 'Bunny',
      kind: 'SERVICE',
      costUsdCents: 1250,
      dueAt: '2027-01-01',
    });
    expect(created.statusCode).toBe(201);
    const { id } = created.json().renewal;
    expect(created.json().renewal).toMatchObject({ costUsdCents: 1250, costMnt: null });

    const patch = (body: object) =>
      call(app, 'PATCH', `/v1/admin/renewals/${id}`, admin.accessToken, body);
    expect((await patch({ costMnt: 45_000 })).json().renewal).toMatchObject({
      costMnt: 45_000,
      costUsdCents: null,
    });
    expect((await patch({ costUsdCents: 999 })).json().renewal).toMatchObject({
      costMnt: null,
      costUsdCents: 999,
    });
    // Other edits leave the price alone.
    expect((await patch({ note: 'x' })).json().renewal).toMatchObject({ costUsdCents: 999 });
    expect((await patch({ costMnt: 1, costUsdCents: 1 })).statusCode).toBe(400);
  });

  it('validates the body', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    for (const body of [
      {},
      { name: '', dueAt: '2027-01-01' },
      { name: 'x', dueAt: 'tomorrow' },
      { name: 'x', dueAt: '2027-01-01', costMnt: -5 },
      { name: 'x', dueAt: '2027-01-01', kind: 'CAR' },
      { name: 'x', dueAt: '2027-01-01', costUsdCents: 12.5 },
      { name: 'x', dueAt: '2027-01-01', costMnt: 1000, costUsdCents: 100 },
    ]) {
      const res = await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, body);
      expect(res.statusCode, JSON.stringify(body)).toBe(400);
    }
    const patch = await call(app, 'PATCH', '/v1/admin/renewals/abc', admin.accessToken, {});
    expect(patch.statusCode).toBe(400);
  });

  it('edits, marks renewed once (a second click is 409), and deletes', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const created = (
      await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, {
        name: 'VPS',
        dueAt: '2027-01-31',
        periodMonths: 1,
      })
    ).json().renewal;

    const edited = await call(app, 'PATCH', `/v1/admin/renewals/${created.id}`, admin.accessToken, {
      costMnt: 25_000,
      note: '  ',
    });
    expect(edited.statusCode).toBe(200);
    expect(edited.json().renewal).toMatchObject({ costMnt: 25_000, note: null, name: 'VPS' });

    const renewed = await call(
      app,
      'POST',
      `/v1/admin/renewals/${created.id}/renewed`,
      admin.accessToken,
      {
        expectDueAt: created.dueAt,
      },
    );
    expect(renewed.statusCode).toBe(200);
    // Jan 31 + 1 month = Feb 28 (2027 is not a leap year), Ulaanbaatar day start.
    expect(renewed.json().renewal.dueAt).toBe('2027-02-27T16:00:00.000Z');

    const again = await call(
      app,
      'POST',
      `/v1/admin/renewals/${created.id}/renewed`,
      admin.accessToken,
      {
        expectDueAt: created.dueAt,
      },
    );
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe('RENEWAL_CHANGED');

    const del = await call(app, 'DELETE', `/v1/admin/renewals/${created.id}`, admin.accessToken);
    expect(del.statusCode).toBe(204);
    const missing = await call(
      app,
      'DELETE',
      `/v1/admin/renewals/${created.id}`,
      admin.accessToken,
    );
    expect(missing.statusCode).toBe(404);
    expect(
      (
        await testDb.auditLog.findMany({
          where: { targetType: 'Renewal' },
          orderBy: { createdAt: 'asc' },
        })
      ).map((a) => a.action),
    ).toEqual(['renewal.create', 'renewal.update', 'renewal.renewed', 'renewal.delete']);
  });

  it('a one-time item cannot be marked renewed', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    const r = (
      await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, {
        name: 'SSL',
        dueAt: '2027-01-01',
        periodMonths: null,
      })
    ).json().renewal;
    const res = await call(app, 'POST', `/v1/admin/renewals/${r.id}/renewed`, admin.accessToken, {
      expectDueAt: r.dueAt,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('RENEWAL_ONE_TIME');
  });
});

describe('automatic monthly charges (ADR-0122)', () => {
  it('rolls a passed date to the next 15th, counts days to it, never overdue, no "paid"', async () => {
    await opsApp();
    const admin = await makeAdmin(app);
    // NOW is Dec 15, 12:00 in Ulaanbaatar: the Nov 15 charge is past, Dec 15 is today.
    const vps = (
      await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, {
        name: 'Сервер',
        kind: 'SERVER',
        costMnt: 60_000,
        periodMonths: 1,
        dueAt: '2026-11-15',
        autoPay: true,
      })
    ).json().renewal;
    expect(vps).toMatchObject({
      autoPay: true,
      dueAt: '2026-12-14T16:00:00.000Z', // Dec 15 itself: still today
      daysLeft: 0,
      state: 'soon',
    });

    const manual = (
      await call(app, 'POST', '/v1/admin/renewals', admin.accessToken, {
        name: 'Гараар',
        periodMonths: 1,
        dueAt: '2026-11-15',
      })
    ).json().renewal;
    expect(manual).toMatchObject({ autoPay: false, state: 'overdue' });

    const paid = await call(
      app,
      'POST',
      `/v1/admin/renewals/${vps.id}/renewed`,
      admin.accessToken,
      {
        expectDueAt: vps.dueAt,
      },
    );
    expect(paid.statusCode).toBe(409);
    expect(paid.json().error.code).toBe('RENEWAL_AUTO_PAY');

    const ops = (await call(app, 'GET', '/v1/admin/ops', admin.accessToken)).json();
    expect(ops.alerts).toEqual([
      { kind: 'renewal', level: 'danger', ref: manual.id },
      { kind: 'renewal', level: 'warning', ref: vps.id },
    ]);
  });

  it('nextAutoDue keeps the day of the month and leaves future dates alone', () => {
    const ub = (s: string) => new Date(`${s}T00:00:00+08:00`);
    const at = (s: string) => new Date(`${s}+08:00`);
    expect(nextAutoDue(ub('2026-10-15'), 1, at('2026-12-17T21:00:00')).toISOString()).toBe(
      ub('2027-01-15').toISOString(),
    );
    expect(nextAutoDue(ub('2026-12-15'), 1, at('2026-12-15T23:59:00')).toISOString()).toBe(
      ub('2026-12-15').toISOString(),
    );
    expect(nextAutoDue(ub('2026-12-15'), 1, at('2026-12-16T00:00:00')).toISOString()).toBe(
      ub('2027-01-15').toISOString(),
    );
    expect(nextAutoDue(ub('2026-01-31'), 1, at('2026-03-01T08:00:00')).toISOString()).toBe(
      ub('2026-03-31').toISOString(),
    );
    expect(nextAutoDue(ub('2028-01-10'), 1, at('2026-12-17T21:00:00')).toISOString()).toBe(
      ub('2028-01-10').toISOString(),
    );
    expect(nextAutoDue(ub('2026-01-01'), null, at('2026-12-17T21:00:00')).toISOString()).toBe(
      ub('2026-01-01').toISOString(),
    );
  });
});

describe('addMonths', () => {
  it('keeps the Ulaanbaatar day and clamps to the month end', () => {
    const ub = (s: string) => new Date(`${s}T00:00:00+08:00`);
    expect(addMonths(ub('2026-12-15'), 12).toISOString()).toBe(ub('2027-12-15').toISOString());
    expect(addMonths(ub('2028-01-31'), 1).toISOString()).toBe(ub('2028-02-29').toISOString());
  });
});

describe('Bunny billing client', () => {
  const res = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  it('sends the AccessKey to /billing and sums the traffic regions', async () => {
    let seen: { url: string; key: string | null } | undefined;
    const client = createBunnyBillingClient({
      apiKey: '<test-key>',
      fetch: async (url, init) => {
        seen = { url: String(url), key: new Headers(init?.headers).get('AccessKey') };
        return res(200, {
          Balance: 12.345,
          ThisMonthCharges: 3.2,
          MonthlyChargesEUTraffic: 1,
          MonthlyChargesASIATraffic: 1.5,
          MonthlyChargesStorage: 0.4,
          MonthlyChargesPremiumEncoding: 0.1,
          SomethingNew: 'ignored',
        });
      },
    });
    expect(await client()).toEqual({
      balanceUsd: 12.35,
      thisMonthChargesUsd: 3.2,
      trafficUsd: 2.5,
      storageUsd: 0.4,
      streamUsd: 0.1,
    });
    expect(seen).toEqual({ url: 'https://api.bunny.net/billing', key: '<test-key>' });
  });

  it('maps a refused key, a down server and a strange answer to error codes', async () => {
    const codeOf = async (f: typeof fetch) =>
      createBunnyBillingClient({ apiKey: 'k', fetch: f })().then(
        () => 'ok',
        (e: BunnyBillingError) => e.code,
      );
    expect(await codeOf(async () => res(401, {}))).toBe('BUNNY_UNAUTHORIZED');
    expect(await codeOf(async () => res(500, {}))).toBe('BUNNY_UNAVAILABLE');
    expect(
      await codeOf(async () => {
        throw new TypeError('fetch failed');
      }),
    ).toBe('BUNNY_UNAVAILABLE');
    expect(await codeOf(async () => res(200, { Balance: 'lots' }))).toBe('BUNNY_BAD_ANSWER');
  });
});

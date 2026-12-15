import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { authed, catalogApp, makeCategory, makeEpisode, memberOn } from './catalog-helpers';
import { testDb } from './helpers';

// ADR-0112: progress saves carry the seconds played; /v1/me/stats shows the average per day.

let app: FastifyInstance;
afterEach(async () => {
  await app.close();
});

/** 2026-12-15 12:00 Ulaanbaatar = 04:00 UTC. */
const PUBLISHED = new Date('2026-12-01T00:00:00Z');
const NOON_UB = new Date('2026-12-15T04:00:00Z');

describe('listening log (ADR-0112)', () => {
  it('adds listenedSec to the Ulaanbaatar day, and old builds without it add nothing', async () => {
    ({ app } = await catalogApp({ now: NOON_UB }));
    const user = await memberOn(app);
    const ep = await makeEpisode((await makeCategory()).id, { publishedAt: PUBLISHED });
    const put = (body: object) =>
      authed(app, 'PUT', `/v1/progress/${ep.id}`, user.accessToken, body);

    expect((await put({ positionSec: 15, listenedSec: 15 })).statusCode).toBe(204);
    expect((await put({ positionSec: 30, listenedSec: 15 })).statusCode).toBe(204);
    expect((await put({ positionSec: 45 })).statusCode).toBe(204); // an older app build
    expect((await put({ positionSec: 60, listenedSec: 0 })).statusCode).toBe(204);

    const rows = await testDb.listenDay.findMany({ where: { userId: user.userId } });
    expect(rows).toEqual([{ userId: user.userId, day: '2026-12-15', seconds: 30 }]);
  });

  it('refuses a listenedSec over the limit or negative', async () => {
    ({ app } = await catalogApp({ now: NOON_UB }));
    const user = await memberOn(app);
    const ep = await makeEpisode((await makeCategory()).id, { publishedAt: PUBLISHED });
    for (const listenedSec of [901, -1, 1.5]) {
      const res = await authed(app, 'PUT', `/v1/progress/${ep.id}`, user.accessToken, {
        positionSec: 10,
        listenedSec,
      });
      expect(res.statusCode, String(listenedSec)).toBe(400);
    }
    expect(await testDb.listenDay.count()).toBe(0);
  });

  it('counts a save just after midnight Ulaanbaatar time on the new day', async () => {
    // 2026-12-15 16:30 UTC = 2026-12-16 00:30 in Ulaanbaatar.
    ({ app } = await catalogApp({ now: new Date('2026-12-15T16:30:00Z') }));
    const user = await memberOn(app);
    const ep = await makeEpisode((await makeCategory()).id, { publishedAt: PUBLISHED });
    await authed(app, 'PUT', `/v1/progress/${ep.id}`, user.accessToken, {
      positionSec: 20,
      listenedSec: 20,
    });
    expect((await testDb.listenDay.findFirst())?.day).toBe('2026-12-16');
  });

  it('averages over the days since the first logged day, at most 30, only for this member', async () => {
    ({ app } = await catalogApp({ now: NOON_UB }));
    const user = await memberOn(app);
    const other = await memberOn(app, { email: 'other@example.com' });
    const day = (userId: string, d: string, seconds: number) =>
      testDb.listenDay.create({ data: { userId, day: d, seconds } });
    await day(user.userId, '2026-12-06', 1200); // 10 days counted: Dec 6 .. Dec 15
    await day(user.userId, '2026-12-14', 600);
    await day(user.userId, '2026-12-15', 300);
    await day(other.userId, '2026-12-15', 9999);

    const res = await authed(app, 'GET', '/v1/me/stats', user.accessToken);
    expect(res.statusCode).toBe(200);
    expect(res.json().listening).toEqual({
      averagePerDaySec: 210, // 2100 / 10
      countedDays: 10,
      last7DaysSec: 900,
      last30DaysSec: 2100,
    });
  });

  it('caps the window at 30 days and leaves older days out', async () => {
    ({ app } = await catalogApp({ now: NOON_UB }));
    const user = await memberOn(app);
    const day = (d: string, seconds: number) =>
      testDb.listenDay.create({ data: { userId: user.userId, day: d, seconds } });
    await day('2026-10-01', 50_000); // long ago: outside the window
    await day('2026-11-16', 900); // exactly 29 days before Dec 15: inside
    await day('2026-12-15', 2100);

    const { listening } = (await authed(app, 'GET', '/v1/me/stats', user.accessToken)).json();
    expect(listening).toEqual({
      averagePerDaySec: 100, // 3000 / 30
      countedDays: 30,
      last7DaysSec: 2100,
      last30DaysSec: 3000,
    });
  });
});

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { appConfigKeys } from '@ongod/shared';
import { defaultTerms } from '@ongod/shared/default-terms';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MediaRuntime } from '../src/media/storage';
import { JobRegistry } from '../src/jobs/registry';
import { createBroadcastJob } from '../src/push/broadcast';
import { call, jobsOf, makeAdmin, makeMember, multipart } from './admin-helpers';
import { setAccess } from './catalog-helpers';
import { listeningApp, pngImage, runMediaJobs, type App } from './content-helpers';
import { testDb } from './helpers';

// ADR-0129: "Апп тохиргоо", the pictures and texts the admin changes without a release.

let app: App;
let runtime: MediaRuntime;
let adminToken: string;

beforeEach(async () => {
  ({ app, runtime } = await listeningApp());
  adminToken = (await makeAdmin(app)).accessToken;
});
afterEach(async () => {
  await app.close();
});

const BASE = '/v1/admin/site-content';
const upload = async (slot: string, token: string | undefined, image: Buffer) => {
  const { payload, headers } = await multipart(
    {},
    { name: 'c.png', data: image, type: 'image/png', field: 'cover' },
  );
  return app.inject({
    method: 'POST',
    url: `${BASE}/images/${slot}`,
    payload,
    headers: { ...headers, ...(token ? { authorization: `Bearer ${token}` } : {}) },
  });
};
const stored = async (key: string) =>
  (await testDb.appConfig.findUnique({ where: { key } }))?.value ?? null;
const config = async () => (await app.inject({ url: '/v1/app-config' })).json();
const publicContent = async () => (await app.inject({ url: '/v1/site-content' })).json();
const sections = [{ title: '1. Шинэ', text: 'Нэг\n- хоёр', hideInApp: true }];

describe('access', () => {
  it('every admin route: anonymous 401, member 403, and nothing changes', async () => {
    const member = (await makeMember(app)).accessToken;
    const image = await pngImage();
    for (const [token, status] of [
      [undefined, 401],
      [member, 403],
    ] as const) {
      expect((await call(app, 'GET', BASE, token)).statusCode).toBe(status);
      expect((await upload('front', token, image)).statusCode).toBe(status);
      expect((await call(app, 'DELETE', `${BASE}/images/front`, token)).statusCode).toBe(status);
      const put = await call(app, 'PUT', `${BASE}/texts/terms`, token, { sections });
      expect(put.statusCode).toBe(status);
      expect((await call(app, 'DELETE', `${BASE}/texts/terms`, token)).statusCode).toBe(status);
    }
    expect(await testDb.appConfig.count()).toBe(0);
    expect(await testDb.job.count({ where: { type: 'media.site-image-upload' } })).toBe(0);
  });

  it('anyone can read; empty settings are null, so the apps keep the built-in ones', async () => {
    expect(await publicContent()).toEqual({
      terms: null,
      help: null,
      announcement: null,
      contacts: { phone: null, facebook: null, instagram: null },
    });
    expect(await config()).toMatchObject({ frontImageUrl: null, homeImageUrl: null });
  });
});

describe('pictures', () => {
  it('stores each slot in its own size and publishes the signed URL in app-config', async () => {
    for (const [slot, key, width, height] of [
      ['front', appConfigKeys.siteImageFront, 1080, 1528],
      ['home', appConfigKeys.siteImageHome, 1280, 720],
    ] as const) {
      expect((await upload(slot, adminToken, await pngImage(900, 900))).statusCode).toBe(202);
      expect(await stored(key)).toBeNull();
      await runMediaJobs(runtime);
      const path = (await stored(key))!;
      expect(path).toMatch(new RegExp(`^covers/site/${slot}/[0-9a-f-]{36}\\.webp$`));
      const meta = await sharp(join(runtime.dirs.published, path)).metadata();
      expect(meta).toMatchObject({ format: 'webp', width, height });
    }
    const { frontImageUrl, homeImageUrl } = await config();
    expect(frontImageUrl).toContain('covers/site/front/');
    expect(homeImageUrl).toContain('covers/site/home/');
    const admin = (await call(app, 'GET', BASE, adminToken)).json();
    expect(admin.images).toEqual({ front: frontImageUrl, home: homeImageUrl });
  });

  it('a new picture deletes the old file; reset removes the file and the setting', async () => {
    const key = appConfigKeys.siteImageHome;
    await upload('home', adminToken, await pngImage());
    await runMediaJobs(runtime);
    const first = (await stored(key))!;
    await upload('home', adminToken, await pngImage(600, 600, '#D4AF6A'));
    await runMediaJobs(runtime);
    const second = (await stored(key))!;
    expect(second).not.toBe(first);
    expect(existsSync(join(runtime.dirs.published, first))).toBe(false);

    const res = await call(app, 'DELETE', `${BASE}/images/home`, adminToken);
    expect(res.json().images.home).toBeNull();
    await runMediaJobs(runtime);
    expect(existsSync(join(runtime.dirs.published, second))).toBe(false);
    expect((await config()).homeImageUrl).toBeNull();
    expect((await call(app, 'DELETE', `${BASE}/images/home`, adminToken)).statusCode).toBe(200);
  });

  it('refuses a non-image and an unknown slot', async () => {
    const bad = await upload('front', adminToken, Buffer.from('plain text'));
    expect(bad.json().error.code).toBe('COVER_INVALID');
    expect((await upload('min_version_ios', adminToken, await pngImage())).statusCode).toBe(400);
  });
});

describe('texts', () => {
  it('saves, publishes and resets a text; the other one is untouched; both are audited', async () => {
    const put = await call(app, 'PUT', `${BASE}/texts/terms`, adminToken, { sections });
    expect(put.statusCode).toBe(200);
    expect(await publicContent()).toMatchObject({
      terms: { sections, updatedAt: expect.any(String) },
      help: null,
    });
    await call(app, 'PUT', `${BASE}/texts/help`, adminToken, { sections });
    const reset = await call(app, 'DELETE', `${BASE}/texts/terms`, adminToken);
    expect(reset.json().terms).toBeNull();
    expect((await publicContent()).help.sections).toEqual(sections);
    const actions = await testDb.auditLog.findMany({ where: { targetType: 'SiteContent' } });
    expect(actions.map((a) => a.action).sort()).toEqual([
      'site.text',
      'site.text',
      'site.text-reset',
    ]);
  });

  it('the built-in terms fit; empty, unknown and too long texts are refused', async () => {
    const put = (kind: string, body: object) =>
      call(app, 'PUT', `${BASE}/texts/${kind}`, adminToken, body);
    expect((await put('terms', { sections: defaultTerms })).statusCode).toBe(200);
    expect((await put('terms', { sections: [] })).statusCode).toBe(400);
    expect((await put('privacy', { sections })).statusCode).toBe(400);
    const long = Array.from({ length: 4 }, () => ({ title: 'x', text: 'ү'.repeat(9000) }));
    const res = await put('help', { sections: long });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('SITE_TEXT_TOO_LONG');
    expect((await publicContent()).terms.sections).toHaveLength(12);
  });

  it('a stored text that no longer parses counts as none', async () => {
    await testDb.appConfig.create({ data: { key: appConfigKeys.siteHelp, value: '{broken' } });
    expect((await publicContent()).help).toBeNull();
  });
});

describe('announcement (ADR-0130)', () => {
  const URL = `${BASE}/announcement`;
  const body = { title: 'Амралт', text: 'Маргааш амарна.', endsAt: null, push: false };
  const save = (extra: object = {}) => call(app, 'PUT', URL, adminToken, { ...body, ...extra });
  const shown = async () => (await publicContent()).announcement;

  it('anonymous 401, member 403; nothing is saved or sent', async () => {
    const member = (await makeMember(app)).accessToken;
    for (const [token, status] of [
      [undefined, 401],
      [member, 403],
    ] as const) {
      const put = await call(app, 'PUT', URL, token, { ...body, push: true });
      expect(put.statusCode).toBe(status);
      expect((await call(app, 'DELETE', URL, token)).statusCode).toBe(status);
      expect((await call(app, 'PUT', `${BASE}/contacts`, token, {})).statusCode).toBe(status);
    }
    expect(await testDb.appConfig.count()).toBe(0);
    expect(await testDb.job.count({ where: { type: 'push.broadcast' } })).toBe(0);
  });

  it('is public until it ends or is removed; without push nothing is sent', async () => {
    const endsAt = new Date(Date.now() + 60_000).toISOString();
    expect((await save({ endsAt })).statusCode).toBe(200);
    expect(await shown()).toMatchObject({ title: body.title, text: body.text, endsAt });
    expect(await testDb.job.count({ where: { type: 'push.broadcast' } })).toBe(0);

    // The end passes: gone for the public, still there for the admin.
    const row = JSON.parse((await stored(appConfigKeys.siteAnnouncement))!);
    await testDb.appConfig.update({
      where: { key: appConfigKeys.siteAnnouncement },
      data: { value: JSON.stringify({ ...row, endsAt: new Date(Date.now() - 1).toISOString() }) },
    });
    expect(await shown()).toBeNull();
    expect((await call(app, 'GET', BASE, adminToken)).json().announcement.title).toBe(body.title);

    await save();
    expect(await shown()).not.toBeNull();
    expect((await call(app, 'DELETE', URL, adminToken)).json().announcement).toBeNull();
    expect(await shown()).toBeNull();
  });

  it('keeps its id when only the end changes; new words get a new id', async () => {
    await save();
    const { id } = await shown();
    await save({ endsAt: new Date(Date.now() + 60_000).toISOString() });
    expect((await shown()).id).toBe(id);
    await save({ text: 'Өөр текст' });
    expect((await shown()).id).not.toBe(id);
  });

  it('refuses a past end and empty words', async () => {
    const past = await save({ endsAt: new Date(Date.now() - 1000).toISOString() });
    expect(past.statusCode).toBe(400);
    expect(past.json().error.code).toBe('ANNOUNCEMENT_ENDED');
    expect((await save({ title: ' ' })).statusCode).toBe(400);
    expect((await save({ text: '' })).statusCode).toBe(400);
    expect(await shown()).toBeNull();
  });

  it('with push: one push and one bell entry per signed-in member, access or not', async () => {
    const paid = await makeMember(app, 'paid@example.com');
    const free = await makeMember(app, 'free@example.com');
    const out = await makeMember(app, 'out@example.com');
    const banned = await makeMember(app, 'banned@example.com');
    await setAccess(paid.userId, new Date(Date.now() + 86_400_000));
    await testDb.session.updateMany({
      where: { userId: out.userId },
      data: { revokedAt: new Date() },
    });
    await testDb.user.update({ where: { id: banned.userId }, data: { status: 'DISABLED' } });

    expect((await save({ push: true })).statusCode).toBe(200);
    expect(await testDb.notification.count()).toBe(0); // a job does it, not the request
    const registry = new JobRegistry().register(createBroadcastJob(testDb));
    const job = await testDb.job.findFirstOrThrow({ where: { type: 'push.broadcast' } });
    await registry.get(job.type)!.handle(JSON.parse(job.payload), {
      db: testDb,
      log: app.log,
      jobId: job.id,
      attempt: 1,
    });

    const admin = await testDb.user.findFirstOrThrow({ where: { role: { not: 'USER' } } });
    const expected = [paid.userId, free.userId, admin.id].sort();
    const pushes = await jobsOf('push.send');
    expect(pushes.map((j) => j.payload.userId).sort()).toEqual(expected);
    expect(pushes[0]!.payload).toMatchObject({ title: body.title, body: body.text });
    const bells = await testDb.notification.findMany();
    expect(bells.map((n) => n.userId).sort()).toEqual(expected);
  });
});

describe('contacts (ADR-0130)', () => {
  const save = (body: object) => call(app, 'PUT', `${BASE}/contacts`, adminToken, body);
  const empty = { email: '', phone: '', facebook: '', instagram: '' };

  it('publishes them; the e-mail goes to app-config, and an empty one falls back', async () => {
    const before = (await config()).supportEmail;
    const res = await save({
      email: 'help@example.com',
      phone: '+976 9911-2233',
      facebook: 'facebook.com/example',
      instagram: 'http://www.instagram.com/example',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().contacts.email).toBe('help@example.com');
    expect((await publicContent()).contacts).toEqual({
      phone: '+976 9911-2233',
      facebook: 'https://facebook.com/example',
      instagram: 'https://www.instagram.com/example',
    });
    expect((await config()).supportEmail).toBe('help@example.com');

    await save(empty);
    expect((await publicContent()).contacts).toEqual({
      phone: null,
      facebook: null,
      instagram: null,
    });
    expect((await config()).supportEmail).toBe(before);
  });

  it('refuses other sites, scripts and malformed values', async () => {
    for (const bad of [
      { facebook: 'https://facebook.com.evil.example/x' },
      { facebook: 'https://facebook.com@evil.example/x' },
      { instagram: 'javascript:alert(1)' },
      { phone: 'call me' },
      { email: 'nobody' },
    ]) {
      expect((await save({ ...empty, ...bad })).statusCode).toBe(400);
    }
    expect(await stored(appConfigKeys.siteContacts)).toBeNull();
  });
});

describe('app versions (ADR-0132)', () => {
  const none = { latest: '', minimum: '' };
  const save = (body: object, token: string | undefined = adminToken) =>
    call(app, 'PUT', `${BASE}/versions`, token, body);

  it('anonymous 401, member 403; nothing is saved', async () => {
    const member = (await makeMember(app)).accessToken;
    const body = { ios: { latest: '2.0', minimum: '2.0' }, android: none };
    expect((await call(app, 'PUT', `${BASE}/versions`, undefined, body)).statusCode).toBe(401);
    expect((await save(body, member)).statusCode).toBe(403);
    expect(await testDb.appConfig.count()).toBe(0);
  });

  it('publishes three-number versions per store, clears empty ones, and is audited', async () => {
    const res = await save({ ios: { latest: ' 1.12 ', minimum: '1.1' }, android: none });
    expect(res.statusCode).toBe(200);
    expect(res.json().versions).toEqual({
      ios: { latest: '1.12.0', minimum: '1.1.0' },
      android: { latest: null, minimum: null },
    });
    expect(await config()).toMatchObject({
      latestVersion: { ios: '1.12.0', android: null },
      minVersion: { ios: '1.1.0', android: '0.0.0' },
    });
    await save({ ios: none, android: none });
    expect(await config()).toMatchObject({
      latestVersion: { ios: null, android: null },
      minVersion: { ios: '0.0.0', android: '0.0.0' },
    });
    expect(await testDb.auditLog.count({ where: { action: 'site.versions' } })).toBe(2);
  });

  it('refuses a minimum above the newest version, or without one, and malformed versions', async () => {
    for (const ios of [
      { latest: '1.12', minimum: '1.13' },
      { latest: '1.9', minimum: '1.12' },
      { latest: '', minimum: '1.0' },
      { latest: '12', minimum: '' },
      { latest: 'v1.2', minimum: '' },
      { latest: '1.2.3.4', minimum: '' },
    ]) {
      expect((await save({ ios, android: none })).statusCode, JSON.stringify(ios)).toBe(400);
    }
    expect(await testDb.appConfig.count()).toBe(0);
  });

  it('a hand-edited row that is not a version counts as not set', async () => {
    await testDb.appConfig.create({ data: { key: appConfigKeys.minVersionIos, value: '1.12' } });
    expect((await config()).minVersion.ios).toBe('0.0.0');
  });
});

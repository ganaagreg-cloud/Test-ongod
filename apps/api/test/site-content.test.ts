import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { appConfigKeys } from '@ongod/shared';
import { defaultTerms } from '@ongod/shared/default-terms';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MediaRuntime } from '../src/media/storage';
import { call, makeAdmin, makeMember, multipart } from './admin-helpers';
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
const publicTexts = async () => (await app.inject({ url: '/v1/site-content' })).json();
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
    expect(await publicTexts()).toEqual({ terms: null, help: null });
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
    expect(await publicTexts()).toEqual({
      terms: { sections, updatedAt: expect.any(String) },
      help: null,
    });
    await call(app, 'PUT', `${BASE}/texts/help`, adminToken, { sections });
    const reset = await call(app, 'DELETE', `${BASE}/texts/terms`, adminToken);
    expect(reset.json().terms).toBeNull();
    expect((await publicTexts()).help.sections).toEqual(sections);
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
    expect((await publicTexts()).terms.sections).toHaveLength(12);
  });

  it('a stored text that no longer parses counts as none', async () => {
    await testDb.appConfig.create({ data: { key: appConfigKeys.siteHelp, value: '{broken' } });
    expect((await publicTexts()).help).toBeNull();
  });
});

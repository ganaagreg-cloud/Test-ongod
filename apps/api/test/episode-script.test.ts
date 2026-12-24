import type { FastifyInstance } from 'fastify';
import { EPISODE_SCRIPT_MAX } from '@ongod/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadScript, SCRIPT_PART_CHARS, splitScript } from '../src/lib/episodeScript';
import { call, makeAdmin, makeMember } from './admin-helpers';
import { authApp } from './auth-helpers';
import { DAY, makeCategory, makeEpisode, setAccess } from './catalog-helpers';
import { testDb } from './helpers';

// "Зохиол", the full text of an episode (ADR-0131).

let app: FastifyInstance;

beforeEach(async () => {
  app = await authApp();
});
afterEach(async () => {
  await app.close();
});

/** Cyrillic (2 bytes a letter), 3-byte and 4-byte characters, exactly `length` UTF-16 units. */
const longText = (length: number) => {
  const text = 'Өвөг үүл €😀\n'.repeat(Math.ceil(length / 13)).slice(0, length - 1);
  return `${text.replace(/[\ud800-\udbff]$/, 'ү')}.`;
};

const withScript = async (script: string, over: Parameters<typeof makeEpisode>[1] = {}) => {
  const category = await makeCategory();
  const episode = await makeEpisode(category.id, over);
  await testDb.episodeScriptPart.createMany({
    data: splitScript(script).map((body, position) => ({ episodeId: episode.id, position, body })),
  });
  return episode;
};

describe('splitScript', () => {
  it('keeps every part inside a TEXT column and never cuts an emoji', () => {
    const text = `a${'😀'.repeat(SCRIPT_PART_CHARS)}${'€'.repeat(SCRIPT_PART_CHARS)}`;
    const parts = splitScript(text);
    expect(parts.join('')).toBe(text);
    for (const part of parts) {
      expect(Buffer.byteLength(part)).toBeLessThanOrEqual(65_535);
      expect(Buffer.from(part).toString()).toBe(part);
    }
    expect(splitScript('')).toEqual([]);
  });
});

describe('admin', () => {
  it('stores the longest text unchanged, refuses a longer one, and logs only its length', async () => {
    const admin = await makeAdmin(app);
    const category = await makeCategory();
    const script = longText(EPISODE_SCRIPT_MAX);
    expect(script.length).toBe(EPISODE_SCRIPT_MAX);

    const made = await call(app, 'POST', '/v1/admin/episodes', admin.accessToken, {
      title: 'A',
      categoryId: category.id,
      script,
    });
    expect(made.statusCode).toBe(201);
    const { id } = made.json().episode as { id: string };
    expect(made.json().episode.script).toBe(script);

    const url = `/v1/admin/episodes/${id}`;
    const edited = `Засвар ${script.slice(7)}`;
    const saved = await call(app, 'PATCH', url, admin.accessToken, { script: edited });
    expect(saved.statusCode).toBe(200);
    expect(await loadScript(testDb, id)).toBe(edited);
    const log = await testDb.auditLog.findFirstOrThrow({ where: { action: 'episode.update' } });
    expect(log.data).toEqual({ scriptChars: EPISODE_SCRIPT_MAX });

    const tooLong = await call(app, 'PATCH', url, admin.accessToken, {
      script: 'ү'.repeat(EPISODE_SCRIPT_MAX + 1),
    });
    expect(tooLong.statusCode).toBe(400);
    expect(await loadScript(testDb, id)).toBe(edited);
  });

  it('leaves the text alone when it is not sent and removes it when blank', async () => {
    const admin = await makeAdmin(app);
    const episode = await withScript('Нэг хоёр');
    const url = `/v1/admin/episodes/${episode.id}`;
    const renamed = await call(app, 'PATCH', url, admin.accessToken, { title: 'B' });
    expect(renamed.json().episode.script).toBe('Нэг хоёр');
    // A partial edit once blanked the description (the create default leaked into PATCH).
    expect(renamed.json().episode.description).toBe(episode.description);
    const blank = await call(app, 'PATCH', url, admin.accessToken, { script: ' \n' });
    expect(blank.json().episode.script).toBe('');
    expect(await testDb.episodeScriptPart.count()).toBe(0);
  });

  it('is not in the admin list', async () => {
    const admin = await makeAdmin(app);
    await withScript('Нууц эх');
    const list = await call(app, 'GET', '/v1/admin/episodes', admin.accessToken);
    expect(list.json().items).toHaveLength(1);
    expect(list.body).not.toContain('Нууц эх');
  });
});

describe('members', () => {
  it('reads it with access; the detail and the lists carry only a flag or nothing', async () => {
    const member = await makeMember(app);
    await setAccess(member.userId, new Date(Date.now() + DAY));
    const text = longText(50_000);
    const episode = await withScript(text);
    const res = await call(app, 'GET', `/v1/episodes/${episode.id}/script`, member.accessToken);
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.json()).toEqual({ script: text });

    const detail = await call(app, 'GET', `/v1/episodes/${episode.id}`, member.accessToken);
    expect(detail.json().episode.hasScript).toBe(true);
    for (const url of [`/v1/episodes/${episode.id}`, '/v1/episodes', '/v1/home']) {
      expect((await call(app, 'GET', url, member.accessToken)).body).not.toContain('Өвөг үүл');
    }
  });

  it('refuses a paid episode without access, also when it is not published', async () => {
    const member = await makeMember(app);
    const paid = await withScript('Төлбөртэй');
    const draft = await withScript('Ноорог', { status: 'DRAFT', isFree: true });
    for (const { id } of [paid, draft]) {
      const res = await call(app, 'GET', `/v1/episodes/${id}/script`, member.accessToken);
      expect(res.statusCode).toBe(403);
      expect(res.json().error.code).toBe('NO_ACCESS');
    }
    const anonymous = await call(app, 'GET', `/v1/episodes/${paid.id}/script`);
    expect(anonymous.statusCode).toBe(401);
  });

  it('opens a free episode to everyone signed in; 404 without a text or for a draft', async () => {
    const member = await makeMember(app);
    const free = await withScript('Үнэгүй', { isFree: true });
    const read = (id: string) => call(app, 'GET', `/v1/episodes/${id}/script`, member.accessToken);
    expect((await read(free.id)).json()).toEqual({ script: 'Үнэгүй' });

    await setAccess(member.userId, new Date(Date.now() + DAY));
    const bare = await makeEpisode((await makeCategory()).id);
    const draft = await withScript('Ноорог', { status: 'DRAFT' });
    expect((await read(bare.id)).statusCode).toBe(404);
    expect((await read(draft.id)).statusCode).toBe(404);
    const detail = await call(app, 'GET', `/v1/episodes/${bare.id}`, member.accessToken);
    expect(detail.json().episode.hasScript).toBe(false);
  });
});

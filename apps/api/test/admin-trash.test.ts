import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TRASH_KEEP_HOURS } from '@ongod/shared';
import { authApp } from './auth-helpers';
import { call, makeAdmin, makeMember } from './admin-helpers';
import { makeCategory, makeEpisode, setAccess } from './catalog-helpers';
import { CRON_SECRET, testDb } from './helpers';

// ADR-0110: "delete" moves an episode of any status to the trash; members stop seeing it at once;
// it can be restored; the cron task removes it for good after TRASH_KEEP_HOURS.
let app: FastifyInstance;
beforeEach(async () => {
  app = await authApp();
});
afterEach(async () => {
  await app.close();
});

const tick = () =>
  app.inject({ method: 'POST', url: '/v1/cron/tick', headers: { 'x-cron-secret': CRON_SECRET } });
const HOUR = 3_600_000;
const statusOf = async (id: string) =>
  (await testDb.episode.findUniqueOrThrow({ where: { id } })).status;

describe('trash', () => {
  it('needs an admin', async () => {
    const category = await makeCategory();
    const episode = await makeEpisode(category.id);
    expect((await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`)).statusCode).toBe(401);
    const member = await makeMember(app);
    const res = await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`, member.accessToken);
    expect(res.statusCode).toBe(403);
    expect(await statusOf(episode.id)).toBe('PUBLISHED');
  });

  it('moves a published episode to the trash: gone for members, kept for the admin', async () => {
    const admin = await makeAdmin(app);
    const member = await makeMember(app, 'm@example.com');
    await setAccess(member.userId, new Date(Date.now() + 30 * 24 * HOUR));
    const category = await makeCategory();
    const episode = await makeEpisode(category.id, { title: 'Устгах бичлэг' });

    const seen = await call(app, 'GET', `/v1/episodes/${episode.id}`, member.accessToken);
    expect(seen.statusCode).toBe(200);

    const res = await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`, admin.accessToken);
    expect(res.statusCode).toBe(204);
    const row = await testDb.episode.findUniqueOrThrow({ where: { id: episode.id } });
    expect(row.status).toBe('TRASHED');
    expect(row.trashedFrom).toBe('PUBLISHED');
    expect(row.trashedById).toBe(admin.userId);
    expect(row.trashedAt).not.toBeNull();

    expect(
      (await call(app, 'GET', `/v1/episodes/${episode.id}`, member.accessToken)).statusCode,
    ).toBe(404);
    const list = await call(app, 'GET', '/v1/episodes', member.accessToken);
    expect(JSON.stringify(list.json())).not.toContain(episode.id);

    // The admin: not in the normal list, in the trash tab, with the removal time.
    const all = await call(app, 'GET', '/v1/admin/episodes', admin.accessToken);
    expect((all.json().items as Array<{ id: string }>).map((i) => i.id)).not.toContain(episode.id);
    expect(all.json().counts.TRASHED).toBe(1);
    const trash = await call(app, 'GET', '/v1/admin/episodes?status=TRASHED', admin.accessToken);
    const item = (trash.json().items as Array<{ id: string; purgeAt: string }>)[0]!;
    expect(item.id).toBe(episode.id);
    expect(new Date(item.purgeAt).getTime() - row.trashedAt!.getTime()).toBe(
      TRASH_KEEP_HOURS * HOUR,
    );
    expect(await testDb.auditLog.count({ where: { action: 'episode.trash' } })).toBe(1);
  });

  it('works for a draft and a second delete is refused', async () => {
    const admin = await makeAdmin(app);
    const category = await makeCategory();
    const draft = await makeEpisode(category.id, { status: 'DRAFT' });
    expect(
      (await call(app, 'DELETE', `/v1/admin/episodes/${draft.id}`, admin.accessToken)).statusCode,
    ).toBe(204);
    const again = await call(app, 'DELETE', `/v1/admin/episodes/${draft.id}`, admin.accessToken);
    expect(again.statusCode).toBe(409);
    expect(
      (await call(app, 'DELETE', '/v1/admin/episodes/nope', admin.accessToken)).statusCode,
    ).toBe(404);
  });

  it('cannot edit, publish or re-cover a trashed episode', async () => {
    const admin = await makeAdmin(app);
    const category = await makeCategory();
    const episode = await makeEpisode(category.id);
    await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`, admin.accessToken);
    const patch = await call(app, 'PATCH', `/v1/admin/episodes/${episode.id}`, admin.accessToken, {
      title: 'Шинэ',
    });
    expect(patch.statusCode).toBe(409);
    const copy = await call(
      app,
      'POST',
      `/v1/admin/episodes/${episode.id}/duplicate`,
      admin.accessToken,
    );
    expect(copy.statusCode).toBe(409);
    const unarchive = await call(
      app,
      'POST',
      `/v1/admin/episodes/${episode.id}/unarchive`,
      admin.accessToken,
    );
    expect(unarchive.statusCode).toBe(409);
  });
});

describe('restore', () => {
  it('brings a published episode back as it was', async () => {
    const admin = await makeAdmin(app);
    const category = await makeCategory();
    const episode = await makeEpisode(category.id);
    const publishedAt = (await testDb.episode.findUniqueOrThrow({ where: { id: episode.id } }))
      .publishedAt;
    await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`, admin.accessToken);
    const res = await call(
      app,
      'POST',
      `/v1/admin/episodes/${episode.id}/untrash`,
      admin.accessToken,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().episode.status).toBe('PUBLISHED');
    const row = await testDb.episode.findUniqueOrThrow({ where: { id: episode.id } });
    expect(row.publishedAt).toEqual(publishedAt);
    expect(row.trashedAt).toBeNull();
    expect(row.trashedFrom).toBeNull();
    // Restoring something that is not in the trash is refused.
    const twice = await call(
      app,
      'POST',
      `/v1/admin/episodes/${episode.id}/untrash`,
      admin.accessToken,
    );
    expect(twice.statusCode).toBe(409);
  });

  it('brings a scheduled episode back as a draft', async () => {
    const admin = await makeAdmin(app);
    const category = await makeCategory();
    const episode = await makeEpisode(category.id, {
      status: 'SCHEDULED',
      scheduledFor: new Date(Date.now() + 24 * HOUR),
    });
    await call(app, 'DELETE', `/v1/admin/episodes/${episode.id}`, admin.accessToken);
    const res = await call(
      app,
      'POST',
      `/v1/admin/episodes/${episode.id}/untrash`,
      admin.accessToken,
    );
    expect(res.json().episode.status).toBe('DRAFT');
    expect(res.json().episode.scheduledFor).toBeNull();
  });
});

describe('cleanup after 72 hours', () => {
  it('removes only episodes that have been in the trash long enough, with what hangs on them', async () => {
    const admin = await makeAdmin(app);
    const member = await makeMember(app, 'm2@example.com');
    const category = await makeCategory();
    const old = await makeEpisode(category.id, { title: 'Хуучин' });
    const fresh = await makeEpisode(category.id, { title: 'Шинэхэн' });
    const kept = await makeEpisode(category.id, { title: 'Үлдэнэ' });
    await testDb.savedEpisode.create({ data: { userId: member.userId, episodeId: old.id } });
    for (const e of [old, fresh]) {
      await call(app, 'DELETE', `/v1/admin/episodes/${e.id}`, admin.accessToken);
    }
    await testDb.episode.update({
      where: { id: old.id },
      data: { trashedAt: new Date(Date.now() - (TRASH_KEEP_HOURS + 1) * HOUR) },
    });
    await testDb.episode.update({
      where: { id: fresh.id },
      data: { trashedAt: new Date(Date.now() - (TRASH_KEEP_HOURS - 1) * HOUR) },
    });

    expect((await tick()).json().tasks.purgeTrashedEpisodes).toEqual({ affected: 1 });
    expect(await testDb.episode.findUnique({ where: { id: old.id } })).toBeNull();
    expect(await testDb.savedEpisode.count({ where: { episodeId: old.id } })).toBe(0);
    expect(await statusOf(fresh.id)).toBe('TRASHED');
    expect(await statusOf(kept.id)).toBe('PUBLISHED');
    expect(
      await testDb.auditLog.count({ where: { action: 'episode.purge', targetId: old.id } }),
    ).toBe(1);
    // Idempotent: a second tick has nothing more to do.
    expect((await tick()).json().tasks.purgeTrashedEpisodes).toEqual({ affected: 0 });
  });
});

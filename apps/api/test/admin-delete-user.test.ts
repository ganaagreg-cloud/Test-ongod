import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { authApp } from './auth-helpers';
import { call, makeAdmin, makeMember } from './admin-helpers';
import { testDb } from './helpers';

// ADR-0110: any admin can delete a spam member account by hand.
let app: FastifyInstance;
beforeEach(async () => {
  app = await authApp();
});
afterEach(async () => {
  await app.close();
});

describe('DELETE /v1/admin/users/:id', () => {
  it('needs an admin', async () => {
    const spam = await makeMember(app, 'spam@example.com');
    expect((await call(app, 'DELETE', `/v1/admin/users/${spam.userId}`)).statusCode).toBe(401);
    const other = await makeMember(app, 'other@example.com');
    const res = await call(app, 'DELETE', `/v1/admin/users/${spam.userId}`, other.accessToken);
    expect(res.statusCode).toBe(403);
    expect((await testDb.user.findUniqueOrThrow({ where: { id: spam.userId } })).status).toBe(
      'ACTIVE',
    );
  });

  it('anonymises the member, ends the sessions and audits it; a second call changes nothing', async () => {
    const admin = await makeAdmin(app);
    const spam = await makeMember(app, 'spam@example.com');
    const res = await call(app, 'DELETE', `/v1/admin/users/${spam.userId}`, admin.accessToken);
    expect(res.statusCode).toBe(204);
    const row = await testDb.user.findUniqueOrThrow({ where: { id: spam.userId } });
    expect(row.status).toBe('DELETED');
    expect(row.email).toBe(`deleted-${spam.userId}@deleted.invalid`);
    expect(row.passwordHash).toBeNull();
    expect(await testDb.session.count({ where: { userId: spam.userId, revokedAt: null } })).toBe(0);
    // The old access token no longer works.
    expect((await call(app, 'GET', '/v1/me', spam.accessToken)).statusCode).toBe(401);
    expect(
      await testDb.auditLog.count({ where: { action: 'user.delete', targetId: spam.userId } }),
    ).toBe(1);

    const again = await call(app, 'DELETE', `/v1/admin/users/${spam.userId}`, admin.accessToken);
    expect(again.statusCode).toBe(204);
    expect(
      await testDb.auditLog.count({ where: { action: 'user.delete', targetId: spam.userId } }),
    ).toBe(1);
  });

  it('never deletes an admin, an owner or yourself, and answers 404 for an unknown id', async () => {
    const admin = await makeAdmin(app);
    const owner = await makeAdmin(app, { email: 'owner@example.com', role: 'OWNER' });
    for (const target of [admin.userId, owner.userId]) {
      const res = await call(app, 'DELETE', `/v1/admin/users/${target}`, admin.accessToken);
      expect(res.statusCode, target).toBe(403);
      expect((await testDb.user.findUniqueOrThrow({ where: { id: target } })).status).toBe(
        'ACTIVE',
      );
    }
    expect((await call(app, 'DELETE', '/v1/admin/users/nope', admin.accessToken)).statusCode).toBe(
      404,
    );
  });
});

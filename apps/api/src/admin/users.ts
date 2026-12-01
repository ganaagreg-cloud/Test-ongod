import type { Db } from '../db';
import type { User } from '../generated/prisma/client';
import { AppError } from '../errors';
import type { AuthService } from '../auth/service';
import { audit } from './audit';

/**
 * ADR-0110: an admin deletes a member account by hand (spam sign-ups). It is the same deletion as
 * the member's own: personal data is anonymised, every session and device ends, payment records
 * stay without personal data. Only plain member accounts: never an admin or owner, never yourself.
 */
export function createAdminUsers(deps: { db: Db; auth: AuthService }) {
  const { db, auth } = deps;
  return {
    async deleteMember(actor: User, id: string): Promise<void> {
      const target = await db.user.findUnique({
        where: { id },
        select: { id: true, role: true, status: true },
      });
      if (!target) throw new AppError(404, 'NOT_FOUND');
      if (target.id === actor.id || target.role !== 'USER') throw new AppError(403, 'FORBIDDEN');
      // Already deleted: nothing to do (idempotent). Otherwise the audit entry commits with the
      // deletion, and only when this call did it.
      await auth.deleteAccount(id, async (tx) => {
        await audit(tx, actor.id, 'user.delete', 'User', id, { from: target.status });
      });
    },
  };
}

export type AdminUsers = ReturnType<typeof createAdminUsers>;

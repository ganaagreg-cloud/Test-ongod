import { z } from 'zod';
import type { Db } from '../db';
import { enqueue, type JobWriter } from '../jobs/queue';
import { defineJob } from '../jobs/registry';
import { pushJobSpec, pushPayloadSchema } from './index';

const broadcastPayloadSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
});
const broadcastJobSpec = { type: 'push.broadcast', schema: broadcastPayloadSchema };

const CHUNK = 500;
/** Longer than Prisma's 5 s default: the audience is every member, not one. */
const FAN_OUT_TIMEOUT_MS = 60_000;

/** Queues one push to everyone who sees Нүүр (ADR-0130). A job, so the admin's request stays short. */
export const enqueueBroadcast = (db: JobWriter, payload: z.input<typeof broadcastPayloadSchema>) =>
  enqueue(db, broadcastJobSpec, payload);

/**
 * Gives every signed-in member (with or without access) the notification for the bell (ADR-0099)
 * and a push job of their own. All in one transaction: a retry after a failure repeats nothing.
 */
export function createBroadcastJob(db: Db) {
  return defineJob({
    ...broadcastJobSpec,
    async handle({ title, body }, { log }) {
      const users = await db.user.findMany({
        where: {
          status: 'ACTIVE',
          sessions: { some: { revokedAt: null, expiresAt: { gt: new Date() } } },
        },
        select: { id: true },
        orderBy: { id: 'asc' },
      });
      await db.$transaction(
        async (tx) => {
          for (let i = 0; i < users.length; i += CHUNK) {
            const chunk = users.slice(i, i + CHUNK);
            await tx.notification.createMany({
              data: chunk.map(({ id }) => ({ userId: id, title, body })),
            });
            await tx.job.createMany({
              data: chunk.map(({ id }) => ({
                type: pushJobSpec.type,
                payload: JSON.stringify(pushPayloadSchema.parse({ userId: id, title, body })),
                maxAttempts: pushJobSpec.maxAttempts,
              })),
            });
          }
        },
        { timeout: FAN_OUT_TIMEOUT_MS },
      );
      log.info({ users: users.length }, 'broadcast queued');
    },
  });
}

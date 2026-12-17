import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  adminIdParamsSchema,
  createRenewalRequestSchema,
  opsResponseSchema,
  renewalResponseSchema,
  renewalsResponseSchema,
  updateRenewalRequestSchema,
} from '@ongod/shared';
import type { AdminGuards } from '../admin/guard';
import type { OpsService } from '../admin/ops';
import { authOf } from '../auth/guard';

const renewedRequestSchema = z.object({ expectDueAt: z.iso.datetime() });

/** /v1/admin/ops and /v1/admin/renewals (ADR-0120): costs and renewals on the dashboard. */
export async function adminOpsRoutes(
  app: FastifyInstance,
  opts: { guards: AdminGuards; ops: OpsService },
) {
  const { guards, ops } = opts;
  app.addHook('onSend', async (_req, reply) => {
    reply.header('cache-control', 'private, no-store');
  });

  await app.register(async (admin) => {
    admin.addHook('preHandler', guards.requireAdmin);

    admin.get('/admin/ops', async () => opsResponseSchema.parse(await ops.summary()));

    admin.get('/admin/renewals', async () =>
      renewalsResponseSchema.parse({ renewals: await ops.listRenewals() }),
    );

    admin.post('/admin/renewals', async (req, reply) => {
      const body = createRenewalRequestSchema.parse(req.body);
      const renewal = await ops.createRenewal(authOf(req).user, body);
      return reply.code(201).send(renewalResponseSchema.parse({ renewal }));
    });

    admin.patch('/admin/renewals/:id', async (req) => {
      const { id } = adminIdParamsSchema.parse(req.params);
      const body = updateRenewalRequestSchema.parse(req.body);
      return renewalResponseSchema.parse({
        renewal: await ops.updateRenewal(authOf(req).user, id, body),
      });
    });

    admin.post('/admin/renewals/:id/renewed', async (req) => {
      const { id } = adminIdParamsSchema.parse(req.params);
      const { expectDueAt } = renewedRequestSchema.parse(req.body);
      return renewalResponseSchema.parse({
        renewal: await ops.markRenewed(authOf(req).user, id, expectDueAt),
      });
    });

    admin.delete('/admin/renewals/:id', async (req, reply) => {
      const { id } = adminIdParamsSchema.parse(req.params);
      await ops.removeRenewal(authOf(req).user, id);
      return reply.code(204).send();
    });
  });
}

import {
  GIFT_MAX_UNPAID,
  GIFT_VALID_DAYS,
  formatGiftCode,
  type AdminGiftDto,
  type GiftDto,
  type IssueGiftRequest,
  type ListGiftsQuery,
} from '@ongod/shared';
import { audit } from '../admin/audit';
import { tokens, userMatches } from '../admin/queries';
import { isUniqueViolation, lockUser } from '../auth/service';
import type { Db, Prisma } from '../db';
import { enqueueEmail } from '../email';
import { AppError } from '../errors';
import type { Gift, Plan, User } from '../generated/prisma/client';
import { mn } from '../i18n/mn';
import { escapeLike } from '../lib/like';
import { DAY_MS, ubDate } from '../lib/dates';
import type { PaymentService } from '../payments/service';
import { enqueuePush } from '../push';
import { refreshAccessUntil, latestActiveEnd } from '../subscriptions/access';
import { toSubscriptionDto } from '../subscriptions/dto';
import { computePeriod, generateReferenceCode } from '../subscriptions/period';
import { generateGiftCode } from './code';

type GiftRow = Gift & { plan: Plan };
const CODE_RETRIES = 5;

const iso = (d: Date | null) => d?.toISOString() ?? null;

/** What the buyer sees. The code is shown only while the gift waits to be redeemed. */
export const toGiftDto = (g: GiftRow): GiftDto => ({
  id: g.id,
  status: g.status,
  plan: { id: g.plan.id, name: g.plan.name },
  amountMnt: g.amountMnt,
  durationDays: g.durationDays,
  code: g.status === 'PAID' ? g.code : null,
  checkoutUrl: g.status === 'PENDING_PAYMENT' ? g.checkoutUrl : null,
  paidAt: iso(g.paidAt),
  expiresAt: iso(g.expiresAt),
  redeemedAt: iso(g.redeemedAt),
  createdAt: g.createdAt.toISOString(),
});

type UserSummary = Pick<User, 'id' | 'username' | 'email' | 'firstName' | 'lastName' | 'phone'>;
const summary = (u: UserSummary) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  firstName: u.firstName,
  lastName: u.lastName,
  phone: u.phone,
});

const adminInclude = {
  plan: true,
  buyer: true,
  redeemedBy: true,
} as const;

/** Gift access (SPEC J, ADR-0060): buy for someone else, redeem a code, and the admin side. */
export function createGiftService(deps: {
  db: Db;
  payments: PaymentService;
  now?: (() => Date) | undefined;
}) {
  const { db, payments } = deps;
  const now = deps.now ?? (() => new Date());

  const toAdminDto = (g: GiftRow & { buyer: User; redeemedBy: User | null }): AdminGiftDto => ({
    id: g.id,
    status: g.status,
    plan: { id: g.plan.id, name: g.plan.name },
    amountMnt: g.amountMnt,
    durationDays: g.durationDays,
    code: g.code,
    buyer: summary(g.buyer),
    redeemedBy: g.redeemedBy ? summary(g.redeemedBy) : null,
    paidAt: iso(g.paidAt),
    expiresAt: iso(g.expiresAt),
    redeemedAt: iso(g.redeemedAt),
    voidReason: g.voidReason,
    adminIssued: g.adminIssued,
    note: g.note,
    createdAt: g.createdAt.toISOString(),
  });

  return {
    /**
     * Buying a gift: verified email only, like a subscription. The same unpaid gift for the same
     * plan is returned again (so a double click or a reload starts one checkout, not two).
     */
    async create(user: User, planId: string, deviceId: string): Promise<GiftDto> {
      if (!user.emailVerifiedAt) throw new AppError(403, 'EMAIL_NOT_VERIFIED');
      payments.mode(); // 503 now, before a gift row exists, if no payment method is configured
      const plan = await db.plan.findFirst({ where: { id: planId, active: true } });
      if (!plan) throw new AppError(404, 'NOT_FOUND');

      const gift = await db.$transaction(async (tx) => {
        // First statement: serialises this member's gift requests (ADR-0018 #6).
        await lockUser(tx, user.id);
        const at = now();
        // A stale unpaid gift is as good as expired even if the cron has not run yet.
        await tx.gift.updateMany({
          where: {
            buyerId: user.id,
            status: 'PENDING_PAYMENT',
            createdAt: { lt: new Date(at.getTime() - 7 * 86_400_000) },
          },
          data: { status: 'EXPIRED' },
        });
        const unpaid = await tx.gift.findMany({
          where: { buyerId: user.id, status: 'PENDING_PAYMENT' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
        });
        const same = unpaid.find((g) => g.planId === plan.id);
        if (same) return same;
        if (unpaid.length >= GIFT_MAX_UNPAID) throw new AppError(409, 'GIFT_LIMIT');
        return tx.gift.create({
          data: {
            buyerId: user.id,
            planId: plan.id,
            amountMnt: plan.priceMnt,
            durationDays: plan.durationDays,
            // Set now, so a failed Wire call leaves a gift the retry can pick up again.
            paymentProvider: payments.mode(),
            createdAt: at,
          },
          include: { plan: true },
        });
      });
      // The Wire call is outside the transaction: it is slow and the member is waiting for it.
      return toGiftDto(await payments.startGiftCheckout(gift, deviceId));
    },

    /** The buyer's own gifts, newest first. Asks Wire about waiting ones, so a paid gift shows at once. */
    async listMine(user: User): Promise<GiftDto[]> {
      const find = () =>
        db.gift.findMany({
          // Codes an admin issued are the admin panel's business, not that admin's own gifts.
          where: { buyerId: user.id, adminIssued: false },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 100,
        });
      let rows = await find();
      const waiting = rows.filter(
        (g) => g.status === 'PENDING_PAYMENT' && g.paymentProvider === 'WIRE',
      );
      if (waiting.length > 0) {
        await Promise.all(waiting.map((g) => payments.syncGift(g)));
        rows = await find();
      }
      return rows.map(toGiftDto);
    },

    /**
     * Redeeming a code (SPEC J). One transaction, the recipient locked first, and the status
     * precondition in the UPDATE (PAID -> REDEEMED) decides a race: a code works once. A wrong, used,
     * voided or expired code all give the same answer, so codes cannot be probed.
     */
    async redeem(user: User, normalizedCode: string) {
      if (!user.emailVerifiedAt) throw new AppError(403, 'EMAIL_NOT_VERIFIED');
      const code = formatGiftCode(normalizedCode);
      for (let attempt = 1; ; attempt++) {
        try {
          return await db.$transaction(async (tx) => {
            await lockUser(tx, user.id);
            const at = now();
            const gift = await tx.gift.findUnique({ where: { code }, include: { plan: true } });
            if (!gift || gift.status !== 'PAID' || !gift.expiresAt || gift.expiresAt <= at) {
              throw new AppError(404, 'GIFT_NOT_REDEEMABLE');
            }
            const claimed = await tx.gift.updateMany({
              where: { id: gift.id, status: 'PAID', expiresAt: { gt: at } },
              data: { status: 'REDEEMED', redeemedById: user.id, redeemedAt: at },
            });
            if (claimed.count !== 1) throw new AppError(404, 'GIFT_NOT_REDEEMABLE');

            const { startsAt, endsAt } = computePeriod(
              at,
              await latestActiveEnd(tx, user.id),
              gift.durationDays,
            );
            const subscription = await tx.subscription.create({
              data: {
                userId: user.id,
                planId: gift.planId,
                status: 'ACTIVE',
                referenceCode: generateReferenceCode(),
                amountMnt: gift.amountMnt,
                startsAt,
                endsAt,
                decidedAt: at,
                paymentProvider: 'NONE',
              },
              include: { plan: true },
            });
            await tx.gift.update({
              where: { id: gift.id },
              data: { subscriptionId: subscription.id },
            });
            // A bought gift carries the buyer's QPay money; an admin's free code is a manual
            // grant of 0 ₮ (ADR-0091), so it never counts as income.
            await tx.payment.create({
              data: gift.adminIssued
                ? {
                    subscriptionId: subscription.id,
                    method: 'MANUAL_GRANT',
                    amountMnt: 0,
                    providerRef: `gift:${gift.id}`,
                  }
                : {
                    subscriptionId: subscription.id,
                    method: 'QPAY',
                    amountMnt: gift.amountMnt,
                    providerRef: gift.wirePaymentIntentId ?? `mock:gift:${gift.id}`,
                  },
            });
            const accessUntil = await refreshAccessUntil(tx, user.id);
            await audit(tx, user.id, 'gift.redeem', 'Gift', gift.id, {
              buyerId: gift.buyerId,
              adminIssued: gift.adminIssued,
              subscriptionId: subscription.id,
              amountMnt: gift.amountMnt,
              startsAt: startsAt.toISOString(),
              endsAt: endsAt.toISOString(),
            });
            const until = ubDate(endsAt);
            await enqueueEmail(tx, user.email, 'paymentApproved', {
              firstName: user.firstName,
              endsAt: until,
            });
            await enqueuePush(tx, {
              userId: user.id,
              title: mn.push.paymentApproved.title,
              body: mn.push.paymentApproved.body({ endsAt: until }),
              data: { type: 'access_granted' },
            });
            return {
              subscription: toSubscriptionDto(subscription),
              accessUntil: accessUntil?.toISOString() ?? null,
            };
          });
        } catch (err) {
          // Two requests drew the same reference code: draw again.
          if (isUniqueViolation(err) && attempt < CODE_RETRIES) continue;
          throw err;
        }
      }
    },

    // ---- admin ----

    async adminList(query: ListGiftsQuery) {
      const where: Prisma.GiftWhereInput = {
        ...(query.status ? { status: query.status } : {}),
        AND: tokens(query.q).map((t) => ({
          OR: [
            { code: { contains: escapeLike(t.toUpperCase()) } },
            { buyer: userMatches(t) },
            { redeemedBy: userMatches(t) },
          ],
        })),
      };
      const [rows, total, unredeemed] = await Promise.all([
        db.gift.findMany({
          where,
          include: adminInclude,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (query.page - 1) * query.limit,
          take: query.limit,
        }),
        db.gift.count({ where }),
        db.gift.aggregate({ where: { status: 'PAID' }, _sum: { amountMnt: true } }),
      ]);
      return {
        items: rows.map(toAdminDto),
        total,
        unredeemedMnt: unredeemed._sum.amountMnt ?? 0,
        page: query.page,
        limit: query.limit,
      };
    },

    /**
     * A free one-time code made by an admin (ADR-0091; one per request, ADR-0096): a gift that
     * starts life PAID with a code, 0 ₮ and no payment behind it. The request key makes a retry
     * return the first code. The plan may be switched off (as for a manual grant).
     */
    async adminIssue(actor: User, body: IssueGiftRequest): Promise<AdminGiftDto> {
      const plan = await db.plan.findUnique({ where: { id: body.planId } });
      if (!plan) throw new AppError(404, 'NOT_FOUND');

      for (let attempt = 1; ; attempt++) {
        try {
          await db.$transaction(async (tx) => {
            // First statement: two requests with the same key wait for each other here.
            await lockUser(tx, actor.id);
            if ((await tx.gift.count({ where: { issueKey: body.requestId } })) > 0) return;
            const at = now();
            const expiresAt = new Date(at.getTime() + (body.validDays ?? GIFT_VALID_DAYS) * DAY_MS);
            const durationDays = body.days ?? plan.durationDays;
            const gift = await tx.gift.create({
              data: {
                buyerId: actor.id,
                planId: plan.id,
                status: 'PAID',
                amountMnt: 0,
                durationDays,
                code: generateGiftCode(),
                paymentProvider: 'NONE',
                paidAt: at,
                expiresAt,
                adminIssued: true,
                note: body.note,
                issueKey: body.requestId,
                createdAt: at,
              },
            });
            await audit(tx, actor.id, 'gift.issue', 'Gift', gift.id, {
              planId: plan.id,
              durationDays,
              note: body.note,
              expiresAt: expiresAt.toISOString(),
            });
            // ADR-0100: every OWNER is told, so free access never appears unseen. It only informs:
            // nothing waits for an answer, and the admin needs no password for it.
            const owners = await tx.user.findMany({
              where: { role: 'OWNER', status: 'ACTIVE', emailVerifiedAt: { not: null } },
              select: { email: true, firstName: true },
            });
            for (const owner of owners) {
              await enqueueEmail(tx, owner.email, 'giftIssued', {
                firstName: owner.firstName,
                adminName: `${actor.lastName} ${actor.firstName}`.trim() || actor.username,
                note: body.note,
                planName: plan.name,
                days: durationDays,
                validUntil: ubDate(expiresAt),
              });
            }
          });
          const row = await db.gift.findFirstOrThrow({
            where: { issueKey: body.requestId, adminIssued: true },
            include: adminInclude,
          });
          return toAdminDto(row);
        } catch (err) {
          // The drawn code already exists (31^12 values, so in practice never): draw again.
          if (isUniqueViolation(err) && attempt < CODE_RETRIES) continue;
          throw err;
        }
      }
    },

    /** PAID -> VOID with a reason (a refund is paid back outside the app). Once: a status precondition. */
    async adminVoid(actor: User, id: string, reason: string): Promise<AdminGiftDto> {
      await db.$transaction(async (tx) => {
        const gift = await tx.gift.findUnique({ where: { id } });
        if (!gift) throw new AppError(404, 'NOT_FOUND');
        const voided = await tx.gift.updateMany({
          where: { id, status: 'PAID' },
          data: { status: 'VOID', voidedById: actor.id, voidReason: reason },
        });
        if (voided.count !== 1) throw new AppError(409, 'GIFT_STATE');
        await audit(tx, actor.id, 'gift.void', 'Gift', id, {
          reason,
          amountMnt: gift.amountMnt,
          buyerId: gift.buyerId,
        });
      });
      const row = await db.gift.findUniqueOrThrow({ where: { id }, include: adminInclude });
      return toAdminDto(row);
    },
  };
}

export type GiftService = ReturnType<typeof createGiftService>;

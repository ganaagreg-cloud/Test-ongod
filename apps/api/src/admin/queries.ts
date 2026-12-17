import {
  STUCK_UPLOAD_MS,
  type AdminSubscriptionDto,
  type AuditEntryDto,
  type DashboardDto,
  type ListSubscriptionsQuery,
} from '@ongod/shared';
import type { Db, Prisma } from '../db';
import { AppError } from '../errors';
import type { AuditLog, User } from '../generated/prisma/client';
import { mn } from '../i18n/mn';
import { DAY_MS, ubDate, ubDateTime, ubDayStart, ubMonthStart } from '../lib/dates';
import { escapeLike } from '../lib/like';
import { toAdminSubscriptionDto, toSubscriptionDto } from '../subscriptions/dto';
import { audit } from './audit';

type Page = { page: number; limit: number };

const subInclude = { plan: true, user: true, decidedBy: true } as const;
const EXPORT_ROW_LIMIT = 50_000;
/** Rows in the dashboard's "most viewed" and "most commented" lists (ADR-0095). */
const TOP_LIST_SIZE = 10;
/** Days in the dashboard chart (ADR-0123). */
const CHART_DAYS = 30;
const BOM = String.fromCharCode(0xfeff);

/** Every word must match some field, so "бат 9911" finds a name plus a phone fragment. */
export const tokens = (q: string | undefined) =>
  q ? q.split(/\s+/).filter(Boolean).slice(0, 5) : [];

export const userMatches = (token: string): Prisma.UserWhereInput => {
  const c = { contains: escapeLike(token) };
  return {
    OR: [{ username: c }, { email: c }, { phone: c }, { firstName: c }, { lastName: c }],
  };
};

export const toAdminUserDto = (u: User) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  firstName: u.firstName,
  lastName: u.lastName,
  phone: u.phone,
  status: u.status,
  role: u.role,
  emailVerified: u.emailVerifiedAt !== null,
  accessUntil: u.accessUntil?.toISOString() ?? null,
  createdAt: u.createdAt.toISOString(),
});

const toAuditDto = (a: AuditLog & { actor: Pick<User, 'id' | 'username'> }): AuditEntryDto => ({
  id: a.id,
  actor: { id: a.actor.id, username: a.actor.username },
  action: a.action,
  targetType: a.targetType,
  targetId: a.targetId,
  data: a.data,
  createdAt: a.createdAt.toISOString(),
});

/** A cell that starts with = + - @ is a formula in Excel/Sheets; a leading quote keeps it text. */
function csvCell(value: string | number | null): string {
  if (value === null) return '';
  let s = String(value);
  if (typeof value === 'string' && /^[=@\t\r]|^[+-](?![\d\s-]*$)/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function createAdminQueries(deps: { db: Db; now?: (() => Date) | undefined }) {
  const { db } = deps;
  const now = deps.now ?? (() => new Date());
  const skipTake = ({ page, limit }: Page) => ({ skip: (page - 1) * limit, take: limit });

  return {
    async listSubscriptions(query: ListSubscriptionsQuery) {
      const where: Prisma.SubscriptionWhereInput = {
        status: query.status,
        AND: tokens(query.q).map((t) => ({
          OR: [{ referenceCode: { contains: escapeLike(t) } }, { user: userMatches(t) }],
        })),
      };
      const [rows, total] = await Promise.all([
        db.subscription.findMany({
          where,
          include: subInclude,
          orderBy: { createdAt: 'desc' },
          ...skipTake(query),
        }),
        db.subscription.count({ where }),
      ]);
      return {
        items: rows.map(toAdminSubscriptionDto),
        total,
        page: query.page,
        limit: query.limit,
      };
    },

    async getSubscription(id: string): Promise<AdminSubscriptionDto> {
      const sub = await db.subscription.findUnique({ where: { id }, include: subInclude });
      if (!sub) throw new AppError(404, 'NOT_FOUND');
      return toAdminSubscriptionDto(sub);
    },

    /** Everything the admins did to one subscription (grant, revoke), newest first. */
    async subscriptionHistory(id: string) {
      const exists = await db.subscription.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw new AppError(404, 'NOT_FOUND');
      const entries = await db.auditLog.findMany({
        where: { targetType: 'Subscription', targetId: id },
        include: { actor: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return { items: entries.map(toAuditDto) };
    },

    async listUsers(query: { q?: string | undefined } & Page) {
      const where: Prisma.UserWhereInput = { AND: tokens(query.q).map(userMatches) };
      const [rows, total] = await Promise.all([
        db.user.findMany({ where, orderBy: { createdAt: 'desc' }, ...skipTake(query) }),
        db.user.count({ where }),
      ]);
      return { items: rows.map(toAdminUserDto), total, page: query.page, limit: query.limit };
    },

    async userDetail(id: string) {
      const user = await db.user.findUnique({
        where: { id },
        include: {
          devices: { orderBy: { lastSeenAt: 'desc' } },
          subscriptions: { orderBy: { createdAt: 'desc' }, include: { plan: true } },
        },
      });
      if (!user) throw new AppError(404, 'NOT_FOUND');
      // The history of the user and of each of their subscriptions.
      const targets = [user.id, ...user.subscriptions.map((s) => s.id)];
      const entries = await db.auditLog.findMany({
        where: { targetId: { in: targets } },
        include: { actor: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return {
        user: toAdminUserDto(user),
        devices: user.devices.map((d) => ({
          id: d.id,
          platform: d.platform,
          model: d.model,
          lastSeenAt: d.lastSeenAt.toISOString(),
        })),
        subscriptions: user.subscriptions.map(toSubscriptionDto),
        audit: entries.map(toAuditDto),
      };
    },

    /** What the owner checks first (ADR-0056): counts, money, the next items, problems. */
    async dashboard(): Promise<DashboardDto> {
      const at = now();
      const active = { accessUntil: { gt: at }, status: { not: 'DELETED' as const } };
      const ending = {
        ...active,
        accessUntil: { gt: at, lte: new Date(at.getTime() + 30 * DAY_MS) },
      };
      // Money that came in: no manual grants (0 ₮) and nothing refunded.
      const paid = {
        status: 'COMPLETED' as const,
        method: { in: ['QPAY' as const, 'BANK_TRANSFER' as const] },
      };
      const thisMonth = ubMonthStart(at);
      const lastMonth = ubMonthStart(at, 1);
      const stuckBefore = new Date(at.getTime() - STUCK_UPLOAD_MS);
      const member = { id: true, username: true, firstName: true, lastName: true } as const;
      // The chart's first day: today and the 29 Ulaanbaatar days before it.
      const chartFrom = ubDayStart(ubDate(new Date(at.getTime() - (CHART_DAYS - 1) * DAY_MS)));

      const [
        activeUsers,
        pendingPayment,
        expiringIn30Days,
        newUsersThisWeek,
        monthSum,
        lastMonthSum,
        recent,
        upcoming,
        withProblems,
        expiringSoon,
        viewed,
        commented,
        paidLately,
        joinedLately,
      ] = await Promise.all([
        db.user.count({ where: active }),
        db.subscription.count({ where: { status: 'PENDING_PAYMENT' } }),
        db.user.count({ where: ending }),
        db.user.count({
          where: {
            role: 'USER',
            status: { not: 'DELETED' },
            createdAt: { gte: new Date(at.getTime() - 7 * DAY_MS) },
          },
        }),
        db.payment.aggregate({
          where: { ...paid, createdAt: { gte: thisMonth } },
          _sum: { amountMnt: true },
          _count: true,
        }),
        db.payment.aggregate({
          where: { ...paid, createdAt: { gte: lastMonth, lt: thisMonth } },
          _sum: { amountMnt: true },
        }),
        db.payment.findMany({
          where: paid,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 5,
          include: { subscription: { select: { referenceCode: true, user: { select: member } } } },
        }),
        db.episode.findMany({
          where: { status: 'SCHEDULED', scheduledFor: { not: null } },
          orderBy: { scheduledFor: 'asc' },
          take: 5,
          select: { id: true, title: true, scheduledFor: true },
        }),
        // Candidates only: an episode counts when its current (newest) file is the problem.
        db.episode.findMany({
          where: {
            status: { notIn: ['ARCHIVED', 'TRASHED'] },
            mediaAssets: {
              some: {
                OR: [{ status: 'FAILED' }, { status: 'UPLOADING', updatedAt: { lt: stuckBefore } }],
              },
            },
          },
          select: {
            id: true,
            title: true,
            mediaAssets: {
              orderBy: { id: 'desc' },
              take: 1,
              select: { status: true, failReason: true, updatedAt: true },
            },
          },
        }),
        db.user.findMany({
          where: ending,
          orderBy: { accessUntil: 'asc' },
          take: 5,
          select: { ...member, accessUntil: true },
        }),
        // ADR-0095: one PlaybackProgress row per member and episode = "members who started it".
        db.playbackProgress.groupBy({
          by: ['episodeId'],
          where: { episode: { status: 'PUBLISHED' } },
          _count: { userId: true },
          orderBy: [{ _count: { userId: 'desc' } }, { episodeId: 'asc' }],
          take: TOP_LIST_SIZE,
        }),
        db.comment.groupBy({
          by: ['episodeId'],
          where: { status: 'VISIBLE', episode: { status: 'PUBLISHED' } },
          _count: { id: true },
          orderBy: [{ _count: { id: 'desc' } }, { episodeId: 'asc' }],
          take: TOP_LIST_SIZE,
        }),
        // ADR-0123: the 30-day chart. Few rows (a small library), so grouped here, not in SQL.
        db.payment.findMany({
          where: { ...paid, createdAt: { gte: chartFrom } },
          select: { createdAt: true, amountMnt: true },
        }),
        db.user.findMany({
          where: { role: 'USER', status: { not: 'DELETED' }, createdAt: { gte: chartFrom } },
          select: { createdAt: true },
        }),
      ]);

      const daily = Array.from({ length: CHART_DAYS }, (_, i) => ({
        day: ubDate(new Date(chartFrom.getTime() + i * DAY_MS)),
        revenueMnt: 0,
        payments: 0,
        newUsers: 0,
      }));
      const dayIndex = new Map(daily.map((d, i) => [d.day, i]));
      for (const p of paidLately) {
        const d = daily[dayIndex.get(ubDate(p.createdAt)) ?? -1];
        if (d) {
          d.revenueMnt += p.amountMnt;
          d.payments += 1;
        }
      }
      for (const u of joinedLately) {
        const d = daily[dayIndex.get(ubDate(u.createdAt)) ?? -1];
        if (d) d.newUsers += 1;
      }

      // Titles and "finished" counts for the two top lists, in two small queries.
      const topIds = [...new Set([...viewed, ...commented].map((row) => row.episodeId))];
      const [titles, finished] = await Promise.all([
        db.episode.findMany({ where: { id: { in: topIds } }, select: { id: true, title: true } }),
        db.playbackProgress.groupBy({
          by: ['episodeId'],
          where: { episodeId: { in: viewed.map((row) => row.episodeId) }, completed: true },
          _count: { userId: true },
        }),
      ]);
      const titleOf = new Map(titles.map((e) => [e.id, e.title]));
      const finishedOf = new Map(finished.map((row) => [row.episodeId, row._count.userId]));

      const problems = withProblems
        .flatMap((e) => {
          const m = e.mediaAssets[0];
          if (!m) return [];
          if (m.status !== 'FAILED' && !(m.status === 'UPLOADING' && m.updatedAt < stuckBefore)) {
            return [];
          }
          return [
            {
              episodeId: e.id,
              title: e.title,
              status: m.status,
              failReason: m.failReason,
              updatedAt: m.updatedAt,
            },
          ];
        })
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

      return {
        activeUsers,
        pendingPayment,
        expiringIn30Days,
        newUsersThisWeek,
        revenue: {
          thisMonthMnt: monthSum._sum.amountMnt ?? 0,
          lastMonthMnt: lastMonthSum._sum.amountMnt ?? 0,
          paymentsThisMonth: monthSum._count,
        },
        daily,
        recentPayments: recent.map((p) => ({
          id: p.id,
          subscriptionId: p.subscriptionId,
          referenceCode: p.subscription.referenceCode,
          amountMnt: p.amountMnt,
          method: p.method as 'QPAY' | 'BANK_TRANSFER',
          createdAt: p.createdAt.toISOString(),
          user: p.subscription.user,
        })),
        upcoming: upcoming.map((e) => ({
          id: e.id,
          title: e.title,
          scheduledFor: e.scheduledFor!.toISOString(),
        })),
        mediaProblems: {
          failed: problems.filter((p) => p.status === 'FAILED').length,
          stuck: problems.filter((p) => p.status === 'UPLOADING').length,
          items: problems.slice(0, 5).map((p) => ({
            ...p,
            status: p.status as 'FAILED' | 'UPLOADING',
            updatedAt: p.updatedAt.toISOString(),
          })),
        },
        expiringSoon: expiringSoon.map((u) => ({
          ...u,
          accessUntil: u.accessUntil!.toISOString(),
        })),
        topViewed: viewed.map((row) => ({
          id: row.episodeId,
          title: titleOf.get(row.episodeId) ?? '',
          count: row._count.userId,
          completed: finishedOf.get(row.episodeId) ?? 0,
        })),
        topCommented: commented.map((row) => ({
          id: row.episodeId,
          title: titleOf.get(row.episodeId) ?? '',
          count: row._count.id,
        })),
      };
    },

    async listAudit(
      query: {
        actorId?: string | undefined;
        action?: string | undefined;
        targetType?: string | undefined;
      } & Page,
    ) {
      const where: Prisma.AuditLogWhereInput = {
        ...(query.actorId ? { actorId: query.actorId } : {}),
        ...(query.action ? { action: query.action } : {}),
        ...(query.targetType ? { targetType: query.targetType } : {}),
      };
      const [rows, total] = await Promise.all([
        db.auditLog.findMany({
          where,
          include: { actor: { select: { id: true, username: true } } },
          orderBy: { createdAt: 'desc' },
          ...skipTake(query),
        }),
        db.auditLog.count({ where }),
      ]);
      return { items: rows.map(toAuditDto), total, page: query.page, limit: query.limit };
    },

    /** CSV of payments for the accountant. The export itself is written to the audit log. */
    async exportPayments(
      actor: User,
      range: { from?: string | undefined; to?: string | undefined },
    ) {
      const createdAt: Prisma.DateTimeFilter = {};
      if (range.from) createdAt.gte = ubDayStart(range.from);
      // "to" is inclusive: up to the start of the next day.
      if (range.to) createdAt.lt = new Date(ubDayStart(range.to).getTime() + DAY_MS);

      const payments = await db.payment.findMany({
        where: { createdAt },
        include: { subscription: { include: { plan: true, user: true } } },
        orderBy: { createdAt: 'asc' },
        take: EXPORT_ROW_LIMIT,
      });
      const lines = [mn.csv.columns.map(csvCell).join(',')];
      for (const p of payments) {
        const s = p.subscription;
        lines.push(
          [
            ubDateTime(p.createdAt),
            s.referenceCode,
            s.user.username,
            s.user.lastName,
            s.user.firstName,
            s.user.email,
            s.user.phone,
            s.plan.name,
            p.method,
            p.amountMnt,
            p.status,
            s.startsAt ? ubDate(s.startsAt) : null,
            s.endsAt ? ubDate(s.endsAt) : null,
          ]
            .map(csvCell)
            .join(','),
        );
      }
      await audit(db, actor.id, 'payments.export', 'Export', 'payments', {
        from: range.from ?? null,
        to: range.to ?? null,
        rows: payments.length,
      });
      // BOM so Excel reads the Mongolian text as UTF-8.
      return { csv: `${BOM}${lines.join('\r\n')}\r\n`, filename: `payments-${ubDate(now())}.csv` };
    },
  };
}

export type AdminQueries = ReturnType<typeof createAdminQueries>;

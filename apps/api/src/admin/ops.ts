import { readFile, statfs } from 'node:fs/promises';
import os from 'node:os';
import type {
  BunnyBillingDto,
  CreateRenewalRequest,
  OpsAlert,
  OpsDto,
  RenewalDto,
  ServerStatsDto,
  UpdateRenewalRequest,
} from '@ongod/shared';
import { createRenewalRequestSchema, updateRenewalRequestSchema } from '@ongod/shared';
import type { Db } from '../db';
import { AppError } from '../errors';
import type { Renewal, User } from '../generated/prisma/client';
import { BunnyBillingError, type BunnyBillingClient } from '../lib/bunnyBilling';
import { DAY_MS, ubDate, ubDayStart } from '../lib/dates';
import { audit } from './audit';

/** Bunny answers are kept this long, so opening the dashboard often does not call Bunny each time. */
const BILLING_CACHE_MS = 10 * 60_000;
const BILLING_ERROR_CACHE_MS = 60_000;
const DISK_WARN = 0.8;
const DISK_DANGER = 0.9;
const MEMORY_WARN = 0.9;
/** Warn when the balance lasts fewer days than this at this month's pace. */
const BUNNY_DAYS_WARN = 14;
const BUNNY_DAYS_DANGER = 7;

/** CPU, memory and disk of the machine the API runs on (our own VPS, ADR-0075). */
export async function readServerStats(diskPath: string): Promise<ServerStatsDto> {
  const memTotalBytes = os.totalmem();
  let available = os.freemem();
  // Linux: MemAvailable counts the page cache that can be freed; freemem() alone looks alarming.
  try {
    const info = await readFile('/proc/meminfo', 'utf8');
    const match = /^MemAvailable:\s+(\d+) kB$/m.exec(info);
    if (match) available = Number(match[1]) * 1024;
  } catch {
    // Not Linux (development on a laptop): freemem() it is.
  }
  let diskTotalBytes: number | null = null;
  let diskUsedBytes: number | null = null;
  try {
    const fs = await statfs(diskPath);
    diskTotalBytes = fs.blocks * fs.bsize;
    diskUsedBytes = (fs.blocks - fs.bavail) * fs.bsize;
  } catch {
    // Wrong OPS_DISK_PATH: the card shows "unknown".
  }
  const [l1, l5, l15] = os.loadavg();
  const round = (n: number | undefined) => Math.round((n ?? 0) * 100) / 100;
  return {
    cpuCount: os.cpus().length,
    load: [round(l1), round(l5), round(l15)],
    memTotalBytes,
    memUsedBytes: Math.max(0, memTotalBytes - available),
    diskTotalBytes,
    diskUsedBytes,
    uptimeSec: Math.floor(os.uptime()),
    appUptimeSec: Math.floor(process.uptime()),
  };
}

/** A date alone (YYYY-MM-DD) is the start of that Ulaanbaatar day. */
const toDue = (value: string) => (value.length === 10 ? ubDayStart(value) : new Date(value));

/** The same day `months` later (the 31st becomes the month's last day). */
export function addMonths(d: Date, months: number): Date {
  const shifted = new Date(d.getTime() + 8 * 3_600_000);
  const day = shifted.getUTCDate();
  shifted.setUTCDate(1);
  shifted.setUTCMonth(shifted.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 0),
  ).getUTCDate();
  shifted.setUTCDate(Math.min(day, last));
  return new Date(shifted.getTime() - 8 * 3_600_000);
}

/**
 * ADR-0122: the next date of a row that is charged by itself. While the stored date's whole day
 * (Ulaanbaatar) has passed, step on by whole periods from the stored date, so the day of the
 * month stays put (the 15th stays the 15th; the 31st is the month's last day). One-time rows and
 * dates still ahead are returned as they are.
 */
export function nextAutoDue(dueAt: Date, periodMonths: number | null, now: Date): Date {
  if (!periodMonths) return dueAt;
  let next = dueAt;
  for (let k = 1; next.getTime() + DAY_MS <= now.getTime() && k <= 1200; k += 1) {
    next = addMonths(dueAt, k * periodMonths);
  }
  return next;
}

/**
 * ADR-0120: the owner's running costs on the dashboard. Bunny balance and the server are read
 * automatically; renewals (VPS, domain) are typed in by hand, because neither has an API we use.
 */
export function createOpsService(deps: {
  db: Db;
  /** null = BUNNY_ACCOUNT_API_KEY not set. */
  billing: BunnyBillingClient | null;
  lowBalanceUsd: number;
  usdToMnt: number;
  diskPath: string;
  now?: () => Date;
  /** Tests pass fixed numbers. */
  serverStats?: () => Promise<ServerStatsDto>;
}) {
  const { db } = deps;
  const clock = deps.now ?? (() => new Date());
  const serverStats = deps.serverStats ?? (() => readServerStats(deps.diskPath));

  let cached: { at: number; value: OpsDto['bunny'] } | undefined;

  const renewalDto = (r: Renewal, now: Date): RenewalDto => {
    const due = r.autoPay ? nextAutoDue(r.dueAt, r.periodMonths, now) : r.dueAt;
    const daysLeft = Math.ceil((due.getTime() - now.getTime()) / DAY_MS);
    const state =
      due <= now && !r.autoPay ? 'overdue' : daysLeft <= r.remindDaysBefore ? 'soon' : 'ok';
    return {
      id: r.id,
      name: r.name,
      kind: r.kind,
      costMnt: r.costMnt,
      costUsdCents: r.costUsdCents,
      periodMonths: r.periodMonths,
      dueAt: due.toISOString(),
      autoPay: r.autoPay,
      remindDaysBefore: r.remindDaysBefore,
      note: r.note,
      daysLeft,
      state,
    };
  };

  const listRenewals = async () => {
    const now = clock();
    const rows = await db.renewal.findMany({ orderBy: [{ dueAt: 'asc' }, { id: 'asc' }] });
    // Sorted again: an automatic row's next date can be later than its stored one.
    return rows
      .map((r) => renewalDto(r, now))
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.id.localeCompare(b.id));
  };

  const load = async (id: string) => {
    const row = await db.renewal.findUnique({ where: { id } });
    if (!row) throw new AppError(404, 'NOT_FOUND');
    return renewalDto(row, clock());
  };

  const bunny = async (): Promise<OpsDto['bunny']> => {
    if (!deps.billing) return { status: 'notConfigured' };
    const nowMs = clock().getTime();
    if (cached) {
      const ttl = cached.value.status === 'ok' ? BILLING_CACHE_MS : BILLING_ERROR_CACHE_MS;
      if (nowMs - cached.at < ttl) return cached.value;
    }
    let value: OpsDto['bunny'];
    try {
      const b = await deps.billing();
      // Day of the Ulaanbaatar month so far (1..31), for the daily pace.
      const dayOfMonth = Number(ubDate(clock()).slice(8, 10));
      const perDay = b.thisMonthChargesUsd / dayOfMonth;
      const billing: BunnyBillingDto = {
        balanceUsd: b.balanceUsd,
        thisMonthChargesUsd: b.thisMonthChargesUsd,
        daysLeft: perDay > 0 ? Math.max(0, Math.floor(b.balanceUsd / perDay)) : null,
        breakdown: {
          trafficUsd: b.trafficUsd,
          storageUsd: b.storageUsd,
          streamUsd: b.streamUsd,
          otherUsd: Math.max(
            0,
            Math.round((b.thisMonthChargesUsd - b.trafficUsd - b.storageUsd - b.streamUsd) * 100) /
              100,
          ),
        },
        fetchedAt: new Date(nowMs).toISOString(),
      };
      value = { status: 'ok', billing };
    } catch (err) {
      value = {
        status: 'error',
        code: err instanceof BunnyBillingError ? err.code : 'BUNNY_UNAVAILABLE',
      };
    }
    cached = { at: nowMs, value };
    return value;
  };

  const listening = async () => {
    const now = clock();
    const from = ubDate(new Date(now.getTime() - 29 * DAY_MS));
    const rows = await db.listenDay.groupBy({
      by: ['userId'],
      where: { day: { gte: from } },
      _sum: { seconds: true },
    });
    const totalSec30Days = rows.reduce((sum, r) => sum + (r._sum.seconds ?? 0), 0);
    return {
      listeners30Days: rows.length,
      totalSec30Days,
      averagePerListenerSec: rows.length > 0 ? Math.round(totalSec30Days / rows.length) : 0,
    };
  };

  const alertsOf = (
    b: OpsDto['bunny'],
    server: ServerStatsDto,
    renewals: RenewalDto[],
  ): OpsAlert[] => {
    const out: OpsAlert[] = [];
    if (b.status === 'error') out.push({ kind: 'bunnyError', level: 'warning', ref: null });
    if (b.status === 'ok') {
      const { balanceUsd, daysLeft } = b.billing;
      const low = balanceUsd < deps.lowBalanceUsd;
      const short = daysLeft !== null && daysLeft < BUNNY_DAYS_WARN;
      if (low || short) {
        const danger = balanceUsd <= 0 || (daysLeft !== null && daysLeft < BUNNY_DAYS_DANGER);
        out.push({ kind: 'bunnyLow', level: danger ? 'danger' : 'warning', ref: null });
      }
    }
    if (server.diskTotalBytes && server.diskUsedBytes !== null) {
      const used = server.diskUsedBytes / server.diskTotalBytes;
      if (used >= DISK_WARN) {
        out.push({ kind: 'disk', level: used >= DISK_DANGER ? 'danger' : 'warning', ref: null });
      }
    }
    if (server.memTotalBytes > 0 && server.memUsedBytes / server.memTotalBytes >= MEMORY_WARN) {
      out.push({ kind: 'memory', level: 'warning', ref: null });
    }
    for (const r of renewals) {
      if (r.state === 'overdue') out.push({ kind: 'renewal', level: 'danger', ref: r.id });
      else if (r.state === 'soon') out.push({ kind: 'renewal', level: 'warning', ref: r.id });
    }
    return out;
  };

  return {
    async summary(): Promise<OpsDto> {
      const [b, server, renewals, listen] = await Promise.all([
        bunny(),
        serverStats(),
        listRenewals(),
        listening(),
      ]);
      return {
        bunny: b,
        bunnyLowBalanceUsd: deps.lowBalanceUsd,
        usdToMnt: deps.usdToMnt,
        server,
        renewals,
        listening: listen,
        alerts: alertsOf(b, server, renewals),
      };
    },

    listRenewals,

    async createRenewal(actor: User, input: CreateRenewalRequest) {
      const body = createRenewalRequestSchema.parse(input);
      const id = await db.$transaction(async (tx) => {
        const row = await tx.renewal.create({
          data: {
            name: body.name,
            kind: body.kind,
            costMnt: body.costMnt,
            costUsdCents: body.costUsdCents,
            periodMonths: body.periodMonths,
            dueAt: toDue(body.dueAt),
            autoPay: body.autoPay,
            remindDaysBefore: body.remindDaysBefore,
            note: body.note,
          },
        });
        await audit(tx, actor.id, 'renewal.create', 'Renewal', row.id, { name: body.name });
        return row.id;
      });
      return load(id);
    },

    async updateRenewal(actor: User, id: string, input: UpdateRenewalRequest) {
      const body = updateRenewalRequestSchema.parse(input);
      await db.$transaction(async (tx) => {
        if (!(await tx.renewal.findUnique({ where: { id } }))) throw new AppError(404, 'NOT_FOUND');
        const { dueAt, ...rest } = body;
        await tx.renewal.update({
          where: { id },
          data: {
            ...rest,
            // One price per row: a new one in either currency replaces the other (ADR-0127).
            ...(rest.costMnt != null ? { costUsdCents: null } : {}),
            ...(rest.costUsdCents != null ? { costMnt: null } : {}),
            ...(dueAt !== undefined ? { dueAt: toDue(dueAt) } : {}),
          },
        });
        await audit(tx, actor.id, 'renewal.update', 'Renewal', id, { fields: Object.keys(body) });
      });
      return load(id);
    },

    /**
     * "Paid": moves the due date one period on. `expectDueAt` makes a double click (or two admins)
     * move it only once: the second call finds a different date and gets 409.
     */
    async markRenewed(actor: User, id: string, expectDueAt: string) {
      await db.$transaction(async (tx) => {
        const row = await tx.renewal.findUnique({ where: { id } });
        if (!row) throw new AppError(404, 'NOT_FOUND');
        if (!row.periodMonths) throw new AppError(409, 'RENEWAL_ONE_TIME');
        // An automatic charge moves on by itself; a click here would skip a whole period.
        if (row.autoPay) throw new AppError(409, 'RENEWAL_AUTO_PAY');
        if (row.dueAt.toISOString() !== new Date(expectDueAt).toISOString()) {
          throw new AppError(409, 'RENEWAL_CHANGED');
        }
        const next = addMonths(row.dueAt, row.periodMonths);
        const moved = await tx.renewal.updateMany({
          where: { id, dueAt: row.dueAt },
          data: { dueAt: next },
        });
        if (moved.count !== 1) throw new AppError(409, 'RENEWAL_CHANGED');
        await audit(tx, actor.id, 'renewal.renewed', 'Renewal', id, {
          from: row.dueAt.toISOString(),
          to: next.toISOString(),
        });
      });
      return load(id);
    },

    async removeRenewal(actor: User, id: string) {
      await db.$transaction(async (tx) => {
        const row = await tx.renewal.findUnique({ where: { id } });
        if (!row) throw new AppError(404, 'NOT_FOUND');
        await tx.renewal.delete({ where: { id } });
        await audit(tx, actor.id, 'renewal.delete', 'Renewal', id, { name: row.name });
      });
    },
  };
}

export type OpsService = ReturnType<typeof createOpsService>;

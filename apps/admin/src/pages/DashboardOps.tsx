import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { OpsDto } from '@ongod/shared';
import { Badge, Icon, Notice, Skeleton } from '@ongod/ui-web';
import { opsQuery } from '../api/queries';
import { LoadError } from '../components/bits';
import { formatBytes, formatDate, formatMnt } from '../lib/format';
import { mn } from '../i18n/mn';
import { RenewalStateBadge } from './Renewals';

const t = mn.ops;

const usd = (n: number) => `$${n.toFixed(2)}`;
const percent = (used: number, total: number) => Math.round((used / total) * 100);
const hours = (sec: number) =>
  t.hoursMinutes(Math.floor(sec / 3600), Math.round((sec % 3600) / 60));

/** The warnings, above everything else on the dashboard (ADR-0112). */
export function OpsAlerts() {
  const { data } = useQuery(opsQuery());
  if (!data || data.alerts.length === 0) return null;
  const byId = new Map(data.renewals.map((r) => [r.id, r]));
  return (
    <div className="admin-ops-alerts">
      {data.alerts.map((a, i) => {
        let text: string;
        if (a.kind === 'renewal') {
          const r = a.ref ? byId.get(a.ref) : undefined;
          if (!r) return null;
          text =
            r.state === 'overdue'
              ? t.alerts.renewalOverdue(r.name)
              : t.alerts.renewalSoon(r.name, r.daysLeft);
        } else {
          text = t.alerts[a.kind];
        }
        return (
          <Notice key={`${a.kind}-${a.ref ?? i}`} tone={a.level}>
            {a.kind === 'renewal' ? <Link to="/renewals">{text}</Link> : text}
          </Notice>
        );
      })}
    </div>
  );
}

/** Bunny balance, the server, renewals and members' watch time (ADR-0112). */
export function OpsSection() {
  const { data, error, refetch } = useQuery(opsQuery());
  return (
    <section aria-label={t.title} className="admin-ops">
      <h2 className="admin-card__title">{t.title}</h2>
      {error ? <LoadError error={error} onRetry={() => void refetch()} /> : null}
      {data ? <OpsCards data={data} /> : error ? null : <Skeleton width="60%" />}
    </section>
  );
}

function OpsCards({ data }: { data: OpsDto }) {
  const { bunny, server, renewals, listening, usdToMnt } = data;
  const mnt = (n: number) => formatMnt(Math.round(n * usdToMnt));

  return (
    <div className="admin-dash-grid">
      <Card title={t.bunny}>
        {bunny.status === 'notConfigured' ? (
          <p className="admin-hint">{t.bunnyNotConfigured}</p>
        ) : null}
        {bunny.status === 'error' ? (
          <p className="admin-hint">{t.bunnyErrors[bunny.code] ?? t.bunnyError}</p>
        ) : null}
        {bunny.status === 'ok' ? (
          <>
            <p className="admin-ops-big">
              <strong>{usd(bunny.billing.balanceUsd)}</strong>
              <span className="admin-hint">≈ {mnt(bunny.billing.balanceUsd)}</span>
            </p>
            <p className="admin-hint">
              {bunny.billing.daysLeft !== null ? t.daysLeft(bunny.billing.daysLeft) : t.noCharges}
            </p>
            <ul className="admin-dash-list">
              <Line label={t.thisMonth} value={usd(bunny.billing.thisMonthChargesUsd)} />
              <Line label={t.traffic} value={usd(bunny.billing.breakdown.trafficUsd)} />
              <Line label={t.storage} value={usd(bunny.billing.breakdown.storageUsd)} />
              <Line label={t.stream} value={usd(bunny.billing.breakdown.streamUsd)} />
              <Line label={t.other} value={usd(bunny.billing.breakdown.otherUsd)} />
            </ul>
            <p className="admin-hint">
              {t.lowAt(usd(data.bunnyLowBalanceUsd))} · {t.rateNote(usdToMnt)}
            </p>
          </>
        ) : null}
      </Card>

      <Card title={t.server}>
        <ul className="admin-dash-list">
          <Line
            label={t.cpu(server.cpuCount)}
            value={server.load.map((n) => n.toFixed(2)).join(' · ')}
          />
          <Line
            label={t.memory}
            value={`${formatBytes(server.memUsedBytes)} / ${formatBytes(server.memTotalBytes)}`}
            badge={usageBadge(percent(server.memUsedBytes, server.memTotalBytes), 90, 101)}
          />
          <Line
            label={t.disk}
            value={
              server.diskTotalBytes && server.diskUsedBytes !== null
                ? `${formatBytes(server.diskUsedBytes)} / ${formatBytes(server.diskTotalBytes)}`
                : t.unknown
            }
            badge={
              server.diskTotalBytes && server.diskUsedBytes !== null
                ? usageBadge(percent(server.diskUsedBytes, server.diskTotalBytes), 80, 90)
                : undefined
            }
          />
        </ul>
        <p className="admin-hint">{t.uptime(Math.floor(server.uptimeSec / 86_400))}</p>
      </Card>

      <Card title={t.renewals} to="/renewals">
        {renewals.length === 0 ? <p className="admin-hint">{t.noRenewals}</p> : null}
        <ul className="admin-dash-list">
          {renewals.slice(0, 5).map((r) => (
            <li key={r.id}>
              <Link to="/renewals" className="admin-dash-row">
                <span className="admin-dash-row__main">
                  <strong>{r.name}</strong>
                  <small>
                    {formatDate(r.dueAt)}
                    {r.costMnt !== null ? ` · ${formatMnt(r.costMnt)}` : ''}
                  </small>
                </span>
                <span className="admin-dash-row__side">
                  <RenewalStateBadge renewal={r} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t.listening}>
        <ul className="admin-dash-list">
          <Line label={t.listeners(listening.listeners30Days)} value="" />
          <Line label={t.perListener} value={hours(listening.averagePerListenerSec)} />
          <Line label={t.totalListened} value={hours(listening.totalSec30Days)} />
        </ul>
        <p className="admin-hint">{t.listeningHint}</p>
      </Card>
    </div>
  );
}

function usageBadge(value: number, warn: number, danger: number) {
  const tone = value >= danger ? 'danger' : value >= warn ? 'warning' : 'neutral';
  return <Badge tone={tone}>{`${value}%`}</Badge>;
}

function Line({ label, value, badge }: { label: string; value: string; badge?: ReactNode }) {
  return (
    <li className="admin-dash-row">
      <span className="admin-dash-row__main">{label}</span>
      <span className="admin-dash-row__side">
        <strong>{value}</strong>
        {badge}
      </span>
    </li>
  );
}

function Card({ title, to, children }: { title: string; to?: string; children: ReactNode }) {
  return (
    <section className="admin-card admin-dash-card" aria-label={title}>
      <header className="admin-dash-card__head">
        <h3 className="admin-card__title">{title}</h3>
        {to ? (
          <Link to={to} className="admin-dash-card__all">
            {mn.dashboard.all}
            <Icon name="chevronRight" size="small" />
          </Link>
        ) : null}
      </header>
      {children}
    </section>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { OpsDto } from '@ongod/shared';
import { Notice, Skeleton } from '@ongod/ui-web';
import { opsQuery } from '../api/queries';
import { LoadError } from '../components/bits';
import { formatBytes, formatDate, formatMnt, formatRenewalCost } from '../lib/format';
import { mn } from '../i18n/mn';
import { RenewalStateBadge } from './Renewals';
import { Card, Empty, Row } from '../components/DashCard';

const t = mn.ops;

const usd = (n: number) => `$${n.toFixed(2)}`;
const percent = (used: number, total: number) => Math.round((used / total) * 100);
const hours = (sec: number) =>
  t.hoursMinutes(Math.floor(sec / 3600), Math.round((sec % 3600) / 60));

/** The warnings, above everything else on the dashboard (ADR-0120). */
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

/** Bunny balance, the server, renewals and members' watch time (ADR-0120, look: ADR-0123). */
export function OpsSection() {
  const { data, error, refetch } = useQuery(opsQuery());
  return (
    <section aria-label={t.title} className="admin-ops">
      <h2 className="admin-dash-section">{t.title}</h2>
      {error ? <LoadError error={error} onRetry={() => void refetch()} /> : null}
      {data ? <OpsCards data={data} /> : error ? null : <Skeleton width="60%" />}
    </section>
  );
}

function OpsCards({ data }: { data: OpsDto }) {
  const { bunny, server, renewals, listening, usdToMnt } = data;
  const mnt = (n: number) => formatMnt(Math.round(n * usdToMnt));
  const memPct = percent(server.memUsedBytes, server.memTotalBytes);
  const diskPct =
    server.diskTotalBytes && server.diskUsedBytes !== null
      ? percent(server.diskUsedBytes, server.diskTotalBytes)
      : null;
  const loadPct = Math.min(100, Math.round((server.load[0] / Math.max(1, server.cpuCount)) * 100));

  return (
    <div className="admin-dash-grid">
      <Card icon="cloud" title={t.bunny}>
        {bunny.status === 'notConfigured' ? (
          <Empty icon="settings" text={t.bunnyNotConfigured} />
        ) : null}
        {bunny.status === 'error' ? (
          <Empty icon="alert" text={t.bunnyErrors[bunny.code] ?? t.bunnyError} />
        ) : null}
        {bunny.status === 'ok' ? (
          <>
            <div className="admin-ops-big">
              <span className="admin-ops-big__label">{t.balance}</span>
              <strong>{usd(bunny.billing.balanceUsd)}</strong>
              <span className="admin-dash-card__subtitle">
                ≈ {mnt(bunny.billing.balanceUsd)} ·{' '}
                {bunny.billing.daysLeft !== null ? t.daysLeft(bunny.billing.daysLeft) : t.noCharges}
              </span>
            </div>
            <Breakdown
              parts={[
                [t.traffic, bunny.billing.breakdown.trafficUsd],
                [t.storage, bunny.billing.breakdown.storageUsd],
                [t.stream, bunny.billing.breakdown.streamUsd],
                [t.other, bunny.billing.breakdown.otherUsd],
              ]}
              total={[t.thisMonth, bunny.billing.thisMonthChargesUsd]}
            />
            <p className="admin-dash-foot">
              {t.lowAt(usd(data.bunnyLowBalanceUsd))} · {t.rateNote(usdToMnt)}
            </p>
          </>
        ) : null}
      </Card>

      <Card icon="server" title={t.server}>
        <div className="admin-ops-meters">
          <Meter
            label={t.cpu(server.cpuCount)}
            value={server.load.map((n) => n.toFixed(2)).join(' · ')}
            pct={loadPct}
            warn={70}
            danger={100}
          />
          <Meter
            label={t.memory}
            value={`${formatBytes(server.memUsedBytes)} / ${formatBytes(server.memTotalBytes)}`}
            pct={memPct}
            warn={90}
            danger={101}
          />
          <Meter
            label={t.disk}
            value={
              diskPct !== null
                ? `${formatBytes(server.diskUsedBytes ?? 0)} / ${formatBytes(server.diskTotalBytes ?? 0)}`
                : t.unknown
            }
            pct={diskPct}
            warn={80}
            danger={90}
          />
        </div>
        <p className="admin-dash-foot">{t.uptime(Math.floor(server.uptimeSec / 86_400))}</p>
      </Card>

      <Card
        icon="calendar"
        title={t.renewals}
        to="/renewals"
        empty={<Empty icon="calendar" text={t.noRenewals} action={['/renewals', t.addRenewal]} />}
      >
        {renewals.slice(0, 5).map((r) => {
          const [, month, day] = formatDate(r.dueAt).split('.');
          const cost = formatRenewalCost(r);
          return (
            <Row key={r.id} to="/renewals">
              <span className="admin-dash-date" aria-hidden="true">
                <strong>{day}</strong>
                <small>{mn.dashboard.monthShort(Number(month))}</small>
              </span>
              <span className="admin-dash-row__main">
                <strong>{r.name}</strong>
                <small>
                  {formatDate(r.dueAt)}
                  {cost ? ` · ${cost}` : ''}
                  {r.costUsdCents !== null ? ` ≈ ${mnt(r.costUsdCents / 100)}` : ''}
                  {r.autoPay ? ` · ${mn.renewals.autoPayShort}` : ''}
                </small>
              </span>
              <span className="admin-dash-row__side">
                <RenewalStateBadge renewal={r} />
              </span>
            </Row>
          );
        })}
      </Card>

      <Card icon="play" title={t.listening}>
        <dl className="admin-ops-stats">
          <div>
            <dt>{t.listenersShort}</dt>
            <dd>{listening.listeners30Days}</dd>
          </div>
          <div>
            <dt>{t.perListener}</dt>
            <dd>{hours(listening.averagePerListenerSec)}</dd>
          </div>
          <div>
            <dt>{t.totalListened}</dt>
            <dd>{hours(listening.totalSec30Days)}</dd>
          </div>
        </dl>
        <p className="admin-dash-foot">{t.listeningHint}</p>
      </Card>
    </div>
  );
}

function toneOf(value: number, warn: number, danger: number) {
  return value >= danger ? 'danger' : value >= warn ? 'warning' : 'ok';
}

function Meter({
  label,
  value,
  pct,
  warn,
  danger,
}: {
  label: string;
  value: string;
  pct: number | null;
  warn: number;
  danger: number;
}) {
  const tone = pct === null ? 'ok' : toneOf(pct, warn, danger);
  return (
    <div className={`admin-ops-meter admin-ops-meter--${tone}`}>
      <div className="admin-ops-meter__top">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      {pct !== null ? (
        <>
          <span className="admin-dash-meter" aria-hidden="true">
            <span style={{ inlineSize: `${Math.max(2, pct)}%` }} />
          </span>
          <small>{t.used(pct)}</small>
        </>
      ) : null}
    </div>
  );
}

function Breakdown({ parts, total }: { parts: Array<[string, number]>; total: [string, number] }) {
  const sum = parts.reduce((s, [, v]) => s + v, 0) || 1;
  return (
    <div className="admin-ops-breakdown">
      <div className="admin-ops-meter__top">
        <span>{total[0]}</span>
        <strong>{usd(total[1])}</strong>
      </div>
      <span className="admin-ops-stack" aria-hidden="true">
        {parts.map(([label, v], i) => (
          <span key={label} className={`is-${i}`} style={{ inlineSize: `${(v / sum) * 100}%` }} />
        ))}
      </span>
      <ul className="admin-ops-legend">
        {parts.map(([label, v], i) => (
          <li key={label}>
            <span className={`admin-ops-legend__dot is-${i}`} />
            {label}
            <strong>{usd(v)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

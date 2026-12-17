import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import type { DashboardDto } from '@ongod/shared';
import type { IconName } from '@ongod/tokens';
import { Badge, Button, Icon, MountainLine, Skeleton } from '@ongod/ui-web';
import { dashboardQuery } from '../api/queries';
import { useAuth } from '../auth/AuthContext';
import { OpsAlerts, OpsSection } from './DashboardOps';
import { Card, Empty, Row } from '../components/DashCard';
import { LoadError, MediaBadge, PageHeader, useNow } from '../components/bits';
import { formatDate, formatMnt, todayUlaanbaatar } from '../lib/format';
import { whenLabel } from '../lib/when';
import { mn } from '../i18n/mn';

const t = mn.dashboard;
const DAY_MS = 86_400_000;

const nameOf = (u: { firstName: string; lastName: string; username: string }) =>
  `${u.lastName} ${u.firstName}`.trim() || u.username;

const initialOf = (u: { firstName: string; lastName: string; username: string }) =>
  (u.firstName || u.lastName || u.username).trim().charAt(0).toUpperCase();

/**
 * What the owner checks first (ADR-0056, redesigned by ADR-0123): the month's money as a green
 * hero with a 30-day chart, four counters with context, then people, content and costs.
 */
export function DashboardPage() {
  const navigate = useNavigate();
  const { gate } = useAuth();
  const { data, error, refetch } = useQuery(dashboardQuery());
  const firstName = gate.stage === 'ready' ? gate.user.firstName.trim() : '';
  const today = todayUlaanbaatar();
  const weekday = t.weekdays[new Date(`${today}T12:00:00Z`).getUTCDay()] ?? '';

  return (
    <div className="admin-dash">
      <PageHeader
        title={t.title}
        subtitle={`${t.greeting(firstName)} · ${t.today(weekday, today.replaceAll('-', '.'))}`}
      >
        <Button variant="secondary" onClick={() => void navigate('/users')}>
          <Icon name="users" size="small" />
          {t.users}
        </Button>
        <Button onClick={() => void navigate('/episodes/new')}>
          <Icon name="plus" size="small" />
          {t.newEpisode}
        </Button>
      </PageHeader>
      {error ? <LoadError error={error} onRetry={() => void refetch()} /> : null}
      <OpsAlerts />
      {data ? <Overview data={data} /> : error ? null : <Loading />}
      <OpsSection />
    </div>
  );
}

function Loading() {
  return (
    <div className="admin-dash-hero" aria-busy="true">
      <div className="admin-dash-money admin-dash-money--loading">
        <Skeleton width="40%" />
        <Skeleton width="70%" />
      </div>
      <div className="admin-card admin-dash-chart">
        <Skeleton width="50%" />
        <Skeleton width="90%" />
      </div>
    </div>
  );
}

function Overview({ data }: { data: DashboardDto }) {
  const now = useNow();
  const { revenue, mediaProblems } = data;
  const newUsers30 = data.daily.reduce((sum, d) => sum + d.newUsers, 0);

  return (
    <>
      <div className="admin-dash-hero">
        <MoneyHero revenue={revenue} />
        <RevenueChart daily={data.daily} />
      </div>

      <ul className="admin-dash-kpis">
        <Kpi
          icon="users"
          value={data.activeUsers}
          label={t.activeUsers}
          hint={t.activeHint(data.newUsersThisWeek)}
          to="/users"
        />
        <Kpi
          icon="clock"
          tone={data.pendingPayment > 0 ? 'warning' : undefined}
          value={data.pendingPayment}
          label={t.pendingPayment}
          hint={t.pendingHint(data.pendingPayment)}
          to="/payments?status=PENDING_PAYMENT"
        />
        <Kpi
          icon="calendar"
          tone={data.expiringIn30Days > 0 ? 'warning' : undefined}
          value={data.expiringIn30Days}
          label={t.expiringIn30Days}
          hint={t.expiringHint(data.expiringIn30Days)}
        />
        <Kpi
          icon="profile"
          value={data.newUsersThisWeek}
          label={t.newUsersThisWeek}
          hint={`${t.newUsersHint}: ${newUsers30}`}
          to="/users"
          spark={data.daily.map((d) => d.newUsers)}
        />
      </ul>

      <SectionTitle>{t.membersTitle}</SectionTitle>
      <div className="admin-dash-grid admin-dash-grid--wide-left">
        <Card
          icon="wallet"
          title={t.recentPayments}
          to="/payments"
          empty={<Empty icon="wallet" text={t.noPayments} />}
        >
          {data.recentPayments.map((p) => {
            const when = whenLabel(p.createdAt, now);
            return (
              <Row key={p.id} to={`/users/${p.user.id}`}>
                <Avatar letter={initialOf(p.user)} />
                <span className="admin-dash-row__main">
                  <strong>{nameOf(p.user)}</strong>
                  <small>
                    <span className="admin-code">{p.referenceCode}</span>
                    {` · ${t.methods[p.method]}`}
                  </small>
                </span>
                <span className="admin-dash-row__side">
                  <strong className="admin-dash-amount">{formatMnt(p.amountMnt)}</strong>
                  <small title={when.title}>{when.text}</small>
                </span>
              </Row>
            );
          })}
        </Card>

        <Card
          icon="calendar"
          title={t.expiringSoon}
          to="/users"
          empty={<Empty icon="check" tone="success" text={t.noExpiring} />}
        >
          {data.expiringSoon.map((u) => {
            const days = Math.max(0, Math.ceil((Date.parse(u.accessUntil) - now) / DAY_MS));
            return (
              <Row key={u.id} to={`/users/${u.id}`}>
                <Avatar letter={initialOf(u)} />
                <span className="admin-dash-row__main">
                  <strong>{nameOf(u)}</strong>
                  <small>@{u.username}</small>
                </span>
                <span className="admin-dash-row__side">
                  <Badge tone={days <= 7 ? 'warning' : 'neutral'}>{t.daysLeft(days)}</Badge>
                  <small>{formatDate(u.accessUntil)}</small>
                </span>
              </Row>
            );
          })}
        </Card>
      </div>

      <SectionTitle>{t.contentTitle}</SectionTitle>
      <div className="admin-dash-grid">
        <Card
          icon="calendar"
          title={t.upcoming}
          to="/episodes?status=SCHEDULED"
          empty={<Empty icon="calendar" text={t.noUpcoming} action={['/episodes', t.planNext]} />}
        >
          {data.upcoming.map((e) => {
            const when = whenLabel(e.scheduledFor, now);
            return (
              <Row key={e.id} to={`/episodes/${e.id}`}>
                <DateTile iso={e.scheduledFor} />
                <strong className="admin-dash-row__main">{e.title}</strong>
                <span className="admin-dash-row__side" title={when.title}>
                  <small>{when.text}</small>
                </span>
              </Row>
            );
          })}
        </Card>

        <Card
          icon="alert"
          title={t.mediaProblems}
          subtitle={
            mediaProblems.items.length > 0
              ? t.mediaSummary(mediaProblems.failed, mediaProblems.stuck)
              : undefined
          }
          empty={<Empty icon="check" tone="success" text={t.noMediaProblems} />}
        >
          {mediaProblems.items.map((m) => (
            <Row key={m.episodeId} to={`/episodes/${m.episodeId}`}>
              <span className="admin-dash-row__main">
                <strong>{m.title}</strong>
                {m.failReason ? <small>{m.failReason}</small> : null}
              </span>
              <span className="admin-dash-row__side">
                {m.status === 'FAILED' ? (
                  <MediaBadge status="FAILED" />
                ) : (
                  <Badge tone="warning">{t.stuck}</Badge>
                )}
              </span>
            </Row>
          ))}
        </Card>

        <Card
          icon="eye"
          title={t.topViewed}
          subtitle={t.topViewedHint}
          to="/episodes"
          empty={<Empty icon="eye" text={t.noViews} />}
        >
          {data.topViewed.map((e, index) => (
            <RankRow
              key={e.id}
              to={`/episodes/${e.id}`}
              rank={index + 1}
              title={e.title}
              share={e.count / (data.topViewed[0]?.count || 1)}
              value={t.viewers(e.count)}
              note={t.finished(e.completed)}
            />
          ))}
        </Card>

        <Card
          icon="message"
          title={t.topCommented}
          to="/comments"
          empty={<Empty icon="message" text={t.noComments} />}
        >
          {data.topCommented.map((e, index) => (
            <RankRow
              key={e.id}
              to={`/episodes/${e.id}`}
              rank={index + 1}
              title={e.title}
              share={e.count / (data.topCommented[0]?.count || 1)}
              value={t.commentsCount(e.count)}
            />
          ))}
        </Card>
      </div>
    </>
  );
}

/** The month's money on brand green, with the mountain line (DESIGN: motif). */
function MoneyHero({ revenue }: { revenue: DashboardDto['revenue'] }) {
  const { thisMonthMnt: now, lastMonthMnt: last } = revenue;
  const pct = last > 0 ? Math.round(((now - last) / last) * 100) : null;
  return (
    <Link to="/payments" className="admin-dash-money">
      <span className="admin-dash-money__label">
        <Icon name="wallet" size="small" />
        {t.revenue}
      </span>
      <span className="admin-dash-money__value">{formatMnt(now)}</span>
      <span className="admin-dash-money__meta">
        {pct !== null ? (
          <span className={`admin-dash-trend${pct < 0 ? ' admin-dash-trend--down' : ''}`}>
            <Icon name={pct < 0 ? 'trendDown' : 'trendUp'} size="small" />
            {t.vsLastMonth(pct)}
          </span>
        ) : now > 0 ? (
          <span className="admin-dash-trend">{t.firstMoney}</span>
        ) : null}
        <span>
          {t.paymentsCount(revenue.paymentsThisMonth)} · {t.lastMonth(formatMnt(last))}
        </span>
      </span>
      <span className="admin-dash-money__cta">
        {t.seePayments}
        <Icon name="chevronRight" size="small" />
      </span>
      <MountainLine className="admin-dash-money__motif" />
    </Link>
  );
}

/** Daily money for 30 days as bars; an empty month still shows the axis, never a blank box. */
function RevenueChart({ daily }: { daily: DashboardDto['daily'] }) {
  const total = daily.reduce((sum, d) => sum + d.revenueMnt, 0);
  const count = daily.reduce((sum, d) => sum + d.payments, 0);
  const max = Math.max(1, ...daily.map((d) => d.revenueMnt));
  const W = 300;
  const H = 100;
  const step = W / Math.max(1, daily.length);
  const first = daily[0]?.day;
  const lastDay = daily.at(-1)?.day;

  return (
    <section className="admin-card admin-dash-chart" aria-label={t.chartTitle}>
      <header className="admin-dash-card__head">
        <span className="admin-dash-card__icon">
          <Icon name="chart" size="small" />
        </span>
        <h2 className="admin-card__title">{t.chartTitle}</h2>
        <span className="admin-dash-chart__total">{t.chartTotal(formatMnt(total), count)}</span>
      </header>
      <div className="admin-dash-chart__plot">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={t.chartTitle}
        >
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} className="admin-dash-chart__grid" x1="0" x2={W} y1={H * f} y2={H * f} />
          ))}
          <line className="admin-dash-chart__axis" x1="0" x2={W} y1={H} y2={H} />
          {daily.map((d, i) => {
            const h = d.revenueMnt > 0 ? Math.max(3, (d.revenueMnt / max) * (H - 6)) : 0;
            return (
              <rect
                key={d.day}
                className={`admin-dash-chart__bar${i === daily.length - 1 ? ' is-today' : ''}`}
                x={i * step + step * 0.18}
                y={H - h}
                width={step * 0.64}
                height={h}
                rx={Math.min(2, step * 0.2)}
              >
                <title>
                  {t.chartDay(d.day.replaceAll('-', '.'), formatMnt(d.revenueMnt), d.payments)}
                </title>
              </rect>
            );
          })}
        </svg>
        {total === 0 ? <p className="admin-dash-chart__empty">{t.chartEmpty}</p> : null}
      </div>
      {first && lastDay ? (
        <div className="admin-dash-chart__dates">
          <span>{first.slice(5).replace('-', '.')}</span>
          <span>{lastDay.slice(5).replace('-', '.')}</span>
        </div>
      ) : null}
    </section>
  );
}

function Kpi({
  icon,
  value,
  label,
  hint,
  to,
  tone,
  spark,
}: {
  icon: IconName;
  value: ReactNode;
  label: string;
  hint: string;
  to?: string;
  tone?: 'warning' | undefined;
  spark?: number[];
}) {
  const body = (
    <>
      <span className={`admin-dash-kpi__icon${tone ? ` admin-dash-kpi__icon--${tone}` : ''}`}>
        <Icon name={icon} size="small" />
      </span>
      <span className="admin-dash-kpi__label">{label}</span>
      <span className="admin-dash-kpi__value">{value}</span>
      <span className="admin-dash-kpi__hint">{hint}</span>
      {spark && spark.some((v) => v > 0) ? <Sparkline values={spark} /> : null}
    </>
  );
  return (
    <li className="admin-dash-kpi">
      {to ? (
        <Link to={to} className="admin-dash-kpi__link">
          {body}
        </Link>
      ) : (
        <div className="admin-dash-kpi__link">{body}</div>
      )}
    </li>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const W = 100;
  const H = 24;
  const max = Math.max(1, ...values);
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * W : 0);
  const y = (v: number) => H - 2 - (v / max) * (H - 4);
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(v)}`).join(' ');
  return (
    <svg
      className="admin-dash-spark"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="admin-dash-spark__area" d={`${line} L${W},${H} L0,${H} Z`} />
      <path className="admin-dash-spark__line" d={line} />
    </svg>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="admin-dash-section">{children}</h2>;
}

function Avatar({ letter }: { letter: string }) {
  return (
    <span className="admin-dash-avatar" aria-hidden="true">
      {letter}
    </span>
  );
}

function DateTile({ iso }: { iso: string }) {
  const [, month, day] = formatDate(iso).split('.');
  return (
    <span className="admin-dash-date" aria-hidden="true">
      <strong>{day}</strong>
      <small>{t.monthShort(Number(month))}</small>
    </span>
  );
}

function RankRow({
  to,
  rank,
  title,
  share,
  value,
  note,
}: {
  to: string;
  rank: number;
  title: string;
  share: number;
  value: string;
  note?: string;
}) {
  return (
    <Row to={to}>
      <span className="admin-dash-row__rank">{rank}</span>
      <span className="admin-dash-row__main admin-dash-row__main--bar">
        <strong>{title}</strong>
        <span className="admin-dash-meter" aria-hidden="true">
          <span style={{ inlineSize: `${Math.round(share * 100)}%` }} />
        </span>
      </span>
      <span className="admin-dash-row__side">
        <strong>{value}</strong>
        {note ? <small>{note}</small> : null}
      </span>
    </Row>
  );
}

import { Link, Navigate } from 'react-router';
import { Button, Notice, Skeleton, Timeline, type TimelineStep } from '@ongod/ui-web';
import { getCurrentSubscription } from '../api/endpoints';
import { ErrorNotice } from '../components/ErrorNotice';
import { mn } from '../i18n/mn';
import { formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

/** Where a request ends up: active after a QPay payment (ADR-0041), else closed. */
export default function Status() {
  usePage({ title: mn.status.metaTitle, noindex: true });
  const current = useAsync((signal) => getCurrentSubscription(signal));

  if (current.loading && !current.data) {
    return (
      <div className="portal-page" role="status" aria-busy="true" aria-label={mn.common.loading}>
        <Skeleton width="60%" />
        <Skeleton shape="pill" width="100%" />
      </div>
    );
  }
  if (current.error) {
    return (
      <div className="portal-page portal-narrow">
        <ErrorNotice error={current.error} />
        <Button variant="secondary" onClick={current.reload}>
          {mn.common.retry}
        </Button>
      </div>
    );
  }

  const subscription = current.data?.subscription;
  if (!subscription) {
    return (
      <div className="portal-page portal-narrow">
        <h1>{mn.status.title}</h1>
        <p>{mn.status.nothing}</p>
        <Link to="/buy" className="portal-linkbutton">
          {mn.status.choosePlan}
        </Link>
      </div>
    );
  }
  if (subscription.status === 'PENDING_PAYMENT') return <Navigate to="/pay" replace />;

  return (
    <div className="portal-page portal-narrow">
      <h1>{mn.status.title}</h1>
      <p className="portal-muted">
        {mn.status.reference}: <span className="portal-code">{subscription.referenceCode}</span>
      </p>

      {subscription.status === 'ACTIVE' ? (
        <>
          {/* A check that draws itself (ADR-0117); decorative, the notice below says it. */}
          <svg className="portal-done" viewBox="0 0 56 56" aria-hidden="true" focusable="false">
            <circle cx="28" cy="28" r="26" />
            <path d="M17 29l7 7 15-16" />
          </svg>
          <Timeline steps={activeSteps(subscription.endsAt)} stateLabels={mn.status.stateLabels} />
          <Notice tone="success" title={mn.status.activeTitle}>
            {mn.status.activeNote}
          </Notice>
          {/iPhone|Android/.test(navigator.userAgent) ? (
            <a className="portal-linkbutton portal-linkbutton--full" href="zuvuutavuu://home">
              {mn.appReturn.open}
            </a>
          ) : null}
        </>
      ) : (
        // Expired, cancelled or revoked, each in its own words (audit F10): start again with a plan.
        <>
          <Notice tone="warning">{endedText(subscription)}</Notice>
          <Link to="/buy" className="portal-linkbutton">
            {mn.status.choosePlan}
          </Link>
        </>
      )}
    </div>
  );
}

/** Хүлээгдэж байна → Идэвхжсэн (DESIGN.md "Portal screens"). */
function activeSteps(endsAt: string | null): TimelineStep[] {
  return [
    { label: mn.status.received, state: 'done' },
    {
      label: mn.status.active,
      state: 'done',
      ...(endsAt ? { text: mn.status.activeText(formatDate(endsAt)) } : {}),
    },
  ];
}

/** Why this request or access is over. EXPIRED is either a request never paid or used-up access. */
function endedText(subscription: { status: string; endsAt: string | null }): string {
  if (subscription.status === 'REVOKED') return mn.status.revoked;
  if (subscription.status === 'CANCELLED' || subscription.status === 'REJECTED') {
    return mn.status.cancelled;
  }
  return subscription.endsAt ? mn.status.ended : mn.status.expired;
}

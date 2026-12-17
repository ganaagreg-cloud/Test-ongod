import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import type { z } from 'zod';
import {
  PENDING_PAYMENT_TTL_MINUTES,
  type currentSubscriptionResponseSchema,
  type SubscriptionDto,
} from '@ongod/shared';
import { Button, Notice, Skeleton } from '@ongod/ui-web';
import { getCurrentSubscription } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { ErrorNotice } from '../components/ErrorNotice';
import { mn } from '../i18n/mn';
import { formatMnt } from '../lib/format';
import { openCheckout } from '../lib/checkout';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

type Current = z.infer<typeof currentSubscriptionResponseSchema>;

/** Every 2 s at first, every 4 s after 40 s, and it stops a minute after the time limit (ADR-0041, ADR-0119). */
const FAST_MS = 2_000;
const SLOW_MS = 4_000;
const SLOW_AFTER_MS = 40_000;
const GIVE_UP_MS = (PENDING_PAYMENT_TTL_MINUTES + 1) * 60_000;
const TTL_MS = PENDING_PAYMENT_TTL_MINUTES * 60_000;

/** When the request stops being payable: the server's deadline, else 15 minutes after it was made. */
const deadlineOf = (s: SubscriptionDto) =>
  s.expiresAt ? Date.parse(s.expiresAt) : Date.parse(s.createdAt) + TTL_MS;

/** 14:05 style: minutes and seconds left. */
const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

/**
 * Ran out of time unpaid (ADR-0119): our expiry (EXPIRED, never granted), Wire closing the
 * intent at the same deadline (CANCELLED after it), or the countdown reaching zero.
 */
const timedOut = (s: SubscriptionDto, now: number) =>
  (s.status === 'EXPIRED' && s.startsAt === null) ||
  ((s.status === 'PENDING_PAYMENT' || s.status === 'CANCELLED') && now >= deadlineOf(s));

/** The waiting room for a QPay payment: pay at the checkout, come back here, access arrives by itself. */
export default function Pay() {
  usePage({ title: mn.pay.metaTitle, noindex: true });
  const navigate = useNavigate();
  const { reloadUser } = useAuth();
  const [params] = useSearchParams();
  const canceledAtCheckout = params.get('canceled') === '1';
  const first = useAsync((signal) => getCurrentSubscription(signal));
  const [live, setLive] = useState<Current>();
  const [stopped, setStopped] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const current = live ?? first.data;
  const subscription = current?.subscription;
  const waiting = subscription?.status === 'PENDING_PAYMENT';

  // The countdown: one tick a second while the request can still be paid.
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  }, [waiting]);

  // Ask the API (which asks Wire) until the payment shows up as ACTIVE.
  useEffect(() => {
    if (!waiting) return;
    const startedAt = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      if (Date.now() - startedAt > GIVE_UP_MS) return setStopped(true);
      if (document.visibilityState === 'visible') {
        try {
          const next = await getCurrentSubscription();
          if (cancelled) return;
          setLive(next);
          if (next.subscription?.status === 'ACTIVE') {
            void reloadUser();
            navigate('/status', { replace: true });
            return;
          }
        } catch {
          // The next round tries again.
        }
      }
      const slow = Date.now() - startedAt > SLOW_AFTER_MS;
      timer = setTimeout(() => void tick(), slow ? SLOW_MS : FAST_MS);
    };
    timer = setTimeout(() => void tick(), FAST_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [waiting, navigate, reloadUser]);

  if (first.loading && !first.data) {
    return (
      <div className="portal-page" role="status" aria-busy="true" aria-label={mn.common.loading}>
        <Skeleton width="60%" />
        <Skeleton shape="pill" width="100%" />
      </div>
    );
  }
  if (first.error) {
    return (
      <div className="portal-page portal-narrow">
        <ErrorNotice error={first.error} />
        <Button variant="secondary" onClick={first.reload}>
          {mn.common.retry}
        </Button>
      </div>
    );
  }

  if (!subscription) return <Navigate to="/buy" replace />;
  if (subscription.status === 'ACTIVE') return <Navigate to="/status" replace />;
  if (timedOut(subscription, now)) {
    return (
      <div className="portal-page portal-narrow portal-pay">
        <section aria-labelledby="pay-expired" className="portal-card portal-pay__expired">
          <h1 id="pay-expired" className="portal-card__title">
            {mn.pay.expiredTitle}
          </h1>
          <p>{mn.pay.expiredBody(PENDING_PAYMENT_TTL_MINUTES)}</p>
          <p className="portal-muted">{mn.pay.expiredPaidNote}</p>
          <Link className="portal-linkbutton portal-linkbutton--full" to="/buy">
            {mn.pay.startOver}
          </Link>
        </section>
      </div>
    );
  }
  if (subscription.status !== 'PENDING_PAYMENT') {
    // Cancelled at the checkout, or closed: start again.
    return <Navigate to="/buy" replace />;
  }
  const left = deadlineOf(subscription) - now;

  return (
    <div className="portal-page portal-narrow portal-pay">
      <h1>{mn.pay.title}</h1>
      <p className="portal-lead">{mn.pay.lead(subscription.plan.name)}</p>

      <section aria-labelledby="pay-summary" className="portal-card">
        <h2 id="pay-summary" className="portal-card__title">
          {subscription.plan.name}
        </h2>
        {/* Order summary before QPay (ADR-0117). */}
        <dl className="portal-summary">
          <div>
            <dt>{mn.pay.summaryLength}</dt>
            <dd>{mn.plans.duration(subscription.plan.durationDays)}</dd>
          </div>
          <div className="portal-summary__total">
            <dt>{mn.pay.amount}</dt>
            <dd>{formatMnt(subscription.amountMnt)}</dd>
          </div>
        </dl>
        <p className="portal-muted">{mn.pay.qpayNote}</p>
        {/* The time limit (ADR-0119). A timer is not a live region, so it is not read out every second. */}
        <div
          className="portal-pay__timer"
          role="timer"
          aria-label={mn.pay.timeLeftLabel(clock(left))}
        >
          <span>{mn.pay.timeNote(PENDING_PAYMENT_TTL_MINUTES)}</span>
          <strong aria-hidden="true">{clock(left)}</strong>
        </div>
        {canceledAtCheckout ? <Notice tone="warning">{mn.pay.canceled}</Notice> : null}
        {subscription.checkoutUrl ? (
          <Button fullWidth onClick={() => openCheckout(subscription.checkoutUrl!, navigate)}>
            {mn.pay.payWithQpay}
          </Button>
        ) : (
          <Notice tone="danger">{mn.common.errorGeneric}</Notice>
        )}
      </section>

      <section aria-live="polite" className="portal-section">
        {stopped ? (
          <Notice tone="info">{mn.pay.stopped}</Notice>
        ) : (
          <p className="portal-muted" role="status">
            {mn.pay.waiting}
          </p>
        )}
      </section>
    </div>
  );
}

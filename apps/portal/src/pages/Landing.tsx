import { Link } from 'react-router';
import { Button, MountainLine, Notice, Skeleton } from '@ongod/ui-web';
import { getPlans } from '../api/endpoints';
import { PlanCard } from '../components/PlanCard';
import { StoreBadges } from '../components/StoreBadges';
import { useAuth } from '../auth/AuthContext';
import { mn } from '../i18n/mn';
import { formatMnt } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

// White like the admin (ADR-0114), sections from design A (ADR-0058): hero, facts,
// three steps, the plans, the app badges and questions.

/** Section heading: a small label over the serif title. */
function Heading({ id, kicker, title }: { id: string; kicker: string; title: string }) {
  return (
    <header className="portal-head">
      <p className="portal-kicker">{kicker}</p>
      <h2 id={id} className="portal-head__title">
        {title}
      </h2>
    </header>
  );
}

export default function Landing() {
  usePage({ title: mn.landing.metaTitle, description: mn.landing.metaDescription });
  const { status } = useAuth();
  const plans = useAsync(() => getPlans());
  // Off before launch (ADR-0072): the plans stay visible, without the buy links.
  const paymentsOpen = plans.data?.paymentsOpen ?? true;
  const list = plans.data?.plans ?? [];
  const cheapest = list.reduce<(typeof list)[number] | undefined>(
    (min, p) => (!min || p.priceMnt < min.priceMnt ? p : min),
    undefined,
  );
  const signedIn = status === 'authenticated';
  const cta = signedIn ? '/plans' : '/register';

  return (
    <div className="portal-landing">
      <section className="portal-hero" aria-labelledby="hero-title">
        <div className="portal-hero__inner">
          <MountainLine className="portal-hero__motif" />
          <p className="portal-kicker">{mn.landing.kicker}</p>
          <h1 id="hero-title" className="portal-hero__title">
            {mn.landing.title}
          </h1>
          <p className="portal-hero__lead">{mn.landing.lead}</p>
          <div className="portal-hero__actions">
            <Link to={cta} className="portal-linkbutton">
              {signedIn ? mn.nav.plans : mn.landing.planCta}
            </Link>
          </div>
          {cheapest ? (
            <p className="portal-hero__price">
              {mn.landing.priceLine(cheapest.name, formatMnt(cheapest.priceMnt))}
            </p>
          ) : null}
        </div>
      </section>

      <div className="portal-wrap">
        <dl className="portal-facts-strip" aria-label={mn.landing.factsLabel}>
          {mn.landing.facts.map((f) => (
            <div key={f.value}>
              <dt>{f.value}</dt>
              <dd>{f.text}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="portal-band portal-band--sunken" aria-labelledby="how-title">
        <div className="portal-wrap">
          <Heading id="how-title" kicker={mn.landing.howKicker} title={mn.landing.howTitle} />
          <ol className="portal-steps">
            {mn.landing.how.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="plans" className="portal-band" aria-labelledby="plan-title">
        <div className="portal-wrap">
          <Heading id="plan-title" kicker={mn.landing.planKicker} title={mn.landing.planTitle} />
          {plans.loading && !plans.data ? (
            <div className="portal-card" aria-busy="true" aria-label={mn.common.loading}>
              <Skeleton width="50%" />
              <Skeleton width="35%" />
              <Skeleton shape="pill" width="100%" />
            </div>
          ) : list.length > 0 ? (
            <div className="portal-plans">
              {list.map((plan) => (
                <PlanCard key={plan.id} plan={plan}>
                  {paymentsOpen ? (
                    <Link to={cta} className="portal-linkbutton portal-linkbutton--full">
                      {signedIn ? mn.nav.plans : mn.landing.planCta}
                    </Link>
                  ) : null}
                </PlanCard>
              ))}
            </div>
          ) : (
            <Notice tone="warning">
              {mn.landing.plansUnavailable}{' '}
              <Button variant="ghost" onClick={plans.reload}>
                {mn.common.retry}
              </Button>
            </Notice>
          )}
          {paymentsOpen ? (
            <>
              <p className="portal-muted">{mn.landing.payNote}</p>
              <p>
                <Link to={signedIn ? '/gift' : '/register'}>{mn.gift.giveLink}</Link>
              </p>
            </>
          ) : (
            <Notice tone="info">{mn.landing.paymentsClosed}</Notice>
          )}
        </div>
      </section>

      <section className="portal-band portal-band--tight" aria-labelledby="apps-title">
        <div className="portal-wrap">
          <Heading id="apps-title" kicker={mn.landing.appsKicker} title={mn.landing.appsTitle} />
          <StoreBadges />
        </div>
      </section>

      <section className="portal-band portal-band--sunken" aria-labelledby="faq-title">
        <div className="portal-wrap portal-faq">
          <Heading id="faq-title" kicker={mn.landing.faqKicker} title={mn.landing.faqTitle} />
          {mn.landing.faq.map((item, i) => (
            <details key={item.q} open={i === 0}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

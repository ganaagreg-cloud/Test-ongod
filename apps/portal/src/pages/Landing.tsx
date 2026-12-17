import { Link } from 'react-router';
import { Button, Icon, MountainLine, Notice, Skeleton } from '@ongod/ui-web';
import { getPlans } from '../api/endpoints';
import portrait from '../assets/portrait.webp';
import { PlanCard } from '../components/PlanCard';
import { StoreBadges } from '../components/StoreBadges';
import { useAuth } from '../auth/AuthContext';
import { mn } from '../i18n/mn';
import { formatMnt } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { usePage } from '../lib/usePage';

// The client's painting is the background of the first screen (ADR-0116), the title on its white
// side, then what members get, three steps, the plans on green, questions, and a last call to
// action with the apps (ADR-0117).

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
        <div className="portal-hero__media">
          <img
            className="portal-hero__art"
            src={portrait}
            alt={mn.landing.portraitAlt}
            width={1080}
            height={1528}
            fetchPriority="high"
          />
        </div>
        <div className="portal-hero__text">
          <p className="portal-hero__eyebrow">{mn.landing.eyebrow}</p>
          <h1 id="hero-title" className="portal-hero__title">
            {mn.landing.titleLines.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p className="portal-hero__lead">{mn.landing.lead}</p>
          <div className="portal-hero__actions">
            <Link to={cta} className="portal-linkbutton">
              {signedIn ? mn.nav.plans : mn.landing.planCta}
            </Link>
            <a href="#plans" className="portal-linkbutton portal-linkbutton--secondary">
              {mn.landing.seePlans}
            </a>
          </div>
          {cheapest ? (
            <p className="portal-muted">
              {mn.landing.priceLine(cheapest.name, formatMnt(cheapest.priceMnt))}
            </p>
          ) : null}
        </div>
      </section>

      <section className="portal-band portal-features" aria-labelledby="features-title">
        <div className="portal-wrap">
          <h2 id="features-title" className="portal-head__title">
            {mn.landing.featuresTitle}
          </h2>
          <ul className="portal-features__list">
            {mn.landing.features.map((f) => (
              <li key={f.title} className="portal-feature">
                <span className="portal-feature__icon">
                  <Icon name={f.icon} />
                </span>
                <span>
                  <b>{f.title}</b>
                  <small>{f.text}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="portal-band portal-band--sunken" aria-labelledby="how-title">
        <div className="portal-wrap">
          <h2 id="how-title" className="portal-head__title">
            {mn.landing.howTitle}
          </h2>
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

      <section id="plans" className="portal-band portal-band--plans" aria-labelledby="plan-title">
        <div className="portal-wrap">
          <h2 id="plan-title" className="portal-head__title">
            {mn.landing.planTitle}
          </h2>
          {plans.loading && !plans.data ? (
            <div className="portal-card" aria-busy="true" aria-label={mn.common.loading}>
              <Skeleton width="50%" />
              <Skeleton width="35%" />
              <Skeleton shape="pill" width="100%" />
            </div>
          ) : list.length > 0 ? (
            <div className="portal-plans">
              {list.map((plan) => (
                <PlanCard key={plan.id} plan={plan} plans={list}>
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

      <section className="portal-band" aria-labelledby="faq-title">
        <div className="portal-wrap portal-split">
          <h2 id="faq-title" className="portal-head__title">
            {mn.landing.faqTitle}
          </h2>
          <div className="portal-faq">
            {mn.landing.faq.map((item, i) => (
              <details key={item.q} open={i === 0}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
            <div className="portal-help">
              <p>
                <b>{mn.landing.helpTitle}</b>
                <span>{mn.landing.helpText}</span>
              </p>
              <Link to="/support" className="portal-linkbutton portal-linkbutton--secondary">
                {mn.footer.support}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="portal-band portal-band--last" aria-labelledby="apps-title">
        <div className="portal-wrap">
          <div className="portal-apps">
            <MountainLine className="portal-apps__motif" />
            <h2 id="apps-title" className="portal-head__title">
              {mn.landing.ctaTitle}
            </h2>
            <div className="portal-apps__actions">
              <Link to={cta} className="portal-linkbutton">
                {signedIn ? mn.nav.plans : mn.landing.planCta}
              </Link>
              <StoreBadges />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

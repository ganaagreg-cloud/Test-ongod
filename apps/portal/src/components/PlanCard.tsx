import type { ReactNode } from 'react';
import type { PlanDto } from '@ongod/shared';
import { mn } from '../i18n/mn';
import { formatMnt } from '../lib/format';
import { bestPlanOf, perMonth, savingOf } from '../lib/planPrice';

/**
 * A plan: name, price, what it includes and the call to action. One that saves money is raised,
 * with a badge and a moving border (ADR-0117).
 */
export function PlanCard({
  plan,
  plans,
  heading: Heading = 'h3',
  children,
}: {
  plan: PlanDto;
  /** Every plan on offer, to compare the price with. */
  plans: PlanDto[];
  /** h3 under a section heading (landing), h2 directly under the page title (plans page). */
  heading?: 'h2' | 'h3';
  /** The call to action. */
  children?: ReactNode;
}) {
  const monthly = perMonth(plan);
  const saving = savingOf(plan, plans);
  // Every plan that saves money says how much; only the best one is raised with the badge.
  const best = bestPlanOf(plans) === plan;
  return (
    <article
      className={best ? 'portal-plan portal-plan--best' : 'portal-plan'}
      aria-label={plan.name}
    >
      {best ? <span className="portal-plan__shine" aria-hidden="true" /> : null}
      <div className="portal-plan__inner">
        {best ? <span className="portal-plan__badge">{mn.plans.bestBadge}</span> : null}
        <Heading className="portal-plan__name">{plan.name}</Heading>
        <p className="portal-plan__price">{formatMnt(plan.priceMnt)}</p>
        <div className="portal-plan__notes">
          {plan.name === mn.plans.duration(plan.durationDays) ? null : (
            <p>{mn.plans.duration(plan.durationDays)}</p>
          )}
          {monthly ? <p>{mn.plans.perMonth(formatMnt(monthly))}</p> : null}
          {saving ? (
            <p className="portal-plan__saving">
              {mn.plans.saving(saving.months, formatMnt(saving.amount))}
            </p>
          ) : null}
        </div>
        <PlanIncludes />
        {children}
      </div>
    </article>
  );
}

/** What every plan includes (the same for all), shown in each card. */
function PlanIncludes() {
  return (
    <ul className="portal-includes">
      {mn.plans.includes.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}

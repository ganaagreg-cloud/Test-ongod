import type { PlanDto } from '@ongod/shared';

type Priced = Pick<PlanDto, 'durationDays' | 'priceMnt'>;

const monthsOf = (plan: Priced) => Math.round(plan.durationDays / 30);

/** Price of one month of a plan of two months or longer, to the nearest 100₮. */
export function perMonth(plan: Priced): number | null {
  const months = monthsOf(plan);
  return months < 2 ? null : Math.round(plan.priceMnt / months / 100) * 100;
}

/** What a longer plan saves against buying the one-month plan that many times. */
export function savingOf(plan: Priced, plans: Priced[]): { months: number; amount: number } | null {
  const months = monthsOf(plan);
  const monthly = plans.find((p) => monthsOf(p) === 1);
  if (!monthly || months < 2) return null;
  const amount = monthly.priceMnt * months - plan.priceMnt;
  return amount > 0 ? { months, amount } : null;
}

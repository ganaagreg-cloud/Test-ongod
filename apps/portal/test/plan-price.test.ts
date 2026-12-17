import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestPlanOf, perMonth, savingOf } from '../src/lib/planPrice';

const day = { durationDays: 1, priceMnt: 100 };
const month = { durationDays: 30, priceMnt: 150_000 };
const year = { durationDays: 365, priceMnt: 1_200_000 };

test('a year is compared with 12 one-month plans', () => {
  assert.equal(perMonth(year), 100_000);
  assert.deepEqual(savingOf(year, [day, month, year]), { months: 12, amount: 600_000 });
});

test('no saving is claimed without a monthly plan or when the long plan is not cheaper', () => {
  assert.equal(perMonth(month), null);
  assert.equal(savingOf(month, [month, year]), null);
  assert.equal(savingOf(year, [day, year]), null);
  assert.equal(savingOf({ ...year, priceMnt: 1_800_000 }, [month]), null);
});

test('only the plan with the lowest price per month is the best one', () => {
  const m = { durationDays: 30, priceMnt: 19_000 };
  const q = { durationDays: 90, priceMnt: 49_000 };
  const y = { durationDays: 365, priceMnt: 99_000 };
  assert.deepEqual(savingOf(q, [m, q, y]), { months: 3, amount: 8_000 });
  assert.deepEqual(savingOf(y, [m, q, y]), { months: 12, amount: 129_000 });
  assert.equal(bestPlanOf([m, q, y]), y);
  assert.equal(bestPlanOf([m]), null);
});

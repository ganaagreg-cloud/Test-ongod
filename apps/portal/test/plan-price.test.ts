import assert from 'node:assert/strict';
import { test } from 'node:test';
import { perMonth, savingOf } from '../src/lib/planPrice';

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

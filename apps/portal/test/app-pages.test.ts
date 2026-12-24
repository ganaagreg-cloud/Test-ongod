import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { defaultTerms } from '@ongod/shared/default-terms';

// ADR-0053: the pages the mobile apps open (/app/*) must not lead to a purchase.
const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('the app-only layout has no navigation, links or plans', () => {
  const layout = read('../src/layout/AppLayout.tsx');
  assert.doesNotMatch(layout, /NavLink|<Link|<a |href=|to=|plans|mn\.nav|mn\.footer/);
});

test('the /app routes sit outside the normal Layout and hold only the legal and return pages', () => {
  const app = read('../src/App.tsx');
  const start = app.indexOf('path="app"');
  assert.ok(start > 0, 'no /app route');
  const block = app.slice(start, app.indexOf('<Route element={<Layout'));
  assert.match(block, /AppTerms/);
  assert.match(block, /AppPrivacy/);
  assert.doesNotMatch(block, /Plans|Pay|Account|Login|Register|Status/);
});

test('the page after an in-app payment only leads back to the app (ADR-0113)', () => {
  const page = read('../src/pages/AppReturn.tsx');
  assert.deepEqual(page.match(/zuvuutavuu:\/\/\w+/g), ['zuvuutavuu://gift', 'zuvuutavuu://pay']);
  assert.doesNotMatch(page, /<Link|navigate|href="/);
});

test('the app copy leaves out every section flagged as payment, and the terms flag theirs', () => {
  assert.match(read('../src/pages/Legal.tsx'), /!\(app && section\.payment\)/);
  assert.match(read('../src/pages/Legal.tsx'), /payment: section\.hideInApp/);
  assert.deepEqual(
    defaultTerms.filter((s) => s.hideInApp).map((s) => s.title),
    [
      '4. Үнэ, төлбөр, үзэх эрх',
      '5. Сунгалт, захиалга цуцлах',
      '6. Төлбөр буцаах, доголдол арилгах',
    ],
  );
});

test('the public support page has its own route outside /app and no payment wording', () => {
  const app = read('../src/App.tsx');
  assert.ok(app.indexOf('path="support"') > app.indexOf('<Route element={<Layout'));
  const page = read('../src/pages/Support.tsx');
  assert.doesNotMatch(page, /plans|Pay|price|төлбөр/i);
});

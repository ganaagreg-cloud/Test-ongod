import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultHelp } from './default-help';
import { defaultTerms } from './default-terms';
import { parseSiteText, saveSiteTextRequestSchema } from './site-content';

test('every line is a paragraph, lines starting with "- " make one list, empty lines are skipped', () => {
  assert.deepEqual(parseSiteText('Нэг\n\n- а\n• б\nХоёр - гурав\n-5 хэм\n- в'), [
    'Нэг',
    ['а', 'б'],
    'Хоёр - гурав',
    '-5 хэм',
    ['в'],
  ]);
  assert.deepEqual(parseSiteText(' \n'), []);
});

test('the built-in texts can be saved as they are', () => {
  for (const sections of [defaultTerms, defaultHelp]) {
    assert.deepEqual(saveSiteTextRequestSchema.parse({ sections }).sections, sections);
  }
  assert.equal(defaultTerms.length, 12);
});

test('an empty section or no section at all is refused', () => {
  assert.equal(saveSiteTextRequestSchema.safeParse({ sections: [] }).success, false);
  const empty = { title: ' ', text: '' };
  assert.equal(saveSiteTextRequestSchema.safeParse({ sections: [empty] }).success, false);
});

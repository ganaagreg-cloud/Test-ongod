import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultHelp } from './default-help';
import { defaultTerms } from './default-terms';
import {
  announcementIsOn,
  parseSiteText,
  saveContactsRequestSchema,
  saveSiteTextRequestSchema,
  siteContentResponseSchema,
} from './site-content';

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

test('an announcement without an end is always on; with one, until that moment', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  assert.equal(announcementIsOn({ endsAt: null }, now), true);
  assert.equal(announcementIsOn({ endsAt: '2027-01-01T00:00:01Z' }, now), true);
  assert.equal(announcementIsOn({ endsAt: '2027-01-01T00:00:00Z' }, now), false);
});

test('contacts: links get https, empty fields are null, other sites are refused', () => {
  const empty = { email: '', phone: ' ', facebook: '', instagram: '' };
  assert.deepEqual(saveContactsRequestSchema.parse({ ...empty, facebook: 'm.me/a' }), {
    email: null,
    phone: null,
    facebook: 'https://m.me/a',
    instagram: null,
  });
  for (const facebook of ['notfacebook.com/a', 'javascript:alert(1)', 'facebook', 'x@y.mn']) {
    assert.equal(saveContactsRequestSchema.safeParse({ ...empty, facebook }).success, false);
  }
});

test("an older server's answer without announcement and contacts still parses", () => {
  const parsed = siteContentResponseSchema.parse({ terms: null, help: null });
  assert.equal(parsed.announcement, null);
  assert.equal(parsed.contacts.phone, null);
});

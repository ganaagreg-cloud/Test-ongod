import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOlderVersion, parseVersion } from './version';

// SPEC I: older than the newest version = a card on Нүүр; below the minimum = the blocking screen.

test('versions are compared number by number, not as text', () => {
  assert.equal(isOlderVersion('0.9.0', '1.0.0'), true);
  assert.equal(isOlderVersion('1.2.9', '1.3.0'), true);
  assert.equal(isOlderVersion('1.0.9', '1.0.10'), true); // "9" < "10" as numbers
  assert.equal(isOlderVersion('1.10.0', '1.9.0'), false);
});

test('the minimum itself and anything newer is fine', () => {
  assert.equal(isOlderVersion('1.0.0', '1.0.0'), false);
  assert.equal(isOlderVersion('2.0.0', '1.99.99'), false);
});

test('an unreadable installed version never locks the app', () => {
  assert.equal(isOlderVersion(null, '1.0.0'), false);
  assert.equal(isOlderVersion(undefined, '1.0.0'), false);
  assert.equal(isOlderVersion('dev', '1.0.0'), false);
});

test('an unreadable minimum never locks the app', () => {
  assert.equal(isOlderVersion('1.0.0', 'x'), false);
});

test('build suffixes are ignored', () => {
  assert.deepEqual(parseVersion('1.4.0-beta.1'), [1, 4, 0]);
  assert.equal(parseVersion('1'), undefined);
  assert.equal(parseVersion('1.2.3.4'), undefined);
});

test('two numbers, as the stores show them, work like three', () => {
  assert.deepEqual(parseVersion('1.12'), [1, 12, 0]);
  assert.equal(isOlderVersion('1.11', '1.12.0'), true);
  assert.equal(isOlderVersion('1.12', '1.12.0'), false);
  assert.equal(isOlderVersion('1.12', '1.2.0'), false);
});

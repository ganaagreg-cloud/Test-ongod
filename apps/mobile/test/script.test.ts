import assert from 'node:assert/strict';
import { test } from 'node:test';
import { episodeDetailSchema } from '@ongod/shared';
import { SCRIPT_BLOCK_CHARS, scriptBlocks } from '../src/lib/script';

// "Зохиол" (ADR-0131): how the full text is cut for the screen.

test('blank lines make paragraphs, single line breaks stay', () => {
  assert.deepEqual(scriptBlocks('Нэг\nхоёр\r\n\r\n \nГурав\n'), [
    { text: 'Нэг\nхоёр', paragraph: true },
    { text: 'Гурав', paragraph: true },
  ]);
  assert.deepEqual(scriptBlocks(' \n\n '), []);
});

test('a very long paragraph is cut between sentences and loses no words', () => {
  const text = 'Өвөг дээдсийн үг үүрд үлдэнэ. '.repeat(3400).trim();
  const blocks = scriptBlocks(text);
  assert.ok(blocks.length > 1);
  assert.ok(blocks.every((b) => b.text.length <= SCRIPT_BLOCK_CHARS && b.text.endsWith('.')));
  assert.deepEqual(
    blocks.map((b) => b.paragraph),
    blocks.map((_, i) => i === 0),
  );
  assert.equal(blocks.map((b) => b.text).join(' '), text);
});

test('text without spaces is still cut', () => {
  const text = 'ү'.repeat(SCRIPT_BLOCK_CHARS * 2 + 5);
  assert.equal(
    scriptBlocks(text)
      .map((b) => b.text)
      .join(''),
    text,
  );
});

test('an older server that does not send hasScript still works', () => {
  assert.equal(episodeDetailSchema.shape.hasScript.parse(undefined), false);
});

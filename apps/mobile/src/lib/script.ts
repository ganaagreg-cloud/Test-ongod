// "Зохиол" (ADR-0131): cuts the full text of an episode into blocks, because one Text with 100,000
// characters is slow to lay out on a phone. No React Native here: unit-tested in test/script.test.ts.

/** Longest block; an ordinary paragraph is far below it. */
export const SCRIPT_BLOCK_CHARS = 2000;

export interface ScriptBlock {
  text: string;
  /** Starts a new paragraph; false for the rest of a paragraph that was too long for one block. */
  paragraph: boolean;
}

/** Where to cut a text that is too long: after a line, else a sentence, else a word. */
function cutAt(text: string): number {
  const head = text.slice(0, SCRIPT_BLOCK_CHARS);
  const line = head.lastIndexOf('\n');
  if (line > 0) return line + 1;
  const sentence = Math.max(...['. ', '! ', '? ', '… '].map((end) => head.lastIndexOf(end)));
  if (sentence > 0) return sentence + 2;
  const word = head.lastIndexOf(' ');
  return word > 0 ? word + 1 : SCRIPT_BLOCK_CHARS;
}

/** Blank lines separate paragraphs; single line breaks (verse, dialogue) stay inside one. */
export function scriptBlocks(script: string): ScriptBlock[] {
  const blocks: ScriptBlock[] = [];
  for (const raw of script.replace(/\r\n?/g, '\n').split(/\n[^\S\n]*(?:\n[^\S\n]*)+/)) {
    let rest = raw.trim();
    let paragraph = true;
    while (rest.length > SCRIPT_BLOCK_CHARS) {
      const cut = cutAt(rest);
      blocks.push({ text: rest.slice(0, cut).trimEnd(), paragraph });
      rest = rest.slice(cut);
      paragraph = false;
    }
    if (rest) blocks.push({ text: rest, paragraph });
  }
  return blocks;
}

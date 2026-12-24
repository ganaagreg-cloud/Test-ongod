import type { Db, Prisma } from '../db';

/**
 * "Зохиол", the full text of an episode (ADR-0131). A TEXT column holds 65,535 bytes and Cyrillic
 * takes 2 bytes a letter, so a long text is stored as several parts: portable, no MEDIUMTEXT.
 */

/** UTF-16 units per part: at most 3 bytes each in UTF-8, so a part always fits TEXT. */
export const SCRIPT_PART_CHARS = 20_000;

export function splitScript(script: string): string[] {
  const parts: string[] = [];
  for (let start = 0; start < script.length;) {
    let end = Math.min(start + SCRIPT_PART_CHARS, script.length);
    // Never cut an emoji (a surrogate pair) in two: half of one cannot be stored.
    const last = script.charCodeAt(end - 1);
    if (end < script.length && last >= 0xd800 && last <= 0xdbff) end--;
    parts.push(script.slice(start, end));
    start = end;
  }
  return parts;
}

/** The whole text, or '' when the episode has none. */
export async function loadScript(db: Db, episodeId: string): Promise<string> {
  const parts = await db.episodeScriptPart.findMany({
    where: { episodeId },
    orderBy: { position: 'asc' },
    select: { body: true },
  });
  return parts.map((p) => p.body).join('');
}

/** Replaces the text inside the caller's transaction; a blank one removes it. */
export async function saveScript(tx: Prisma.TransactionClient, episodeId: string, script: string) {
  await tx.episodeScriptPart.deleteMany({ where: { episodeId } });
  if (script.trim() === '') return;
  await tx.episodeScriptPart.createMany({
    data: splitScript(script).map((body, position) => ({ episodeId, position, body })),
  });
}

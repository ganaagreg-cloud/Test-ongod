/**
 * Parses "1.4.0" into [1, 4, 0]; a missing last number counts as 0, because the store versions
 * have only two ("1.12"). Anything else (including a missing value) gives undefined.
 */
export function parseVersion(
  value: string | null | undefined,
): [number, number, number] | undefined {
  const match = /^(\d+)\.(\d+)(?:\.(\d+))?(?![\d.])/.exec(value ?? '');
  if (!match) return undefined;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
}

/**
 * True when `current` is older than `other` (SPEC I). An unreadable version on either side is
 * never "older": the app must not lock itself out because of a build setup mistake (the server
 * cannot tell the difference either).
 */
export function isOlderVersion(
  current: string | null | undefined,
  other: string | null | undefined,
): boolean {
  const have = parseVersion(current);
  const need = parseVersion(other);
  if (!have || !need) return false;
  for (let i = 0; i < 3; i++) {
    if (have[i]! !== need[i]!) return have[i]! < need[i]!;
  }
  return false;
}

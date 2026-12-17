/**
 * Listening progress -> PUT /v1/progress/:episodeId (ADR-0021: whole seconds, last write wins, the
 * client decides `completed`, a later `completed: false` clears it).
 *
 * Saves go out while playing every `intervalSec`, and at once on pause, seek, end, sleep-timer stop,
 * when another episode starts and when the player closes. Only one request is in flight: the server
 * keeps whichever write arrives last, so two close requests could land out of order. Requests that
 * arrive meanwhile are merged into one that sends the newest position afterwards. A failed save (no
 * network) is dropped and tried again at the next trigger.
 *
 * Always `await flush(...)` before `track()` of another episode.
 */

/** Within this many seconds of the end the episode counts as heard. */
export const COMPLETE_WITHIN_SEC = 10;
export const SAVE_EVERY_SEC = 15;

export interface ProgressBody {
  positionSec: number;
  completed: boolean;
  /** Seconds played since the last accepted save (ADR-0120); left out when 0. */
  listenedSec?: number;
}

/**
 * A jump between two engine updates bigger than this is a seek or a stall, not playback, and is
 * not counted as watch time (updates come about every second; 2x speed doubles the step).
 */
export const MAX_PLAY_STEP_SEC = 5;
/** Same cap as the server (MAX_LISTENED_SEC): more stays for the next save. */
const MAX_LISTENED_PER_SAVE = 900;

export type SaveReason = 'tick' | 'pause' | 'seek' | 'ended' | 'sleep' | 'switch' | 'close';

export function createProgressSaver(
  save: (episodeId: string, body: ProgressBody) => Promise<void>,
  options: { intervalSec?: number } = {},
) {
  const intervalSec = options.intervalSec ?? SAVE_EVERY_SEC;
  let episodeId: string | undefined;
  let durationSec = 0;
  let positionSec = 0;
  /** What the server last accepted for this episode. */
  let saved: ProgressBody | undefined;
  let inFlight: Promise<void> | undefined;
  /** The send loop is running and will still pick up `wantSend`. */
  let running = false;
  let wantSend = false;
  let wantEnded = false;
  /** Played seconds the server has not accepted yet (kept across failed saves). */
  let unsent = 0;
  let lastPosition: number | undefined;

  const current = (ended: boolean): ProgressBody => ({
    positionSec: Math.max(0, Math.floor(positionSec)),
    completed: ended || (durationSec > 0 && durationSec - positionSec <= COMPLETE_WITHIN_SEC),
  });

  const same = (a: ProgressBody | undefined, b: ProgressBody) =>
    a !== undefined && a.positionSec === b.positionSec && a.completed === b.completed;

  function send(ended: boolean): Promise<void> {
    if (!episodeId) return Promise.resolve();
    wantSend = true;
    wantEnded ||= ended;
    if (running && inFlight) return inFlight;
    running = true;
    const run = async () => {
      try {
        while (wantSend && episodeId) {
          wantSend = false;
          const wasEnded = wantEnded;
          wantEnded = false;
          const id = episodeId;
          const body = current(wasEnded);
          if (same(saved, body)) continue;
          const listened = Math.min(MAX_LISTENED_PER_SAVE, Math.floor(unsent));
          const sent = listened > 0 ? { ...body, listenedSec: listened } : body;
          try {
            await save(id, sent);
            unsent = Math.max(0, unsent - listened);
            if (id === episodeId) saved = body;
          } catch {
            // Offline or a server hiccup: the next trigger sends the then-current position.
          }
        }
      } finally {
        // In the same step as the last look at `wantSend`: a save asked for after this point
        // starts a new loop instead of joining one that has already stopped (it would be lost).
        running = false;
      }
    };
    // `finally` runs in a later tick; it only clears the promise if no newer loop replaced it.
    const pending = run().finally(() => {
      if (inFlight === pending) inFlight = undefined;
    });
    inFlight = pending;
    return pending;
  }

  return {
    /** A new episode was loaded. `startAtSec` is where it resumes (already saved on the server). */
    track(id: string, duration: number, startAtSec = 0) {
      episodeId = id;
      durationSec = duration;
      positionSec = startAtSec;
      lastPosition = startAtSec;
      wantSend = false;
      wantEnded = false;
      saved = { positionSec: Math.floor(startAtSec), completed: false };
    },
    setDuration(duration: number) {
      if (duration > 0) durationSec = duration;
    },
    /** Every engine update: remembers the position and saves on the interval while playing. */
    update(position: number, playing: boolean): void {
      if (playing && lastPosition !== undefined) {
        const step = position - lastPosition;
        if (step > 0 && step <= MAX_PLAY_STEP_SEC) unsent += step;
      }
      lastPosition = position;
      positionSec = position;
      if (playing && saved && position - saved.positionSec >= intervalSec) void send(false);
    },
    /** Save now (if anything changed). `ended` marks the episode as heard. */
    flush(reason: SaveReason): Promise<void> {
      return send(reason === 'ended');
    },
    /** Forget the episode (after a final flush). */
    clear() {
      episodeId = undefined;
      saved = undefined;
    },
    currentEpisodeId: () => episodeId,
  };
}

export type ProgressSaver = ReturnType<typeof createProgressSaver>;

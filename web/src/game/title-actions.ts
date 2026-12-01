// ============================================================================
// title-actions: what the title screen can do to a saved run without opening
// the game.
//
// Abandon. The rule is the one the Esc menu already applies: the `abandon`
// command of the engine. From the title it is applied to the run AS IT WAS
// SAVED: the time the player was away is not worked out first (play test,
// 01/12/2026: working out days of absence only to throw the run away kept the
// player waiting for minutes before "New run" could be pressed). Everything of
// the run is wiped by the command anyway; the profile keeps the score, the
// stones and the record of the islanders as they stood at the last save.
// This function
//   - wakes a resting player (the engine refuses every command but "wake"
//     while resting; in the game the player would press Wake first), and
//   - sends `abandon`, dated `now`.
// A run whose 14 days ran out before `now` is not abandoned: by the clock it
// has already ended, so it is closed as "expired" at its last hour, again as
// it was saved. (Continue still works the whole absence out and shows how the
// run really ended; this is the quick way to a new run.)
// ============================================================================
import { BAL, HOUR, type GameState } from './core';
import { dispatch, endRun } from './engine';

export type AbandonOutcome =
  | { ok: true; ending: 'abandoned' | 'expired' }
  | { ok: false; reason: string };

const intent = (type: string, now: number) => ({ id: `${type}-title-${Math.floor(now).toString(36)}-${Math.random().toString(36).slice(2, 8)}`, type });

/** The moment the 14 days of a run are over (the same line sim.ts draws). */
export const runExpiry = (run: NonNullable<GameState['run']>) => run.startedAt - run.qaOffset + BAL.run.maxRunHours * HOUR;

export function abandonSavedRun(gs: GameState, now: number): AbandonOutcome {
  const run = gs.run;
  if (!run) return { ok: false, reason: 'No active run.' };
  const expiry = runExpiry(run);
  if (now >= expiry) {
    // The last days were not worked out, so nobody's survival of them is known. Without this the engine would count
    // every islander who was alive at the save as "survived on the island" (it sees a run that reached its end with
    // no assault left open), which the chronicle would then state as fact.
    for (const h of Object.values(run.humanWorld?.people ?? {})) if (!h.outcome && h.state !== 'EVACUATED' && h.state !== 'DEAD') h.outcome = 'UNRESOLVED';
    const ended = endRun(gs, 'expired', expiry);
    return ended.ok ? { ok: true, ending: 'expired' } : { ok: false, reason: ended.reason };
  }
  // A device clock that was set back must not make the engine refuse the command as older than the save.
  const at = Math.max(now, run.clock.lastSimAt);
  if (run.rest) { const woke = dispatch(gs, intent('restCancel', at), at); if (!woke.ok) return { ok: false, reason: woke.reason }; }
  const res = dispatch(gs, intent('abandon', at), at);
  if (!res.ok) return { ok: false, reason: res.reason };
  return { ok: true, ending: 'abandoned' };
}

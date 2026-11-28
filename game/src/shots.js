// The screenshot scenes behind ?shot=start|play|dim|breathe. Each one plays the
// real rules forward from a fresh night for a fixed goal, steered by a simple
// autopilot — turn the ring slowly toward the nearest firefly still waiting —
// so the frame is what a real session looks like and the same seed always
// gives the same frame.
import { STEP } from './config.js';
import { angularDiff, PHASE_BREATHE } from './world.js';

const MAX_SIM_SECONDS = 420;

/**
 * Turn the ring toward the closest waiting firefly, easing off as it nears:
 * the speed asked for is proportional to the distance, so the ring is already
 * turning gently when the nest arrives and the firefly settles instead of
 * startling. Returns the turn for this step, -1 to 1.
 */
function autopilot(lullock) {
  const state = lullock.state;
  let best = null;
  let bestDiff = Infinity;
  for (let index = 0; index < state.fireflies.length; index += 1) {
    const fly = state.fireflies[index];
    if (fly.settled) continue;
    const diff = angularDiff(lullock.nestAngle(index), fly.target);
    if (Math.abs(diff) < bestDiff) {
      bestDiff = Math.abs(diff);
      best = diff;
    }
  }
  if (best === null) return 0;
  if (bestDiff < 0.01) return 0;
  return Math.max(-1, Math.min(1, best * 2.2));
}

/**
 * Set `lullock` to the named scene (start, play, dim or breathe; any other name
 * is start) and return the phase to draw over it.
 */
export function stageShot(name, lullock) {
  lullock.reset();
  const state = lullock.state;
  if (name !== 'play' && name !== 'dim' && name !== 'breathe') return state.phase;
  const want = name === 'play' ? 4 : name === 'dim' ? 6 : 8;
  const limit = MAX_SIM_SECONDS / STEP;
  for (let index = 0; index < limit; index += 1) {
    if (state.settledCount >= want) break;
    lullock.step(STEP, autopilot(lullock), 0);
  }
  if (name === 'breathe' && state.phase === PHASE_BREATHE) {
    // Drift into the middle of the first slow breath, so the cue reads at a glance.
    const settle = 3.2 / STEP;
    for (let index = 0; index < settle; index += 1) lullock.step(STEP, 0, 0);
  }
  return state.phase;
}

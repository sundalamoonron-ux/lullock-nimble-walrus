// The night's rules and state, with no drawing and no browser in it: the ring the
// player turns, the eight fireflies waiting for their nests, the slow dimming that
// follows each settle, and the breathing cue that closes the session. step()
// advances one fixed step and returns what happened as bit flags, so the caller
// can react — a chime, a quieter hum — without the world knowing about sound.
import {
  BREATH, BREATHE_DELAY, DIM_BREATHE, DIM_PER_SETTLE, DRAG_SCALE, HUM_END,
  HUM_START, NESTS, OFFSET_SPREAD, SETTLE_SPEED, SETTLE_WINDOW, TURN_EASE,
  TURN_SPEED,
} from './config.js';

export const EVENT_SETTLED = 1;
export const EVENT_BREATHE = 2;
export const EVENT_DONE = 4;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_GOODNIGHT = 'goodnight';

/** The shortest signed turn from one angle to another, in (-PI, PI]. */
export function angularDiff(from, to) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff <= -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function createLullock(random) {
  const state = {
    time: 0,
    ringAngle: 0,
    ringVelocity: 0,
    settledCount: 0,
    phase: PHASE_TITLE,
    breatheT: 0,
    fireflies: [],
  };

  function dealFireflies() {
    state.fireflies = [];
    for (let index = 0; index < NESTS; index += 1) {
      const home = (index / NESTS) * Math.PI * 2;
      // Each firefly waits a little off its nest's home angle, a different little
      // for each one, so one sweep of the ring can never settle them all at once:
      // the player rocks the ring back and forth, meeting them one by one. The
      // wait is always outside the settle window, so no firefly is home before
      // the player has turned the ring at all.
      const offset = (random() < 0.5 ? -1 : 1) * (0.18 + random() * (OFFSET_SPREAD - 0.18));
      state.fireflies.push({
        home,
        target: home + offset,
        settled: false,
        startled: 0,
        bobPhase: random() * Math.PI * 2,
        bobSpeed: 0.45 + random() * 0.35,
        glow: 0,
      });
    }
  }

  function reset() {
    state.time = 0;
    state.ringAngle = 0;
    state.ringVelocity = 0;
    state.settledCount = 0;
    state.phase = PHASE_TITLE;
    state.breatheT = 0;
    dealFireflies();
  }

  /** Where nest `index` sits right now, on the ring the player has turned. */
  function nestAngle(index) {
    return state.fireflies[index].home + state.ringAngle;
  }

  /**
   * One fixed step. `turn` is -1 to 1 from the held keys (or a fraction of it,
   * for a gentle approach); `drag` is the pointer's horizontal travel since
   * the last step, in pixels. Returns the events of this step as bit flags.
   */
  function step(dt, turn, drag) {
    let events = 0;
    state.time += dt;
    if (state.phase === PHASE_BREATHE) {
      state.breatheT += dt;
      if (state.breatheT >= BREATH.count * (BREATH.inSeconds + BREATH.outSeconds)) {
        state.phase = PHASE_GOODNIGHT;
        events |= EVENT_DONE;
      }
      return events;
    }
    if (state.phase === PHASE_GOODNIGHT) return events;

    // The ring eases toward the speed the player asks for, never faster than a
    // slow turn: nothing in this game is allowed to hurry.
    const wanted = turn * TURN_SPEED;
    state.ringVelocity += (wanted - state.ringVelocity) * Math.min(1, TURN_EASE * dt);
    state.ringAngle += state.ringVelocity * dt + drag * DRAG_SCALE;
    state.ringAngle = angularDiff(0, state.ringAngle);

    for (let index = 0; index < NESTS; index += 1) {
      const fly = state.fireflies[index];
      if (fly.startled > 0) fly.startled = Math.max(0, fly.startled - dt);
      if (fly.settled) {
        fly.glow = Math.min(1, fly.glow + dt * 2);
        continue;
      }
      const diff = angularDiff(nestAngle(index), fly.target);
      if (Math.abs(diff) > SETTLE_WINDOW) continue;
      // A nest that rushes past startles its firefly instead of settling it:
      // the fly flickers, waits, and lets the player try again more slowly.
      if (Math.abs(state.ringVelocity) > SETTLE_SPEED) {
        fly.startled = 0.7;
        continue;
      }
      fly.settled = true;
      fly.glow = 0.2;
      state.settledCount += 1;
      events |= EVENT_SETTLED;
      if (state.phase === PHASE_TITLE) state.phase = PHASE_PLAY;
      if (state.settledCount === NESTS) {
        state.phase = PHASE_BREATHE;
        state.breatheT = -BREATHE_DELAY;
        events |= EVENT_BREATHE;
      }
    }
    return events;
  }

  reset();
  return { state, step, reset, nestAngle };
}

/** How dark the scene has grown, 0 at dusk to DIM_BREATHE at the last breath. */
export function dimLevel(state) {
  if (state.phase === PHASE_GOODNIGHT) return DIM_BREATHE;
  if (state.phase === PHASE_BREATHE) {
    const settled = state.settledCount * DIM_PER_SETTLE;
    const into = Math.min(1, Math.max(0, state.breatheT + BREATHE_DELAY) / 6);
    return settled + (DIM_BREATHE - settled) * into;
  }
  return state.settledCount * DIM_PER_SETTLE;
}

/** The hum's share of full volume: quieter with every firefly that settles. */
export function humLevel(state) {
  const progress = state.settledCount / NESTS;
  if (state.phase === PHASE_BREATHE || state.phase === PHASE_GOODNIGHT) return HUM_END;
  return HUM_START + (HUM_END - HUM_START) * progress;
}

/**
 * Where the breathing cue is: 'wait' in the stillness before the first breath,
 * then 'in' and 'out' with `phaseT` from 0 to 1 through that half of the breath,
 * and `breath` counting 1, 2, 3.
 */
export function breathState(state) {
  if (state.phase !== PHASE_BREATHE) return { kind: 'idle', breath: 0, phaseT: 0 };
  if (state.breatheT < 0) return { kind: 'wait', breath: 1, phaseT: 0 };
  const cycle = BREATH.inSeconds + BREATH.outSeconds;
  const breath = Math.min(BREATH.count, Math.floor(state.breatheT / cycle) + 1);
  const within = state.breatheT % cycle;
  if (within < BREATH.inSeconds) return { kind: 'in', breath, phaseT: within / BREATH.inSeconds };
  return { kind: 'out', breath, phaseT: (within - BREATH.inSeconds) / BREATH.outSeconds };
}

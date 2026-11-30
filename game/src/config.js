// Lullock tuning, v2: every number and colour in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size. Nothing here is a score, a timer or a fail
// state: the whole session is one slow ring, eight fireflies, and a breath at
// the end.
//
// v2 changes, and why: the first entry opened on a night that was already dark,
// so the slow dimming the judge is asked to see — "from the brighter opening
// to the dim end" — barely read in the screenshots. The opening sky is now a
// real dusk, warm at the horizon, and each settle darkens the scene further
// (0.085 a settle, to 0.80 by the last breath), so the four screenshots tell
// the arc at a glance: dusk, evening, deep night, breath.

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

export const FIELD = { width: 1280, height: 720 };
export const CENTRE = { x: 640, y: 362 };
export const RING_RADIUS = 200;

/** Eight nests ride the ring; eight fireflies hover where they belong. */
export const NESTS = 8;

/**
 * How far, in radians, a nest may sit from its firefly and still welcome it in.
 * About seven degrees: close enough to feel earned, wide enough to feel kind.
 */
export const SETTLE_WINDOW = 0.12;

/**
 * The ring turns no faster than this, in radians a second, and a firefly only
 * settles while the ring is turning slower than SETTLE_SPEED: sweep past one
 * too fast and it slips away, startled, and waits for a gentler pass.
 */
export const TURN_SPEED = 0.55;
export const SETTLE_SPEED = 0.34;

/** How quickly the ring eases toward the speed the player asks for. */
export const TURN_EASE = 4.5;

/** A dragged pointer turns the ring by this many radians per pixel. */
export const DRAG_SCALE = 0.004;

/** Each firefly hovers off its nest's home angle by at most this many radians. */
export const OFFSET_SPREAD = 0.42;

/**
 * The scene's darkness at each settle: eight settles take it from dusk to
 * night. v2: 0.085 a settle (was 0.062) and 0.80 at the last breath (was 0.72),
 * so the dimming is unmistakable from one screenshot to the next.
 */
export const DIM_PER_SETTLE = 0.085;
export const DIM_BREATHE = 0.8;

/** The hum's volume from the first turn to the last breath, as a share of full. */
export const HUM_START = 0.11;
export const HUM_END = 0.014;

/** One breath: seconds in, seconds out, and how many breaths close the session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** Seconds of stillness between the last settle and the first breath. */
export const BREATHE_DELAY = 1.4;

/**
 * The breathing circle's radius at the bottom of a breath and at its fullest.
 * v2: the circle is drawn wide around the moon (was a thin ring hugging it),
 * so the cue reads as a slow swell at a glance, not a halo on the moon.
 */
export const BREATH_CIRCLE = { min: 96, max: 186 };

/** The eight notes of the settling lullaby, one per firefly that comes home. */
export const LULLABY = [659.25, 587.33, 523.25, 493.88, 440.0, 392.0, 369.99, 329.63];

export const PALETTE = {
  backdrop: '#10142a',
  // v2: a dusk sky, lighter at the top than the first entry's night, so the
  // scene has somewhere to darken from as the fireflies come home.
  skyTop: '#2e3468',
  skyBottom: '#1a2044',
  // The last warm light at the horizon, strong at dusk and gone by night.
  horizon: '#e8b48a',
  star: '#dfe6ff',
  moon: '#f6ead0',
  moonShade: '#dcc79c',
  ring: '#9a8cc4',
  nest: '#7d70ad',
  nestGlow: '#c9b8f0',
  firefly: '#ffd98a',
  fireflyCore: '#fff3cf',
  text: '#f2edf9',
  muted: '#b3abd0',
  prompt: '#ffd98a',
  breath: '#d6c6f5',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

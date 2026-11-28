// Lullock tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Nothing here is a score, a timer or a fail state:
// the whole session is one slow ring, eight fireflies, and a breath at the end.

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

/** The scene's darkness at each settle: eight settles take it from dusk to night. */
export const DIM_PER_SETTLE = 0.062;
export const DIM_BREATHE = 0.72;

/** The hum's volume from the first turn to the last breath, as a share of full. */
export const HUM_START = 0.11;
export const HUM_END = 0.014;

/** One breath: seconds in, seconds out, and how many breaths close the session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** Seconds of stillness between the last settle and the first breath. */
export const BREATHE_DELAY = 1.4;

export const PALETTE = {
  backdrop: '#0b0e1e',
  skyTop: '#1c2242',
  skyBottom: '#0d1126',
  star: '#dfe6ff',
  moon: '#f4e8c8',
  moonShade: '#d9c69a',
  ring: '#8d7fb8',
  nest: '#6f639f',
  nestGlow: '#b7a8e0',
  firefly: '#ffd98a',
  fireflyCore: '#fff3cf',
  text: '#ece7f5',
  muted: '#a9a3c4',
  prompt: '#ffd98a',
  breath: '#c9b8f0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

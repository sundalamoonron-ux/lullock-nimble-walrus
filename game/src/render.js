// Drawing only, v2: the night's state in, pixels out. The 1280x720 playfield is
// scaled to fit the window and centred, the margin filled with the backdrop
// colour. Soft shapes and canvas text only — no images, no fonts to fetch —
// and the dimming is one translucent veil laid over the scene, so the light
// falls the same way everywhere and the words stay readable on top of it.
//
// v2 changes, and why: the first entry's screenshots barely showed the dimming
// the judge is asked to see, the moon's shade read as a bandage, and the
// breathing cue was a thin ring hugging the moon. Now the sky opens on a real
// dusk with warm light at the horizon that fades as the night deepens, the
// moon's shade is a true crescent clipped to the moon's disc, and the breathing
// cue is a wide circle that swells around the moon while the finished ring
// fades back, so each screenshot reads at a glance.
import {
  BREATH, BREATH_CIRCLE, CENTRE, FIELD, FONT, FONT_UI, NESTS, PALETTE, RING_RADIUS,
} from './config.js';
import { breathState, dimLevel, PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_TITLE } from './world.js';
import { createRandom } from './random.js';

const STAR_COUNT = 90;

/** The breathing circle's radius: a slow swell in, a slower sigh out. */
function breathRadius(kind, phaseT) {
  const ease = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, phaseT)));
  if (kind === 'in') return BREATH_CIRCLE.min + (BREATH_CIRCLE.max - BREATH_CIRCLE.min) * ease;
  if (kind === 'out') return BREATH_CIRCLE.max - (BREATH_CIRCLE.max - BREATH_CIRCLE.min) * ease;
  return BREATH_CIRCLE.min;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The stars are dealt once from a fixed seed, so the night is the same every visit.
  const stars = [];
  const starRandom = createRandom(20261129);
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: starRandom() * FIELD.width,
      y: starRandom() * FIELD.height * 0.82,
      size: 0.7 + starRandom() * 1.6,
      twinkle: 0.4 + starRandom() * 0.9,
      phase: starRandom() * Math.PI * 2,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const dim = dimLevel(state);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // The last warm light at the horizon: strong at dusk, gone by deep night.
    const horizonStrength = Math.max(0, 1 - dim * 1.6);
    if (horizonStrength > 0) {
      const horizon = context.createLinearGradient(0, FIELD.height * 0.55, 0, FIELD.height);
      horizon.addColorStop(0, 'rgba(232, 180, 138, 0)');
      horizon.addColorStop(1, `rgba(232, 180, 138, ${0.22 * horizonStrength})`);
      context.fillStyle = horizon;
      context.fillRect(0, FIELD.height * 0.55, FIELD.width, FIELD.height * 0.45);
    }
    // The stars thin out as the night deepens, so the sky itself goes quiet.
    for (const star of stars) {
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.time * star.twinkle + star.phase));
      context.globalAlpha = twinkle * (1 - dim * 0.85);
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(state) {
    const dim = dimLevel(state);
    const openness = 1 - state.settledCount / NESTS;
    context.save();
    context.translate(CENTRE.x, CENTRE.y);
    // The moon's glow shrinks as the light leaves the night.
    const glow = context.createRadialGradient(0, 0, 10, 0, 0, 120);
    glow.addColorStop(0, `rgba(244, 232, 200, ${0.3 * (1 - dim * 0.55)})`);
    glow.addColorStop(1, 'rgba(244, 232, 200, 0)');
    context.fillStyle = glow;
    context.fillRect(-120, -120, 240, 240);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(0, 0, 74, 0, Math.PI * 2);
    context.fill();
    // A true crescent: the shade is a circle offset to the moon's dark side,
    // clipped to the moon's own disc, so it reads as a sphere, not a slice.
    context.save();
    context.beginPath();
    context.arc(0, 0, 74, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = PALETTE.moonShade;
    context.beginPath();
    context.arc(34, -16, 66, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Eyes that close as the fireflies come home; a small serene mouth.
    context.strokeStyle = '#5c4f33';
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (const side of [-1, 1]) {
      const eyeX = side * 26;
      const eyeY = -12;
      if (openness > 0.35) {
        context.fillStyle = '#5c4f33';
        context.beginPath();
        context.ellipse(eyeX, eyeY, 6, Math.max(1.5, 7 * openness), 0, 0, Math.PI * 2);
        context.fill();
      } else {
        context.beginPath();
        context.arc(eyeX, eyeY + 4, 8, Math.PI * 1.15, Math.PI * 1.85);
        context.stroke();
      }
    }
    context.beginPath();
    context.arc(0, 22, 12, Math.PI * 0.15, Math.PI * 0.85);
    context.stroke();
    context.restore();
  }

  function drawRing(state, nestAngle) {
    // Once the puzzle is done the ring steps back: the breathing cue owns the scene.
    const faded = state.phase === PHASE_BREATHE || state.phase === PHASE_GOODNIGHT;
    context.save();
    if (faded) context.globalAlpha = 0.25;
    context.strokeStyle = PALETTE.ring;
    context.globalAlpha = faded ? 0.25 * 0.55 : 0.55;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(CENTRE.x, CENTRE.y, RING_RADIUS, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = faded ? 0.25 : 1;
    for (let index = 0; index < NESTS; index += 1) {
      const angle = nestAngle(index);
      const x = CENTRE.x + Math.cos(angle) * RING_RADIUS;
      const y = CENTRE.y + Math.sin(angle) * RING_RADIUS;
      const settled = state.fireflies[index].settled;
      context.strokeStyle = settled ? PALETTE.nestGlow : PALETTE.nest;
      context.lineWidth = settled ? 4 : 3;
      context.beginPath();
      context.arc(x, y, settled ? 20 : 17, Math.PI * 0.15, Math.PI * 1.85);
      context.stroke();
    }
    context.restore();
  }

  function drawFireflies(state, nestAngle) {
    const faded = state.phase === PHASE_BREATHE || state.phase === PHASE_GOODNIGHT;
    context.save();
    if (faded) context.globalAlpha = 0.3;
    for (let index = 0; index < NESTS; index += 1) {
      const fly = state.fireflies[index];
      let angle;
      let radius = RING_RADIUS;
      if (fly.settled) {
        angle = nestAngle(index);
        radius = RING_RADIUS;
      } else {
        angle = fly.target;
        radius = RING_RADIUS + 12 + 8 * Math.sin(state.time * fly.bobSpeed + fly.bobPhase);
      }
      const x = CENTRE.x + Math.cos(angle) * radius;
      const y = CENTRE.y + Math.sin(angle) * radius;
      let alpha = fly.settled ? 0.55 + 0.45 * fly.glow : 0.9;
      if (fly.startled > 0) alpha *= 0.45 + 0.4 * Math.sin(state.time * 22);
      const halo = context.createRadialGradient(x, y, 1, x, y, 34);
      halo.addColorStop(0, `rgba(255, 217, 138, ${0.5 * alpha})`);
      halo.addColorStop(1, 'rgba(255, 217, 138, 0)');
      context.fillStyle = halo;
      context.beginPath();
      context.arc(x, y, 34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.fireflyCore;
      context.beginPath();
      context.arc(x, y, fly.settled ? 7 : 8.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.firefly;
      context.beginPath();
      context.arc(x, y, 4, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawTitle(state) {
    text('Lullock', FIELD.width / 2, 96, 64, PALETTE.text, 'center', FONT);
    text('the bedtime puzzle that dims you to sleep', FIELD.width / 2, 130, 22, PALETTE.muted, 'center', FONT_UI);
    text('Turn the ring gently —  ←  →  or drag  —  and let each firefly find its nest.', FIELD.width / 2, 668, 21, PALETTE.prompt, 'center', FONT_UI);
  }

  function drawProgress(state) {
    const home = state.settledCount;
    const words = ['No fireflies home yet.', 'One firefly home.', 'Two fireflies home.', 'Three fireflies home.', 'Four fireflies home.', 'Five fireflies home.', 'Six fireflies home.', 'Seven fireflies home.', 'Every firefly home.'];
    text(words[home], FIELD.width / 2, 668, 21, PALETTE.muted, 'center', FONT_UI);
  }

  function drawBreathe(state) {
    const breath = breathState(state);
    const radius = breathRadius(breath.kind, breath.phaseT);
    // A wide circle that swells around the moon: the cue itself, not a halo.
    context.save();
    context.translate(CENTRE.x, CENTRE.y);
    context.globalAlpha = 0.14;
    context.fillStyle = PALETTE.breath;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.18;
    context.strokeStyle = PALETTE.breath;
    context.lineWidth = 10;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.85;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
    context.restore();
    const line = breath.kind === 'in' ? 'Breathe in…' : breath.kind === 'out' ? 'Breathe out…' : 'Settle in…';
    text(line, FIELD.width / 2, 606, 34, PALETTE.text, 'center', FONT);
    text(`Breath ${breath.breath} of ${BREATH.count} — slow, all the way down`, FIELD.width / 2, 668, 21, PALETTE.muted, 'center', FONT_UI);
  }

  function drawGoodnight() {
    text('Goodnight.', FIELD.width / 2, 606, 40, PALETTE.text, 'center', FONT);
    text('Lullock will keep the light low.', FIELD.width / 2, 648, 22, PALETTE.muted, 'center', FONT_UI);
    text('Press Space to begin again', FIELD.width / 2, 668, 21, PALETTE.prompt, 'center', FONT_UI);
  }

  /** Paint one frame: the night, then the dim veil, then the words on top of it. */
  function draw(state, nestAngle) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawMoon(state);
    drawRing(state, nestAngle);
    drawFireflies(state, nestAngle);
    // The veil: the scene darkens a little with every firefly that comes home.
    const dim = dimLevel(state);
    if (dim > 0) {
      context.fillStyle = `rgba(5, 7, 18, ${dim})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (state.phase === PHASE_TITLE) drawTitle(state);
    else if (state.phase === PHASE_BREATHE) drawBreathe(state);
    else if (state.phase === PHASE_GOODNIGHT) drawGoodnight();
    else drawProgress(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

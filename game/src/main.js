// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The night moves between four phases: title, play, the
// breathing cue, and goodnight.
//
// ?seed=N fixes the fireflies' places. ?shot=start|play|dim|breathe (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createLullock, EVENT_BREATHE, EVENT_DONE, EVENT_SETTLED, breathState, dimLevel, humLevel } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const lullock = createLullock(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// For scripted playtests: the world, its renderer and its sound, on the window.
window.__lullock = { world: lullock.state, lullock, renderer, audio, dimLevel, humLevel, breathState };

function runShot(name) {
  stageShot(name, lullock);
  let painted = 0;
  function paint() {
    renderer.draw(lullock.state, lullock.nestAngle);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the night change.
  function announce(message) {
    status.textContent = message;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      audio.ensure();
      announce(audio.toggleMute() ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.ensure();
      if (lullock.state.phase === 'goodnight') {
        lullock.reset();
        announce('Lullock. Turn the ring gently to settle the fireflies.');
      }
    }
  }

  function step() {
    const events = lullock.step(STEP, input.direction(), input.takeDrag());
    if (events & EVENT_SETTLED) {
      audio.ensure();
      // The chime is the next step of the settling lullaby, one note per firefly home.
      audio.chime(lullock.state.settledCount);
      const home = lullock.state.settledCount;
      announce(home === 8 ? 'Every firefly home. Settle in…' : `${home} of eight fireflies home.`);
    }
    if (events & EVENT_BREATHE) announce('Every firefly home. Breathe with the circle.');
    if (events & EVENT_DONE) announce('Goodnight. Lullock will keep the light low.');
    audio.setHum(humLevel(lullock.state));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(lullock.state, lullock.nestAngle);
  }

  announce('Lullock. Turn the ring gently to settle the fireflies.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

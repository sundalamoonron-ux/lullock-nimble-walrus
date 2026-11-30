// Sound, made and not fetched: a soft two-note hum that quiets as the night
// deepens, and a chime when a firefly settles. Everything is an oscillator the
// page builds itself, so the game needs no audio files and no network. The
// context only starts after the player's first gesture, as the browser
// requires, and stays silent until then.
//
// v2: the chime is no longer one fixed note. Each firefly that comes home
// plays the next step of a slow eight-note lullaby, descending as the night
// deepens, so the sound itself winds the session down.
import { HUM_START, LULLABY } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let humGain = null;
  let muted = false;
  let started = false;

  /** Build the hum on the player's first gesture; a no-op before that. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(context.destination);
      humGain = context.createGain();
      humGain.gain.value = HUM_START;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      humGain.connect(filter);
      filter.connect(master);
      // Two slow sines a fifth apart, beating almost too slowly to notice.
      for (const [frequency, level] of [[110, 0.5], [164.81, 0.32], [220, 0.18]]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = level;
        voice.connect(voiceGain);
        voiceGain.connect(humGain);
        voice.start();
      }
      started = true;
    } catch {
      // Sound is a kindness, not a requirement: a browser without audio still plays.
      context = null;
    }
  }

  /** Ease the hum toward `level` over about a second: never a sudden jump. */
  function setHum(level) {
    if (!context || !humGain) return;
    humGain.gain.setTargetAtTime(muted ? 0 : level, context.currentTime, 0.4);
  }

  /**
   * One soft chime: the `step`-th note of the settling lullaby (1 is the first
   * firefly home), a low sine that blooms and fades over a slow second, easing
   * down a fourth as it fades.
   */
  function chime(step) {
    if (!context || !master) return;
    const note = LULLABY[Math.max(0, Math.min(LULLABY.length - 1, (step || 1) - 1))];
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.setValueAtTime(note, now);
    voice.frequency.exponentialRampToValueAtTime(note * 0.75, now + 1.1);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(muted ? 0 : 0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    voice.connect(gain);
    gain.connect(master);
    voice.start(now);
    voice.stop(now + 1.5);
  }

  function toggleMute() {
    muted = !muted;
    if (context && master) master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.1);
    return muted;
  }

  return { ensure, setHum, chime, toggleMute, isMuted: () => muted };
}

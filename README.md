# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/sundalamoonron-ux/lullock-nimble-walrus/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/sundalamoonron-ux/lullock-nimble-walrus/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** is a slow bedtime puzzle for one tired adult. A ring of eight
crescent nests turns around a sleepy moon, and eight fireflies hover where
they belong. Turn the ring gently — a nest that rushes past startles its
firefly away — and let each one settle in. Every firefly that comes home dims
the night a little and quiets the hum a little, until the moon's eyes close
and the session ends on three slow breaths: in for four, out for six.

There is no score, no timer, no fail state and nothing to hurry for. The
whole point is switching off.

## How to play

- **← →** or **A D** — turn the ring, slowly. Or drag sideways with the mouse.
- When a nest drifts close to its firefly *and* the ring is turning gently,
  the firefly settles in with a soft chime. Sweep past too fast and it
  flickers away, waiting for a slower pass.
- After the eighth firefly comes home, breathe with the circle: three slow
  breaths, then goodnight.
- **Space** — begin again after goodnight. **M** — mute the hum.

## How it works

- `game/src/world.js` — the ring, the fireflies, settling, dimming, breathing.
- `game/src/render.js` — the night sky, the moon, the ring and the veil of dark.
- `game/src/audio.js` — a soft hum and a settle chime, made with WebAudio.
- `game/src/input.js` — keys and drag. `game/src/shots.js` — the staged scenes.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes the dossier.

## Run it locally

Needs Node 22 (standard library only, no dependencies).

**Play in the browser** — serve `game/` on http://localhost:8080:

```sh
node serve.ts
```

**Build the entry output** (copies `game/` and `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

**Take the screenshots** (headless Chromium via playwright-core in
`~/workspace/make-fun/pw`, driving the cached Chromium):

```sh
node shots.mjs
```

**Scripted playthrough** — turns the ring, settles all eight fireflies, and
checks the dimming, the quieting and the breathing cue end to end:

```sh
node playtest.mjs
```

<sub>Entered on [make.fun](https://make.fun/?ref=az67d75r&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

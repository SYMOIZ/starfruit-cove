# ⭐ Starfruit Cove

A 60-second island arcade game. Help **Pip the otter** gather stars while dodging crabs and rolling coconuts, on desktop or phone.

### ▶ Play now

| Host | Link |
| --- | --- |
| Firebase Hosting (Google Cloud) | **https://starfruit-cove-game.web.app** |
| Vercel | **https://starfruit-cove.vercel.app** |

![Pip collecting stars on the island](docs/screenshots/gameplay.png)

## Screenshots

| Main menu | Paused |
| --- | --- |
| ![Main menu](docs/screenshots/menu.png) | ![Pause screen](docs/screenshots/paused.png) |

**Game over**

![Game over screen with final score](docs/screenshots/game-over.png)

**On a phone**

<p>
  <img src="docs/screenshots/mobile-menu.png" alt="Menu on a phone" width="260">
  <img src="docs/screenshots/mobile-gameplay.png" alt="Touch joystick on a phone" width="260">
</p>

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrow keys or WASD | Drag anywhere |
| Pause / resume | P or Esc | Pause button |
| Restart | R | Pause menu |
| Sound on/off | M | Speaker button |

### Scoring

- A star is worth **10** points.
- Collect again within 2.6 seconds to chain a combo: **x2**, then **x3**.
- Orange bonus stars are worth **50** (times your combo) and fade after a few seconds.
- A crab or coconut hit costs **20** points and breaks the combo. Your score never drops below zero.

| Final score | Rank |
| --- | --- |
| 900+ | ⭐⭐⭐ Cove Legend |
| 450+ | ⭐⭐ Tide Runner |
| 150+ | ⭐ Shell Scout |
| below 150 | Beach Rookie |

## Features

- A new island layout every round
- Solid scenery: palms, rocks, a sandcastle and a tide pool
- Patrolling crabs that multiply, and coconuts that warn you before they roll in
- All artwork drawn in code on HTML Canvas
- Music and sound effects synthesized with the Web Audio API
- Keyboard and touch controls, portrait and landscape layouts
- Auto-pause when you switch tabs, saved best score, reduced-motion support

## Tech

React, Vite, HTML Canvas, CSS and the Web Audio API. Fonts are Lilita One and Fredoka (SIL Open Font License), bundled with the app. No backend and no paid APIs.

```
src/
  game/engine.js         rules and physics (no DOM, unit tested)
  game/render.js         canvas artwork and effects
  game/audio.js          synthesized music and effects
  game/input.js          keyboard and virtual joystick
  components/            game canvas and SVG art
  App.jsx                screens, HUD and game flow
test/engine.test.js
```

## Run locally

Requires Node.js 20 or newer.

```bash
git clone https://github.com/SYMOIZ/starfruit-cove.git
cd starfruit-cove
npm install
npm run dev      # http://localhost:5173
npm test         # game-logic tests
npm run build    # production build in dist/
```

## Deploy

**Vercel** redeploys automatically on every push to `main`.

**Firebase Hosting** is deployed by hand. `firebase.json` builds the app first:

```bash
firebase login
firebase deploy --only hosting
```

To deploy your own copy, create a Firebase project and run `firebase use --add` first.

## Originality

Inspired by the playful spirit of browser sports and adventure mini-games. The code, character, artwork and audio are original and use nothing from any other game.

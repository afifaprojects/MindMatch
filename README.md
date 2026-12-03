# MINDMATCH

A polished, responsive browser memory game built with React, Vite, and plain CSS. Flip two cards to find a pair, clear the board before time runs out, and build a personal high score.

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- A modern browser with JavaScript enabled

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Create an optimized static build with `npm run build`; preview it with `npm run preview`. Run the unit tests with `npm test`.

## Features

- Easy 4×4, Medium 4×5, and Hard 6×6 boards
- Animated card flips, pair matching, move tracking, countdown timer, and live score
- Pause, restart, optional synthesized sound effects, and win or time-up screens
- Daily seeded challenge with the same board throughout a calendar day
- Personal bests, played and won totals, and a top-ten local leaderboard saved in browser storage
- Responsive landing and game screens, keyboard focus indicators, accessible button labels, and reduced-motion support
- No account or server required; game records stay in the browser's localStorage

## Scoring

Each matched pair adds 100 points, each remaining second adds 2 points, and every completed move deducts 5 points. Scores cannot fall below zero.

## Project structure

```text
├── index.html
├── IMPLEMENTATION_PLAN.md
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx              # Landing, game, and reusable card UI
    ├── gameLogic.js         # Difficulty, deck, score, and reducer rules
    ├── gameLogic.test.js    # Unit tests for game rules
    ├── main.jsx             # React entry point
    ├── storage.js           # Defensive localStorage persistence
    └── styles.css           # Responsive theme and animations
```

## Notes

The game uses browser localStorage and Web Audio. Audio is created only after a card interaction and can be muted at any time. The font stylesheet is loaded from Google Fonts; system sans-serif fonts are used as fallback.

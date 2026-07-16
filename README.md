# 🐍 Snake & Ladder Game

A complete, browser-based **Snake and Ladder** board game built with pure HTML, CSS, and Vanilla JavaScript — no frameworks or dependencies required.

## Project Overview

Classic Snake & Ladder on a **10×10 board (100 cells)** with zigzag numbering, animated dice, smooth token movement, snakes, ladders, multiple game modes, AI opponent, sound effects, and a polished modern UI.

## Features

### Gameplay
- 10×10 board with proper zigzag cell numbering (1 at bottom-left, 100 at top-left)
- 10 snakes and 9 ladders (easily customizable in `script.js`)
- Animated dice roll (values 1–6)
- Step-by-step token movement animation
- Snake slide-down and ladder climb animations
- Win by landing **exactly** on cell 100
- Overshooting 100 keeps the player in place

### Game Modes
- **Single Player** — play solo to reach 100
- **Two Players** — local multiplayer on the same device
- **Human vs Computer** — AI rolls automatically after your turn (1s delay)

### UI & UX
- Modern colorful gradient background
- Glassmorphism cards and panels
- Dark / Light theme toggle (persisted in localStorage)
- Fully responsive (desktop, tablet, mobile)
- Loading animation on startup
- Instructions popup
- Pause / Resume
- Game timer
- Move history log
- Persistent scoreboard
- Confetti celebration on win

### Sound Effects
Sounds are generated with the **Web Audio API** (no external files needed):
- Dice roll
- Ladder climb
- Snake bite
- Win fanfare
- Step movement

### Controls
- **Roll Dice** button (or press `Space`)
- Restart Game
- New Game (return to menu)
- Reset Scores

## How to Run

1. Clone or download this project folder.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Edge, Safari).
3. No build step, server, or installation required.

> **Tip:** For the best experience, use a local server (e.g. VS Code Live Server) — though opening the file directly works fine.

## Folder Structure

```
Snake-Ladder/
│
├── index.html          # Main HTML structure
├── style.css           # All styles, themes, animations
├── script.js           # Game logic (modular JS)
├── README.md           # This file
└── assets/
    ├── sounds/         # Reserved for optional audio files
    └── images/         # Reserved for optional image assets
```

## Customization

Edit the `GAME_CONFIG` object at the top of `script.js` to change snake and ladder positions:

```javascript
const GAME_CONFIG = {
  snakes: {
    16: 6,   // head: tail
    47: 26,
    // ...
  },
  ladders: {
    1: 38,   // bottom: top
    4: 14,
    // ...
  }
};
```

## Future Improvements

- Online multiplayer (WebSockets)
- Custom board sizes (8×8, 12×12)
- Player name input and avatars
- Difficulty levels for AI
- Save / load game state
- Achievements and statistics
- Board themes (jungle, space, classic)
- Touch swipe gestures for mobile
- Optional real audio files in `assets/sounds/`

## Browser Support

Works in all modern browsers that support ES6+, CSS Grid, Flexbox, and Web Audio API.

---

Built with ❤️ using HTML, CSS, and Vanilla JavaScript.

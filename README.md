# BRIDGEWORDS — cross 10 bridges, find the missing link

**One rule: the middle word must join BOTH sides into real compound words.**

`BOOK ? HOLE` → **WORM** — BOOKWORM · WORMHOLE. Every puzzle is `LEFT ? RIGHT`;
you type the missing link before the clock runs out.

A make.fun word-game entry: plain static files under `game/`, no build step, no
network, no library. Serve `game/` with any static server (or `node serve.ts`
from this repo) and open `index.html` in desktop Chrome. Keyboard and mouse.

## The crossing, enumerated

- **372 hand-checked bridges** in the bank — every triple verified so both
  compounds are real English words (`node check-words.mjs`).
- **10 bridges a round, 90 seconds** on the clock, drawn easy-first: short
  links near the home bank, long links at the far bank.
- **+100 a bridge, up to +50 speed bonus** fading over 20 seconds.
- **Streak multiplier ×1 → ×3** (+0.5 per solve in a row).
- **FEVER at a streak of 5**: speed bonus doubles and every solve buys
  **+2 seconds** of clock, until a wrong guess or a skip breaks the streak.
- **Hint at two wrong guesses**: the first letter is revealed, −25 points.
- **Skip** (Esc or the button) shows the link and moves on for 0 points.
- **Results ledger**: every bridge crossed listed with both compounds and the
  points it earned, plus accuracy, best streak, and your saved best score.
- Every system is labelled on screen while you play: score math
  (`+450 = (100 + 50 speed) ×3`), streak pips, multiplier, FEVER state, timer
  bar, bridge progress, letter slots for the link you are chasing.

## Controls

Type the letters · **Enter** checks your word · **Esc** skips · click START /
SKIP / CROSS AGAIN. A screen-reader status line announces every guess and the
final score.

## How it is built

One clear job per file under `game/src/`:

- `words.js` — the 372-triple bank and the easy-first draw.
- `game.js` — rules and state only: screens, clock, scoring, FEVER, ledger.
  No drawing, no browser; `tick()` returns event flags.
- `render.js` — drawing only: dawn river scene, suspension bridge, signboards,
  annotated HUD, title and results screens.
- `config.js` — every tuning number, colour, and layout rect.
- `input.js` — keyboard and pointer, acting on the game at once.
- `random.js` — seeded mulberry32, so `?seed=N` fixes the draw.
- `shots.js` — the four screenshot scenes (`?shot=fever|title|reveal|results`),
  each staged by playing the real rules forward from the seeded draw.
- `main.js` — boot and the fixed-step loop.

`main.ts` at the repo root is the make.fun hand-in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
library. Outside the grader: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Screenshots

1. `1-fever.jpg` — the cover: bridge 7 of 10, streak 6, FEVER burning,
   score math and callouts on every sign.
2. `2-title.jpg` — title, worked example, how-to-play panel.
3. `3-reveal.jpg` — the reveal moment: both compounds lit, points landed.
4. `4-results.jpg` — the crossing ledger: all 10 bridges and what they paid.

## License

MIT — see `LICENSE`.

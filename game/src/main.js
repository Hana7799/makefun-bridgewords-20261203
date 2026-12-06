// Boot and the one loop: input acts on the game at once, the game advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between three screens: title, play and results.
//
// ?seed=N fixes the word draw. ?shot=fever|title|reveal|results (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGame, EVENT_CORRECT, EVENT_OVER, EVENT_WRONG } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function paintFrame(screen, best) {
  renderer.draw(game.state, screen, best, game.fever(), game.nextMultiplier());
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    paintFrame(scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each guess.
  function announce(message) {
    status.textContent = message;
  }

  function onEvent(events) {
    const state = game.state;
    if (events & EVENT_CORRECT) announce(`${state.feedback} Score ${state.score}.`);
    else if (events & EVENT_WRONG) announce(state.feedback);
    if (events & EVENT_OVER) {
      if (state.score > best) {
        best = state.score;
        saveBest(best);
      }
      announce(`Round over. Score ${state.score}. Best ${best}.`);
    }
  }

  createInput(canvas, game, onEvent);

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      const events = game.tick(STEP);
      if (events !== 0) onEvent(events);
      accumulator -= STEP;
    }
    paintFrame(game.state.screen, best);
  }

  announce('Bridgewords. Press Enter or click START to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

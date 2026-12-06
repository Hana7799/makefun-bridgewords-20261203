// The game's rules and state, with no drawing and no browser in it: the three screens
// (title, play, results), the ten bridges of a round crossed easy-first, the 90-second
// clock, typing, scoring with a speed bonus and a streak multiplier, FEVER at a streak
// of five (speed bonus doubles, every solve buys clock), hints, skips, and the ledger
// of every bridge crossed. tick() advances one fixed step and returns what happened as
// bit flags, so the caller can react without the game knowing about screens or sound.
import { LAYOUT, REVEAL_SECONDS, ROUND, SCORING } from './config.js';
import { pickBridges } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_CORRECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_OVER = 4;
export const EVENT_TIMEOUT = 8;
export const EVENT_FEVER = 16;

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function createGame(random) {
  const state = {
    screen: SCREEN_TITLE,
    bridges: [],
    index: 0,
    input: '',
    wrongs: 0,
    hintGiven: false,
    feedback: '',
    feedbackKind: '',
    timeLeft: ROUND.seconds,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    attempts: 0,
    correct: 0,
    bridgeElapsed: 0,
    elapsed: 0,
    reveal: null,
    revealUntil: 0,
    shake: 0,
    /** Every bridge finished this round, for the results ledger. */
    history: [],
    /** The score math of the most recent solve, for the HUD panel. */
    lastSolve: null,
  };

  /** The triple the player is bridging now, or null outside a round. */
  function currentTriple() {
    return state.screen === SCREEN_PLAY && state.index < state.bridges.length
      ? state.bridges[state.index]
      : null;
  }

  /** FEVER: a streak of five or more, until a wrong guess or a skip breaks it. */
  function fever() {
    return state.streak >= SCORING.feverStreak;
  }

  function clearBridge() {
    state.input = '';
    state.wrongs = 0;
    state.hintGiven = false;
    state.bridgeElapsed = 0;
    state.reveal = null;
  }

  function startRound() {
    state.bridges = pickBridges(random, ROUND.bridges);
    state.index = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.solved = 0;
    state.attempts = 0;
    state.correct = 0;
    state.timeLeft = ROUND.seconds;
    state.history = [];
    state.lastSolve = null;
    state.feedback = 'Type the missing link, then press Enter.';
    state.feedbackKind = 'info';
    state.screen = SCREEN_PLAY;
    clearBridge();
  }

  function toTitle() {
    state.screen = SCREEN_TITLE;
    state.bridges = [];
    state.index = 0;
    state.score = 0;
    state.streak = 0;
    state.timeLeft = ROUND.seconds;
    state.feedback = '';
    state.reveal = null;
    state.history = [];
    state.lastSolve = null;
  }

  function finish() {
    state.screen = SCREEN_OVER;
    state.reveal = null;
    state.feedback = '';
  }

  /** Move past the lit-up compounds to the next bridge, or to the results screen. */
  function advance() {
    state.index += 1;
    if (state.index >= state.bridges.length) finish();
    else {
      clearBridge();
      state.feedback = fever()
        ? 'FEVER! Speed bonus doubled — keep the streak alive.'
        : 'Type the missing link, then press Enter.';
      state.feedbackKind = fever() ? 'fever' : 'info';
    }
  }

  function multiplier() {
    // The streak counts the solve just made: one in a row is still ×1, five is ×3.
    return Math.min(SCORING.maxMultiplier, 1 + Math.max(0, state.streak - 1) * SCORING.streakStep);
  }

  /** The multiplier the next solve would earn at the current streak. */
  function nextMultiplier() {
    return Math.min(
      SCORING.maxMultiplier,
      1 + Math.max(0, state.streak) * SCORING.streakStep,
    );
  }

  /** Check the typed word against the bridge's middle word. */
  function submitGuess() {
    const triple = currentTriple();
    if (triple === null || state.reveal !== null) return 0;
    const guess = state.input.trim().toUpperCase();
    if (guess === '') return 0;
    state.attempts += 1;
    if (guess === triple[1]) {
      const wasFever = fever();
      state.correct += 1;
      state.solved += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const caughtFever = !wasFever && fever();
      let bonus = Math.round(
        SCORING.speedBonus * Math.max(0, 1 - state.bridgeElapsed / SCORING.speedWindow),
      );
      if (fever()) bonus *= 2;
      const mult = multiplier();
      const points = Math.round((SCORING.base + bonus) * mult);
      state.score += points;
      if (fever()) state.timeLeft += SCORING.feverClockBonus;
      state.lastSolve = {
        base: SCORING.base,
        bonus,
        multiplier: mult,
        points,
        fever: fever(),
        answer: triple[1],
      };
      state.history.push({
        left: triple[0],
        mid: triple[1],
        right: triple[2],
        points,
        skipped: false,
      });
      state.reveal = {
        points,
        left: triple[0] + triple[1],
        right: triple[1] + triple[2],
        answer: triple[1],
      };
      state.revealUntil = state.elapsed + REVEAL_SECONDS;
      state.feedback = caughtFever
        ? `FEVER! +${points} and +${SCORING.feverClockBonus}s — ${triple[0]}${triple[1]}  ·  ${triple[1]}${triple[2]}`
        : `+${points}! ${triple[0]}${triple[1]}  ·  ${triple[1]}${triple[2]}`;
      state.feedbackKind = caughtFever ? 'fever' : 'good';
      return caughtFever ? EVENT_CORRECT | EVENT_FEVER : EVENT_CORRECT;
    }
    state.wrongs += 1;
    state.streak = 0;
    state.shake = 0.35;
    if (state.wrongs >= 2 && !state.hintGiven) {
      state.hintGiven = true;
      state.score = Math.max(0, state.score - SCORING.hintCost);
      state.input = triple[1].slice(0, 1);
      state.feedback = `Hint: the link starts with ${triple[1].slice(0, 1)}  (−${SCORING.hintCost} pts)`;
      state.feedbackKind = 'hint';
    } else {
      state.input = '';
      state.feedback = 'Not quite — the streak breaks. Try again.';
      state.feedbackKind = 'bad';
    }
    return EVENT_WRONG;
  }

  /** Skip this bridge with no points and show its link, then move on. */
  function skipBridge() {
    const triple = currentTriple();
    if (triple === null || state.reveal !== null) return 0;
    state.attempts += 1;
    state.streak = 0;
    state.history.push({
      left: triple[0],
      mid: triple[1],
      right: triple[2],
      points: 0,
      skipped: true,
    });
    state.reveal = {
      points: 0,
      left: triple[0] + triple[1],
      right: triple[1] + triple[2],
      answer: triple[1],
      skipped: true,
    };
    state.revealUntil = state.elapsed + REVEAL_SECONDS;
    state.feedback = `Skipped — the link was ${triple[1]}.`;
    state.feedbackKind = 'info';
    return 0;
  }

  function typeChar(char) {
    if (state.screen !== SCREEN_PLAY || state.reveal !== null) return;
    const triple = currentTriple();
    if (triple === null) return;
    if (state.input.length < triple[1].length && /^[A-Za-z]$/.test(char)) {
      state.input += char.toUpperCase();
    }
  }

  function eraseChar() {
    if (state.screen !== SCREEN_PLAY || state.reveal !== null) return;
    state.input = state.input.slice(0, -1);
  }

  /** Enter on title/results starts a round; on play it checks the typed word. */
  function confirm() {
    if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) {
      startRound();
      return 0;
    }
    return submitGuess();
  }

  /** Escape on play skips the bridge. */
  function skipKey() {
    if (state.screen === SCREEN_PLAY) return skipBridge();
    return 0;
  }

  /** A click: the start button, the play-again button, or skip. Returns an event mask. */
  function click(x, y) {
    if (state.screen === SCREEN_TITLE && inside(LAYOUT.startButton, x, y)) {
      startRound();
      return 0;
    }
    if (state.screen === SCREEN_OVER && inside(LAYOUT.againButton, x, y)) {
      startRound();
      return 0;
    }
    if (state.screen === SCREEN_PLAY && inside(LAYOUT.skipButton, x, y)) return skipBridge();
    return 0;
  }

  /** One fixed step: the clock, the shake, and the reveal's advance. */
  function tick(dt) {
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.screen !== SCREEN_PLAY) return 0;
    if (state.reveal !== null) {
      if (state.elapsed >= state.revealUntil) {
        advance();
        if (state.screen === SCREEN_OVER) return EVENT_OVER;
      }
      return 0;
    }
    state.timeLeft -= dt;
    state.bridgeElapsed += dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      finish();
      return EVENT_OVER | EVENT_TIMEOUT;
    }
    return 0;
  }

  /** Accuracy as a whole percent of the guesses and skips so far. */
  function accuracy() {
    return state.attempts === 0 ? 0 : Math.round((100 * state.correct) / state.attempts);
  }

  toTitle();
  return {
    state,
    currentTriple,
    startRound,
    toTitle,
    submitGuess,
    skipBridge,
    typeChar,
    eraseChar,
    confirm,
    skipKey,
    click,
    tick,
    advance,
    accuracy,
    multiplier,
    nextMultiplier,
    fever,
  };
}

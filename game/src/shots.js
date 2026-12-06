// The screenshot scenes behind ?shot=fever|title|reveal|results. Each one plays the
// real rules forward from a fresh game with the seeded word draw, so the frame is what
// a real round looks like and the same seed always gives the same frame: the FEVER
// crossing mid-streak (the cover), the title with its how-to-play panel, the reveal
// moment with both compounds lit, and the results ledger of a finished round.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Solve the current bridge after `seconds` of thinking, then cross to the next. */
function solve(game, seconds) {
  const triple = game.currentTriple();
  if (triple === null) return;
  game.state.bridgeElapsed = seconds;
  game.state.input = triple[1];
  game.submitGuess();
  game.advance();
}

/**
 * Set `game` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names stage the title.
 */
export function stageShot(name, game) {
  game.toTitle();
  if (name === 'title' || (name !== 'fever' && name !== 'reveal' && name !== 'results')) {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  game.startRound();

  if (name === 'fever') {
    // Six fast solves: streak 6, FEVER caught at five, multiplier maxed. Stop on the
    // seventh bridge with the link half-typed and the clock pressing.
    for (const seconds of [3, 4, 2, 5, 3, 4]) solve(game, seconds);
    const seventh = game.currentTriple();
    game.state.timeLeft = 47;
    game.state.bridgeElapsed = 5;
    game.state.input = seventh[1].slice(0, Math.max(2, seventh[1].length - 2));
    game.state.feedback = 'FEVER! Speed bonus doubled — keep the streak alive.';
    game.state.feedbackKind = 'fever';
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'reveal') {
    // Four solves, then the fifth just landed: both compounds lit, points showing.
    for (const seconds of [6, 4, 8, 3]) solve(game, seconds);
    const fifth = game.currentTriple();
    game.state.bridgeElapsed = 2;
    game.state.input = fifth[1];
    game.submitGuess();
    game.state.timeLeft = 58;
    return { screen: SCREEN_PLAY, best: 0 };
  }

  // Results: a strong crossing — eight solves, one hint, one skip, FEVER caught.
  const plan = [4, 3, 6, 2, 5, 3, 7, 4];
  for (let i = 0; i < plan.length; i += 1) {
    if (i === 6) {
      // Two wrong guesses on the seventh bridge: the hint fires, streak breaks.
      const triple = game.currentTriple();
      game.state.input = 'ZZZZ'.slice(0, triple[1].length);
      game.submitGuess();
      game.state.input = 'QQQQ'.slice(0, triple[1].length);
      game.submitGuess();
    }
    solve(game, plan[i]);
  }
  game.skipBridge();
  game.advance();
  solve(game, 5);
  return { screen: SCREEN_OVER, best: game.state.score };
}

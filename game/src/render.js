// Drawing only: the game's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Dawn over the river: gradient sky,
// sun and clouds, layered hills, a town on each bank, and a suspension bridge whose
// deck carries the three word signs. Every system is labelled on screen — score math,
// streak pips, multiplier, FEVER, timer, bridge progress — so one frame explains the
// whole game. Text that holds a number is rebuilt only when the number changes.
import { FIELD, FONT_SANS, FONT_SERIF, LAYOUT, PALETTE, ROUND, SCORING } from './config.js';
import { TRIPLES } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const finalLabel = cachedLabel('');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, family) {
    const key = `${family === FONT_SERIF ? 's' : 'n'}${size}`;
    if (!fonts.has(key)) fonts.set(key, `bold ${size}px ${family}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function plain(value, x, y, size, color, align, family) {
    const key = `${family === FONT_SERIF ? 's' : 'n'}${size}p`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${family}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function panel(x, y, w, h, fill) {
    context.fillStyle = fill || PALETTE.panel;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 2;
    context.strokeRect(x, y, w, h);
    context.lineWidth = 1;
    context.strokeRect(x + 4, y + 4, w - 8, h - 8);
  }

  function cloud(x, y, s) {
    context.fillStyle = PALETTE.cloud;
    context.beginPath();
    context.ellipse(x, y, 58 * s, 20 * s, 0, 0, Math.PI * 2);
    context.ellipse(x - 38 * s, y + 6 * s, 38 * s, 15 * s, 0, 0, Math.PI * 2);
    context.ellipse(x + 40 * s, y + 6 * s, 42 * s, 16 * s, 0, 0, Math.PI * 2);
    context.fill();
  }

  function bird(x, y, s) {
    context.strokeStyle = 'rgba(43,38,32,0.65)';
    context.lineWidth = 2.4;
    context.beginPath();
    context.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95);
    context.stroke();
    context.beginPath();
    context.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85);
    context.stroke();
  }

  function tree(x, y, s) {
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x - 3 * s, y - 26 * s, 6 * s, 26 * s);
    context.fillStyle = PALETTE.bank;
    context.beginPath();
    context.arc(x, y - 44 * s, 24 * s, 0, Math.PI * 2);
    context.arc(x - 18 * s, y - 30 * s, 16 * s, 0, Math.PI * 2);
    context.arc(x + 18 * s, y - 30 * s, 16 * s, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.arc(x - 6 * s, y - 50 * s, 13 * s, 0, Math.PI * 2);
    context.fill();
  }

  function house(x, y, w, h, roof) {
    context.fillStyle = '#f6e8c8';
    context.fillRect(x, y - h, w, h);
    context.strokeStyle = 'rgba(43,38,32,0.5)';
    context.lineWidth = 1;
    context.strokeRect(x, y - h, w, h);
    context.fillStyle = roof;
    context.beginPath();
    context.moveTo(x - 4, y - h);
    context.lineTo(x + w / 2, y - h - w * 0.42);
    context.lineTo(x + w + 4, y - h);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd97a';
    context.fillRect(x + w * 0.22, y - h * 0.62, w * 0.2, h * 0.26);
    context.fillRect(x + w * 0.58, y - h * 0.62, w * 0.2, h * 0.26);
  }

  /** The dawn river scene every screen stands in. */
  function drawScene(elapsed) {
    const sky = context.createLinearGradient(0, 0, 0, 470);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Sun with a halo, top right.
    const sunX = 1146;
    const sunY = 104;
    const halo = context.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
    halo.addColorStop(0, 'rgba(255, 200, 90, 0.85)');
    halo.addColorStop(1, 'rgba(255, 200, 90, 0)');
    context.fillStyle = halo;
    context.fillRect(sunX - 150, sunY - 150, 300, 300);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(sunX, sunY, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.sunCore;
    context.beginPath();
    context.arc(sunX, sunY, 36, 0, Math.PI * 2);
    context.fill();

    cloud(190, 84, 1);
    cloud(520, 56, 0.75);
    cloud(880, 96, 0.9);
    cloud(330, 150, 0.6);
    bird(300, 120, 1);
    bird(356, 100, 0.8);
    bird(760, 140, 0.9);
    bird(820, 118, 0.7);

    // Layered hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, 420);
    for (let x = 0; x <= FIELD.width; x += 40) {
      context.lineTo(x, 356 + Math.sin(x / 190) * 34 + Math.sin(x / 67) * 8);
    }
    context.lineTo(FIELD.width, 470);
    context.lineTo(0, 470);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 40) {
      context.lineTo(x, 414 + Math.sin(x / 240 + 2) * 26);
    }
    context.lineTo(FIELD.width, 500);
    context.lineTo(0, 500);
    context.closePath();
    context.fill();

    // River with drifting foam lines.
    const river = context.createLinearGradient(0, 486, 0, FIELD.height);
    river.addColorStop(0, PALETTE.river);
    river.addColorStop(1, PALETTE.riverDeep);
    context.fillStyle = river;
    context.fillRect(0, 486, FIELD.width, FIELD.height - 486);
    context.strokeStyle = PALETTE.riverFoam;
    context.lineWidth = 2;
    for (let row = 0; row < 6; row += 1) {
      const y = 512 + row * 34;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 32) {
        const waveY = y + Math.sin(x / 90 + row * 1.7 + elapsed * 0.7) * 3;
        if (x === 0) context.moveTo(x, waveY);
        else context.lineTo(x, waveY);
      }
      context.stroke();
    }
    // Sun glitter on the water.
    context.fillStyle = 'rgba(255, 205, 100, 0.5)';
    for (let i = 0; i < 26; i += 1) {
      const gx = 1050 + ((i * 53) % 190);
      const gy = 500 + ((i * 37) % 200);
      context.fillRect(gx, gy, 16 + (i % 4) * 7, 3);
    }

    // Banks with a town on each side.
    context.fillStyle = PALETTE.bank;
    context.beginPath();
    context.moveTo(0, 452);
    context.quadraticCurveTo(150, 430, 300, 478);
    context.lineTo(300, 720);
    context.lineTo(0, 720);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(FIELD.width, 452);
    context.quadraticCurveTo(1130, 430, 980, 478);
    context.lineTo(980, 720);
    context.lineTo(FIELD.width, 720);
    context.closePath();
    context.fill();
    house(38, 452, 62, 58, PALETTE.accent);
    house(112, 446, 48, 44, PALETTE.blue);
    house(172, 456, 56, 66, PALETTE.gold);
    house(1052, 456, 56, 62, PALETTE.blue);
    house(1120, 448, 48, 46, PALETTE.accent);
    house(1180, 454, 62, 56, PALETTE.gold);
    tree(70, 512, 1.1);
    tree(196, 528, 0.9);
    tree(1214, 516, 1.1);
    tree(1090, 534, 0.85);
    tree(268, 486, 0.7);
    tree(1016, 486, 0.7);
  }

  /** The suspension bridge: towers, cables, hangers, plank deck. */
  function drawBridge(feverOn) {
    const deckY = LAYOUT.deckY;
    const towerXs = [318, 962];
    // Main cables.
    context.strokeStyle = feverOn ? PALETTE.fever : PALETTE.accent;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(28, deckY - 6);
    context.quadraticCurveTo(318, 128, 318, 168);
    context.quadraticCurveTo(640, 330, 962, 168);
    context.quadraticCurveTo(962, 128, 1252, deckY - 6);
    context.stroke();
    // Hangers.
    context.strokeStyle = 'rgba(43,38,32,0.75)';
    context.lineWidth = 2;
    for (let x = 380; x <= 900; x += 52) {
      const t = (x - 318) / (962 - 318);
      const cableY = (1 - t) * (1 - t) * 168 + 2 * (1 - t) * t * 330 + t * t * 168;
      context.beginPath();
      context.moveTo(x, cableY);
      context.lineTo(x, deckY);
      context.stroke();
    }
    // Towers.
    for (const tx of towerXs) {
      context.fillStyle = PALETTE.woodDark;
      context.fillRect(tx - 11, 158, 22, deckY - 158 + 26);
      context.fillStyle = PALETTE.wood;
      context.fillRect(tx - 11, 158, 8, deckY - 158 + 26);
      context.fillStyle = PALETTE.accent;
      context.beginPath();
      context.moveTo(tx, 128);
      context.lineTo(tx + 34, 140);
      context.lineTo(tx, 152);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.woodDark;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(tx - 11, 250);
      context.lineTo(tx + 11, 300);
      context.moveTo(tx + 11, 250);
      context.lineTo(tx - 11, 300);
      context.stroke();
    }
    // Deck planks and rails.
    context.fillStyle = PALETTE.wood;
    context.fillRect(24, deckY, FIELD.width - 48, 16);
    context.fillStyle = PALETTE.woodDark;
    for (let x = 40; x < FIELD.width - 40; x += 34) context.fillRect(x, deckY, 3, 16);
    context.fillRect(24, deckY + 16, FIELD.width - 48, 5);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(24, deckY - 2);
    context.lineTo(FIELD.width - 24, deckY - 2);
    context.stroke();
  }

  /** A wooden signboard word tile standing on the deck. */
  function drawSign(rect, word, color, fill, fontSize) {
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(rect.x + rect.w / 2 - 5, rect.y + rect.h, 10, LAYOUT.deckY - rect.y - rect.h + 4);
    context.fillStyle = fill;
    context.fillRect(rect.x, rect.y, rect.w, rect.h);
    context.strokeStyle = PALETTE.tileEdge;
    context.lineWidth = 4;
    context.strokeRect(rect.x, rect.y, rect.w, rect.h);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 1;
    context.strokeRect(rect.x + 6, rect.y + 6, rect.w - 12, rect.h - 12);
    let size = fontSize || 54;
    context.font = `bold ${size}px ${FONT_SERIF}`;
    while (context.measureText(word).width > rect.w - 28 && size > 24) {
      size -= 4;
      context.font = `bold ${size}px ${FONT_SERIF}`;
    }
    text(word, rect.x + rect.w / 2, rect.y + rect.h / 2 + size * 0.36, size, color, 'center', FONT_SERIF);
  }

  /** A small callout label with a leader line down to its sign. */
  function callout(label, cx, signTopY, color) {
    context.font = `bold 19px ${FONT_SANS}`;
    const w = context.measureText(label).width + 26;
    const x = cx - w / 2;
    const y = signTopY - 52;
    context.fillStyle = PALETTE.ink;
    context.fillRect(x, y, w, 32);
    text(label, cx, y + 22, 19, color || '#fff8e6', 'center', FONT_SANS);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx, y + 32);
    context.lineTo(cx, signTopY - 4);
    context.stroke();
    context.fillStyle = PALETTE.ink;
    context.beginPath();
    context.arc(cx, signTopY - 4, 3.5, 0, Math.PI * 2);
    context.fill();
  }

  function drawButton(rect, label, fill, color) {
    context.fillStyle = fill;
    context.fillRect(rect.x, rect.y, rect.w, rect.h);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 3;
    context.strokeRect(rect.x, rect.y, rect.w, rect.h);
    text(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 10, 27, color, 'center', FONT_SANS);
  }

  function feedbackColor(kind) {
    if (kind === 'good') return PALETTE.green;
    if (kind === 'bad') return PALETTE.red;
    if (kind === 'hint') return PALETTE.gold;
    if (kind === 'fever') return PALETTE.fever;
    return PALETTE.ink;
  }

  function streakPips(cx, y, streak, feverOn) {
    for (let i = 0; i < SCORING.feverStreak; i += 1) {
      const x = cx + (i - (SCORING.feverStreak - 1) / 2) * 30;
      context.beginPath();
      context.arc(x, y, 11, 0, Math.PI * 2);
      if (i < Math.min(streak, SCORING.feverStreak)) {
        context.fillStyle = feverOn ? PALETTE.fever : PALETTE.gold;
        context.fill();
      }
      context.strokeStyle = PALETTE.ink;
      context.lineWidth = 2;
      context.stroke();
      if (i < Math.min(streak, SCORING.feverStreak)) {
        text('★', x, y + 6, 15, '#fff8e6', 'center', FONT_SANS);
      }
    }
  }

  function drawHud(state, feverOn, nextMult) {
    // Left panel: score and the math of the last solve.
    panel(28, 20, 348, 104);
    text(scoreLabel(state.score), 48, 66, 40, PALETTE.ink, 'left', FONT_SANS);
    if (state.lastSolve) {
      const s = state.lastSolve;
      plain(
        `+${s.points} = (${s.base} + ${s.bonus} speed) ×${s.multiplier}${s.fever ? ' FEVER' : ''}`,
        48, 100, 21, s.fever ? PALETTE.fever : PALETTE.green, 'left', FONT_SANS,
      );
    } else {
      plain('100 a bridge + speed bonus, streaks multiply', 48, 100, 19, PALETTE.muted, 'left', FONT_SANS);
    }

    // Centre panel: streak pips, multiplier, fever state.
    panel(452, 20, 376, 104, feverOn ? 'rgba(255, 226, 196, 0.96)' : undefined);
    if (feverOn) {
      text(`FEVER ×${nextMult}`, FIELD.width / 2, 62, 38, PALETTE.fever, 'center', FONT_SANS);
      plain(`streak ${state.streak} — speed ×2, solves +${SCORING.feverClockBonus}s`, FIELD.width / 2, 92, 19, PALETTE.ink, 'center', FONT_SANS);
    } else {
      text(
        state.streak >= 2 ? `STREAK ${state.streak}  ·  NEXT ×${nextMult}` : 'BUILD A STREAK',
        FIELD.width / 2, 62, 30, state.streak >= 2 ? PALETTE.accent : PALETTE.ink, 'center', FONT_SANS,
      );
      plain(`5 in a row catches FEVER`, FIELD.width / 2, 92, 19, PALETTE.muted, 'center', FONT_SANS);
    }
    streakPips(FIELD.width / 2, 112, state.streak, feverOn);

    // Right panel: clock, timer bar, bridge progress pips.
    panel(904, 20, 348, 104);
    const seconds = Math.ceil(state.timeLeft);
    const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const fraction = Math.max(0, state.timeLeft / ROUND.seconds);
    text(timeText, 1228, 66, 40, fraction < 0.2 ? PALETTE.red : PALETTE.ink, 'right', FONT_SANS);
    plain(`BRIDGE ${Math.min(state.index + 1, ROUND.bridges)} / ${ROUND.bridges}`, 928, 62, 24, PALETTE.ink, 'left', FONT_SANS);
    context.fillStyle = PALETTE.paperDark;
    context.fillRect(928, 78, 300, 14);
    context.fillStyle = fraction < 0.2 ? PALETTE.red : PALETTE.gold;
    context.fillRect(928, 78, 300 * fraction, 14);
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 1;
    context.strokeRect(928, 78, 300, 14);
    for (let i = 0; i < ROUND.bridges; i += 1) {
      const x = 938 + i * 30;
      context.beginPath();
      context.arc(x, 112, 9, 0, Math.PI * 2);
      if (i < state.history.length) {
        context.fillStyle = state.history[i].skipped ? PALETTE.faint : PALETTE.green;
        context.fill();
      } else if (i === state.index) {
        context.fillStyle = PALETTE.gold;
        context.fill();
      }
      context.strokeStyle = PALETTE.ink;
      context.lineWidth = 1.6;
      context.stroke();
    }
  }

  function drawTitle(state, best) {
    context.textBaseline = 'alphabetic';
    // Title banner.
    panel(290, 26, 700, 128);
    text('BRIDGEWORDS', FIELD.width / 2, 96, 72, PALETTE.ink, 'center', FONT_SERIF);
    plain('Two words, one missing link — cross all 10 bridges', FIELD.width / 2, 134, 24, PALETTE.accent, 'center', FONT_SERIF);

    drawBridge(false);
    // The worked example on the deck: BOOK ? HOLE → WORM.
    const exY = 238;
    drawSign({ x: 250, y: exY, w: 250, h: 84 }, 'BOOK', PALETTE.ink, PALETTE.tile, 46);
    drawSign({ x: 540, y: exY, w: 200, h: 84 }, 'WORM', PALETTE.green, PALETTE.greenSoft, 46);
    drawSign({ x: 780, y: exY, w: 250, h: 84 }, 'HOLE', PALETTE.ink, PALETTE.tile, 46);
    callout('LEFT WORD', 375, exY);
    callout('THE LINK', 640, exY, '#ffd97a');
    callout('RIGHT WORD', 905, exY);
    panel(390, 428, 500, 52);
    text('BOOKWORM  ·  WORMHOLE', FIELD.width / 2, 464, 30, PALETTE.green, 'center', FONT_SANS);

    // How to play: the twist, the systems, the controls — enumerated.
    panel(190, 496, 900, 104);
    const lines = [
      `ONE RULE: the middle word must join BOTH sides. ${TRIPLES.length} bridges in the bank.`,
      '10 bridges, 90 seconds, easy links first. +100 + speed bonus, streaks ×1→×3, FEVER at 5.',
      'Two wrong guesses reveal the first letter (−25). Type · Enter checks · Esc skips.',
    ];
    for (let i = 0; i < lines.length; i += 1) {
      plain(lines[i], FIELD.width / 2, 530 + i * 30, 21, PALETTE.ink, 'center', FONT_SANS);
    }
    drawButton(LAYOUT.startButton, 'START  ▶', PALETTE.accent, '#fffdf4');
    if (best > 0) {
      panel(920, 612, 190, 62);
      text(bestLabel(best), 1015, 652, 26, PALETTE.gold, 'center', FONT_SANS);
    }
  }

  function drawPlay(state, feverOn, nextMult) {
    context.textBaseline = 'alphabetic';
    drawHud(state, feverOn, nextMult);
    drawBridge(feverOn);

    const triple = state.bridges[state.index];
    if (!triple) return;
    const shakeX = state.shake > 0 ? Math.sin(state.elapsed * 55) * state.shake * 28 : 0;
    const leftTile = { ...LAYOUT.leftTile, x: LAYOUT.leftTile.x + shakeX };
    const midTile = { ...LAYOUT.midTile, x: LAYOUT.midTile.x + shakeX };
    const rightTile = { ...LAYOUT.rightTile, x: LAYOUT.rightTile.x + shakeX };
    const showing = state.reveal !== null;
    callout('LEFT WORD', leftTile.x + leftTile.w / 2, leftTile.y);
    callout(showing ? 'THE LINK!' : 'MISSING LINK — TYPE IT', midTile.x + midTile.w / 2, midTile.y, '#ffd97a');
    callout('RIGHT WORD', rightTile.x + rightTile.w / 2, rightTile.y);
    drawSign(leftTile, triple[0], PALETTE.ink, showing ? PALETTE.greenSoft : PALETTE.tile);
    drawSign(
      midTile,
      showing ? state.reveal.answer : '?',
      showing ? PALETTE.green : PALETTE.accent,
      showing ? PALETTE.greenSoft : '#ffe9c9',
      showing ? 54 : 64,
    );
    drawSign(rightTile, triple[2], PALETTE.ink, showing ? PALETTE.greenSoft : PALETTE.tile);
    if (showing) {
      panel(290, 444, 700, 62);
      text(
        state.reveal.skipped
          ? `${state.reveal.left}  \u00b7  ${state.reveal.right}  \u2014  skipped, 0 pts`
          : `${state.reveal.left}  \u00b7  ${state.reveal.right}  \u2014  +${state.reveal.points} pts`,
        FIELD.width / 2, 484, 30, state.reveal.skipped ? PALETTE.muted : PALETTE.green, 'center', FONT_SANS,
      );
    }

    // The answer box: typed letters, letter slots, blinking caret. Hidden while the
    // reveal panel shows the two compounds the link just joined.
    const box = LAYOUT.inputBox;
    if (!showing) {
      context.fillStyle = PALETTE.tile;
      context.fillRect(box.x, box.y, box.w, box.h);
      context.strokeStyle = state.feedbackKind === 'bad' ? PALETTE.red : PALETTE.ink;
      context.lineWidth = 3;
      context.strokeRect(box.x, box.y, box.w, box.h);
      const linkLen = triple[1].length;
      const slots = state.input + '\u00b7'.repeat(Math.max(0, linkLen - state.input.length));
      const shown = slots.split('').join('  ');
      text(
        shown,
        box.x + box.w / 2, box.y + box.h / 2 + 16, 42,
        state.input === '' ? PALETTE.faint : PALETTE.ink, 'center', FONT_SERIF,
      );
      plain(`${linkLen} letters`, box.x + box.w - 12, box.y + 22, 17, PALETTE.muted, 'right', FONT_SANS);
      if (Math.floor(state.elapsed * 2) % 2 === 0) {
        context.font = `bold 42px ${FONT_SERIF}`;
        const totalW = context.measureText(shown).width;
        const typedW = state.input === ''
          ? 0
          : context.measureText(state.input.split('').join('  ')).width;
        const caretX = box.x + box.w / 2 - totalW / 2 + typedW + 10;
        context.fillStyle = PALETTE.accent;
        context.fillRect(Math.min(caretX, box.x + box.w - 14), box.y + 12, 4, box.h - 24);
      }
    }

    // Feedback banner under the box.
    if (state.feedback !== '') {
      context.font = `bold 25px ${FONT_SANS}`;
      const w = Math.min(980, context.measureText(state.feedback).width + 48);
      panel(FIELD.width / 2 - w / 2, 534, w, 46, state.feedbackKind === 'fever' ? 'rgba(255,226,196,0.96)' : undefined);
      text(state.feedback, FIELD.width / 2, 566, 25, feedbackColor(state.feedbackKind), 'center', FONT_SANS);
    }

    // Wrong-guess / hint tracker, skip button, rule strip.
    panel(28, 576, 330, 54);
    plain(
      state.hintGiven
        ? `Hint given (−${SCORING.hintCost}) · wrong ${state.wrongs}`
        : `Wrong guesses ${state.wrongs} / 2 — hint at 2`,
      46, 610, 20, PALETTE.ink, 'left', FONT_SANS,
    );
    drawButton(LAYOUT.skipButton, 'SKIP  (Esc)', PALETTE.paper, PALETTE.ink);
    context.fillStyle = PALETTE.ink;
    context.fillRect(0, 662, FIELD.width, 58);
    text(
      'ONE RULE: THE MIDDLE WORD MUST JOIN BOTH SIDES  ·  TYPE + ENTER  ·  ESC SKIPS',
      FIELD.width / 2, 699, 23, '#fff8e6', 'center', FONT_SANS,
    );
  }

  function drawOver(state, best) {
    context.textBaseline = 'alphabetic';
    drawBridge(state.bestStreak >= SCORING.feverStreak);
    const panelX = 240;
    const panelY = 36;
    const panelW = 800;
    const panelH = 556;
    panel(panelX, panelY, panelW, panelH);
    text('CROSSING COMPLETE', FIELD.width / 2, panelY + 58, 46, PALETTE.ink, 'center', FONT_SERIF);
    text(finalLabel(state.score), FIELD.width / 2, panelY + 128, 72, PALETTE.gold, 'center', FONT_SERIF);
    plain(
      `Solved ${state.solved}/${ROUND.bridges}  ·  Accuracy ${state.attempts === 0 ? 0 : Math.round((100 * state.correct) / state.attempts)}%  ·  Best streak ${state.bestStreak}${state.bestStreak >= SCORING.feverStreak ? '  ·  FEVER caught' : ''}  ·  ${bestLabel(best)}`,
      FIELD.width / 2, panelY + 164, 22, PALETTE.ink, 'center', FONT_SANS,
    );
    // The ledger: every bridge crossed, both compounds, points earned.
    const rows = state.history.slice(0, ROUND.bridges);
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const y = panelY + 202 + i * 35;
      const colX = i < 5 ? panelX + 44 : panelX + 424;
      const rowY = panelY + 202 + (i % 5) * 42;
      void y;
      plain(`${i + 1}.`, colX, rowY, 20, PALETTE.muted, 'left', FONT_SANS);
      text(
        `${row.left}${row.mid} · ${row.mid}${row.right}`,
        colX + 34, rowY, 18, row.skipped ? PALETTE.faint : PALETTE.green, 'left', FONT_SANS,
      );
      plain(
        row.skipped ? 'skip' : `+${row.points}`,
        colX + 354, rowY, 18, row.skipped ? PALETTE.faint : PALETTE.gold, 'right', FONT_SANS,
      );
    }
    plain(
      rows.length < ROUND.bridges
        ? `The clock ran out with ${ROUND.bridges - rows.length} bridge${ROUND.bridges - rows.length === 1 ? '' : 's'} uncrossed.`
        : 'Every bridge crossed. The far bank is yours.',
      FIELD.width / 2, panelY + 452, 22, PALETTE.muted, 'center', FONT_SERIF,
    );
    if (state.lastSolve) {
      const s = state.lastSolve;
      plain(
        `Last solve: +${s.points} = (${s.base} + ${s.bonus} speed) ×${s.multiplier}${s.fever ? ' in FEVER' : ''}`,
        FIELD.width / 2, panelY + 488, 21, PALETTE.ink, 'center', FONT_SANS,
      );
    }
    drawButton(LAYOUT.againButton, 'CROSS AGAIN', PALETTE.accent, '#fffdf4');
    plain('Press Enter or click CROSS AGAIN', FIELD.width / 2, 700, 19, '#fff8e6', 'center', FONT_SANS);
  }

  /** Paint one frame: the scene, then the screen the game is on. */
  function draw(state, screen, best, feverOn, nextMult) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawScene(state.elapsed);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PLAY) drawPlay(state, feverOn, nextMult);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    // Ink frame around the whole picture.
    context.strokeStyle = PALETTE.ink;
    context.lineWidth = 4;
    context.strokeRect(2, 2, FIELD.width - 4, FIELD.height - 4);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

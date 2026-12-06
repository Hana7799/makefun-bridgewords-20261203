// Keyboard and pointer input. Letters type into the answer box, Enter checks the word,
// Backspace erases, Escape skips the bridge, and clicks hit the on-screen buttons. Every
// key press acts on the game at once; the loop only reads back the events the game returns,
// so a press between two frames is never lost and never counted twice.

export function createInput(canvas, game, onEvent) {
  function report(events) {
    if (events !== 0 && onEvent) onEvent(events);
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[A-Za-z]$/.test(event.key) && event.key.length === 1) {
      game.typeChar(event.key);
      event.preventDefault();
    } else if (event.key === 'Backspace') {
      game.eraseChar();
      event.preventDefault();
    } else if (event.key === 'Enter') {
      if (!event.repeat) report(game.confirm());
      event.preventDefault();
    } else if (event.key === 'Escape') {
      if (!event.repeat) report(game.skipKey());
      event.preventDefault();
    } else if (event.key === ' ') {
      if (!event.repeat) report(game.confirm());
      event.preventDefault();
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    const x = (event.clientX - rect.left - offsetX) / scale;
    const y = (event.clientY - rect.top - offsetY) / scale;
    report(game.click(x, y));
  });

  return {};
}

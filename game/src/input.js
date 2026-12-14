// Keyboard and mouse, translated into pier verbs.
// The game logic asks this module three questions: is the hand held down,
// which way is the angler leaning, and what just got pressed.

export function makeInput(canvas) {
  const held = new Set();
  const pressedQueue = [];
  const input = {
    mouseX: 860, mouseY: 470, mouseDown: false,
    get handDown() { return this.mouseDown || held.has('Space'); },
    lean() {
      let v = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) v -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) v += 1;
      return v;
    },
    drainPressed() { return pressedQueue.splice(0, pressedQueue.length); },
  };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) / rect.width * canvas.width;
    input.mouseY = (event.clientY - rect.top) / rect.height * canvas.height;
  };
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', toGame);
  canvas.addEventListener('pointerdown', (event) => {
    toGame(event);
    input.mouseDown = true;
    pressedQueue.push('Hand');
    canvas.setPointerCapture(event.pointerId);
  });
  const release = () => { if (input.mouseDown) { input.mouseDown = false; pressedQueue.push('HandUp'); } };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressedQueue.push(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space') pressedQueue.push('HandUp');
  });
  window.addEventListener('blur', () => { held.clear(); input.mouseDown = false; });
  return input;
}

// Keyboard (arrows / WASD) and drag-anywhere virtual joystick.

const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function keyVector(held) {
  let x = 0;
  let y = 0;
  for (const code of held) {
    const v = KEYS[code];
    if (!v) continue;
    x += v[0];
    y += v[1];
  }
  return { x: Math.sign(x), y: Math.sign(y) };
}

export function createInput(surface, onStick) {
  const held = new Set();
  let stick = null;

  const keydown = (e) => {
    if (!KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    held.add(e.code);
  };
  const keyup = (e) => held.delete(e.code);

  const pointerdown = (e) => {
    if (stick || e.target.closest('button')) return;
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 };
    onStick(stick);
  };
  const pointermove = (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    const max = 52;
    let dx = e.clientX - stick.ox;
    let dy = e.clientY - stick.oy;
    const d = Math.hypot(dx, dy);
    if (d > max) {
      // The base trails the thumb so direction changes stay quick.
      stick.ox += (dx / d) * (d - max);
      stick.oy += (dy / d) * (d - max);
      dx = e.clientX - stick.ox;
      dy = e.clientY - stick.oy;
    }
    stick.x = Math.abs(dx) < 6 ? 0 : dx / max;
    stick.y = Math.abs(dy) < 6 ? 0 : dy / max;
    onStick(stick);
  };
  const pointerup = (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    stick = null;
    onStick(null);
  };
  const reset = () => {
    held.clear();
    stick = null;
    onStick(null);
  };

  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', reset);
  surface.addEventListener('pointerdown', pointerdown);
  surface.addEventListener('pointermove', pointermove);
  surface.addEventListener('pointerup', pointerup);
  surface.addEventListener('pointercancel', pointerup);

  return {
    read() {
      const k = keyVector(held);
      if (k.x || k.y) return k;
      return stick ? { x: stick.x, y: stick.y } : { x: 0, y: 0 };
    },
    reset,
    dispose() {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', reset);
      surface.removeEventListener('pointerdown', pointerdown);
      surface.removeEventListener('pointermove', pointermove);
      surface.removeEventListener('pointerup', pointerup);
      surface.removeEventListener('pointercancel', pointerup);
    },
  };
}

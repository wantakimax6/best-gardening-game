// Mouse and keyboard input, read once per frame. The canvas is a fixed
// 1280x720 logical field scaled to the window, so mouse pixels are mapped
// back into logical coordinates before anything else sees them.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_REFILL = 16;

export function createInput(canvas) {
  let actions = 0;
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let mouseDown = false;
  let clicked = false;
  let clickX = 0;
  let clickY = 0;
  const keys = new Set();
  // Edge-triggered queue: a quick tap between two frames must still count,
  // so every fresh keydown is remembered until the next frame reads it.
  const pressedQueue = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouseX = p.x;
    mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouseX = p.x;
    mouseY = p.y;
    mouseDown = true;
    clicked = true;
    clickX = p.x;
    clickY = p.y;
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    pressedQueue.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyN') actions |= ACTION_END_DAY;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
    else if (event.code === 'KeyR') actions |= ACTION_REFILL;
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      if (!clicked) return null;
      clicked = false;
      return { x: clickX, y: clickY };
    },
    mouse() {
      return { x: mouseX, y: mouseY, down: mouseDown };
    },
    /** Keys held this frame, for tool shortcuts: Digit1..Digit6, KeyH/C/V/X. */
    pressed(code) {
      return keys.has(code);
    },
    /** Codes pressed since the last frame, each once; the queue is cleared. */
    takePressed() {
      const taken = [...pressedQueue];
      pressedQueue.clear();
      return taken;
    },
  };
}

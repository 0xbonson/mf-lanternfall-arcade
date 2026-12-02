// Keyboard and mouse input mapper scaled into logical 1280x720 arena coordinates.

import { ARENA } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  let mouseX = ARENA.width * 0.65;
  let mouseY = ARENA.height * 0.5;
  let leftDown = false;
  let dashQueued = false;
  let confirmQueued = false;
  let pauseQueued = false;
  let muteQueued = false;

  function updateMousePosition(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    mouseX = ((clientX - rect.left) / rect.width) * ARENA.width;
    mouseY = ((clientY - rect.top) / rect.height) * ARENA.height;
  }

  function onKeyDown(event) {
    const code = event.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      event.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'ShiftLeft' || code === 'ShiftRight') dashQueued = true;
      if (code === 'Enter') confirmQueued = true;
      if (code === 'KeyP' || code === 'Escape') pauseQueued = true;
      if (code === 'KeyM') muteQueued = true;
    }
    keys.add(code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    updateMousePosition(event.clientX, event.clientY);
  }

  function onMouseDown(event) {
    updateMousePosition(event.clientX, event.clientY);
    if (event.button === 0) leftDown = true;
    else if (event.button === 2) dashQueued = true;
  }

  function onMouseUp(event) {
    if (event.button === 0) leftDown = false;
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    keys.clear();
    leftDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function readState() {
    let moveX = 0;
    let moveY = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) moveY -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) moveY += 1;

    if (moveX !== 0 && moveY !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveY *= inv;
    }

    const firing = leftDown || keys.has('Space');
    const state = {
      moveX,
      moveY,
      aimX: mouseX,
      aimY: mouseY,
      firing,
      dashPressed: dashQueued,
      confirmPressed: confirmQueued,
      pausePressed: pauseQueued,
      mutePressed: muteQueued,
    };

    dashQueued = false;
    confirmQueued = false;
    pauseQueued = false;
    muteQueued = false;
    return state;
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return { readState, destroy };
}

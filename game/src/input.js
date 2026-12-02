// Keyboard and mouse, nothing else. Arrows/WASD drive, Space is the
// handbrake, P pauses, M mutes, R restarts, Enter/Space confirms. Mouse
// clicks work on the title and results buttons, and dragging on the road
// steers toward the pointer for players who prefer it.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  const mouse = { x: 0, y: 0, down: false, active: false };

  function keyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    const key = event.key.toLowerCase();
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'r') actions |= ACTION_RESTART;
    if (key === 'm') actions |= ACTION_MUTE;
  }

  function keyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function pointerDown(event) {
    pointer(event);
    mouse.down = true;
    mouse.active = true;
    actions |= ACTION_CONFIRM;
  }

  function pointerUp() {
    mouse.down = false;
  }

  function pointerMove(event) {
    if (mouse.down) pointer(event);
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);
  window.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointermove', pointerMove);

  function held(...names) {
    return names.some((name) => keys.has(name));
  }

  // -1 left, 0 straight, 1 right; throttle 0..1; brake 0..1.
  function read(car) {
    let steer = 0;
    if (held('arrowleft', 'a')) steer -= 1;
    if (held('arrowright', 'd')) steer += 1;
    if (mouse.active && mouse.down && car) {
      const dx = mouse.x - car.x;
      const dy = mouse.y - car.y;
      const want = Math.atan2(dy, dx);
      let diff = want - car.angle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      steer = Math.max(-1, Math.min(1, diff * 1.8));
    }
    const throttle = held('arrowup', 'w') || (mouse.active && mouse.down) ? 1 : 0;
    const brake = held('arrowdown', 's') ? 1 : 0;
    const handbrake = held(' ') ? true : false;
    return { steer, throttle, brake, handbrake };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function mouseState() {
    return mouse;
  }

  return { read, takeActions, mouseState };
}

// input.mjs — keyboard + mouse into one input object per frame.
// One job: translate keys/clicks into the engine's input shape.
// Edge flags (jump/dash/hide/corn/pause/restart/enter/clicked) are true for
// exactly one frame; main.mjs rebuilds the object every tick.
export function createInput() {
  return {
    left: false, right: false, up: false, down: false,
    jump: false, sneak: false, dash: false, hide: false, corn: false,
    pause: false, restart: false, enter: false,
    clicked: false, clickX: 0, clickY: 0,
  };
}

export function attachInput(canvas, input, hooks) {
  const keys = {};
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump', KeyH: 'hide', KeyC: 'corn',
    ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyP: 'pause', KeyR: 'restart', Enter: 'enter', KeyM: 'mute',
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    const name = KEYMAP[e.code];
    if (!name) return;
    keys[e.code] = true;
    if (name === 'jump') input.jump = true;
    if (name === 'dash') input.dash = true;
    if (name === 'hide') input.hide = true;
    if (name === 'corn') input.corn = true;
    if (name === 'pause') input.pause = true;
    if (name === 'restart') input.restart = true;
    if (name === 'enter') input.enter = true;
    if (name === 'mute' && hooks.onMute) hooks.onMute();
    ensureHeld();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    ensureHeld();
  });
  function ensureHeld() {
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.up = !!(keys.ArrowUp || keys.KeyW);
    input.down = !!(keys.ArrowDown || keys.KeyS);
    input.sneak = input.down;
  }
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.clicked = true;
    input.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    if (hooks.onGesture) hooks.onGesture();
  });
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    const t = e.touches[0];
    input.clicked = true;
    input.clickX = (t.clientX - r.left) * (canvas.width / r.width);
    input.clickY = (t.clientY - r.top) * (canvas.height / r.height);
    if (hooks.onGesture) hooks.onGesture();
  }, { passive: false });
  // A click in the world (not on a button) is a jump, like round 1.
  input.worldClickIsJump = true;
}

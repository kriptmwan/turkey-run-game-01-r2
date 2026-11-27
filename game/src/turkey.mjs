// turkey.mjs — the turkey: movement, jump, sneak, dash, hide, corn throws.
// One job: the turkey's body and verbs. Pure functions over state, no DOM.
// The engine owns screens, scoring and hits; this file only moves the bird.
import { CANVAS_W, GROUND_Y, GRAVITY, JUMP_V, TURKEY } from './config.mjs';

export function createTurkey(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 1, onGround: true,
    sneak: false, hidden: false, hideSpot: null,
    dashT: 0, dashCd: 0, dashDir: 1,
    invulnT: 0, stumbleT: 0, squashT: 0,
    moving: false,
  };
}

// True when the turkey's feet stand inside a hide spot's footprint.
export function hideSpotAt(stage, x) {
  for (const s of stage.hideSpots) {
    if (x >= s.x - s.w / 2 && x <= s.x + s.w / 2) return s;
  }
  return null;
}

export function stepTurkey(t, input, dt, stage) {
  if (t.stumbleT > 0) t.stumbleT -= dt;
  if (t.invulnT > 0) t.invulnT -= dt;
  if (t.dashCd > 0) t.dashCd -= dt;
  if (t.squashT > 0) t.squashT -= dt;

  // Hidden turkeys do not move. Pressing a move key (or H again) slips out.
  if (t.hidden) {
    const out = input.left || input.right || input.jump || input.hide;
    if (out) { t.hidden = false; t.hideSpot = null; }
    else { t.vx = 0; t.vy = 0; return; }
  }

  t.sneak = !!input.sneak && t.onGround;
  const speed = t.sneak ? TURKEY.sneakSpeed : TURKEY.walkSpeed;
  let ax = 0;
  if (input.left) { ax -= TURKEY.accel; t.facing = -1; }
  if (input.right) { ax += TURKEY.accel; t.facing = 1; }
  t.moving = ax !== 0;

  // Dash: 8-frame burst, then a cooldown. Dash also clears a stumble.
  if (input.dash && t.dashCd <= 0 && t.dashT <= 0) {
    t.dashT = TURKEY.dashFrames / 60;
    t.dashCd = TURKEY.dashCooldown;
    t.dashDir = input.left ? -1 : (input.right ? 1 : t.facing);
    t.stumbleT = 0;
  }
  if (t.dashT > 0) {
    t.dashT -= dt;
    t.vx = t.dashDir * TURKEY.dashSpeed;
    t.vy = 0;
  } else {
    t.vx += ax * dt;
    const max = speed;
    if (t.vx > max) t.vx = max;
    if (t.vx < -max) t.vx = -max;
    if (ax === 0) {
      const f = TURKEY.friction * dt;
      if (Math.abs(t.vx) <= f) t.vx = 0; else t.vx -= Math.sign(t.vx) * f;
    }
    if (input.jump && t.onGround && t.stumbleT <= 0) {
      t.vy = -JUMP_V;
      t.onGround = false;
    }
    t.vy += GRAVITY * dt;
  }

  t.x += t.vx * dt;
  t.y += t.vy * dt;

  // Ground + one-way platforms (land from above only).
  const floor = GROUND_Y;
  let rest = floor;
  for (const p of stage.platforms) {
    if (t.x >= p.x - p.w / 2 && t.x <= p.x + p.w / 2 && t.vy >= 0
        && t.y - t.vy * dt <= p.y && t.y >= p.y) rest = Math.min(rest, p.y);
  }
  if (t.y >= rest) { t.y = rest; t.vy = 0; t.onGround = true; }
  else t.onGround = t.y >= floor;

  if (t.x < 30) { t.x = 30; t.vx = 0; }
  if (t.x > CANVAS_W - 30) { t.x = CANVAS_W - 30; t.vx = 0; }

  // Hide: H while standing in a hide spot tucks the turkey inside it.
  if (input.hide && t.onGround && !t.hidden) {
    const spot = hideSpotAt(stage, t.x);
    if (spot) { t.hidden = true; t.hideSpot = spot; t.vx = 0; t.vy = 0; }
  }
}

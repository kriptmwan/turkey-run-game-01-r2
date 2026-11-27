// hazards.mjs — the things that hurt: falling carving knives, oven/roast-pit
// flames, barn pitchforks. One job: spawn, animate and collide hazards.
// Pure functions over state, no DOM. The engine resolves the hits.
import { GROUND_Y, KNIFE_TELEGRAPH, KNIFE_FALL_SPEED } from './config.mjs';
import { range } from './random.mjs';

export function createHazards() {
  return { knives: [], timer: 1.6, flameT: 0 };
}

// A knife telegraphs (glint + ground shadow) then drops where the turkey is
// headed, never right on top of it: the spawn keeps a fair gap.
function spawnKnife(h, s, rng) {
  const t = s.turkey;
  let x = range(rng, 150, 1210);
  if (Math.abs(x - t.x) < 130) x = t.x + (x < t.x ? -180 : 180);
  if (x < 120) x = 120;
  if (x > 1220) x = 1220;
  h.knives.push({ x, y: -40, vy: 0, state: 'telegraph', t: KNIFE_TELEGRAPH, stuck: 0 });
}

export function stepHazards(h, s, dt) {
  const rng = s.rng;
  h.flameT += dt;
  h.timer -= dt;
  if (h.timer <= 0) {
    spawnKnife(h, s, rng);
    h.timer = s.stage.knifeEvery * range(rng, 0.85, 1.15);
  }
  for (const k of h.knives) {
    if (k.state === 'telegraph') {
      k.t -= dt;
      if (k.t <= 0) { k.state = 'falling'; k.vy = 120; }
    } else if (k.state === 'falling') {
      k.vy += 2600 * dt;
      if (k.vy > KNIFE_FALL_SPEED) k.vy = KNIFE_FALL_SPEED;
      k.y += k.vy * dt;
      if (k.y >= GROUND_Y - 8) { k.y = GROUND_Y - 8; k.state = 'stuck'; k.stuck = 1.5; }
    } else {
      k.stuck -= dt;
    }
  }
  h.knives = h.knives.filter((k) => k.state !== 'stuck' || k.stuck > 0);
}

// True when the turkey overlaps a live hazard. Flames are floor zones;
// knives hurt while falling or freshly stuck; pitchforks are floor spikes.
export function hazardHit(h, s) {
  const t = s.turkey;
  const hw = 23, hh = 56;
  const overlaps = (x, y, w, hh2) =>
    t.x + hw > x - w / 2 && t.x - hw < x + w / 2 &&
    t.y > y - hh2 && t.y - hh < y;
  for (const fl of s.stage.flames) {
    if (overlaps(fl.x, GROUND_Y, fl.w, fl.h)) return 'flame';
  }
  for (const p of s.stage.pitchforks) {
    if (overlaps(p.x, GROUND_Y, p.w, 46)) return 'pitchfork';
  }
  for (const k of h.knives) {
    if (k.state === 'falling' || k.state === 'stuck') {
      if (Math.abs(t.x - k.x) < 26 && t.y > k.y - 60 && t.y - 56 < k.y + 30) return 'knife';
    }
  }
  return null;
}

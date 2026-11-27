// engine.mjs — the game itself: screens, pickups, hits, scoring, stage flow.
// One job: orchestrate turkey + farmer + hazards into a playable game.
// Pure state + step, no DOM. The browser (main.mjs) only feeds input and draws.
import { GROUND_Y, TURKEY, FARMER, SCORE, STAGE_COUNT } from './config.mjs';
import { mulberry32 } from './random.mjs';
import { buildStage } from './stages.mjs';
import { createTurkey, stepTurkey } from './turkey.mjs';
import { createFarmer, stepFarmer } from './farmer.mjs';
import { createHazards, stepHazards, hazardHit } from './hazards.mjs';

export const BUTTONS = {
  start: { x: 490, y: 556, w: 300, h: 64 },
  restart: { x: 490, y: 536, w: 300, h: 64 },
  resume: { x: 490, y: 380, w: 300, h: 64 },
  quit: { x: 490, y: 470, w: 300, h: 64 },
};

export function createGame(seed) {
  const rng = mulberry32(seed);
  const stage = buildStage(0, rng);
  return {
    seed, rng, screen: 'title', stageIndex: 0, stage,
    time: 0, score: 0, best: 0, hearts: TURKEY.maxHearts,
    corn: 0, keys: 0, progressM: 8, nearMissCd: 0,
    turkey: createTurkey(stage.turkeyStart.x, stage.turkeyStart.y),
    farmer: createFarmer(stage.farmerStart.x, stage.farmerStart.y, 0),
    hazards: createHazards(),
    thrown: [], noises: [], popups: [],
    hitFlash: 0, shakeT: 0, banner: null, caughtBy: null, timeBonus: 0,
    stats: { hits: 0, nearMiss: 0, cornThrown: 0 },
  };
}

function popup(s, x, y, text, color) {
  s.popups.push({ x, y, text, t: 1.2, color: color || '#fff' });
}

function hit(s, kind) {
  const t = s.turkey;
  if (t.invulnT > 0 || s.screen !== 'play') return;
  s.hearts -= 1;
  s.stats.hits += 1;
  t.invulnT = TURKEY.invulnTime;
  t.stumbleT = 0.5;
  t.squashT = 0.4;
  t.vx = (t.x < s.farmer.x ? -1 : 1) * 320;
  t.vy = -260;
  t.onGround = false;
  t.hidden = false;
  s.hitFlash = 1;
  s.shakeT = 0.3;
  if (kind === 'farmer') {
    // He is already on you: full chase.
    s.farmer.suspicion = 100;
    s.farmer.state = 'chase';
  } else {
    // A yelp the farmer hears: he comes to investigate, not sprint.
    s.farmer.suspicion = Math.min(100, s.farmer.suspicion + 45);
    s.farmer.state = 'suspicious';
    s.farmer.targetX = t.x;
  }
  s.farmer.stateT = 0;
  popup(s, t.x, t.y - 80, kind === 'farmer' ? 'CAUGHT! -1' : 'OUCH! -1', '#ff5a4e');
  if (s.hearts <= 0) {
    s.screen = 'caught';
    s.caughtBy = kind;
    s.best = Math.max(s.best, s.score);
    s.farmer.state = 'caught';
  }
}

function throwCorn(s) {
  const t = s.turkey;
  if (s.corn <= 0) { popup(s, t.x, t.y - 70, 'NO CORN!', '#ffd24d'); return; }
  s.corn -= 1;
  s.stats.cornThrown += 1;
  s.thrown.push({
    x: t.x + t.facing * 24, y: t.y - 44,
    vx: t.facing * 380, vy: -330, trail: [],
  });
}

function startStage(s, index) {
  s.stageIndex = index;
  s.stage = buildStage(index, s.rng);
  s.turkey = createTurkey(s.stage.turkeyStart.x, s.stage.turkeyStart.y);
  s.farmer = createFarmer(s.stage.farmerStart.x, s.stage.farmerStart.y, index);
  s.hazards = createHazards();
  s.thrown = [];
  s.noises = [];
  s.progressM = 8;
  s.nearMissCd = 0;
}

export function startRun(s) {
  s.screen = 'play';
  s.time = 0; s.score = 0; s.hearts = TURKEY.maxHearts;
  s.corn = 0; s.keys = 0; s.popups = []; s.banner = null;
  s.hitFlash = 0; s.shakeT = 0; s.caughtBy = null; s.timeBonus = 0;
  s.stats = { hits: 0, nearMiss: 0, cornThrown: 0 };
  startStage(s, 0);
}

// Which button (if any) sits under a click, for the current screen.
export function clickAction(s, x, y) {
  const inside = (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  if (s.screen === 'title' && inside(BUTTONS.start)) return 'start';
  if ((s.screen === 'caught' || s.screen === 'escaped') && inside(BUTTONS.restart)) return 'start';
  if (s.screen === 'paused' && inside(BUTTONS.resume)) return 'resume';
  if (s.screen === 'paused' && inside(BUTTONS.quit)) return 'title';
  return null;
}

export function stepGame(s, input, dt) {
  // --- screens that ignore gameplay input ---
  if (input.clicked) {
    const act = clickAction(s, input.clickX, input.clickY);
    if (act === 'start') { startRun(s); return; }
    if (act === 'resume') { s.screen = 'play'; return; }
    if (act === 'title') { s.screen = 'title'; return; }
  }
  if (s.screen === 'title') {
    if (input.enter || input.jump) { startRun(s); return; }
    return;
  }
  if (s.screen === 'caught' || s.screen === 'escaped') {
    if (input.enter || input.restart || input.jump) { startRun(s); }
    return;
  }
  if (s.screen === 'paused') {
    if (input.pause || input.enter) { s.screen = 'play'; }
    return;
  }
  if (input.pause) { s.screen = 'paused'; return; }
  if (input.restart) { startRun(s); return; }

  // --- play ---
  s.time += dt;
  if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - 3 * dt);
  if (s.shakeT > 0) s.shakeT -= dt;
  if (s.nearMissCd > 0) s.nearMissCd -= dt;
  if (s.banner) { s.banner.t -= dt; if (s.banner.t <= 0) s.banner = null; }
  for (const p of s.popups) { p.t -= dt; p.y -= 34 * dt; }
  s.popups = s.popups.filter((p) => p.t > 0);

  const t = s.turkey;
  const wasAirborne = !t.onGround;
  stepTurkey(t, input, dt, s.stage);
  // Landing from a jump is a noise the farmer can hear. Sneaking is quiet.
  if (wasAirborne && t.onGround && t.vy === 0) {
    s.noises.push({ x: t.x, r: 120, t: 0.8, heard: false });
  }
  if (input.dash && t.dashCd > TURKEY.dashCooldown - 0.05) {
    s.noises.push({ x: t.x, r: 160, t: 0.8, heard: false });
  }
  if (input.corn) throwCorn(s);

  // Thrown corn flies, lands, and becomes a lure noise.
  for (const c of s.thrown) {
    c.vy += 1400 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.trail.push({ x: c.x, y: c.y });
    if (c.trail.length > 12) c.trail.shift();
    if (c.y >= GROUND_Y - 8) {
      c.y = GROUND_Y - 8;
      s.noises.push({ x: c.x, r: 220, t: 1.6, heard: false });
      popup(s, c.x, c.y - 40, 'plip!', '#ffd24d');
      c.done = true;
    }
  }
  s.thrown = s.thrown.filter((c) => !c.done);
  for (const n of s.noises) n.t -= dt;
  s.noises = s.noises.filter((n) => n.t > 0);

  stepFarmer(s.farmer, t, s.stage, s.noises, dt, s.rng);
  stepHazards(s.hazards, s, dt);

  // Progress score: every new metre of ground covered pays.
  const m = Math.floor(t.x / 10);
  if (m > s.progressM) { s.score += (m - s.progressM) * SCORE.perMeter; s.progressM = m; }

  // Corn pickups.
  for (const c of s.stage.corns) {
    if (!c.taken && Math.abs(t.x - c.x) < 34 && Math.abs(t.y - c.y) < 70) {
      c.taken = true; s.corn += 1; s.score += SCORE.corn;
      popup(s, c.x, c.y - 30, '+50 CORN', '#ffd24d');
    }
  }
  // The key opens the exit door.
  const k = s.stage.key;
  if (!k.taken && Math.abs(t.x - k.x) < 42 && Math.abs(t.y - k.y) < 76) {
    k.taken = true; s.keys += 1; s.score += SCORE.key;
    s.stage.exit.open = true;
    popup(s, k.x, k.y - 40, 'KEY! +500', '#7dff8a');
  }
  // Exit door with the key: next stage, or ESCAPED on the last one.
  const e = s.stage.exit;
  if (e.open && Math.abs(t.x - e.x) < 40 && Math.abs(t.y - (GROUND_Y - 55)) < 90) {
    s.score += SCORE.stageClear;
    if (s.stageIndex >= STAGE_COUNT - 1) {
      s.timeBonus = Math.max(0, 3000 - Math.floor(s.time) * 10);
      s.score += s.timeBonus;
      s.screen = 'escaped';
      s.best = Math.max(s.best, s.score);
    } else {
      s.banner = { text: 'STAGE CLEAR! +1000', t: 2.0 };
      startStage(s, s.stageIndex + 1);
    }
    return;
  }

  // Near-miss: farmer brushes past a hidden turkey.
  if (t.hidden && s.nearMissCd <= 0 && Math.abs(s.farmer.x - t.x) < 95) {
    s.score += SCORE.nearMiss;
    s.stats.nearMiss += 1;
    s.nearMissCd = 3;
    popup(s, t.x, t.y - 80, 'CLOSE ONE! +25', '#7dff8a');
  }

  // Farmer touch = a hit. Hazards = a hit. Both respect invulnerability.
  const f = s.farmer;
  if (Math.abs(f.x - t.x) < FARMER.touchDist && Math.abs(f.y - t.y) < 70) hit(s, 'farmer');
  if (s.screen === 'play') {
    const hk = hazardHit(s.hazards, s);
    if (hk) hit(s, hk);
  }
}

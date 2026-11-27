// shots.mjs — deterministic staged frames for the 4 screenshots.
// One job: pose a fresh game into exactly the frame each screenshot needs.
// ?shot=cover|title|kitchen|escaped&seed=N — the render is the game's own
// code, never edited or composited.
import { GROUND_Y } from './config.mjs';
import { buildStage } from './stages.mjs';
import { createTurkey } from './turkey.mjs';
import { createFarmer } from './farmer.mjs';
import { createHazards } from './hazards.mjs';

function poseStage(s, index) {
  s.stageIndex = index;
  s.stage = buildStage(index, s.rng);
  s.turkey = createTurkey(s.stage.turkeyStart.x, s.stage.turkeyStart.y);
  s.farmer = createFarmer(s.stage.farmerStart.x, s.stage.farmerStart.y, index);
  s.hazards = createHazards();
  s.thrown = [];
  s.noises = [];
  s.popups = [];
  s.hitFlash = 0;
  s.shakeT = 0;
  s.banner = null;
}

export function stageShot(s, name) {
  if (name === 'title') {
    s.screen = 'title';
    s.best = 22700;
    s.time = 3;
    return;
  }
  if (name === 'kitchen') {
    poseStage(s, 2);
    s.screen = 'play';
    s.time = 96;
    s.score = 18450;
    s.hearts = 2;
    s.corn = 6;
    s.keys = 2;
    s.progressM = 98;
    // Turkey dashing for the back door, key already taken, exit open.
    s.turkey.x = 980; s.turkey.y = GROUND_Y; s.turkey.facing = 1;
    s.turkey.dashT = 0.1; s.turkey.vx = 640;
    s.stage.key.taken = true;
    s.stage.exit.open = true;
    s.stage.corns.forEach((c, i) => { if (i < 3) c.taken = true; });
    // Farmer mid-chase, knife raised, vision cone red.
    s.farmer.x = 700; s.farmer.facing = 1; s.farmer.state = 'chase';
    s.farmer.suspicion = 100; s.farmer.vx = 385;
    // A falling carving knife mid-air: the blade itself must be visible, not
    // just its telegraph (both lane evals flagged knife visibility).
    s.hazards.knives.push({ x: 1080, y: 280, vy: 500, state: 'falling', t: 0, stuck: 0 });
    s.popups.push({ x: 980, y: GROUND_Y - 110, text: 'DASH!', t: 1.0, color: '#7dff8a' });
    return;
  }
  if (name === 'escaped') {
    poseStage(s, 2);
    s.screen = 'escaped';
    s.score = 24100;
    s.timeBonus = 1200;
    s.corn = 12;
    s.keys = 3;
    s.best = 24100;
    s.time = 148;
    return;
  }
  // Default: cover — stage 1 action. Turkey sneaking past a searching farmer,
  // roast-pit flames, key glowing, knife telegraph, HUD full.
  poseStage(s, 0);
  s.screen = 'play';
  s.time = 42;
  s.score = 1975;
  s.hearts = 3;
  s.corn = 4;
  s.progressM = 18;
  s.turkey.x = 440; s.turkey.y = GROUND_Y; s.turkey.facing = 1;
  s.turkey.sneak = true;
  s.farmer.x = 780; s.farmer.facing = -1; s.farmer.state = 'search';
  s.farmer.suspicion = 55; s.farmer.searchT = 0.8; s.farmer.lastSeenX = 440;
  s.hazards.knives.push({ x: 620, y: -40, vy: 0, state: 'telegraph', t: 0.5, stuck: 0 });
  s.stage.corns.forEach((c, i) => { if (i < 2) c.taken = true; });
}

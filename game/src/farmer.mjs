// farmer.mjs — the farmer: patrol / suspicious / search / chase.
// One job: the farmer's brain. Pure functions over state, no DOM.
// Vision cone + hearing + suspicion 0..100 drive the state machine.
// The engine calls stepFarmer every tick and reads f.state / f.suspicion.
import { GROUND_Y, FARMER } from './config.mjs';

export function createFarmer(x, y, stageIndex) {
  return {
    x, y, vx: 0, facing: -1, state: 'patrol', suspicion: 0,
    stateT: 0, patrolI: 0, targetX: x, lastSeenX: x, lastSeenT: 0,
    searchT: 0, lostT: 0, stageIndex,
  };
}

function dist(a, b) { return Math.abs(a - b); }

// Can the farmer see the turkey right now? Cone + height band + not hidden.
export function farmerSeesTurkey(f, t, stageIndex) {
  if (t.hidden) return false;
  const range = FARMER.visionRange[stageIndex];
  const dx = t.x - f.x;
  const dy = t.y - f.y;
  if (Math.abs(dx) > range) return false;
  if (Math.abs(dy) > FARMER.visionHeight) return false;
  if (dx * f.facing <= 0) return false; // behind him
  const angle = Math.atan2(Math.abs(dy), Math.abs(dx));
  return angle <= FARMER.visionHalfAngle;
}

// Walk toward a target x at a given speed; returns true when arrived.
function walkTo(f, targetX, speed, dt) {
  const d = targetX - f.x;
  if (Math.abs(d) < 6) { f.vx = 0; return true; }
  f.facing = d > 0 ? 1 : -1;
  f.vx = Math.sign(d) * speed;
  f.x += f.vx * dt;
  return false;
}

export function stepFarmer(f, t, stage, noises, dt, rng) {
  const idx = stage.index;
  const walk = FARMER.walkSpeed[idx];
  const chase = FARMER.chaseSpeed[idx];
  f.stateT += dt;

  const sees = farmerSeesTurkey(f, t, idx);
  if (sees) {
    f.lastSeenX = t.x;
    f.lastSeenT = 0;
    const closeness = 1 - dist(t.x, f.x) / FARMER.visionRange[idx];
    f.suspicion += FARMER.suspicionGainVisible * (0.35 + 0.65 * closeness) * dt;
  } else {
    f.lastSeenT += dt;
    f.suspicion -= FARMER.suspicionDecay * dt;
  }

  // A heard noise is a flat suspicion bump + an investigate target.
  for (const n of noises) {
    if (!n.heard && dist(n.x, f.x) <= n.r) {
      n.heard = true;
      f.suspicion += FARMER.suspicionGainNoise;
      f.targetX = n.x;
      if (f.state === 'patrol') { f.state = 'suspicious'; f.stateT = 0; }
    }
  }
  if (f.suspicion < 0) f.suspicion = 0;
  if (f.suspicion > 100) f.suspicion = 100;

  switch (f.state) {
    case 'patrol': {
      const wp = stage.patrol[f.patrolI % stage.patrol.length];
      if (walkTo(f, wp, walk, dt)) f.patrolI++;
      if (f.suspicion >= FARMER.suspiciousAt) {
        f.state = 'suspicious'; f.stateT = 0;
        f.targetX = sees ? t.x : f.targetX;
      }
      break;
    }
    case 'suspicious': {
      // Walks to the thing that caught his eye, magnifying glass out.
      const arrived = walkTo(f, f.targetX, walk * 1.25, dt);
      if (sees && dist(t.x, f.x) < 190) { f.state = 'chase'; f.stateT = 0; break; }
      if (arrived || f.stateT > 4) { f.state = 'search'; f.stateT = 0; f.searchT = 0; }
      break;
    }
    case 'search': {
      // Stands at the last-seen spot, looking around, then gives up.
      f.vx = 0;
      f.searchT += dt;
      f.facing = Math.sin(f.searchT * 2.4) >= 0 ? 1 : -1;
      if (sees && dist(t.x, f.x) < 190) { f.state = 'chase'; f.stateT = 0; break; }
      if (f.searchT >= FARMER.searchTime) {
        f.state = 'patrol'; f.stateT = 0; f.suspicion = 10;
      }
      break;
    }
    case 'chase': {
      // Sprint at the turkey. Losing sight for a while drops back to search.
      if (sees) { f.lastSeenX = t.x; f.lostT = 0; }
      else { f.lostT += dt; }
      const target = sees ? t.x : f.lastSeenX;
      walkTo(f, target, chase, dt);
      if (f.lostT >= FARMER.lostSightTime) {
        f.state = 'search'; f.stateT = 0; f.searchT = 0; f.targetX = f.lastSeenX;
      }
      break;
    }
  }

  if (f.x < 30) f.x = 30;
  if (f.x > 1250) f.x = 1250;
  f.y = GROUND_Y;
}

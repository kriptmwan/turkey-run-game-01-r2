// config.js — all tuning constants for The Great Turkey Caper.
// One job: numbers only. No DOM, no game logic.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;
export const GROUND_Y = 640; // feet rest here
export const GRAVITY = 2400; // px/s^2
export const JUMP_V = 860; // px/s

export const TURKEY = {
  w: 46, h: 56,
  walkSpeed: 265,
  sneakSpeed: 130,
  dashSpeed: 640,
  dashFrames: 8, // ~0.13s burst
  dashCooldown: 1.2, // seconds
  accel: 2600,
  friction: 2200,
  maxHearts: 3,
  invulnTime: 1.2,
};

export const FARMER = {
  // suspicion 0..100 drives the FSM
  suspiciousAt: 35,
  chaseAt: 70,
  visionRange: [260, 285, 310], // per stage
  visionHalfAngle: 0.61, // ~35 degrees, radians
  visionHeight: 130, // vertical band the cone covers
  walkSpeed: [112, 136, 162], // patrol, per stage
  chaseSpeed: [300, 340, 385],
  searchTime: 2.0, // seconds looking at last-seen point
  lostSightTime: 2.5, // seconds of no sight before CHASE drops to SEARCH
  touchDist: 46,
  suspicionGainVisible: 60, // per second at point blank, scaled by distance
  suspicionGainNoise: 30, // flat bump on a heard noise
  suspicionDecay: 12, // per second when nothing is sensed
};

// Hazard spawn cadence per stage (seconds between falling knives)
export const KNIFE_EVERY = [2.4, 1.9, 1.45];
export const KNIFE_TELEGRAPH = 0.7; // seconds of glint + shadow before the drop
export const KNIFE_FALL_SPEED = 900;

export const SCORE = {
  perMeter: 10,
  corn: 50,
  key: 500,
  nearMiss: 25,
  stageClear: 1000,
};

export const STAGE_NAMES = ['THE FARMYARD', 'THE BARN', 'THE KITCHEN'];
export const STAGE_COUNT = 3;

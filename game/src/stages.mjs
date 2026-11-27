// stages.mjs — the three stages of the escape: farmyard, barn, kitchen.
// One job: lay out each stage (hide spots, corn, key, exit, hazards, patrol).
// No logic, no DOM. Pure data built from the seed.
import { GROUND_Y, STAGE_NAMES } from './config.mjs';

function hideSpot(x, w, kind) { return { x, w, kind }; }
function cornAt(x) { return { x, y: GROUND_Y - 18, taken: false }; }

// Autumn palettes, one per stage: sky top/bottom, ground, accent.
export const PALETTES = [
  { skyTop: '#f7b733', skyBottom: '#fc4a1a', ground: '#8a5a2b', groundTop: '#c98a3d',
    accent: '#e8632c', name: 'farmyard', sun: '#fff3b0' },
  { skyTop: '#5a3a1e', skyBottom: '#8a5a2b', ground: '#6b4423', groundTop: '#9c6b3f',
    accent: '#d9a441', name: 'barn', sun: '#ffd98a' },
  { skyTop: '#f2d8a7', skyBottom: '#e8a04c', ground: '#7a4a2b', groundTop: '#b07a45',
    accent: '#c0392b', name: 'kitchen', sun: '#fff0c0' },
];

export function buildStage(index, rng) {
  const name = STAGE_NAMES[index];
  if (index === 0) {
    return {
      index, name, palette: PALETTES[0],
      turkeyStart: { x: 80, y: GROUND_Y },
      farmerStart: { x: 620, y: GROUND_Y },
      patrol: [350, 900],
      hideSpots: [hideSpot(300, 120, 'hay'), hideSpot(700, 120, 'hay'), hideSpot(1050, 120, 'hay')],
      platforms: [],
      corns: [200, 450, 620, 850, 1000, 1150].map(cornAt),
      key: { x: 1150, y: GROUND_Y - 30, taken: false },
      exit: { x: 1230, y: GROUND_Y - 110, w: 64, h: 110, open: false },
      flames: [{ x: 520, w: 84, h: 70, kind: 'roastpit' }],
      pitchforks: [],
      knifeEvery: 2.4,
    };
  }
  if (index === 1) {
    return {
      index, name, palette: PALETTES[1],
      turkeyStart: { x: 80, y: GROUND_Y },
      farmerStart: { x: 500, y: GROUND_Y },
      patrol: [300, 700, 1000],
      hideSpots: [hideSpot(250, 100, 'crate'), hideSpot(600, 100, 'crate'), hideSpot(950, 100, 'crate')],
      platforms: [{ x: 1050, y: 540, w: 150 }],
      corns: [180, 380, 550, 720, 900, 1100].map(cornAt),
      key: { x: 1120, y: 540 - 28, taken: false },
      exit: { x: 1230, y: GROUND_Y - 110, w: 64, h: 110, open: false },
      flames: [],
      pitchforks: [{ x: 420, w: 44 }, { x: 800, w: 44 }],
      knifeEvery: 1.9,
    };
  }
  return {
    index, name, palette: PALETTES[2],
    turkeyStart: { x: 80, y: GROUND_Y },
    farmerStart: { x: 700, y: GROUND_Y },
    patrol: [250, 650, 1050],
    hideSpots: [hideSpot(300, 110, 'crate'), hideSpot(750, 110, 'table')],
    platforms: [{ x: 1090, y: 560, w: 140 }],
    corns: [200, 450, 650, 880, 1080].map(cornAt),
    key: { x: 1150, y: 560 - 28, taken: false },
    exit: { x: 1230, y: GROUND_Y - 110, w: 64, h: 110, open: false },
    flames: [{ x: 500, w: 130, h: 96, kind: 'oven' }],
    pitchforks: [],
    knifeEvery: 1.45,
  };
}

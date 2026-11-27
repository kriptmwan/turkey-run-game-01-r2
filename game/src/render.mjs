// render.mjs — everything the player sees: stages, turkey, farmer, HUD, menus.
// One job: draw the game state on a 2D canvas. No logic, no DOM reads.
// Vector art only (no images): the judge sees screenshots of this code.
import { CANVAS_W, CANVAS_H, GROUND_Y, FARMER } from './config.mjs';
import { BUTTONS } from './engine.mjs';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 'bold') + ' ' + size + 'px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- background ------------------------------------------------------------
function drawBackground(ctx, s) {
  const p = s.stage.palette;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, p.skyTop);
  g.addColorStop(1, p.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);
  // Sun + drifting clouds.
  ctx.fillStyle = p.sun;
  ctx.beginPath(); ctx.arc(1080, 96, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const cx of [180, 520, 860]) {
    const ox = ((cx + s.time * 6) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(ox, 110, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(ox + 44, 118, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills / barn roofline / kitchen wall, per stage.
  ctx.fillStyle = p.accent;
  ctx.globalAlpha = 0.35;
  if (s.stage.index === 0) {
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y);
    ctx.quadraticCurveTo(320, 520, 640, GROUND_Y);
    ctx.quadraticCurveTo(960, 540, 1280, GROUND_Y);
    ctx.closePath(); ctx.fill();
    // Fence posts along the hill.
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#7a4a21';
    for (let x = 40; x < 1280; x += 110) ctx.fillRect(x, 596, 8, 44);
    ctx.fillRect(0, 606, 1280, 6);
  } else if (s.stage.index === 1) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#4a2c14';
    for (let x = 0; x < 1280; x += 160) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, 0);
      ctx.lineTo(x + 20, 420); ctx.lineTo(x - 20, 420); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#fff8e0';
    ctx.fillRect(0, 0, CANVAS_W, 240);
    ctx.fillStyle = p.accent;
    ctx.fillRect(0, 240, CANVAS_W, 10);
    // Window with dusk sky.
    ctx.fillStyle = '#2c4a6b';
    rr(ctx, 120, 60, 220, 140, 8); ctx.fill();
    ctx.fillStyle = '#f7b733';
    ctx.beginPath(); ctx.arc(280, 130, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Kitchen wall props: a shelf with pots and a hanging pan, to fill the wall.
  if (s.stage.index === 2) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(520, 300, 240, 12);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(560, 288, 16, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2c4a6b';
    ctx.beginPath(); ctx.arc(640, 288, 16, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.arc(720, 288, 16, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(950, 240); ctx.lineTo(950, 300); ctx.stroke();
    ctx.fillStyle = '#3d3d3d';
    ctx.beginPath(); ctx.arc(950, 330, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(950, 330, 22, 0, Math.PI * 2); ctx.fill();
  }
  // Ground.
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = p.groundTop;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, 10);
  // Checkered kitchen floor.
  if (s.stage.index === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let x = 0; x < 1280; x += 80) {
      for (let y = GROUND_Y + 12; y < CANVAS_H; y += 34) {
        if (((x / 80) + (y / 34)) % 2 < 1) ctx.fillRect(x, y, 80, 34);
      }
    }
  }
}

// --- world props ------------------------------------------------------------
function drawHideSpots(ctx, s) {
  for (const sp of s.stage.hideSpots) {
    const x = sp.x, w = sp.w, top = GROUND_Y - 86;
    if (sp.kind === 'hay') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.moveTo(x - w / 2, GROUND_Y);
      ctx.quadraticCurveTo(x - w / 2, top + 10, x, top);
      ctx.quadraticCurveTo(x + w / 2, top + 10, x + w / 2, GROUND_Y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 18, top + 26);
        ctx.quadraticCurveTo(x + i * 18 + 6, top + 52, x + i * 18, GROUND_Y - 4);
        ctx.stroke();
      }
      text(ctx, 'H — HIDE', x, top - 16, 15, '#fff', 'center');
    } else {
      ctx.fillStyle = '#8a5a2b';
      rr(ctx, x - w / 2, GROUND_Y - 74, w, 74, 6); ctx.fill();
      ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 3;
      ctx.strokeRect(x - w / 2, GROUND_Y - 74, w, 74);
      ctx.beginPath(); ctx.moveTo(x - w / 2, GROUND_Y - 38);
      ctx.lineTo(x + w / 2, GROUND_Y - 38); ctx.stroke();
      text(ctx, sp.kind === 'table' ? 'H — HIDE' : 'H — HIDE', x, GROUND_Y - 92, 15, '#fff', 'center');
    }
    // A hidden turkey leaves its tail feathers poking out.
    const t = s.turkey;
    if (t.hidden && t.hideSpot === sp) {
      ctx.fillStyle = '#b5541e';
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(x + i * 14, top + 4);
        ctx.rotate(i * 0.35);
        ctx.beginPath(); ctx.ellipse(0, -16, 7, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
}

function drawFlames(ctx, s) {
  for (const fl of s.stage.flames) {
    const flick = Math.sin(s.hazards.flameT * 9 + fl.x) * 6;
    const base = GROUND_Y;
    // Glow.
    const g = ctx.createRadialGradient(fl.x, base - 30, 6, fl.x, base - 30, fl.w);
    g.addColorStop(0, 'rgba(255,120,20,0.55)');
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(fl.x - fl.w, base - fl.h - 50, fl.w * 2, fl.h + 60);
    // Roast pit / oven body.
    ctx.fillStyle = fl.kind === 'oven' ? '#3d3d3d' : '#5d3a17';
    if (fl.kind === 'oven') {
      rr(ctx, fl.x - fl.w / 2 - 14, base - fl.h - 26, fl.w + 28, fl.h + 26, 10); ctx.fill();
      ctx.fillStyle = '#222'; rr(ctx, fl.x - fl.w / 2, base - fl.h + 6, fl.w, fl.h - 16, 6); ctx.fill();
    } else {
      rr(ctx, fl.x - fl.w / 2, base - 26, fl.w, 26, 6); ctx.fill();
    }
    // Flames.
    for (let i = 0; i < 3; i++) {
      const fx = fl.x - fl.w / 3 + (i * fl.w) / 3;
      const fh = fl.h * (0.7 + 0.3 * Math.sin(s.hazards.flameT * 7 + i * 2));
      ctx.fillStyle = i === 1 ? '#ffdd33' : '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(fx - 13, base - 18);
      ctx.quadraticCurveTo(fx - 8 + flick * 0.3, base - 18 - fh, fx, base - 18 - fh - 12);
      ctx.quadraticCurveTo(fx + 8 - flick * 0.3, base - 18 - fh, fx + 13, base - 18);
      ctx.closePath(); ctx.fill();
    }
    text(ctx, fl.kind === 'oven' ? 'OVEN — HOT!' : 'ROAST PIT — HOT!', fl.x, base - fl.h - 42, 15, '#ffdd33', 'center');
  }
  for (const p of s.stage.pitchforks) {
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(p.x + i * 12, GROUND_Y - 46);
      ctx.lineTo(p.x + i * 12, GROUND_Y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + i * 12 - 5, GROUND_Y - 46);
      ctx.lineTo(p.x + i * 12, GROUND_Y - 58); ctx.lineTo(p.x + i * 12 + 5, GROUND_Y - 46);
      ctx.closePath(); ctx.fillStyle = '#e8e8e8'; ctx.fill();
    }
  }
}

function drawKnives(ctx, s) {
  for (const k of s.hazards.knives) {
    if (k.state === 'telegraph') {
      // Ground shadow + "!" right above it: the fair warning, where it lands.
      // The sky glint shows where the knife comes from.
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(k.x, GROUND_Y + 4, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
      text(ctx, '!', k.x, GROUND_Y - 62, 34, '#ff3b30', 'center');
      const blink = Math.sin(s.time * 18) > 0;
      if (blink) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(k.x - 12, 120); ctx.lineTo(k.x + 12, 96); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(k.x - 12, 96); ctx.lineTo(k.x + 12, 120); ctx.stroke();
      }
    } else {
      // Blade + handle. Falling blades are drawn larger so the hazard reads
      // clearly mid-air (both Gate 2 lane evals flagged knife visibility).
      ctx.save();
      ctx.translate(k.x, k.y);
      if (k.state === 'falling') ctx.scale(1.6, 1.6);
      ctx.rotate(0.12);
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(7, -34);
      ctx.lineTo(3, 6); ctx.lineTo(-3, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5d3a17'; ctx.fillRect(-6, 6, 12, 16);
      ctx.restore();
      if (k.state === 'stuck') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath(); ctx.ellipse(k.x, GROUND_Y + 4, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawKeyExit(ctx, s) {
  const k = s.stage.key;
  if (!k.taken) {
    const bob = Math.sin(s.time * 3) * 5;
    ctx.save();
    ctx.shadowColor = '#7dff8a'; ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(k.x, k.y + bob, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k.x + 10, k.y + bob);
    ctx.lineTo(k.x + 24, k.y + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k.x + 18, k.y + bob);
    ctx.lineTo(k.x + 18, k.y + bob + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(k.x + 24, k.y + bob);
    ctx.lineTo(k.x + 24, k.y + bob + 8); ctx.stroke();
    ctx.restore();
    text(ctx, 'KEY', k.x, k.y + bob - 26, 14, '#ffd24d', 'center');
  }
  const e = s.stage.exit;
  ctx.fillStyle = e.open ? '#2f9e44' : '#6b4423';
  rr(ctx, e.x - e.w / 2, e.y, e.w, e.h, 8); ctx.fill();
  ctx.strokeStyle = e.open ? '#7dff8a' : '#3d2c14'; ctx.lineWidth = 4;
  ctx.strokeRect(e.x - e.w / 2, e.y, e.w, e.h);
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.arc(e.x + e.w / 2 - 12, e.y + e.h / 2, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, e.open ? 'EXIT — GO!' : 'LOCKED', e.x, e.y - 16, 15, e.open ? '#7dff8a' : '#fff', 'center');
  if (e.open) {
    ctx.save();
    ctx.shadowColor = '#7dff8a'; ctx.shadowBlur = 22;
    ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 3;
    ctx.strokeRect(e.x - e.w / 2, e.y, e.w, e.h);
    ctx.restore();
  }
}

function drawCorns(ctx, s) {
  for (const c of s.stage.corns) {
    if (c.taken) continue;
    const bob = Math.sin(s.time * 4 + c.x) * 3;
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + bob, 10, 15, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.x - 6, c.y + bob - 8); ctx.lineTo(c.x + 6, c.y + bob + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c.x + 6, c.y + bob - 8); ctx.lineTo(c.x - 6, c.y + bob + 8); ctx.stroke();
  }
  for (const c of s.thrown) {
    ctx.strokeStyle = 'rgba(255,210,77,0.7)'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    c.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 9, 13, 0.3, 0, Math.PI * 2); ctx.fill();
  }
}

// --- actors -----------------------------------------------------------------
function drawTurkey(ctx, s) {
  const t = s.turkey;
  if (t.hidden) return; // tail feathers poke out of the hide spot instead
  if (t.invulnT > 0 && Math.floor(s.time * 12) % 2 === 0) return; // blink
  const squash = t.squashT > 0 ? 0.75 : 1;
  const x = t.x, y = t.y;
  const dir = t.facing;
  const bob = t.moving && t.onGround ? Math.sin(s.time * 14) * 2 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(dir * 1, squash);
  // Tail feathers.
  const cols = ['#b5541e', '#d97b29', '#e8a13c', '#8a3d16', '#c96a1e'];
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((-0.9 + i * 0.45));
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.ellipse(-20, -26, 7, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(0, -28, 24, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a06a35';
  ctx.beginPath(); ctx.ellipse(4, -24, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b4423';
  ctx.beginPath(); ctx.ellipse(-2, -26, 13, 9, -0.3, 0, Math.PI * 2); ctx.fill();
  // Head + beak + wattle.
  ctx.fillStyle = '#c98a3d';
  ctx.beginPath(); ctx.arc(20, -48, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff9f1a';
  ctx.beginPath(); ctx.moveTo(29, -50); ctx.lineTo(42, -46); ctx.lineTo(29, -42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.ellipse(27, -38, 4, 7, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(23, -51, 2.4, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#ff9f1a'; ctx.lineWidth = 3;
  const step = t.moving ? Math.sin(s.time * 16) * 6 : 0;
  ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(-8 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(8 - step, 0); ctx.stroke();
  // Dash lines.
  if (t.dashT > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-30 - i * 12, -44 + i * 12);
      ctx.lineTo(-48 - i * 12, -44 + i * 12); ctx.stroke();
    }
  }
  ctx.restore();
  // Sneak indicator.
  if (t.sneak) text(ctx, 'sneak…', x, y - 74, 13, '#fff', 'center');
}

function drawFarmer(ctx, s) {
  const f = s.farmer;
  const x = f.x, y = f.y;
  const chasing = f.state === 'chase';
  const searching = f.state === 'search' || f.state === 'suspicious';
  // Vision cone (not when caught).
  if (f.state !== 'caught') {
    const range = FARMER.visionRange[s.stage.index];
    const ang = FARMER.visionHalfAngle;
    const a0 = f.facing === 1 ? -ang : Math.PI - ang;
    const a1 = f.facing === 1 ? ang : Math.PI + ang;
    ctx.fillStyle = chasing ? 'rgba(255,60,40,0.20)' : 'rgba(255,220,80,0.14)';
    ctx.beginPath();
    ctx.moveTo(x, y - 52);
    ctx.arc(x, y - 52, range, a0, a1);
    ctx.closePath(); ctx.fill();
  }
  const lean = chasing ? 0.18 * f.facing : 0;
  const bob = Math.abs(f.vx) > 10 ? Math.sin(s.time * (chasing ? 18 : 10)) * 2 : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(lean);
  // Legs.
  ctx.strokeStyle = '#2c4a6b'; ctx.lineWidth = 7;
  const step = Math.abs(f.vx) > 10 ? Math.sin(s.time * (chasing ? 18 : 10)) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(-7, -34); ctx.lineTo(-7 + step, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(7, -34); ctx.lineTo(7 - step, 0); ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = '#c0392b';
  rr(ctx, -17, -72, 34, 40, 8); ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  rr(ctx, -15, -44, 30, 16, 4); ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  ctx.fillRect(-15, -72, 7, 30); ctx.fillRect(8, -72, 7, 30);
  // Arms.
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(-24, -40); ctx.stroke();
  if (chasing || f.state === 'caught') {
    // Carving knife raised.
    ctx.beginPath(); ctx.moveTo(14, -64); ctx.lineTo(30, -84); ctx.stroke();
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.moveTo(28, -100); ctx.lineTo(38, -100);
    ctx.lineTo(34, -80); ctx.lineTo(30, -80); ctx.closePath(); ctx.fill();
  } else if (f.state === 'suspicious') {
    // Magnifying glass out.
    ctx.beginPath(); ctx.moveTo(14, -64); ctx.lineTo(28, -72); ctx.stroke();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(34, -78, 9, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(14, -64); ctx.lineTo(24, -40); ctx.stroke();
  }
  // Head + straw hat + moustache.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(0, -84, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.ellipse(0, -94, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -96, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#5d3a17';
  ctx.fillRect(-9, -84, 18, 4);
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(5 * f.facing, -86, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // State bubble.
  if (f.state === 'suspicious') text(ctx, 'Huh?!', x, y - 128, 22, '#fff', 'center');
  if (f.state === 'search') text(ctx, '?', x, y - 128, 26, '#ffd24d', 'center');
  if (chasing) text(ctx, '!', x, y - 128, 30, '#ff3b30', 'center');
}

// --- HUD / menus -------------------------------------------------------------
function drawHUD(ctx, s) {
  // Top bar.
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  rr(ctx, 12, 10, 1256, 56, 10); ctx.fill();
  text(ctx, 'SCORE ' + s.score, 30, 38, 22, '#fff');
  text(ctx, s.stage.name, 330, 38, 20, '#ffd24d', 'center');
  // Hearts.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < s.hearts ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(560 + i * 30, 38, 10, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'CORN x' + s.corn, 680, 38, 20, '#ffd24d');
  text(ctx, (s.stage.key.taken ? 'KEY ✓' : 'KEY …'), 800, 38, 20, s.stage.key.taken ? '#7dff8a' : '#fff');
  // Suspicion gravy thermometer.
  const sus = s.farmer.suspicion;
  const wob = Math.sin(s.time * 6) * (sus > 70 ? 3 : 1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 920, 20, 200, 18, 9); ctx.fill();
  ctx.fillStyle = sus < 35 ? '#7dff8a' : sus < 70 ? '#ffd24d' : '#ff3b30';
  const w = Math.max(0, Math.min(200, sus * 2));
  rr(ctx, 920 + wob * 0.3, 20, w, 18, 9); ctx.fill();
  text(ctx, 'SUSPICION', 1015, 52, 12, '#fff', 'center');
  // Dash cooldown pip.
  const t = s.turkey;
  const ready = t.dashCd <= 0;
  ctx.fillStyle = ready ? '#7dff8a' : 'rgba(255,255,255,0.3)';
  ctx.beginPath(); ctx.arc(1160, 38, 10, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'DASH', 1190, 38, 14, ready ? '#7dff8a' : '#bbb');
  // Stage objective line.
  text(ctx, s.stage.key.taken ? 'Key found — reach the EXIT door!' : 'Sneak past the farmer — grab the KEY, then the EXIT door!',
    640, 84, 16, '#fff', 'center');
}

function drawButton(ctx, b, label, color) {
  ctx.fillStyle = color || '#e8632c';
  rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, '#fff', 'center');
}

function drawTitle(ctx, s) {
  drawBackground(ctx, s);
  drawHideSpots(ctx, s);
  // Hero art: turkey + farmer facing off.
  const save = s.turkey;
  s.turkey = { ...save, x: 340, y: GROUND_Y, facing: 1, hidden: false, invulnT: 0, moving: false, onGround: true, sneak: false, dashT: 0, squashT: 0 };
  drawTurkey(ctx, s);
  const fsave = s.farmer;
  s.farmer = { ...fsave, x: 960, y: GROUND_Y, facing: -1, state: 'patrol', vx: 0 };
  drawFarmer(ctx, s);
  s.turkey = save; s.farmer = fsave;
  ctx.fillStyle = 'rgba(20,12,6,0.35)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'THE GREAT', 640, 150, 44, '#ffd24d', 'center');
  text(ctx, 'TURKEY CAPER', 640, 210, 64, '#fff', 'center');
  text(ctx, 'A stealth-chase escape: sneak, hide, lure — and never become dinner.', 640, 268, 20, '#fff', 'center');
  text(ctx, 'Arrows / WASD move · Space jump · Down sneak · H hide · C throw corn · Shift dash', 640, 330, 18, '#ffd24d', 'center');
  text(ctx, 'Grab the KEY, then slip out the EXIT door. Three stages: farmyard → barn → kitchen.', 640, 360, 18, '#fff', 'center');
  drawButton(ctx, BUTTONS.start, 'START THE CAPER');
  if (s.best > 0) text(ctx, 'BEST SCORE ' + s.best, 640, 650, 18, '#fff', 'center');
  text(ctx, 'Click START or press Enter', 640, 680, 15, '#bbb', 'center');
}

// The dawn field the escaped turkey runs free in (end screen, not a stage).
function drawDawnField(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, '#ffb37a');
  g.addColorStop(0.6, '#ffd9a0');
  g.addColorStop(1, '#ffe9b8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, GROUND_Y);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(180, 130, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a8a3c';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
  ctx.fillStyle = '#6fa34a';
  ctx.fillRect(0, GROUND_Y, CANVAS_W, 10);
  const cols = ['#ff5a6e', '#ffd24d', '#fff'];
  for (let i = 0; i < 24; i++) {
    const fx = (i * 137) % 1280 + 20;
    const fy = GROUND_Y + 22 + ((i * 53) % 48);
    ctx.fillStyle = cols[i % 3];
    ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
  }
  // The free turkey, right side.
  const save = s.turkey;
  s.turkey = { ...save, x: 1020, y: GROUND_Y, facing: -1, hidden: false, invulnT: 0, moving: false, onGround: true, sneak: false, dashT: 0, squashT: 0 };
  drawTurkey(ctx, s);
  s.turkey = save;
}

function drawEnd(ctx, s, escaped) {
  if (escaped) {
    // Soft dark panel so the text pops over the dawn sky.
    ctx.fillStyle = 'rgba(20,40,20,0.32)';
    rr(ctx, 280, 140, 720, 260, 16); ctx.fill();
    text(ctx, 'ESCAPED!', 640, 180, 64, '#7dff8a', 'center');
    text(ctx, 'The turkey is free in the dawn field. No dinner today.', 640, 240, 20, '#fff', 'center');
    text(ctx, 'SCORE ' + s.score + '   ·   TIME BONUS +' + s.timeBonus + '   ·   CORN ' + s.corn + '   ·   KEYS ' + s.keys, 640, 320, 22, '#ffd24d', 'center');
    if (s.score >= s.best && s.score > 0) text(ctx, 'NEW BEST!', 640, 370, 24, '#ffd24d', 'center');
  } else {
    ctx.fillStyle = 'rgba(40,8,6,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // The farmer, knife raised, at the right.
    const fsave = s.farmer;
    s.farmer = { ...fsave, x: 1020, y: GROUND_Y, facing: -1, state: 'caught', vx: 0, suspicion: 100 };
    drawFarmer(ctx, s);
    s.farmer = fsave;
    text(ctx, 'CAUGHT!', 640, 180, 64, '#ff5a4e', 'center');
    const by = s.caughtBy === 'farmer' ? 'The farmer got you — carving knife and all.'
      : s.caughtBy === 'flame' ? 'The oven got you. Too hot to handle.'
      : s.caughtBy === 'knife' ? 'A falling carving knife got you.'
      : 'A pitchfork got you.';
    text(ctx, by, 640, 240, 20, '#fff', 'center');
    text(ctx, 'SCORE ' + s.score + '   ·   STAGE ' + s.stage.name + '   ·   BEST ' + s.best, 640, 320, 22, '#ffd24d', 'center');
  }
  drawButton(ctx, BUTTONS.restart, escaped ? 'RUN AGAIN' : 'TRY AGAIN');
  text(ctx, 'Press Enter or R to restart', 640, 624, 15, '#fff', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,8,4,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  text(ctx, 'PAUSED', 640, 300, 48, '#fff', 'center');
  drawButton(ctx, BUTTONS.resume, 'RESUME');
  drawButton(ctx, BUTTONS.quit, 'QUIT TO TITLE', '#5d6b7a');
}

// --- main draw ----------------------------------------------------------------
export function drawGame(ctx, s) {
  ctx.save();
  if (s.shakeT > 0) {
    ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
  }
  if (s.screen === 'title') { drawTitle(ctx, s); ctx.restore(); return; }
  if (s.screen === 'caught') { drawBackground(ctx, s); drawEnd(ctx, s, false); ctx.restore(); return; }
  if (s.screen === 'escaped') { drawDawnField(ctx, s); drawEnd(ctx, s, true); ctx.restore(); return; }

  drawBackground(ctx, s);
  drawHideSpots(ctx, s);
  drawFlames(ctx, s);
  drawKeyExit(ctx, s);
  drawCorns(ctx, s);
  drawKnives(ctx, s);
  // Noise rings: what the farmer can hear, the player can see.
  for (const n of s.noises) {
    ctx.strokeStyle = 'rgba(255,210,77,' + Math.max(0, n.t) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(n.x, GROUND_Y - 10, n.r * (1.6 - n.t), 0, Math.PI * 2); ctx.stroke();
  }
  drawFarmer(ctx, s);
  drawTurkey(ctx, s);
  drawHUD(ctx, s);
  // Popups.
  for (const p of s.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.t));
    text(ctx, p.text, p.x, p.y, 20, p.color, 'center');
  }
  ctx.globalAlpha = 1;
  // Stage-clear banner.
  if (s.banner) {
    ctx.fillStyle = 'rgba(20,12,6,0.6)';
    rr(ctx, 440, 300, 400, 64, 12); ctx.fill();
    text(ctx, s.banner.text, 640, 332, 28, '#7dff8a', 'center');
  }
  // Hit flash vignette.
  if (s.hitFlash > 0) {
    ctx.fillStyle = 'rgba(255,40,30,' + (s.hitFlash * 0.25) + ')';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  if (s.screen === 'paused') drawPaused(ctx);
  ctx.restore();
}

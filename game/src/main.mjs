// main.mjs — boot, game loop, sound hooks, staged screenshots.
// One job: wire input + engine + render together in the browser.
// ?shot=cover|title|kitchen|escaped&seed=N renders one staged frame and stops
// (Playwright screenshots use this). Otherwise the game runs at 60 fps.
import { CANVAS_W, CANVAS_H } from './config.mjs';
import { createGame, stepGame, clickAction } from './engine.mjs';
import { drawGame } from './render.mjs';
import { createInput, attachInput } from './input.mjs';
import { ensureAudio, toggleMute, sfx } from './audio.mjs';
import { stageShot } from './shots.mjs';

const params = new URLSearchParams(window.location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const game = createGame(Number.isFinite(seed) ? seed : 7);
const input = createInput();
attachInput(canvas, input, {
  onMute: () => { ensureAudio(); toggleMute(); },
  onGesture: () => { ensureAudio(); },
});

if (shot) {
  stageShot(game, shot);
  drawGame(ctx, game);
} else {
  let last = performance.now();
  let acc = 0;
  let prevScreen = game.screen;
  let prevFarmer = game.farmer.state;
  let prevHearts = game.hearts;
  let prevKeys = game.keys;
  let prevStage = game.stageIndex;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      acc -= 1 / 60;
      // A click that hits no button, during play, is a jump.
      if (input.clicked && game.screen === 'play'
          && clickAction(game, input.clickX, input.clickY) === null) {
        input.jump = true;
      }
      const wasJump = input.jump;
      const wasDash = input.dash;
      stepGame(game, input, 1 / 60);
      // Sound hooks on transitions.
      if (game.screen !== prevScreen) {
        if (game.screen === 'caught') sfx.caught();
        if (game.screen === 'escaped') sfx.escaped();
        prevScreen = game.screen;
      }
      if (game.farmer.state !== prevFarmer) {
        if (game.farmer.state === 'suspicious') sfx.suspicious();
        if (game.farmer.state === 'chase') sfx.chase();
        prevFarmer = game.farmer.state;
      }
      if (game.hearts < prevHearts) { sfx.hit(); prevHearts = game.hearts; }
      if (game.keys > prevKeys) { sfx.key(); prevKeys = game.keys; }
      if (game.stageIndex > prevStage) { sfx.stageClear(); prevStage = game.stageIndex; }
      if (wasJump && game.turkey.vy < 0) sfx.jump();
      if (wasDash && game.turkey.dashT > 0) sfx.dash();
      // Clear one-frame edge flags.
      input.jump = false; input.dash = false; input.hide = false;
      input.corn = false; input.pause = false; input.restart = false;
      input.enter = false; input.clicked = false;
    }
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

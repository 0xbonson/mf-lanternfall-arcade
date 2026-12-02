// Entry point, fixed 1/60 s simulation loop, screen transitions, and ?shot= screenshot mode.

import { BEST_KEY, PLAYER_CFG, STEP } from './config.js';
import { createAudio } from './audio.js';
import { resolveCollisions } from './collision.js';
import { createWorld, updatePlayerAndEnvironment } from './entities.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createRng } from './rng.js';
import { stageShot } from './shots.js';
import { createWaveDirector } from './waves.js';

const MAX_FRAME_SECONDS = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const rng = createRng(seed);
const world = createWorld(rng);
const renderer = createRenderer(canvas);

function readBestScore() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage denial in private contexts.
  }
}

function runScreenshotMode(name) {
  const staged = stageShot(name, world, rng);
  let painted = 0;
  function paintTwice() {
    renderer.draw(world.state, staged.screen, staged.best);
    painted += 1;
    if (painted < 2) {
      requestAnimationFrame(paintTwice);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paintTwice);
}

function runInteractiveGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  const director = createWaveDirector(rng);

  let screen = SCREEN_TITLE;
  let best = readBestScore();
  let accumulator = 0;
  let lastTime = performance.now();

  function announce(msg) {
    statusEl.textContent = msg;
  }

  function startRun() {
    audio.unlock();
    world.reset();
    director.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Wave 1 begun. ${PLAYER_CFG.startLives} lives.`);
  }

  function endRun() {
    screen = SCREEN_OVER;
    audio.playGameOver();
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBestScore(best);
    }
    announce(`Game over. Final score ${Math.floor(world.state.score)}. Best ${best}.`);
  }

  function stepFixed(inputState) {
    if (screen === SCREEN_TITLE) {
      updatePlayerAndEnvironment(world.state, inputState, STEP, rng, null, true);
      return;
    }

    if (world.state.hitStop > 0) {
      world.state.hitStop = Math.max(0, world.state.hitStop - STEP);
      world.state.shake = Math.max(0, world.state.shake - STEP * 20);
      return;
    }

    updatePlayerAndEnvironment(world.state, inputState, STEP, rng, audio, false);
    director.updateWaves(world.state, STEP, audio);
    director.updateEnemies(world.state, STEP, audio);
    const outcome = resolveCollisions(world.state, STEP, rng, audio);
    if (outcome.gameOver) {
      endRun();
    } else if (outcome.playerHit) {
      announce(`Hit! ${world.state.player.lives} lives remaining.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - lastTime) / 1000, MAX_FRAME_SECONDS);
    lastTime = now;
    accumulator += elapsed;

    const inputState = input.readState();
    if (inputState.firing || inputState.dashPressed || inputState.confirmPressed) {
      audio.unlock();
    }
    if (inputState.mutePressed) {
      const nowMuted = audio.toggleMute();
      announce(nowMuted ? 'Audio muted.' : 'Audio enabled.');
    }

    if (inputState.confirmPressed && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startRun();
    } else if (inputState.pausePressed && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Game paused.');
    } else if ((inputState.pausePressed || inputState.confirmPressed) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Game resumed.');
    }

    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        stepFixed(inputState);
        accumulator -= STEP;
        inputState.dashPressed = false;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Game paused.');
    }
  });

  announce('LANTERNFALL ready. Press Enter to relight Ember Row.');
  requestAnimationFrame(frame);
}

if (shotName) runScreenshotMode(shotName);
else runInteractiveGame();

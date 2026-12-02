// Deterministic ?shot=title|cover|boss|gameover scene staging using the real simulation and autopilot.

import { ARENA, STEP } from './config.js';
import { resolveCollisions } from './collision.js';
import { updatePlayerAndEnvironment } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';
import { createWaveDirector } from './waves.js';

function autopilotInput(state, mode, options = {}) {
  const player = state.player;
  const reckless = mode === 'reckless';
  const forceDash = mode === 'forceDash';
  const avoidExtraLives = options.avoidExtraLives ?? false;
  const leaveEmbers = options.leaveEmbers ?? false;

  // Pick nearest threat / priority target to shoot at
  let aimTarget = null;
  let bestEnemyDist = Infinity;
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < bestEnemyDist) {
      bestEnemyDist = d;
      aimTarget = e;
    }
  }
  const aimX = aimTarget ? aimTarget.x + aimTarget.vx * 0.12 : ARENA.width * 0.5;
  const aimY = aimTarget ? aimTarget.y + aimTarget.vy * 0.12 : ARENA.height * 0.35;

  // Steering: repel from enemies & enemy bullets, attract toward safe pickups/embers and center
  let steerX = (ARENA.width * 0.5 - player.x) * 0.0028;
  let steerY = ((ARENA.top + ARENA.bottom) * 0.5 - player.y) * 0.0028;

  if (!reckless) {
    const dangerR = 185;
    for (let i = 0; i < state.enemies.length; i += 1) {
      const e = state.enemies[i];
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const threshold = dangerR + e.radius;
      if (d < threshold) {
        const push = Math.pow((threshold - d) / threshold, 1.5) * 4.5;
        steerX += (dx / d) * push;
        steerY += (dy / d) * push;
      }
    }

    for (let i = 0; i < state.projectiles.length; i += 1) {
      const p = state.projectiles[i];
      if (p.owner !== 'enemy') continue;
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 145) {
        const push = ((145 - d) / 145) * 5.0;
        steerX += (dx / d) * push;
        steerY += (dy / d) * push;
      }
    }

    // Orbit gently so wisps and boss bolts miss
    if (aimTarget && bestEnemyDist > 170 && bestEnemyDist < 420) {
      const tx = -(aimTarget.y - player.y) / (bestEnemyDist || 1);
      const ty = (aimTarget.x - player.x) / (bestEnemyDist || 1);
      steerX += tx * 0.95;
      steerY += ty * 0.95;
    }

    // Chase pickups first, then embers if safe
    let goal = null;
    let goalDist = Infinity;
    for (let i = 0; i < state.pickups.length; i += 1) {
      const pk = state.pickups[i];
      if (avoidExtraLives && pk.kind === 'oil' && player.lives >= 3) continue;
      const d = Math.hypot(pk.x - player.x, pk.y - player.y);
      if (d < goalDist) {
        goalDist = d;
        goal = pk;
      }
    }
    if (!goal && !leaveEmbers && bestEnemyDist > 130) {
      for (let i = 0; i < state.embers.length; i += 1) {
        const em = state.embers[i];
        const d = Math.hypot(em.x - player.x, em.y - player.y);
        if (d < 220 && d < goalDist) {
          goalDist = d;
          goal = em;
        }
      }
    }
    if (goal) {
      const gx = goal.x - player.x;
      const gy = goal.y - player.y;
      const gd = Math.hypot(gx, gy) || 1;
      steerX += (gx / gd) * 1.35;
      steerY += (gy / gd) * 1.35;
    }
  } else if (aimTarget) {
    // Reckless mode walks straight into threats so game over occurs naturally
    steerX = aimTarget.x - player.x;
    steerY = aimTarget.y - player.y;
  }

  // Keep inside curb margin
  if (player.x < ARENA.left + 90) steerX += 2.2;
  if (player.x > ARENA.right - 90) steerX -= 2.2;
  if (player.y < ARENA.top + 85) steerY += 2.2;
  if (player.y > ARENA.bottom - 85) steerY -= 2.2;

  const mag = Math.hypot(steerX, steerY) || 1;
  const moveX = steerX / mag;
  const moveY = steerY / mag;

  const needDash =
    forceDash ||
    (!reckless && bestEnemyDist < 85 && player.dashCooldown <= 0);

  return {
    moveX,
    moveY,
    aimX,
    aimY,
    firing: !reckless && state.enemies.length > 0,
    dashPressed: needDash,
    confirmPressed: false,
    pausePressed: false,
    mutePressed: false,
  };
}

function stepSim(world, director, inputState, rng) {
  const state = world.state;
  updatePlayerAndEnvironment(state, inputState, STEP, rng, null, false);
  director.updateWaves(state, STEP, null);
  director.updateEnemies(state, STEP, null);
  return resolveCollisions(state, STEP, rng, null);
}

export function stageShot(name, world, rng) {
  const director = createWaveDirector(rng);
  world.reset();
  director.reset();

  if (name === 'title') {
    for (let i = 0; i < 150; i += 1) {
      updatePlayerAndEnvironment(world.state, autopilotInput(world.state, 'safe'), STEP, rng, null, true);
    }
    return { screen: SCREEN_TITLE, best: 18450 };
  }

  if (name === 'cover') {
    let fightingFrames = 0;
    const maxFrames = 60 * 140;
    for (let f = 0; f < maxFrames; f += 1) {
      const inWave4 = world.state.wave === 4 && world.state.wavePhase === 'fighting';
      const inputState = autopilotInput(world.state, 'safe', {
        avoidExtraLives: true,
        leaveEmbers: inWave4,
      });
      const res = stepSim(world, director, inputState, rng);
      if (res.gameOver) break;
      if (inWave4) {
        fightingFrames += 1;
        const playerProjs = world.state.projectiles.filter((p) => p.owner === 'player');
        if (
          fightingFrames >= 120 &&
          world.state.enemies.length >= 4 &&
          playerProjs.length >= 3 &&
          world.state.embers.length >= 3
        ) {
          break;
        }
        if (
          fightingFrames >= 200 &&
          world.state.enemies.length >= 3 &&
          playerProjs.length >= 2 &&
          world.state.embers.length >= 1
        ) {
          break;
        }
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }

  if (name === 'boss') {
    let bossFightFrames = 0;
    const maxFrames = 60 * 240;
    for (let f = 0; f < maxFrames; f += 1) {
      const inBoss = world.state.wave >= 8 && world.state.wavePhase === 'fighting';
      const boss = world.state.enemies.find((e) => e.type === 'boss');
      const triggerDash = inBoss && boss && boss.phase === 2 && world.state.player.dashCooldown <= 0 && bossFightFrames > 310;
      const mode = triggerDash ? 'forceDash' : 'safe';
      const res = stepSim(world, director, autopilotInput(world.state, mode, { leaveEmbers: inBoss && bossFightFrames > 260 }), rng);
      if (res.gameOver) break;
      if (inBoss) {
        bossFightFrames += 1;
        const enemyProjs = world.state.projectiles.filter((p) => p.owner === 'enemy');
        const playerProjs = world.state.projectiles.filter((p) => p.owner === 'player');
        if (
          boss &&
          boss.phase === 2 &&
          world.state.player.trail.length >= 8 &&
          enemyProjs.length >= 6 &&
          playerProjs.length >= 1 &&
          world.state.enemies.length >= 4
        ) {
          break;
        }
      }
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }

  if (name === 'gameover') {
    const maxFrames = 60 * 220;
    for (let f = 0; f < maxFrames; f += 1) {
      const reckless = world.state.wave >= 6;
      const res = stepSim(world, director, autopilotInput(world.state, reckless ? 'reckless' : 'safe'), rng);
      if (res.gameOver) break;
    }
    return { screen: SCREEN_OVER, best: Math.max(world.state.score, Math.round(world.state.score * 1.35)) };
  }

  return { screen: SCREEN_TITLE, best: 0 };
}

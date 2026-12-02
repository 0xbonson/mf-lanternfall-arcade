// Collision resolution, ember magnet/collection, power-ups, and dash-trail burn damage.

import { ARENA, PALETTE, PICKUP_CFG, PLAYER_CFG, SCORING_CFG } from './config.js';
import {
  clampToArena,
  createEmber,
  createFloatingText,
  createParticle,
  createPickup,
} from './entities.js';

function distPointToSegmentSq(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) return (px - ax) * (px - ax) + (py - ay) * (py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function handleEnemyDeath(state, enemy, rng, audio) {
  enemy.active = false;
  state.kills += 1;
  state.combo = Math.min(SCORING_CFG.maxCombo, state.combo + 1);
  state.comboTimer = SCORING_CFG.comboWindow;

  const gained = enemy.score * state.combo;
  state.score += gained;
  state.hitStop = Math.max(state.hitStop, enemy.type === 'boss' ? 0.08 : enemy.type === 'brute' ? 0.035 : 0.016);
  state.shake = Math.max(state.shake, enemy.type === 'boss' ? 14 : enemy.type === 'brute' ? 6 : 3);
  audio?.playKill(enemy.type === 'boss');

  state.texts.push(
    createFloatingText(
      enemy.x,
      enemy.y - enemy.radius * 0.5,
      `+${gained}`,
      state.combo >= 4 ? PALETTE.brassBright : PALETTE.hudText,
      enemy.type === 'boss' ? 24 : 15,
    ),
  );

  const burstCount = enemy.type === 'boss' ? 42 : enemy.type === 'brute' ? 20 : 12;
  for (let k = 0; k < burstCount; k += 1) {
    const ang = rng.range(0, Math.PI * 2);
    const spd = rng.range(70, enemy.type === 'boss' ? 320 : 210);
    state.particles.push(
      createParticle(
        enemy.x,
        enemy.y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        k % 3 === 0 ? PALETTE.lanternWarm : enemy.type === 'wisp' ? PALETTE.wispCore : PALETTE.gloomCore,
        rng.range(2.2, 5.2),
        rng.range(0.3, 0.7),
        'spark',
      ),
    );
  }

  for (let m = 0; m < enemy.embers; m += 1) {
    const ang = rng.range(0, Math.PI * 2);
    const spd = rng.range(45, 130);
    state.embers.push(createEmber(enemy.x, enemy.y, Math.cos(ang) * spd, Math.sin(ang) * spd));
  }

  if (enemy.type === 'brute' && rng.chance(0.38)) {
    const kind = state.player.lives < 3 && rng.chance(0.5) ? 'oil' : rng.chance(0.65) ? 'prism' : 'flare';
    state.pickups.push(createPickup(kind, enemy.x, enemy.y));
  }
}

function hurtPlayer(state, audio) {
  const player = state.player;
  if (player.invulnTimer > 0 || player.dashTimer > 0) return false;
  player.lives = Math.max(0, player.lives - 1);
  player.invulnTimer = PLAYER_CFG.invulnSeconds;
  player.hitFlash = 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.shake = Math.max(state.shake, 11);
  state.damageFlash = 0.85;
  state.hitStop = Math.max(state.hitStop, 0.055);
  audio?.playHurt();

  for (let k = 0; k < 18; k += 1) {
    const ang = (k / 18) * Math.PI * 2;
    state.particles.push(
      createParticle(
        player.x,
        player.y,
        Math.cos(ang) * 180,
        Math.sin(ang) * 180,
        PALETTE.bruteCore,
        3.5,
        0.5,
        'spark',
      ),
    );
  }
  return true;
}

export function resolveCollisions(state, dt, rng, audio) {
  const player = state.player;
  let playerHit = false;

  // Player projectiles vs enemies
  for (let i = 0; i < state.projectiles.length; i += 1) {
    const proj = state.projectiles[i];
    if (!proj.active) continue;

    if (proj.owner === 'player') {
      for (let j = 0; j < state.enemies.length; j += 1) {
        const enemy = state.enemies[j];
        if (!enemy.active) continue;
        const dx = proj.x - enemy.x;
        const dy = proj.y - enemy.y;
        const r = proj.radius + enemy.radius;
        if (dx * dx + dy * dy <= r * r) {
          proj.active = false;
          enemy.hp -= proj.damage;
          enemy.hitFlash = 1;
          audio?.playHit();
          for (let s = 0; s < 4; s += 1) {
            const ang = rng.range(0, Math.PI * 2);
            state.particles.push(
              createParticle(
                proj.x,
                proj.y,
                Math.cos(ang) * 130,
                Math.sin(ang) * 130,
                PALETTE.lanternHot,
                2.5,
                0.24,
                'spark',
              ),
            );
          }
          if (enemy.hp <= 0) handleEnemyDeath(state, enemy, rng, audio);
          break;
        }
      }
    } else {
      const dx = proj.x - player.x;
      const dy = proj.y - player.y;
      const r = proj.radius + player.radius * 0.78;
      if (dx * dx + dy * dy <= r * r) {
        proj.active = false;
        if (hurtPlayer(state, audio)) playerHit = true;
      }
    }
  }

  // Dash light-trail burns enemies
  if (player.trail.length >= 2) {
    for (let j = 0; j < state.enemies.length; j += 1) {
      const enemy = state.enemies[j];
      if (!enemy.active) continue;
      let burned = false;
      for (let t = 0; t < player.trail.length - 1; t += 1) {
        const a = player.trail[t];
        const b = player.trail[t + 1];
        const r = enemy.radius + 12;
        if (distPointToSegmentSq(enemy.x, enemy.y, a.x, a.y, b.x, b.y) <= r * r) {
          burned = true;
          break;
        }
      }
      if (burned && enemy.burnTick <= 0) {
        enemy.burnTick = 0.14;
        enemy.hp -= PLAYER_CFG.dashTrailDamagePerSec * 0.14;
        enemy.hitFlash = Math.max(enemy.hitFlash, 0.7);
        state.particles.push(
          createParticle(
            enemy.x + rng.range(-8, 8),
            enemy.y + rng.range(-8, 8),
            rng.range(-40, 40),
            rng.range(-80, -20),
            PALETTE.lanternHot,
            3,
            0.3,
            'spark',
          ),
        );
        if (enemy.hp <= 0) handleEnemyDeath(state, enemy, rng, audio);
      }
    }
  }

  // Enemy bodies vs player
  for (let j = 0; j < state.enemies.length; j += 1) {
    const enemy = state.enemies[j];
    if (!enemy.active) continue;
    const dx = enemy.x - player.x;
    const dy = enemy.y - player.y;
    const r = enemy.radius * 0.85 + player.radius * 0.82;
    if (dx * dx + dy * dy <= r * r) {
      if (hurtPlayer(state, audio)) playerHit = true;
    }
  }

  // Embers magnet & collection
  const magnetR = SCORING_CFG.emberMagnetRadius * (0.65 + (player.oil / PLAYER_CFG.maxOil) * 0.55);
  for (let i = state.embers.length - 1; i >= 0; i -= 1) {
    const ember = state.embers[i];
    ember.life -= dt;
    ember.pulse += dt * 7;
    if (ember.life <= 0) {
      state.embers.splice(i, 1);
      continue;
    }
    const dx = player.x - ember.x;
    const dy = player.y - ember.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < magnetR) {
      const pull = (1 - dist / magnetR) * 420 + 110;
      ember.vx += (dx / dist) * pull * dt * 8;
      ember.vy += (dy / dist) * pull * dt * 8;
    }
    ember.vx *= 0.92;
    ember.vy *= 0.92;
    ember.x += ember.vx * dt;
    ember.y += ember.vy * dt;
    const clamped = clampToArena(ember.x, ember.y, ember.radius);
    ember.x = clamped.x;
    ember.y = clamped.y;

    if (dist <= player.radius + ember.radius + 10) {
      const pts = ember.value * state.combo;
      state.score += pts;
      state.embersCollected += 1;
      state.comboTimer = Math.min(SCORING_CFG.comboWindow, state.comboTimer + 0.35);
      player.oil = Math.min(PLAYER_CFG.maxOil, player.oil + SCORING_CFG.emberOil);
      audio?.playEmber();
      state.embers.splice(i, 1);
    }
  }

  // Pickups
  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const p = state.pickups[i];
    p.life -= dt;
    p.bobPhase += dt * 4.5;
    if (p.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    if (dx * dx + dy * dy <= (player.radius + p.radius + 6) * (player.radius + p.radius + 6)) {
      audio?.playPickup(p.kind);
      if (p.kind === 'oil') {
        player.lives = Math.min(PLAYER_CFG.maxLives, player.lives + 1);
        player.oil = Math.min(PLAYER_CFG.maxOil, player.oil + PICKUP_CFG.oilHealOil);
        state.texts.push(createFloatingText(p.x, p.y - 14, '+1 LIFE & OIL', PALETTE.lanternWarm, 17));
      } else if (p.kind === 'prism') {
        player.prismTimer = PICKUP_CFG.prismDuration;
        state.texts.push(createFloatingText(p.x, p.y - 14, 'PRISM TRIPLE SHOT!', PALETTE.prismCyan, 17));
      } else if (p.kind === 'flare') {
        state.flareFlash = 1.0;
        state.shake = Math.max(state.shake, 13);
        state.texts.push(createFloatingText(p.x, p.y - 14, 'SOLAR FLARE!', PALETTE.flareGold, 20));
        for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
          const enemy = state.enemies[j];
          if (!enemy.active) continue;
          if (enemy.type === 'boss') {
            enemy.hp -= PICKUP_CFG.flareBossDamage;
            enemy.hitFlash = 1;
            if (enemy.hp <= 0) handleEnemyDeath(state, enemy, rng, audio);
          } else {
            handleEnemyDeath(state, enemy, rng, audio);
          }
        }
        for (let k = state.projectiles.length - 1; k >= 0; k -= 1) {
          if (state.projectiles[k].owner === 'enemy') state.projectiles[k].active = false;
        }
      }
      state.pickups.splice(i, 1);
    }
  }

  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    if (!state.projectiles[i].active) state.projectiles.splice(i, 1);
  }
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    if (!state.enemies[i].active) state.enemies.splice(i, 1);
  }

  return { playerHit, gameOver: player.lives <= 0 };
}

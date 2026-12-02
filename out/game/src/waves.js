// Wave progression, spawn telegraphs, and boss/enemy AI updates for LANTERNFALL.

import { ARENA, ENEMY_TYPES, PALETTE, PICKUP_CFG } from './config.js';
import { clampToArena, createEnemy, createParticle, createPickup, createProjectile } from './entities.js';

export function createWaveDirector(rng) {
  let spawnQueue = [];
  let spawnCooldown = 0;
  let pickupCooldown = 9;

  function buildQueueForWave(wave) {
    const queue = [];
    if (wave % 4 === 0) {
      queue.push({ type: 'boss', delay: 0.25 });
      const escorts = 4 + Math.min(8, Math.floor(wave * 0.75));
      for (let i = 0; i < escorts; i += 1) {
        queue.push({ type: i % 3 === 0 ? 'wisp' : 'gloomling', delay: 1.05 });
      }
      if (wave >= 8) {
        queue.push({ type: 'brute', delay: 1.6 });
        queue.push({ type: 'brute', delay: 2.2 });
      }
      return queue;
    }

    const total = 6 + wave * 3;
    for (let i = 0; i < total; i += 1) {
      let type = 'gloomling';
      const roll = rng.next();
      if (wave >= 2 && roll > 0.62) type = 'wisp';
      if (wave >= 2 && i > 2 && i % 5 === 0) type = 'brute';
      if (wave >= 5 && roll > 0.78) type = 'brute';
      queue.push({
        type,
        delay: Math.max(0.24, 0.78 - wave * 0.045),
      });
    }
    return queue;
  }

  function pickEdgeSpawn(type) {
    const pad = type === 'boss' ? 76 : 30;
    const edge = rng.int(0, 3);
    if (edge === 0) return { x: rng.range(ARENA.left + pad, ARENA.right - pad), y: ARENA.top + pad };
    if (edge === 1) return { x: ARENA.right - pad, y: rng.range(ARENA.top + pad, ARENA.bottom - pad) };
    if (edge === 2) return { x: rng.range(ARENA.left + pad, ARENA.right - pad), y: ARENA.bottom - pad };
    return { x: ARENA.left + pad, y: rng.range(ARENA.top + pad, ARENA.bottom - pad) };
  }

  function startWave(state, waveNum, audio) {
    state.wave = waveNum;
    state.wavePhase = 'fighting';
    spawnQueue = buildQueueForWave(waveNum);
    spawnCooldown = 0.2;
    state.bannerText = `WAVE ${waveNum}`;
    state.bannerSub = waveNum % 4 === 0 ? 'THE GLOOM ENGINE AWAKENS' : 'KEEP THE LANTERN LIT';
    audio?.playWaveStart(waveNum % 4 === 0);
  }

  function reset() {
    spawnQueue = [];
    spawnCooldown = 0;
    pickupCooldown = 8;
  }

  function updateWaves(state, dt, audio) {
    if (state.wavePhase === 'breather') {
      state.breatherTimer -= dt;
      if (state.breatherTimer <= 0) {
        startWave(state, state.wave, audio);
      }
      return;
    }

    if (spawnQueue.length > 0) {
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        const nextSpawn = spawnQueue.shift();
        const pos = nextSpawn.type === 'boss'
          ? { x: ARENA.width * 0.5, y: ARENA.top + 96 }
          : pickEdgeSpawn(nextSpawn.type);
        state.telegraphs.push({
          type: nextSpawn.type,
          x: pos.x,
          y: pos.y,
          timer: nextSpawn.type === 'boss' ? 0.95 : 0.65,
          maxTimer: nextSpawn.type === 'boss' ? 0.95 : 0.65,
          color: ENEMY_TYPES[nextSpawn.type].color,
        });
        spawnCooldown = nextSpawn.delay;
      }
    }

    for (let i = state.telegraphs.length - 1; i >= 0; i -= 1) {
      const tel = state.telegraphs[i];
      tel.timer -= dt;
      if (tel.timer <= 0) {
        state.enemies.push(createEnemy(tel.type, tel.x, tel.y, state.wave, rng));
        for (let k = 0; k < 10; k += 1) {
          const ang = (k / 10) * Math.PI * 2;
          state.particles.push(
            createParticle(
              tel.x,
              tel.y,
              Math.cos(ang) * 90,
              Math.sin(ang) * 90,
              tel.color,
              3,
              0.38,
              'spark',
            ),
          );
        }
        state.telegraphs.splice(i, 1);
      }
    }

    pickupCooldown -= dt;
    if (pickupCooldown <= 0 && state.pickups.length < 3) {
      pickupCooldown = rng.range(9.5, 13.5);
      const kindRoll = rng.next();
      let kind = 'prism';
      if (state.player.lives < 3 && kindRoll < 0.45) kind = 'oil';
      else if (kindRoll < 0.25) kind = 'oil';
      else if (kindRoll > 0.76) kind = 'flare';
      const px = rng.range(ARENA.left + 110, ARENA.right - 110);
      const py = rng.range(ARENA.top + 90, ARENA.bottom - 90);
      state.pickups.push(createPickup(kind, px, py));
    }

    if (spawnQueue.length === 0 && state.telegraphs.length === 0 && state.enemies.length === 0) {
      state.wave += 1;
      state.wavePhase = 'breather';
      state.breatherTimer = 1.9;
      state.bannerText = `WAVE ${state.wave}`;
      state.bannerSub = state.wave % 4 === 0 ? 'INCOMING: GLOOM ENGINE' : 'PREPARE THE ROW';
      state.score += 250 * state.combo;
    }
  }

  function updateEnemies(state, dt, audio) {
    const player = state.player;
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const e = state.enemies[i];
      e.age += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      e.burnTick = Math.max(0, e.burnTick - dt);
      e.spinAngle += dt * (e.phase === 2 ? 2.8 : 1.4);

      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      if (e.type === 'gloomling') {
        const wobble = Math.sin(e.age * 5.2 + e.zigzagPhase) * 0.3;
        const dirX = nx * Math.cos(wobble) - ny * Math.sin(wobble);
        const dirY = nx * Math.sin(wobble) + ny * Math.cos(wobble);
        e.vx = dirX * e.speed;
        e.vy = dirY * e.speed;
      } else if (e.type === 'wisp') {
        const perpX = -ny;
        const perpY = nx;
        const zig = Math.sin(e.age * 6.8 + e.zigzagPhase) * 0.95;
        e.vx = (nx + perpX * zig) * e.speed;
        e.vy = (ny + perpY * zig) * e.speed;
        e.attackTimer -= dt;
        if (e.attackTimer <= 0 && dist < 440) {
          e.attackTimer = Math.max(1.4, 2.5 - state.wave * 0.06);
          state.projectiles.push(
            createProjectile('enemy', e.x, e.y, nx * 245, ny * 245, 1, 5.5, PALETTE.wispCore, 2.4),
          );
        }
      } else if (e.type === 'brute') {
        if (e.chargeTimer > 0) {
          e.chargeTimer -= dt;
          e.vx = e.chargeDirX * e.speed * 3.1;
          e.vy = e.chargeDirY * e.speed * 3.1;
        } else {
          e.chargeCooldown -= dt;
          if (e.chargeCooldown <= 0 && dist < 290) {
            e.chargeCooldown = 3.1;
            e.chargeTimer = 0.55;
            e.chargeDirX = nx;
            e.chargeDirY = ny;
          } else {
            e.vx = nx * e.speed;
            e.vy = ny * e.speed;
          }
        }
      } else if (e.type === 'boss') {
        if (e.phase === 1 && e.hp <= e.maxHp * 0.5) {
          e.phase = 2;
          state.shake = Math.max(state.shake, 11);
          audio?.playBossPhase();
          for (let k = 0; k < 24; k += 1) {
            const ang = (k / 24) * Math.PI * 2;
            state.particles.push(
              createParticle(
                e.x,
                e.y,
                Math.cos(ang) * 210,
                Math.sin(ang) * 210,
                PALETTE.bossCrimson,
                4.5,
                0.65,
                'spark',
              ),
            );
          }
        }

        const speedMul = e.phase === 2 ? 1.38 : 1;
        if (e.chargeTimer > 0) {
          e.chargeTimer -= dt;
          e.vx = e.chargeDirX * e.speed * 3.4;
          e.vy = e.chargeDirY * e.speed * 3.4;
        } else {
          e.vx = nx * e.speed * speedMul;
          e.vy = ny * e.speed * speedMul;
          e.chargeCooldown -= dt;
          if (e.phase === 2 && e.chargeCooldown <= 0) {
            e.chargeCooldown = 4.2;
            e.chargeTimer = 0.65;
            e.chargeDirX = nx;
            e.chargeDirY = ny;
          }
        }

        e.attackTimer -= dt;
        if (e.attackTimer <= 0) {
          e.attackTimer = e.phase === 2 ? 0.92 : 1.35;
          const count = e.phase === 2 ? 10 : 7;
          const baseAng = e.spinAngle;
          const spd = e.phase === 2 ? 235 : 195;
          for (let k = 0; k < count; k += 1) {
            const ang = baseAng + (k / count) * Math.PI * 2;
            state.projectiles.push(
              createProjectile(
                'enemy',
                e.x + Math.cos(ang) * (e.radius * 0.7),
                e.y + Math.sin(ang) * (e.radius * 0.7),
                Math.cos(ang) * spd,
                Math.sin(ang) * spd,
                1,
                6.5,
                e.phase === 2 ? PALETTE.bossCrimson : PALETTE.gloomCore,
                3.2,
              ),
            );
          }
        }

        e.summonTimer -= dt;
        if (e.summonTimer <= 0 && state.enemies.length < 14) {
          e.summonTimer = e.phase === 2 ? 4.8 : 6.2;
          for (let s = 0; s < 2; s += 1) {
            const ang = rng.range(0, Math.PI * 2);
            const sx = e.x + Math.cos(ang) * 78;
            const sy = e.y + Math.sin(ang) * 78;
            const clamped = clampToArena(sx, sy, 18);
            state.telegraphs.push({
              type: e.phase === 2 && s === 1 ? 'wisp' : 'gloomling',
              x: clamped.x,
              y: clamped.y,
              timer: 0.55,
              maxTimer: 0.55,
              color: PALETTE.gloomCore,
            });
          }
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const clamped = clampToArena(e.x, e.y, e.radius);
      e.x = clamped.x;
      e.y = clamped.y;

      if (!e.active) {
        state.enemies.splice(i, 1);
      }
    }
  }

  return { reset, startWave, updateWaves, updateEnemies };
}

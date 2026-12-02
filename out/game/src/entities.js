// Entity factories and world state initialization for LANTERNFALL.

import { ARENA, ENEMY_TYPES, PALETTE, PICKUP_CFG, PLAYER_CFG, SCORING_CFG } from './config.js';

export function clampToArena(x, y, radius) {
  return {
    x: Math.max(ARENA.left + radius, Math.min(ARENA.right - radius, x)),
    y: Math.max(ARENA.top + radius, Math.min(ARENA.bottom - radius, y)),
  };
}

export function createPlayer() {
  return {
    x: ARENA.width * 0.5,
    y: ARENA.height * 0.54,
    vx: 0,
    vy: 0,
    aimAngle: -Math.PI * 0.5,
    radius: PLAYER_CFG.radius,
    lives: PLAYER_CFG.startLives,
    oil: PLAYER_CFG.maxOil,
    fireCooldown: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    invulnTimer: 0,
    hitFlash: 0,
    prismTimer: 0,
    walkPhase: 0,
    trail: [],
  };
}

export function createEnemy(type, x, y, wave, rng) {
  const base = ENEMY_TYPES[type];
  const waveScale = 1 + Math.max(0, wave - 1) * 0.11;
  const speedScale = 1 + Math.min(0.65, Math.max(0, wave - 1) * 0.045);
  const isBoss = type === 'boss';
  const hp = isBoss
    ? Math.round(base.hp * (1 + Math.max(0, wave - 4) * 0.18))
    : Math.round(base.hp * waveScale);

  return {
    id: rng.int(1, 9999999),
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    hp,
    maxHp: hp,
    speed: base.speed * (isBoss ? 1 + Math.max(0, wave - 4) * 0.03 : speedScale),
    score: base.score,
    embers: base.embers,
    hitFlash: 0,
    phase: 1,
    age: 0,
    zigzagPhase: rng.range(0, Math.PI * 2),
    attackTimer: isBoss ? 1.3 : rng.range(1.4, 2.8),
    chargeTimer: 0,
    chargeCooldown: isBoss ? 5.2 : 3.2,
    chargeDirX: 0,
    chargeDirY: 0,
    summonTimer: 4.5,
    spinAngle: 0,
    burnTick: 0,
    active: true,
  };
}

export function createProjectile(owner, x, y, vx, vy, damage, radius, color, life = 1.6) {
  return {
    owner,
    x,
    y,
    vx,
    vy,
    damage,
    radius,
    color,
    life,
    maxLife: life,
    trail: [],
    active: true,
  };
}

export function createEmber(x, y, vx, vy, value = SCORING_CFG.emberScore) {
  return {
    x,
    y,
    vx,
    vy,
    value,
    radius: 7,
    life: SCORING_CFG.emberLifetime,
    maxLife: SCORING_CFG.emberLifetime,
    pulse: 0,
    active: true,
  };
}

export function createPickup(kind, x, y) {
  return {
    kind,
    x,
    y,
    radius: PICKUP_CFG.radius,
    life: PICKUP_CFG.lifetime,
    maxLife: PICKUP_CFG.lifetime,
    bobPhase: 0,
    active: true,
  };
}

export function createParticle(x, y, vx, vy, color, size, life, kind = 'spark') {
  return {
    x,
    y,
    vx,
    vy,
    color,
    size,
    life,
    maxLife: life,
    kind,
  };
}

export function createFloatingText(x, y, text, color, size = 16) {
  return {
    x,
    y,
    vy: -42,
    text,
    color,
    size,
    life: 0.95,
    maxLife: 0.95,
  };
}

function buildCityBackdrop(rng) {
  const buildings = [];
  let cursor = -30;
  while (cursor < ARENA.width + 40) {
    const w = rng.range(54, 118);
    const h = rng.range(64, 155);
    const tierW = w * rng.range(0.55, 0.78);
    const tierH = rng.range(18, 42);
    const windows = [];
    const cols = Math.max(2, Math.floor((w - 14) / 14));
    const rows = Math.max(2, Math.floor((h - 18) / 16));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (rng.chance(0.42)) {
          windows.push({
            rx: 8 + c * 14,
            ry: 12 + r * 16,
            warm: rng.chance(0.72),
          });
        }
      }
    }
    buildings.push({
      x: cursor,
      w,
      h,
      tierW,
      tierH,
      spire: rng.chance(0.48),
      windows,
    });
    cursor += w - rng.range(4, 14);
  }

  const neonSigns = [
    { x: 368, y: 78, label: 'LUX', color: PALETTE.brassBright },
    { x: 932, y: 78, label: 'EMBER ROW', color: PALETTE.emberCore },
    { x: 28, y: 240, label: 'NOIR', color: PALETTE.prismCyan, vertical: true },
    { x: 1252, y: 240, label: '24H', color: PALETTE.gloomEye, vertical: true },
  ];

  const puddles = [];
  for (let i = 0; i < 8; i += 1) {
    puddles.push({
      x: rng.range(ARENA.left + 90, ARENA.right - 90),
      y: rng.range(ARENA.top + 70, ARENA.bottom - 70),
      rx: rng.range(36, 72),
      ry: rng.range(12, 24),
      tint: i % 3 === 0 ? PALETTE.prismCyan : i % 3 === 1 ? PALETTE.emberCore : PALETTE.gloomCore,
    });
  }

  const lampposts = [
    { x: ARENA.left + 12, y: ARENA.top + 10 },
    { x: ARENA.right - 12, y: ARENA.top + 10 },
    { x: ARENA.left + 12, y: ARENA.bottom - 10 },
    { x: ARENA.right - 12, y: ARENA.bottom - 10 },
  ];

  const rain = [];
  for (let i = 0; i < 120; i += 1) {
    rain.push({
      x: rng.range(0, ARENA.width),
      y: rng.range(0, ARENA.height),
      len: rng.range(14, 26),
      speed: rng.range(580, 840),
    });
  }

  return { buildings, neonSigns, puddles, lampposts, rain };
}

export function createWorld(rng) {
  const backdrop = buildCityBackdrop(rng);

  const state = {
    time: 0,
    score: 0,
    wave: 1,
    wavePhase: 'breather',
    breatherTimer: 1.5,
    bannerText: 'WAVE 1',
    bannerSub: 'RELIGHT EMBER ROW',
    combo: 1,
    comboTimer: 0,
    kills: 0,
    embersCollected: 0,
    hitStop: 0,
    shake: 0,
    flareFlash: 0,
    damageFlash: 0,
    player: createPlayer(),
    enemies: [],
    telegraphs: [],
    projectiles: [],
    embers: [],
    pickups: [],
    particles: [],
    ripples: [],
    texts: [],
    buildings: backdrop.buildings,
    neonSigns: backdrop.neonSigns,
    puddles: backdrop.puddles,
    lampposts: backdrop.lampposts,
    rain: backdrop.rain,
  };

  function reset() {
    state.time = 0;
    state.score = 0;
    state.wave = 1;
    state.wavePhase = 'breather';
    state.breatherTimer = 1.4;
    state.bannerText = 'WAVE 1';
    state.bannerSub = 'HOLD THE DARK BACK';
    state.combo = 1;
    state.comboTimer = 0;
    state.kills = 0;
    state.embersCollected = 0;
    state.hitStop = 0;
    state.shake = 0;
    state.flareFlash = 0;
    state.damageFlash = 0;
    state.player = createPlayer();
    state.enemies = [];
    state.telegraphs = [];
    state.projectiles = [];
    state.embers = [];
    state.pickups = [];
    state.particles = [];
    state.ripples = [];
    state.texts = [];
  }

  return { state, reset };
}

export function updatePlayerAndEnvironment(state, inputState, dt, rng, audio, attractMode) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 28);
  state.flareFlash = Math.max(0, state.flareFlash - dt * 2.4);
  state.damageFlash = Math.max(0, state.damageFlash - dt * 2.6);

  // Rain & wet pavement ripples update
  for (let i = 0; i < state.rain.length; i += 1) {
    const r = state.rain[i];
    r.x -= r.speed * 0.22 * dt;
    r.y += r.speed * dt;
    if (r.y > ARENA.height + 20) {
      if (state.ripples.length < 18 && rng.chance(0.18)) {
        state.ripples.push({
          x: rng.range(ARENA.left + 20, ARENA.right - 20),
          y: rng.range(ARENA.top + 20, ARENA.bottom - 20),
          life: 0.45,
          maxLife: 0.45,
        });
      }
      r.y = -24;
      r.x = rng.range(-40, ARENA.width + 60);
    }
  }

  for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
    state.ripples[i].life -= dt;
    if (state.ripples[i].life <= 0) state.ripples.splice(i, 1);
  }

  const player = state.player;
  if (attractMode) {
    player.x = ARENA.width * 0.16 + Math.sin(state.time * 0.7) * 26;
    player.y = ARENA.height * 0.72 + Math.cos(state.time * 0.5) * 18;
    player.aimAngle = -Math.PI * 0.28 + Math.sin(state.time * 0.9) * 0.35;
    return;
  }

  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt * 5);
  player.prismTimer = Math.max(0, player.prismTimer - dt);
  player.oil = Math.max(12, player.oil - PLAYER_CFG.oilDrainPerSec * dt);

  if (state.combo > 1) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 1;
      state.comboTimer = 0;
    }
  }

  player.aimAngle = Math.atan2(inputState.aimY - player.y, inputState.aimX - player.x);

  if (inputState.dashPressed && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    player.dashTimer = PLAYER_CFG.dashDuration;
    player.dashCooldown = PLAYER_CFG.dashCooldown;
    const hasMove = Math.hypot(inputState.moveX, inputState.moveY) > 0.1;
    player.dashDirX = hasMove ? inputState.moveX : Math.cos(player.aimAngle);
    player.dashDirY = hasMove ? inputState.moveY : Math.sin(player.aimAngle);
    const norm = Math.hypot(player.dashDirX, player.dashDirY) || 1;
    player.dashDirX /= norm;
    player.dashDirY /= norm;
    player.trail.push({ x: player.x, y: player.y, life: PLAYER_CFG.dashTrailDuration });
    audio?.playDash();
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.dashDirX * PLAYER_CFG.dashSpeed;
    player.vy = player.dashDirY * PLAYER_CFG.dashSpeed;
    player.trail.push({ x: player.x, y: player.y, life: PLAYER_CFG.dashTrailDuration });
  } else {
    player.vx = inputState.moveX * PLAYER_CFG.speed;
    player.vy = inputState.moveY * PLAYER_CFG.speed;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const clamped = clampToArena(player.x, player.y, player.radius);
  player.x = clamped.x;
  player.y = clamped.y;

  for (let i = player.trail.length - 1; i >= 0; i -= 1) {
    player.trail[i].life -= dt;
    if (player.trail[i].life <= 0) player.trail.splice(i, 1);
  }

  if (inputState.firing && player.fireCooldown <= 0) {
    const isPrism = player.prismTimer > 0;
    player.fireCooldown = isPrism ? PLAYER_CFG.prismFireInterval : PLAYER_CFG.fireInterval;
    player.oil = Math.max(12, player.oil - PLAYER_CFG.oilShotCost);
    const angles = isPrism ? [-0.21, 0, 0.21] : [0];
    const color = isPrism ? PALETTE.prismCyan : PALETTE.lanternWarm;
    for (let i = 0; i < angles.length; i += 1) {
      const ang = player.aimAngle + angles[i];
      state.projectiles.push(
        createProjectile(
          'player',
          player.x + Math.cos(ang) * (player.radius + 6),
          player.y + Math.sin(ang) * (player.radius + 6),
          Math.cos(ang) * PLAYER_CFG.projectileSpeed,
          Math.sin(ang) * PLAYER_CFG.projectileSpeed,
          PLAYER_CFG.projectileDamage,
          PLAYER_CFG.projectileRadius,
          color,
          1.4,
        ),
      );
    }
    audio?.playShot(isPrism);
  }

  // Projectiles
  for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
    const p = state.projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (
      p.life <= 0 ||
      p.x < ARENA.left - 12 ||
      p.x > ARENA.right + 12 ||
      p.y < ARENA.top - 12 ||
      p.y > ARENA.bottom + 12
    ) {
      state.projectiles.splice(i, 1);
    }
  }

  // Particles
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // Floating texts
  for (let i = state.texts.length - 1; i >= 0; i -= 1) {
    const t = state.texts[i];
    t.life -= dt;
    t.y += t.vy * dt;
    if (t.life <= 0) state.texts.splice(i, 1);
  }
}

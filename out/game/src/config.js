// Tuning constants, arena bounds, enemy archetypes, and art-deco noir palette for LANTERNFALL.

export const STEP = 1 / 60;
export const BEST_KEY = 'lanternfall_ember_row_best_v1';

export const ARENA = {
  width: 1280,
  height: 720,
  left: 56,
  right: 1224,
  top: 96,
  bottom: 668,
};

export const PALETTE = {
  skyTop: '#05070d',
  skyBottom: '#10182b',
  buildingFar: '#0a0f1c',
  buildingMid: '#101729',
  buildingTrim: '#1f2b47',
  streetBase: '#0b0e16',
  streetTile: '#121826',
  curb: '#222b3e',
  brass: '#e6b84c',
  brassBright: '#ffe18c',
  brassDim: '#7f5e20',
  lanternWarm: '#ffba49',
  lanternHot: '#fff3c4',
  emberCore: '#ff8a2b',
  emberGlow: '#ffd26a',
  prismCyan: '#44f0e8',
  prismDeep: '#106c7a',
  flareGold: '#fff5b0',
  gloomCore: '#9b4dff',
  gloomDark: '#23113d',
  gloomEye: '#ff4f87',
  wispCore: '#3cf2d6',
  wispDark: '#0b3e4a',
  bruteCore: '#ff4655',
  brutePlate: '#2d121d',
  bossShell: '#1b1429',
  bossBrass: '#d9a441',
  bossCrimson: '#ff2f55',
  rain: 'rgba(130, 195, 235, 0.24)',
  hudPanel: 'rgba(8, 11, 20, 0.86)',
  hudText: '#f7efd8',
  hudMuted: '#99a3bd',
};

export const PLAYER_CFG = {
  radius: 15,
  speed: 290,
  dashSpeed: 760,
  dashDuration: 0.17,
  dashCooldown: 1.15,
  dashTrailDuration: 0.95,
  dashTrailDamagePerSec: 46,
  fireInterval: 0.145,
  prismFireInterval: 0.135,
  projectileSpeed: 760,
  projectileRadius: 6,
  projectileDamage: 14,
  startLives: 3,
  maxLives: 5,
  invulnSeconds: 1.5,
  maxOil: 100,
  oilDrainPerSec: 1.15,
  oilShotCost: 0.35,
};

export const ENEMY_TYPES = {
  gloomling: {
    name: 'Gloomling',
    radius: 15,
    hp: 26,
    speed: 106,
    score: 100,
    embers: 1,
    color: PALETTE.gloomCore,
  },
  wisp: {
    name: 'Wisp',
    radius: 13,
    hp: 22,
    speed: 185,
    score: 160,
    embers: 2,
    color: PALETTE.wispCore,
  },
  brute: {
    name: 'Brute',
    radius: 24,
    hp: 105,
    speed: 74,
    score: 320,
    embers: 4,
    color: PALETTE.bruteCore,
  },
  boss: {
    name: 'The Gloom Engine',
    radius: 52,
    hp: 1100,
    speed: 64,
    score: 2500,
    embers: 16,
    color: PALETTE.bossCrimson,
  },
};

export const PICKUP_CFG = {
  radius: 16,
  lifetime: 12,
  prismDuration: 8,
  oilHealOil: 48,
  flareBossDamage: 240,
};

export const SCORING_CFG = {
  comboWindow: 3.1,
  maxCombo: 12,
  emberScore: 45,
  emberOil: 9,
  emberLifetime: 7.0,
  emberMagnetRadius: 155,
};

// Art-deco HUD panels, lantern life icons, boss health bar, wave banners, and game screens.

import { ARENA, PALETTE, PLAYER_CFG, SCORING_CFG } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'gameover';

function formatScore(value) {
  return String(Math.max(0, Math.floor(value))).padStart(6, '0');
}

function drawDecoPanel(ctx, x, y, w, h, borderColor = PALETTE.brass, fillColor = PALETTE.hudPanel) {
  const cut = 10;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.fillStyle = fillColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + cut + 4, y + 4);
  ctx.lineTo(x + w - cut - 4, y + 4);
  ctx.moveTo(x + cut + 4, y + h - 4);
  ctx.lineTo(x + w - cut - 4, y + h - 4);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 225, 140, 0.25)';
  ctx.stroke();
  ctx.restore();
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, 20);
    glow.addColorStop(0, 'rgba(255, 210, 100, 0.55)');
    glow.addColorStop(1, 'rgba(255, 180, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 2, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = lit ? PALETTE.brassBright : '#444e63';
  ctx.lineWidth = 2;
  // Handle ring
  ctx.beginPath();
  ctx.arc(0, -11, 4, Math.PI, 0);
  ctx.stroke();
  // Cap
  ctx.fillStyle = lit ? PALETTE.brass : '#2c3344';
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.lineTo(8, -7);
  ctx.lineTo(5, -10);
  ctx.lineTo(-5, -10);
  ctx.closePath();
  ctx.fill();

  // Glass cage
  ctx.fillStyle = lit ? 'rgba(255, 188, 70, 0.28)' : 'rgba(20, 25, 36, 0.6)';
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.lineTo(7, -7);
  ctx.lineTo(5, 9);
  ctx.lineTo(-5, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (lit) {
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(4.5, 2, 0, 6);
    ctx.quadraticCurveTo(-4.5, 2, 0, -4);
    ctx.fill();
  }

  // Base
  ctx.fillStyle = lit ? PALETTE.brass : '#2c3344';
  ctx.fillRect(-7, 9, 14, 3);
  ctx.restore();
}

function drawTopHud(ctx, state) {
  const player = state.player;

  // Top-center SCORE + COMBO
  drawDecoPanel(ctx, 430, 10, 420, 68, PALETTE.brass);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('SCORE', 565, 27);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 32px "Courier New", monospace';
  ctx.fillText(formatScore(state.score), 565, 55);

  // Combo badge on right side of score panel
  const comboX = 768;
  const comboActive = state.combo > 1;
  ctx.fillStyle = comboActive ? PALETTE.emberGlow : PALETTE.hudMuted;
  ctx.font = '800 24px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`x${state.combo}`, comboX, 39);

  ctx.fillStyle = comboActive ? PALETTE.brassBright : PALETTE.hudMuted;
  ctx.font = '700 11px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('COMBO', comboX, 19);

  const comboPct = comboActive ? Math.max(0, state.comboTimer / SCORING_CFG.comboWindow) : 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(comboX - 42, 57, 84, 6);
  if (comboPct > 0) {
    ctx.fillStyle = state.combo >= 5 ? PALETTE.prismCyan : PALETTE.lanternWarm;
    ctx.fillRect(comboX - 42, 57, 84 * comboPct, 6);
  }

  // Top-left OIL / LIGHT meter + Powerup badge
  drawDecoPanel(ctx, 24, 10, 292, 68, player.prismTimer > 0 ? PALETTE.prismCyan : PALETTE.brass);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('LANTERN OIL', 42, 27);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 13px "Courier New", monospace';
  ctx.fillText(`${Math.round(player.oil)}%`, 298, 27);

  const oilPct = Math.max(0, Math.min(1, player.oil / PLAYER_CFG.maxOil));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(42, 39, 256, 14);
  const oilGrad = ctx.createLinearGradient(42, 0, 298, 0);
  oilGrad.addColorStop(0, '#ff7a1f');
  oilGrad.addColorStop(1, '#ffe285');
  ctx.fillStyle = oilPct < 0.25 ? PALETTE.bruteCore : oilGrad;
  ctx.fillRect(42, 39, 256 * oilPct, 14);
  ctx.strokeStyle = PALETTE.brassDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(42, 39, 256, 14);

  ctx.textAlign = 'left';
  if (player.prismTimer > 0) {
    ctx.fillStyle = PALETTE.prismCyan;
    ctx.font = '800 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText(`PRISM TRIPLE SHOT · ${player.prismTimer.toFixed(1)}s`, 42, 65);
  } else {
    const dashReady = player.dashCooldown <= 0;
    ctx.fillStyle = dashReady ? PALETTE.brassBright : PALETTE.hudMuted;
    ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText(dashReady ? 'DASH READY (SHIFT / R-CLICK)' : `DASH RECHARGING ${player.dashCooldown.toFixed(1)}s`, 42, 65);
  }

  // Top-right WAVE number
  const isBossWave = state.wave % 4 === 0;
  drawDecoPanel(ctx, 1026, 10, 230, 68, isBossWave ? PALETTE.bossCrimson : PALETTE.brass);
  ctx.textAlign = 'center';
  ctx.fillStyle = isBossWave ? '#ff8fa3' : PALETTE.brass;
  ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(isBossWave ? 'BOSS' : 'CURRENT', 1141, 27);

  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 30px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, 1141, 55);
}

function drawBottomHud(ctx, state) {
  const player = state.player;
  // Bottom-left LIVES with lantern icons
  drawDecoPanel(ctx, 24, 672, 266, 42, PALETTE.brass);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '800 15px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('LIVES', 42, 694);

  const slots = Math.max(PLAYER_CFG.startLives, player.lives);
  for (let i = 0; i < slots; i += 1) {
    drawLanternIcon(ctx, 114 + i * 34, 693, i < player.lives);
  }

  // Boss health bar in bottom-center/right strip if boss is active
  const boss = state.enemies.find((e) => e.type === 'boss');
  if (boss) {
    const bx = 330;
    const bw = 620;
    drawDecoPanel(ctx, bx, 670, bw, 44, boss.phase === 2 ? PALETTE.bossCrimson : PALETTE.brass);
    ctx.textAlign = 'left';
    ctx.fillStyle = boss.phase === 2 ? '#ff99ac' : PALETTE.brassBright;
    ctx.font = '800 13px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText(`THE GLOOM ENGINE · PHASE ${boss.phase === 2 ? 'II (OVERDRIVE)' : 'I'}`, bx + 18, 684);

    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '700 12px "Courier New", monospace';
    ctx.fillText(`${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`, bx + bw - 18, 684);

    const hpPct = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(bx + 18, 694, bw - 36, 11);
    const barGrad = ctx.createLinearGradient(bx + 18, 0, bx + bw - 18, 0);
    barGrad.addColorStop(0, '#9e1c38');
    barGrad.addColorStop(1, boss.phase === 2 ? '#ff4769' : '#f29f3d');
    ctx.fillStyle = barGrad;
    ctx.fillRect(bx + 18, 694, (bw - 36) * hpPct, 11);
  } else {
    drawDecoPanel(ctx, 1026, 672, 230, 42, PALETTE.brassDim);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.fillText(`KILLS ${state.kills} · P PAUSE · M MUTE`, 1141, 694);
  }
}

function drawWaveBanner(ctx, state) {
  if (state.wavePhase !== 'breather') return;
  ctx.save();
  const alpha = Math.min(1, state.breatherTimer * 1.4);
  ctx.globalAlpha = alpha;
  drawDecoPanel(ctx, 410, 165, 460, 82, state.wave % 4 === 0 ? PALETTE.bossCrimson : PALETTE.brassBright);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 32px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(state.bannerText, 640, 196);
  ctx.fillStyle = state.wave % 4 === 0 ? '#ff99ac' : PALETTE.lanternWarm;
  ctx.font = '700 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(state.bannerSub, 640, 226);
  ctx.restore();
}

function drawTitleOverlay(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 13, 0.56)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  drawDecoPanel(ctx, 250, 128, 780, 464, PALETTE.brassBright, 'rgba(8, 11, 20, 0.90)');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.brass;
  ctx.font = '700 14px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('EMBER ROW · SECTOR 04 · RAIN-SLICKED NOIR ARENA', 640, 168);

  // Title glow
  ctx.shadowColor = 'rgba(255, 186, 73, 0.45)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.font = '900 72px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('LANTERNFALL', 640, 232);
  ctx.shadowBlur = 0;

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '700 20px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('THE LAST LIGHT OF EMBER ROW', 640, 286);

  // Divider line
  ctx.strokeStyle = PALETTE.brassDim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(330, 322);
  ctx.lineTo(950, 322);
  ctx.stroke();

  // Controls grid
  const controls = [
    ['MOVE', 'WASD / ARROWS'],
    ['AIM & THROW LIGHT', 'MOUSE + LEFT CLICK / SPACE'],
    ['LIGHT DASH (I-FRAMES + BURN)', 'SHIFT / RIGHT CLICK'],
    ['PAUSE / MUTE', 'P  /  M'],
  ];
  ctx.font = '700 15px "Trebuchet MS", "Segoe UI", sans-serif';
  for (let i = 0; i < controls.length; i += 1) {
    const rowY = 356 + i * 32;
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudMuted;
    ctx.fillText(controls[i][0], 615, rowY);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(controls[i][1], 645, rowY);
  }

  // Call to action
  drawDecoPanel(ctx, 430, 496, 420, 56, PALETTE.lanternWarm, 'rgba(34, 24, 10, 0.92)');
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.font = '900 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('PRESS ENTER TO RELIGHT', 640, 524);

  if (best > 0) {
    ctx.fillStyle = PALETTE.brass;
    ctx.font = '700 14px "Courier New", monospace';
    ctx.fillText(`HIGHEST LIGHT: ${formatScore(best)}`, 640, 572);
  }
  ctx.restore();
}

function drawPausedOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 12, 0.68)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  drawDecoPanel(ctx, 430, 260, 420, 190, PALETTE.brassBright, 'rgba(9, 12, 22, 0.94)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.font = '900 44px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', 640, 326);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '700 17px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('PRESS P OR ENTER TO RESUME', 640, 386);
  ctx.restore();
}

function drawGameOverOverlay(ctx, state, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 5, 10, 0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  drawDecoPanel(ctx, 310, 148, 660, 424, PALETTE.bossCrimson, 'rgba(10, 10, 18, 0.94)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.bossCrimson;
  ctx.font = '900 58px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('GAME OVER', 640, 214);

  ctx.fillStyle = PALETTE.hudMuted;
  ctx.font = '700 16px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText(`EMBER ROW WENT DARK ON WAVE ${state.wave} · ${state.kills} SHADOWS BANISHED`, 640, 270);

  ctx.fillStyle = PALETTE.lanternHot;
  ctx.font = '900 50px "Courier New", monospace';
  ctx.fillText(`FINAL SCORE ${formatScore(state.score)}`, 640, 344);

  const displayedBest = Math.max(best, Math.floor(state.score));
  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = '800 32px "Courier New", monospace';
  ctx.fillText(`BEST ${formatScore(displayedBest)}`, 640, 412);

  drawDecoPanel(ctx, 430, 474, 420, 56, PALETTE.lanternWarm, 'rgba(34, 24, 10, 0.92)');
  ctx.fillStyle = PALETTE.lanternHot;
  ctx.font = '900 22px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillText('PRESS ENTER TO RELIGHT', 640, 502);
  ctx.restore();
}

export function drawHudAndScreens(ctx, state, screen, best) {
  if (screen === SCREEN_TITLE) {
    drawTitleOverlay(ctx, best);
    return;
  }
  drawTopHud(ctx, state);
  drawBottomHud(ctx, state);
  if (screen === SCREEN_PLAY) drawWaveBanner(ctx, state);
  else if (screen === SCREEN_PAUSED) drawPausedOverlay(ctx);
  else if (screen === SCREEN_OVER) drawGameOverOverlay(ctx, state, best);
}

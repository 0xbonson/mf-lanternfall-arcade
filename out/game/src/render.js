// Procedural rain-slicked art-deco city renderer, lighting, entities, and particles.

import { ARENA, PALETTE, PLAYER_CFG } from './config.js';
import { drawHudAndScreens, SCREEN_PLAY, SCREEN_TITLE } from './hud.js';

function drawCityAndStreet(ctx, state) {
  // Deep noir sky
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Parallax art-deco skyline along upper frieze
  const pxOffset = (state.player.x - ARENA.width * 0.5) * -0.025;
  ctx.save();
  for (let i = 0; i < state.buildings.length; i += 1) {
    const b = state.buildings[i];
    const bx = b.x + pxOffset;
    const by = ARENA.top - b.h + 26;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.buildingFar : PALETTE.buildingMid;
    ctx.fillRect(bx, by, b.w, b.h);
    // Art-deco stepped crown
    const tx = bx + (b.w - b.tierW) * 0.5;
    ctx.fillRect(tx, by - b.tierH, b.tierW, b.tierH);
    if (b.spire) {
      ctx.fillStyle = PALETTE.buildingTrim;
      ctx.fillRect(bx + b.w * 0.5 - 1.5, by - b.tierH - 18, 3, 18);
    }
    // Lit windows
    for (let w = 0; w < b.windows.length; w += 1) {
      const win = b.windows[w];
      ctx.fillStyle = win.warm ? 'rgba(255, 198, 92, 0.34)' : 'rgba(72, 224, 228, 0.24)';
      ctx.fillRect(bx + win.rx, by + win.ry, 6, 9);
    }
  }
  ctx.restore();

  // Side street building facades along left and right edges
  ctx.fillStyle = PALETTE.buildingFar;
  ctx.fillRect(0, ARENA.top, ARENA.left, ARENA.bottom - ARENA.top);
  ctx.fillRect(ARENA.right, ARENA.top, ARENA.width - ARENA.right, ARENA.bottom - ARENA.top);
  for (let row = 0; row < 14; row += 1) {
    const wy = ARENA.top + 48 + row * 40;
    if (wy > ARENA.bottom - 30) break;
    ctx.fillStyle = row % 3 === 0 ? 'rgba(255, 198, 92, 0.28)' : 'rgba(68, 240, 232, 0.16)';
    ctx.fillRect(14, wy, 10, 14);
    ctx.fillRect(30, wy, 10, 14);
    ctx.fillRect(ARENA.right + 14, wy, 10, 14);
    ctx.fillRect(ARENA.right + 30, wy, 10, 14);
  }

  // Wet asphalt street arena
  ctx.fillStyle = PALETTE.streetBase;
  ctx.fillRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);

  // Wet street puddles with subtle neon reflections
  for (let i = 0; i < state.puddles.length; i += 1) {
    const p = state.puddles[i];
    ctx.save();
    ctx.translate(p.x, p.y);
    const pg = ctx.createRadialGradient(0, 0, 2, 0, 0, p.rx);
    pg.addColorStop(0, p.tint + '22');
    pg.addColorStop(0.6, 'rgba(30, 48, 82, 0.22)');
    pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Paving tile lines
  ctx.strokeStyle = 'rgba(42, 56, 84, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.left + 64; x < ARENA.right; x += 64) {
    ctx.moveTo(x, ARENA.top);
    ctx.lineTo(x, ARENA.bottom);
  }
  for (let y = ARENA.top + 56; y < ARENA.bottom; y += 56) {
    ctx.moveTo(ARENA.left, y);
    ctx.lineTo(ARENA.right, y);
  }
  ctx.stroke();

  // Center art-deco brass street medallion
  ctx.save();
  ctx.translate(ARENA.width * 0.5, (ARENA.top + ARENA.bottom) * 0.5);
  ctx.strokeStyle = 'rgba(230, 184, 76, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 88, Math.sin(a) * 88);
    ctx.lineTo(Math.cos(a) * 130, Math.sin(a) * 130);
    ctx.stroke();
  }
  ctx.restore();

  // Neon signs & wet puddle reflections on street
  for (let i = 0; i < state.neonSigns.length; i += 1) {
    const sign = state.neonSigns[i];
    const flicker = 0.85 + Math.sin(state.time * 6 + i * 2.1) * 0.15;
    ctx.save();
    ctx.globalAlpha = flicker;
    if (sign.vertical) {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
      ctx.fillRect(sign.x - 16, sign.y - 36, 32, 72);
      ctx.strokeStyle = sign.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sign.x - 16, sign.y - 36, 32, 72);
      ctx.fillStyle = sign.color;
      ctx.font = '800 11px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign.label, sign.x, sign.y);
    } else {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
      ctx.fillRect(sign.x - 46, sign.y - 11, 92, 22);
      ctx.strokeStyle = sign.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sign.x - 46, sign.y - 11, 92, 22);
      ctx.fillStyle = sign.color;
      ctx.font = '800 11px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign.label, sign.x, sign.y);

      const refl = ctx.createLinearGradient(0, ARENA.top, 0, ARENA.top + 86);
      refl.addColorStop(0, sign.color + '44');
      refl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = refl;
      ctx.fillRect(sign.x - 40, ARENA.top, 80, 86);
    }
    ctx.restore();
  }

  // Raindrop splash ripples on wet pavement
  for (let i = 0; i < state.ripples.length; i += 1) {
    const rp = state.ripples[i];
    const p = 1 - rp.life / rp.maxLife;
    ctx.save();
    ctx.strokeStyle = `rgba(140, 205, 240, ${(1 - p) * 0.25})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, 3 + p * 11, 1.5 + p * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Brass art-deco curb border
  ctx.strokeStyle = PALETTE.brassDim;
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.left, ARENA.top, ARENA.right - ARENA.left, ARENA.bottom - ARENA.top);
  ctx.strokeStyle = 'rgba(255, 225, 140, 0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ARENA.left + 4, ARENA.top + 4, ARENA.right - ARENA.left - 8, ARENA.bottom - ARENA.top - 8);

  // Four corner streetlamps
  for (let i = 0; i < state.lampposts.length; i += 1) {
    const lp = state.lampposts[i];
    const g = ctx.createRadialGradient(lp.x, lp.y, 4, lp.x, lp.y, 92);
    g.addColorStop(0, 'rgba(255, 198, 92, 0.30)');
    g.addColorStop(1, 'rgba(255, 198, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.lanternHot;
    ctx.beginPath();
    ctx.arc(lp.x, lp.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayerLightPool(ctx, state) {
  const player = state.player;
  const oilFactor = 0.45 + (player.oil / PLAYER_CFG.maxOil) * 0.55;
  const lightRadius = (player.prismTimer > 0 ? 310 : 255) * oilFactor;

  const pool = ctx.createRadialGradient(player.x, player.y, 14, player.x, player.y, lightRadius);
  if (player.prismTimer > 0) {
    pool.addColorStop(0, 'rgba(130, 255, 248, 0.25)');
    pool.addColorStop(0.55, 'rgba(255, 200, 95, 0.12)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    pool.addColorStop(0, 'rgba(255, 210, 115, 0.26)');
    pool.addColorStop(0.6, 'rgba(255, 165, 60, 0.09)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(player.x, player.y, lightRadius, 0, Math.PI * 2);
  ctx.fill();
}

function drawTelegraphs(ctx, state) {
  for (let i = 0; i < state.telegraphs.length; i += 1) {
    const tel = state.telegraphs[i];
    const progress = 1 - tel.timer / tel.maxTimer;
    const r = (tel.type === 'boss' ? 62 : 22) * (1.2 - progress * 0.45);
    ctx.save();
    ctx.strokeStyle = tel.color;
    ctx.globalAlpha = 0.35 + progress * 0.6;
    ctx.lineWidth = tel.type === 'boss' ? 3.5 : 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(tel.x, tel.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(tel.x - 8, tel.y);
    ctx.lineTo(tel.x + 8, tel.y);
    ctx.moveTo(tel.x, tel.y - 8);
    ctx.lineTo(tel.x, tel.y + 8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEmbersAndPickups(ctx, state) {
  for (let i = 0; i < state.embers.length; i += 1) {
    const e = state.embers[i];
    const fade = e.life < 1.5 ? Math.max(0.2, e.life / 1.5) : 1;
    const pulse = 1 + Math.sin(e.pulse) * 0.18;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(e.x, e.y);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 14 * pulse);
    glow.addColorStop(0, 'rgba(255, 220, 110, 0.85)');
    glow.addColorStop(1, 'rgba(255, 130, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.emberGlow;
    ctx.beginPath();
    ctx.moveTo(0, -6 * pulse);
    ctx.lineTo(5 * pulse, 0);
    ctx.lineTo(0, 6 * pulse);
    ctx.lineTo(-5 * pulse, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.pickups.length; i += 1) {
    const p = state.pickups[i];
    const bob = Math.sin(p.bobPhase) * 3.5;
    const color = p.kind === 'oil' ? PALETTE.lanternWarm : p.kind === 'prism' ? PALETTE.prismCyan : PALETTE.flareGold;
    const label = p.kind === 'oil' ? 'OIL' : p.kind === 'prism' ? 'PRISM' : 'FLARE';

    ctx.save();
    ctx.translate(p.x, p.y + bob);
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    aura.addColorStop(0, color + '88');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0d1322';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    if (p.kind === 'oil') {
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.quadraticCurveTo(7, 1, 0, 8);
      ctx.quadraticCurveTo(-7, 1, 0, -8);
      ctx.fill();
    } else if (p.kind === 'prism') {
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(9, 6);
      ctx.lineTo(-9, 6);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      for (let s = 0; s < 8; s += 1) {
        const ang = (s / 8) * Math.PI * 2;
        const rad = s % 2 === 0 ? 10 : 4;
        if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.font = '800 10px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -p.radius - 7);
    ctx.restore();
  }
}

function drawDashTrail(ctx, player) {
  if (player.trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < player.trail.length - 1; i += 1) {
    const a = player.trail[i];
    const b = player.trail[i + 1];
    const alpha = Math.max(0, Math.min(1, a.life / PLAYER_CFG.dashTrailDuration));
    ctx.strokeStyle = `rgba(255, 224, 130, ${alpha * 0.38})`;
    ctx.lineWidth = 24 * alpha;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 248, 215, ${alpha * 0.85})`;
    ctx.lineWidth = 8 * alpha;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const player = state.player;
  if (player.invulnTimer > 0 && Math.floor(state.time * 18) % 2 === 0 && player.dashTimer <= 0) {
    // Flicker softly during i-frames
  }

  ctx.save();
  ctx.translate(player.x, player.y);

  // Subtle aim line
  ctx.save();
  ctx.rotate(player.aimAngle);
  ctx.strokeStyle = player.prismTimer > 0 ? 'rgba(68, 240, 232, 0.34)' : 'rgba(255, 215, 120, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 6]);
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(74, 0);
  ctx.stroke();
  ctx.restore();

  // Coat & shoulders
  ctx.rotate(player.aimAngle);
  ctx.fillStyle = player.hitFlash > 0.2 ? '#ffffff' : '#1b2438';
  ctx.strokeStyle = player.prismTimer > 0 ? PALETTE.prismCyan : PALETTE.brassBright;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass hat brim / shoulder crest
  ctx.fillStyle = '#0e1320';
  ctx.beginPath();
  ctx.arc(-2, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Hand-held glowing lantern in front
  ctx.fillStyle = player.prismTimer > 0 ? PALETTE.prismCyan : PALETTE.lanternHot;
  ctx.shadowColor = player.prismTimer > 0 ? PALETTE.prismCyan : PALETTE.lanternWarm;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(player.radius + 3, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemies(ctx, state) {
  for (let i = 0; i < state.enemies.length; i += 1) {
    const e = state.enemies[i];
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === 'gloomling') {
      const ang = Math.atan2(state.player.y - e.y, state.player.x - e.x);
      ctx.rotate(ang);
      ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : PALETTE.gloomDark;
      ctx.strokeStyle = PALETTE.gloomCore;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.radius + 3, 0);
      ctx.lineTo(-e.radius * 0.5, -e.radius * 0.9);
      ctx.lineTo(-e.radius, 0);
      ctx.lineTo(-e.radius * 0.5, e.radius * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.gloomEye;
      ctx.beginPath();
      ctx.arc(5, -4, 2.6, 0, Math.PI * 2);
      ctx.arc(5, 4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'wisp') {
      ctx.rotate(e.age * 4);
      ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : PALETTE.wispDark;
      ctx.strokeStyle = PALETTE.wispCore;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 3);
      ctx.lineTo(e.radius, 0);
      ctx.lineTo(0, e.radius + 3);
      ctx.lineTo(-e.radius, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.wispCore;
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'brute') {
      // Charge telegraph line
      if (e.chargeCooldown < 0.7 && e.chargeTimer <= 0) {
        const ang = Math.atan2(state.player.y - e.y, state.player.x - e.x);
        ctx.save();
        ctx.rotate(ang);
        ctx.strokeStyle = 'rgba(255, 70, 85, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(e.radius + 95, 0);
        ctx.stroke();
        ctx.restore();
      }

      ctx.rotate(e.spinAngle * 0.3);
      ctx.fillStyle = e.hitFlash > 0.2 ? '#ffffff' : PALETTE.brutePlate;
      ctx.strokeStyle = PALETTE.bruteCore;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s < 8; s += 1) {
        const a = (s / 8) * Math.PI * 2;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.bruteCore;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'boss') {
      const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, e.radius + 36);
      aura.addColorStop(0, e.phase === 2 ? 'rgba(255, 47, 85, 0.42)' : 'rgba(155, 77, 255, 0.35)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius + 36, 0, Math.PI * 2);
      ctx.fill();

      // Outer rotating gear ring
      ctx.save();
      ctx.rotate(e.spinAngle);
      ctx.fillStyle = PALETTE.bossShell;
      ctx.strokeStyle = e.hitFlash > 0.2 ? '#fff4d2' : e.phase === 2 ? PALETTE.bossCrimson : PALETTE.bossBrass;
      ctx.lineWidth = e.hitFlash > 0.2 ? 5 : 3.5;
      ctx.beginPath();
      for (let k = 0; k < 16; k += 1) {
        const a = (k / 16) * Math.PI * 2;
        const r = k % 2 === 0 ? e.radius + 6 : e.radius - 7;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      if (e.hitFlash > 0.2) {
        ctx.fillStyle = `rgba(255, 240, 200, ${e.hitFlash * 0.28})`;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      // Inner counter-rotating octagon
      ctx.save();
      ctx.rotate(-e.spinAngle * 1.4);
      ctx.strokeStyle = PALETTE.brassBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2;
        const r = e.radius * 0.58;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      // Glowing furnace core eye
      ctx.fillStyle = e.phase === 2 ? PALETTE.bossCrimson : PALETTE.gloomCore;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Health bar above damaged brutes
    if (e.type === 'brute' && e.hp < e.maxHp) {
      const pct = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(-18, -e.radius - 10, 36, 4);
      ctx.fillStyle = PALETTE.bruteCore;
      ctx.fillRect(-18, -e.radius - 10, 36 * pct, 4);
    }

    ctx.restore();
  }
}

function drawProjectiles(ctx, state) {
  for (let i = 0; i < state.projectiles.length; i += 1) {
    const p = state.projectiles[i];
    ctx.save();
    if (p.owner === 'player') {
      const ang = Math.atan2(p.vy, p.vx);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, p.radius * 3.1);
      glow.addColorStop(0, p.color);
      glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Comet wake
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.radius * 1.4, 0);
      ctx.lineTo(-p.radius * 2.4, -p.radius * 0.65);
      ctx.lineTo(-p.radius * 1.6, 0);
      ctx.lineTo(-p.radius * 2.4, p.radius * 0.65);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(1, 0, p.radius * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawParticlesAndRain(ctx, state) {
  for (let i = 0; i < state.particles.length; i += 1) {
    const pt = state.particles[i];
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < state.texts.length; i += 1) {
    const t = state.texts[i];
    const alpha = Math.max(0, t.life / t.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `800 ${t.size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.fillStyle = '#070910';
    ctx.fillText(t.text, t.x + 1.5, t.y + 1.5);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }

  // Diagonal noir rain streaks
  ctx.save();
  ctx.strokeStyle = PALETTE.rain;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < state.rain.length; i += 1) {
    const r = state.rain[i];
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x - 4, r.y + r.len);
  }
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = Math.max(1, canvas.clientWidth || ARENA.width);
    const ch = Math.max(1, canvas.clientHeight || ARENA.height);
    const targetW = Math.round(cw * dpr);
    const targetH = Math.round(ch * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  function draw(state, screen, best) {
    resize();
    const scaleX = canvas.width / ARENA.width;
    const scaleY = canvas.height / ARENA.height;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (canvas.width - ARENA.width * scale) * 0.5;
    const offsetY = (canvas.height - ARENA.height * scale) * 0.5;

    ctx.save();
    ctx.fillStyle = '#05070d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    ctx.beginPath();
    ctx.rect(0, 0, ARENA.width, ARENA.height);
    ctx.clip();

    // Screen shake offset during active gameplay
    if (state.shake > 0.2 && screen === SCREEN_PLAY) {
      const sx = Math.sin(state.time * 57) * state.shake;
      const sy = Math.cos(state.time * 49) * state.shake;
      ctx.translate(sx, sy);
    }

    drawCityAndStreet(ctx, state);
    drawPlayerLightPool(ctx, state);
    drawTelegraphs(ctx, state);
    drawEmbersAndPickups(ctx, state);
    drawDashTrail(ctx, state.player);
    drawEnemies(ctx, state);
    if (screen !== SCREEN_TITLE || state.player.lives > 0) drawPlayer(ctx, state);
    drawProjectiles(ctx, state);
    drawParticlesAndRain(ctx, state);

    // Screen flashes (flare gold / hurt crimson)
    if (state.flareFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 245, 175, ${state.flareFlash * 0.45})`;
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    }
    if (state.damageFlash > 0.01) {
      ctx.fillStyle = `rgba(255, 45, 75, ${state.damageFlash * 0.34})`;
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    }

    ctx.restore();

    // Draw crisp unshaken HUD in 1280x720 logical space
    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    drawHudAndScreens(ctx, state, screen, best);
    ctx.restore();
  }

  return { draw };
}

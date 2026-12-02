// render.js — drawing the arena and every sprite. The visual signature:
// a salt-crystal lattice floor, one bold silhouette per bolt kind, a white
// rim plus chevron on the nearest threat, and the glowing mirror wedge.

import { ARENA, BOLT_KINDS, VIEW_H, VIEW_W, WEDGE } from './config.js';
import { nearestThreatBolt } from './bolts.js';
import { wedgeHalfAngle } from './parry.js';
import { drawSaltFractureEffects, drawScorePopups, drawSparkParticles } from './fx-fracture.js';

export function drawWholeScene(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const dx = (Math.random() - 0.5) * state.shake;
    const dy = (Math.random() - 0.5) * state.shake;
    ctx.translate(dx, dy);
  }
  drawSaltLatticeArena(ctx, state);
  drawLanceTelegraphs(ctx, state);
  drawSentries(ctx, state);
  if (state.boss) drawBossGlazier(ctx, state);
  drawBolts(ctx, state);
  drawSaltFractureEffects(ctx, state);
  drawMirrorWedge(ctx, state);
  drawPlayerMirrorShard(ctx, state);
  drawSparkParticles(ctx, state);
  drawScorePopups(ctx, state);
  ctx.restore();
}

export function drawSaltLatticeArena(ctx, state) {
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#121a3a';
  ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
  ctx.clip();
  ctx.strokeStyle = 'rgba(103,232,249,0.08)';
  ctx.lineWidth = 1;
  const step = 56;
  for (let x = ARENA.x0 - step; x < ARENA.x1 + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y0);
    ctx.lineTo(x + (ARENA.y1 - ARENA.y0), ARENA.y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y0);
    ctx.lineTo(x - (ARENA.y1 - ARENA.y0), ARENA.y1);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(640, 415, 60, 640, 415, 620);
  glow.addColorStop(0, 'rgba(103,232,249,0.10)');
  glow.addColorStop(1, 'rgba(103,232,249,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
  ctx.restore();

  ctx.strokeStyle = '#e8f6ff';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x0, ARENA.y0, ARENA.x1 - ARENA.x0, ARENA.y1 - ARENA.y0);
}

export function drawLanceTelegraphs(ctx, state) {
  for (const tele of state.telegraphs) {
    const pulse = 0.45 + 0.35 * Math.sin(state.time * 30);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = '#f8f9fa';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(tele.x, tele.y);
    ctx.lineTo(tele.x + Math.cos(tele.angle) * 900, tele.y + Math.sin(tele.angle) * 900);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f8f9fa';
    ctx.font = '900 15px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LANCE!', tele.x + Math.cos(tele.angle) * 70, tele.y + Math.sin(tele.angle) * 70 - 8);
    ctx.restore();
  }
}

export function drawSentries(ctx, state) {
  for (const sentry of state.enemies) {
    const color = BOLT_KINDS[sentry.kind].color;
    ctx.save();
    ctx.translate(sentry.x, sentry.y);
    if (sentry.telegraphTimer > 0) {
      ctx.strokeStyle = color;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, sentry.radius + 7 + Math.sin(state.time * 24) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.rotate(state.time * 0.6 + sentry.bobPhase);
    ctx.fillStyle = sentry.hitFlash > 0 ? '#ffffff' : '#1e2a52';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * sentry.radius;
      const py = Math.sin(a) * sentry.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.rotate(-(state.time * 0.6 + sentry.bobPhase));
    ctx.fillStyle = color;
    drawBoltKindGlyph(ctx, sentry.kind, 0, 0, 0.62);
    ctx.restore();
  }
}

export function drawBossGlazier(ctx, state) {
  const boss = state.boss;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(boss.spin);
  ctx.fillStyle = boss.hitFlash > 0 ? '#ffffff' : '#2a1e52';
  ctx.strokeStyle = '#c77dff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = boss.radius * (i % 2 === 0 ? 1 : 0.78);
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-boss.spin);
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = '900 16px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('THE GLAZIER', boss.x, boss.y + boss.radius + 24);
  ctx.restore();
}

export function drawBolts(ctx, state) {
  const threat = nearestThreatBolt(state);
  for (const bolt of state.bolts) {
    if (bolt.dead) continue;
    ctx.save();
    ctx.translate(bolt.x, bolt.y);
    const heading = Math.atan2(bolt.vy, bolt.vx);
    ctx.rotate(heading);
    if (bolt.friendly) {
      ctx.shadowColor = '#a5f3fc';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#e0fbff';
      ctx.strokeStyle = '#67e8f9';
    } else {
      ctx.fillStyle = BOLT_KINDS[bolt.kind].color;
      ctx.strokeStyle = BOLT_KINDS[bolt.kind].color;
    }
    drawBoltKindGlyph(ctx, bolt.kind, 0, 0, 1);
    ctx.restore();
    if (bolt === threat && state.mode === 'play') {
      drawNearestThreatRim(ctx, state, bolt);
    }
  }
}

export function drawBoltKindGlyph(ctx, kind, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 3;
  if (kind === 'needle') {
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-12, -5);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'orb') {
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shard') {
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(0, -10);
    ctx.lineTo(-15, 0);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'seeker') {
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-8, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'splitter') {
    ctx.beginPath();
    ctx.arc(-6, -6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, 6, 7.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'lance') {
    ctx.fillRect(-24, -4.5, 48, 9);
    ctx.beginPath();
    ctx.moveTo(24, -9);
    ctx.lineTo(38, 0);
    ctx.lineTo(24, 9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawNearestThreatRim(ctx, state, bolt) {
  const pulse = 3 + Math.sin(state.time * 10) * 1.6;
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(bolt.x, bolt.y, bolt.radius + 9 + pulse, 0, Math.PI * 2);
  ctx.stroke();
  // Chevron above the threat, pointing down at it.
  const cy = bolt.y - bolt.radius - 26 - pulse;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(bolt.x - 11, cy);
  ctx.lineTo(bolt.x + 11, cy);
  ctx.lineTo(bolt.x, cy + 12);
  ctx.closePath();
  ctx.fill();
  ctx.font = '900 13px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(5,7,15,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeText('NEAREST', bolt.x, cy - 5);
  ctx.fillText('NEAREST', bolt.x, cy - 5);
  ctx.restore();
}

export function drawMirrorWedge(ctx, state) {
  const player = state.player;
  const angles = [player.aimAngle];
  if (state.upgradesOwned['second-wedge']) angles.push(player.aimAngle + Math.PI);
  const active = player.parryTimer > 0 || state.shotGlow;
  for (const angle of angles) {
    const half = wedgeHalfAngle(state);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.arc(0, 0, WEDGE.reach, -half, half);
    ctx.closePath();
    ctx.fillStyle = active ? 'rgba(165,243,252,0.38)' : 'rgba(103,232,249,0.13)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffffff' : 'rgba(165,243,252,0.75)';
    ctx.lineWidth = active ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, WEDGE.reach, -half, half);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawPlayerMirrorShard(ctx, state) {
  const player = state.player;
  const blinking = player.invulnTimer > 0 && Math.floor(state.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.aimAngle);
  ctx.globalAlpha = blinking ? 0.35 : 1;
  ctx.shadowColor = '#67e8f9';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#f0fdff';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(25, 0);
  ctx.lineTo(0, -16);
  ctx.lineTo(-20, 0);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.arc(3, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

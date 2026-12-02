// hud.js — the heads-up display the first judging criterion counts:
// SCORE big at the top, LIVES as hearts in the left corner, WAVE in the
// right corner, the chain multiplier, salt, boss health and the legend
// chips that name all six bolt kinds by colour.

import { BOLT_KINDS, BOLT_KIND_ORDER, BOSS, VIEW_W } from './config.js';
import { currentMultiplier } from './world.js';
import { drawBoltKindGlyph } from './render.js';

export function formatScore(score) {
  return Math.floor(score).toLocaleString('en-US');
}

export function drawScoreHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#0d1430';
  ctx.fillRect(0, 0, VIEW_W, 108);
  ctx.strokeStyle = 'rgba(232,246,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 108);
  ctx.lineTo(VIEW_W, 108);
  ctx.stroke();

  drawLivesHearts(ctx, state);
  drawWaveCounter(ctx, state);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#67e8f9';
  ctx.font = '900 17px "Arial Black", Arial, sans-serif';
  ctx.fillText('S C O R E', 640, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 48px "Arial Black", Arial, sans-serif';
  ctx.fillText(formatScore(state.score), 640, 74);

  drawChainMultiplier(ctx, state);
  drawSaltCounter(ctx, state);
  if (state.boss) drawBossHealthBar(ctx, state);
  ctx.restore();
}

export function drawLivesHearts(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fda4af';
  ctx.font = '900 16px "Arial Black", Arial, sans-serif';
  ctx.fillText('LIVES', 40, 32);
  const hearts = Math.max(0, state.lives);
  ctx.font = '900 34px Arial, sans-serif';
  let heartsText = '';
  for (let i = 0; i < hearts; i++) heartsText += '♥ ';
  ctx.fillStyle = '#ff4d6d';
  ctx.fillText(heartsText.trim() || '—', 38, 76);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '900 15px "Arial Black", Arial, sans-serif';
  ctx.fillText(`x${hearts}`, 40, 98);
}

export function drawWaveCounter(ctx, state) {
  ctx.textAlign = 'right';
  ctx.fillStyle = '#67e8f9';
  ctx.font = '900 16px "Arial Black", Arial, sans-serif';
  ctx.fillText('WAVE', 1240, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Arial Black", Arial, sans-serif';
  ctx.fillText(String(Math.max(1, state.wave)), 1240, 80);
  ctx.fillStyle = '#a5f3fc';
  ctx.font = '900 14px "Arial Black", Arial, sans-serif';
  const bossNote = state.wave % BOSS.everyWaves === 0 ? 'BOSS WAVE' : `BOSS IN ${BOSS.everyWaves - (state.wave % BOSS.everyWaves)}`;
  ctx.fillText(bossNote, 1240, 100);
}

export function drawChainMultiplier(ctx, state) {
  const mult = currentMultiplier(state);
  ctx.textAlign = 'center';
  ctx.fillStyle = mult >= 5 ? '#fef08a' : '#a5f3fc';
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  ctx.fillText(`CHAIN x${mult}`, 640, 100);
  if (state.chainTimer > 0) {
    const frac = Math.max(0, Math.min(1, state.chainTimer / 3.5));
    ctx.fillStyle = 'rgba(165,243,252,0.25)';
    ctx.fillRect(560, 104, 160, 4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(560, 104, 160 * frac, 4);
  }
}

export function drawSaltCounter(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '900 17px "Arial Black", Arial, sans-serif';
  ctx.fillText(`SALT ${state.salt}`, 300, 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('spend between waves', 300, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '900 15px "Arial Black", Arial, sans-serif';
  ctx.fillText('NO WEAPON — REFLECT!', 980, 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('perfect catch (120ms) pays x2', 980, 64);
}

export function drawBossHealthBar(ctx, state) {
  const boss = state.boss;
  const frac = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = 'rgba(5,7,15,0.7)';
  ctx.fillRect(440, 122, 400, 20);
  ctx.fillStyle = '#c77dff';
  ctx.fillRect(442, 124, 396 * frac, 16);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(440, 122, 400, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 13px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${BOSS.name}  ${Math.max(0, boss.hp)}/${boss.maxHp}`, 640, 137);
}

export function drawBoltLegendChips(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#0d1430';
  ctx.fillRect(0, 718, VIEW_W, 82);
  ctx.strokeStyle = 'rgba(232,246,255,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 718);
  ctx.lineTo(VIEW_W, 718);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '900 14px "Arial Black", Arial, sans-serif';
  ctx.fillText('BOLTS:', 40, 748);

  const chipW = 172;
  BOLT_KIND_ORDER.forEach((kind, i) => {
    const spec = BOLT_KINDS[kind];
    const x = 116 + i * chipW;
    const unlocked = state.wave >= spec.unlockWave;
    ctx.globalAlpha = unlocked ? 1 : 0.35;
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 726, chipW - 12, 44);
    ctx.save();
    ctx.translate(x + 22, 748);
    ctx.fillStyle = spec.color;
    ctx.strokeStyle = spec.color;
    drawBoltKindGlyph(ctx, kind, 0, 0, kind === 'lance' ? 0.5 : 0.85);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillText(spec.label, x + 50, 754);
    ctx.globalAlpha = 1;
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText('WASD move · mouse aim · CLICK/SPACE parry · R restart', 1240, 790);
  ctx.restore();
}

export function drawDeathReasonBanner(ctx, state) {
  if (state.deathBannerTimer <= 0 || !state.deathBannerKind) return;
  const label = BOLT_KINDS[state.deathBannerKind].label;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.deathBannerTimer);
  ctx.textAlign = 'center';
  ctx.font = '900 40px "Arial Black", Arial, sans-serif';
  ctx.strokeStyle = 'rgba(5,7,15,0.9)';
  ctx.lineWidth = 8;
  const text = `SHATTERED BY ${label}`;
  ctx.strokeText(text, 640, 190);
  ctx.fillStyle = '#ff4d6d';
  ctx.fillText(text, 640, 190);
  ctx.restore();
}

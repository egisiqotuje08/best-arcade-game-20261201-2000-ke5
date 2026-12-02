// screens.js — the title screen, the between-wave upgrade draft (three cards
// with visible salt costs) and the game-over screen with the final score.

import { VIEW_H, VIEW_W } from './config.js';
import { formatScore } from './hud.js';

export function drawTitleScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 92px "Arial Black", Arial, sans-serif';
  ctx.fillText('SALT MIRROR', 640, 250);
  ctx.fillStyle = '#67e8f9';
  ctx.font = '900 26px "Arial Black", Arial, sans-serif';
  ctx.fillText('PARRY-ONLY ARENA — YOU HAVE NO WEAPON', 640, 298);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '700 21px Arial, sans-serif';
  ctx.fillText('Reflect every bolt with your mirror wedge. Catch it in the last 120ms', 640, 356);
  ctx.fillText('for a PERFECT parry that pays x2 and cracks the salt-glass.', 640, 386);
  ctx.fillText('Chain reflections to x8. Graze close bolts for bonus. Boss every 5 waves.', 640, 426);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) ctx.fillText('CLICK OR PRESS ENTER TO PLAY', 640, 500);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 17px Arial, sans-serif';
  ctx.fillText('WASD / arrows move · mouse aims the wedge · CLICK or SPACE parries · R restarts instantly', 640, 548);
  ctx.restore();
}

export function draftCardRect(index) {
  const cardW = 300;
  const cardH = 220;
  const gap = 36;
  const totalW = cardW * 3 + gap * 2;
  const x = (VIEW_W - totalW) / 2 + index * (cardW + gap);
  return { x, y: 300, w: cardW, h: cardH };
}

export function drawUpgradeDraftScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px "Arial Black", Arial, sans-serif';
  ctx.fillText(`WAVE ${state.wave} CLEARED`, 640, 190);
  ctx.fillStyle = '#67e8f9';
  ctx.font = '900 24px "Arial Black", Arial, sans-serif';
  ctx.fillText('CHOOSE 1 UPGRADE', 640, 232);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 20px "Arial Black", Arial, sans-serif';
  ctx.fillText(`YOU HOLD ${state.salt} SALT`, 640, 266);

  state.draftOffers.forEach((offer, i) => {
    const rect = draftCardRect(i);
    const affordable = state.salt >= offer.cost;
    ctx.fillStyle = affordable ? '#16224d' : '#10162e';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = affordable ? '#67e8f9' : '#475569';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = affordable ? '#ffffff' : '#94a3b8';
    ctx.font = '900 25px "Arial Black", Arial, sans-serif';
    wrapCenteredText(ctx, offer.name, rect.x + rect.w / 2, rect.y + 58, rect.w - 32, 30);
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillStyle = affordable ? '#cbd5e1' : '#64748b';
    wrapCenteredText(ctx, offer.blurb, rect.x + rect.w / 2, rect.y + 118, rect.w - 36, 24);
    ctx.fillStyle = affordable ? '#fef08a' : '#ff4d6d';
    ctx.font = '900 28px "Arial Black", Arial, sans-serif';
    ctx.fillText(`${offer.cost} SALT`, rect.x + rect.w / 2, rect.y + 182);
    ctx.fillStyle = '#67e8f9';
    ctx.font = '900 16px "Arial Black", Arial, sans-serif';
    ctx.fillText(`PRESS ${i + 1}`, rect.x + rect.w / 2, rect.y + 208);
  });

  ctx.fillStyle = '#e8f6ff';
  ctx.font = '900 19px "Arial Black", Arial, sans-serif';
  ctx.fillText('SKIP: +20 SALT (PRESS 4)', 640, 580);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 16px Arial, sans-serif';
  ctx.fillText(`Next: WAVE ${state.wave + 1}${(state.wave + 1) % 5 === 0 ? ' — THE GLAZIER RETURNS' : ''}`, 640, 616);
  ctx.restore();
}

export function wrapCenteredText(ctx, text, centerX, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, centerX, startY + i * lineHeight));
}

export function drawGameOverScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '900 76px "Arial Black", Arial, sans-serif';
  ctx.fillText('GAME OVER', 640, 210);
  ctx.fillStyle = '#67e8f9';
  ctx.font = '900 22px "Arial Black", Arial, sans-serif';
  ctx.fillText('FINAL SCORE', 640, 278);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 96px "Arial Black", Arial, sans-serif';
  ctx.fillText(formatScore(state.score), 640, 378);
  if (state.killerKind) {
    ctx.fillStyle = '#ff4d6d';
    ctx.font = '900 30px "Arial Black", Arial, sans-serif';
    ctx.fillText(`SHATTERED BY ${state.killerKind.toUpperCase()}`, 640, 442);
  }
  ctx.fillStyle = '#e8f6ff';
  ctx.font = '700 20px Arial, sans-serif';
  ctx.fillText(`Reached WAVE ${state.wave} · best CHAIN x${state.bestChainMultiplier} · ${state.stats.perfects} perfect parries · ${state.stats.grazes} grazes`, 640, 492);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 26px "Arial Black", Arial, sans-serif';
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) ctx.fillText('PRESS R FOR INSTANT RESTART', 640, 560);
  ctx.restore();
}

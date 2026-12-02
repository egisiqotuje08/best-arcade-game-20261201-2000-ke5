// enemies.js — the salt sentries that shoot bolts at the player, and
// THE GLAZIER, the boss that arrives every fifth wave with a three-beat pattern.

import { ARENA, BOLT_KINDS, BOSS, kindsUnlockedAtWave } from './config.js';
import { rngRange, rngPick } from './rng.js';
import { spawnBoltToward, spawnLanceTelegraph } from './bolts.js';

export function spawnWaveSentries(state, count) {
  const rng = state.rng;
  const kinds = kindsUnlockedAtWave(state.wave);
  const sentries = [];
  const centerX = (ARENA.x0 + ARENA.x1) / 2;
  const centerY = (ARENA.y0 + ARENA.y1) / 2;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rngRange(rng, -0.12, 0.12);
    const ringX = Math.min(ARENA.x1 - 60, Math.max(ARENA.x0 + 60, centerX + Math.cos(angle) * rngRange(rng, 430, 540)));
    const ringY = Math.min(ARENA.y1 - 50, Math.max(ARENA.y0 + 50, centerY + Math.sin(angle) * rngRange(rng, 210, 270)));
    const kind = kinds[i % kinds.length];
    sentries.push({
      x: ringX,
      y: ringY,
      baseX: ringX,
      baseY: ringY,
      radius: 20,
      hp: state.wave >= 7 && i % 3 === 0 ? 2 : 1,
      kind,
      fireTimer: rngRange(rng, 0.5, 2.2),
      fireInterval: Math.max(1.35, rngRange(rng, 1.7, 2.7) - state.wave * 0.05),
      telegraphTimer: 0,
      bobPhase: rngRange(rng, 0, Math.PI * 2),
      hitFlash: 0,
    });
  }
  return sentries;
}

export function updateSentries(state, dt) {
  for (const sentry of state.enemies) {
    sentry.bobPhase += dt * 1.6;
    sentry.y = sentry.baseY + Math.sin(sentry.bobPhase) * 5;
    if (sentry.hitFlash > 0) sentry.hitFlash -= dt;
    sentry.fireTimer -= dt;
    if (sentry.fireTimer <= 0.3 && sentry.telegraphTimer === 0) sentry.telegraphTimer = 0.3;
    if (sentry.telegraphTimer > 0) sentry.telegraphTimer -= dt;
    if (sentry.fireTimer <= 0) {
      sentry.fireTimer = sentry.fireInterval * rngRange(state.rng, 0.85, 1.2);
      sentry.telegraphTimer = 0;
      fireSentryBolt(state, sentry);
    }
  }
}

export function fireSentryBolt(state, sentry) {
  const player = state.player;
  if (sentry.kind === 'lance') {
    spawnLanceTelegraph(state, sentry.x, sentry.y, player.x, player.y);
    return;
  }
  spawnBoltToward(state, sentry.x, sentry.y, player.x, player.y, sentry.kind, false);
  if (sentry.kind === 'orb' && state.wave >= 6) {
    // Late orbs arrive as a readable pair, offset either side of the aim line.
    const angle = Math.atan2(player.y - sentry.y, player.x - sentry.x);
    spawnBoltToward(state, sentry.x, sentry.y,
      player.x + Math.cos(angle + Math.PI / 2) * 90,
      player.y + Math.sin(angle + Math.PI / 2) * 90, 'orb', false);
  }
}

export function spawnBossGlazier(state) {
  return {
    x: 640,
    y: ARENA.y0 + 84,
    radius: BOSS.radius,
    hp: BOSS.baseHp + Math.floor(state.wave / BOSS.everyWaves - 1) * 10,
    maxHp: BOSS.baseHp + Math.floor(state.wave / BOSS.everyWaves - 1) * 10,
    beat: 0, // 0 ring burst, 1 spiral, 2 charge
    beatTimer: 2.4,
    spiralTimer: 0,
    spiralAngle: 0,
    chargeTargetX: 640,
    chargeTargetY: 300,
    charging: false,
    hitFlash: 0,
    spin: 0,
  };
}

export function updateBossGlazier(state, dt) {
  const boss = state.boss;
  if (!boss) return;
  const player = state.player;
  boss.spin += dt * 0.7;
  if (boss.hitFlash > 0) boss.hitFlash -= dt;
  boss.beatTimer -= dt;

  if (boss.beat === 0) {
    // Ring burst: a full circle of orbs with one readable gap toward the player.
    boss.x += (640 - boss.x) * dt * 1.5;
    boss.y += (ARENA.y0 + 84 - boss.y) * dt * 1.5;
    if (boss.beatTimer <= 0) {
      fireBossRingBurst(state, boss);
      boss.beat = 1;
      boss.beatTimer = 2.6;
      boss.spiralTimer = 0;
    }
  } else if (boss.beat === 1) {
    // Spiral: two needle arms winding outward.
    boss.spiralTimer -= dt;
    boss.spiralAngle += dt * 3.4;
    if (boss.spiralTimer <= 0) {
      boss.spiralTimer = 0.16;
      for (const offset of [0, Math.PI]) {
        const a = boss.spiralAngle + offset;
        spawnBoltToward(state, boss.x, boss.y, boss.x + Math.cos(a) * 100, boss.y + Math.sin(a) * 100, 'needle', false);
      }
    }
    if (boss.beatTimer <= 0) {
      boss.beat = 2;
      boss.beatTimer = 2.2;
      boss.charging = false;
      boss.chargeTargetX = player.x;
      boss.chargeTargetY = player.y;
      spawnLanceTelegraph(state, boss.x, boss.y, player.x, player.y);
    }
  } else {
    // Charge: the Glazier slides at the telegraphed point, shedding seekers.
    if (!boss.charging && boss.beatTimer < 1.7) boss.charging = true;
    if (boss.charging) {
      const dx = boss.chargeTargetX - boss.x;
      const dy = boss.chargeTargetY - boss.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = 330;
      boss.x += (dx / dist) * speed * dt;
      boss.y += (dy / dist) * speed * dt;
      if (state.rng() < dt * 2.2) {
        spawnBoltToward(state, boss.x, boss.y, player.x, player.y, 'seeker', false);
      }
    }
    if (boss.beatTimer <= 0) {
      boss.beat = 0;
      boss.beatTimer = 2.4;
    }
  }
}

export function fireBossRingBurst(state, boss) {
  const gapAngle = Math.atan2(state.player.y - boss.y, state.player.x - boss.x);
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    let diff = Math.abs(a - gapAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.42) continue; // the readable gap
    spawnBoltToward(state, boss.x, boss.y, boss.x + Math.cos(a) * 100, boss.y + Math.sin(a) * 100, 'orb', false);
  }
}

export function damageSentry(state, sentry, damage) {
  sentry.hp -= damage;
  sentry.hitFlash = 0.12;
  return sentry.hp <= 0;
}

export function sentryKindColor(sentry) {
  return BOLT_KINDS[sentry.kind].color;
}

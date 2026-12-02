// parry.js — the heart of SALT MIRROR: the player has no weapon, only a
// mirror wedge. Catching a bolt in the wedge reflects it; catching it inside
// the 120 ms "kiss band" is a perfect parry that pays double and cracks the
// salt-glass fracture effect. Grazes and the chain multiplier pay for risk.

import { BOLT_KINDS, PLAYER, SCORE, WEDGE } from './config.js';
import { addScore, bumpChain, currentMultiplier, resetChain } from './world.js';
import { nearestEnemyTo } from './bolts.js';
import { spawnSaltFractureEffect, spawnScorePopup, spawnSparkBurst } from './fx-fracture.js';
import { playGrazeSound, playKillSound, playParrySound, playPerfectParrySound } from './audio.js';

export function wedgeHalfAngle(state) {
  return WEDGE.halfAngle * (state.upgradesOwned['wide-mirror'] ? 1.25 : 1);
}

export function perfectWindowMs(state) {
  return state.upgradesOwned['long-kiss'] ? 170 : WEDGE.perfectWindowMs;
}

export function tryStartParry(state) {
  const player = state.player;
  if (player.parryCooldown > 0 || state.mode !== 'play') return false;
  player.parryTimer = WEDGE.activeSeconds;
  player.parryCooldown = WEDGE.cooldownSeconds;
  return true;
}

export function angleDifference(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function boltInsideWedge(state, bolt, wedgeAngle) {
  const player = state.player;
  const dx = bolt.x - player.x;
  const dy = bolt.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist > WEDGE.reach + bolt.radius + 8) return false;
  const boltAngle = Math.atan2(dy, dx);
  return angleDifference(boltAngle, wedgeAngle) <= wedgeHalfAngle(state);
}

export function isPerfectParryMoment(state, bolt) {
  const player = state.player;
  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  const speed = Math.hypot(bolt.vx, bolt.vy);
  const kissBand = PLAYER.radius + speed * (perfectWindowMs(state) / 1000);
  return dist <= kissBand;
}

export function reflectBoltWithMirrorWedge(state, bolt) {
  const player = state.player;
  const perfect = isPerfectParryMoment(state, bolt);
  const target = nearestEnemyTo(state, bolt.x, bolt.y);
  const heavy = state.upgradesOwned['heavy-reflect'] ? 1.25 : 1;
  const reflectSpeed = Math.max(580, Math.hypot(bolt.vx, bolt.vy) * 1.7) * heavy;
  let angle;
  if (target) {
    angle = Math.atan2(target.y - bolt.y, target.x - bolt.x);
  } else {
    angle = player.aimAngle;
  }
  bolt.vx = Math.cos(angle) * reflectSpeed;
  bolt.vy = Math.sin(angle) * reflectSpeed;
  bolt.friendly = true;
  bolt.perfect = perfect;
  bolt.damage = perfect ? 2 : 1;
  if (state.upgradesOwned['heavy-reflect']) bolt.damage += 1;
  bolt.grazed = true;

  bumpChain(state);
  state.stats.reflects += 1;
  const mult = currentMultiplier(state);
  if (perfect) {
    state.stats.perfects += 1;
    const gained = addScore(state, SCORE.perfectBonus);
    spawnScorePopup(state, bolt.x, bolt.y - 18, `PERFECT +${gained} x2`, '#ffffff', 24);
    spawnSaltFractureEffect(state, bolt.x, bolt.y, player.aimAngle);
    state.hitStopTimer = 0.04;
    playPerfectParrySound();
    if (state.upgradesOwned['fracture-nova']) sprayFractureNovaShards(state, bolt);
  } else {
    const gained = addScore(state, SCORE.reflect);
    spawnScorePopup(state, bolt.x, bolt.y - 14, `+${gained}`, '#a5f3fc', 16);
    playParrySound();
  }
  spawnSparkBurst(state, bolt.x, bolt.y, '#e0fbff', perfect ? 14 : 7);
  return perfect;
}

export function sprayFractureNovaShards(state, sourceBolt) {
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + sourceBolt.spin;
    state.bolts.push({
      x: sourceBolt.x,
      y: sourceBolt.y,
      vx: Math.cos(angle) * 520,
      vy: Math.sin(angle) * 520,
      kind: 'shard',
      radius: BOLT_KINDS.shard.radius,
      friendly: true,
      age: 0,
      bouncesLeft: 0,
      splitDone: true,
      grazed: true,
      perfect: false,
      damage: 1,
      spin: angle,
    });
  }
}

export function updateParryAndCollisions(state, dt) {
  const player = state.player;
  if (player.parryTimer > 0) player.parryTimer -= dt;
  if (player.parryCooldown > 0) player.parryCooldown -= dt;
  if (player.invulnTimer > 0) player.invulnTimer -= dt;
  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) resetChain(state);
  }
  if (state.deathBannerTimer > 0) state.deathBannerTimer -= dt;

  const wedgeAngles = [player.aimAngle];
  if (state.upgradesOwned['second-wedge']) wedgeAngles.push(player.aimAngle + Math.PI);

  for (const bolt of state.bolts) {
    if (bolt.dead) continue;
    if (!bolt.friendly) {
      if (player.parryTimer > 0 && wedgeAngles.some((a) => boltInsideWedge(state, bolt, a))) {
        reflectBoltWithMirrorWedge(state, bolt);
        continue;
      }
      checkGrazeBonus(state, bolt);
      checkBoltHitsPlayer(state, bolt);
    } else {
      checkReflectedBoltHitsEnemies(state, bolt);
    }
  }
  state.bolts = state.bolts.filter((b) => !b.dead);
}

export function checkGrazeBonus(state, bolt) {
  if (bolt.grazed) return;
  const player = state.player;
  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  const radius = SCORE.grazeRadius + (state.upgradesOwned['graze-field'] ? 30 : 0);
  if (dist < radius && dist > PLAYER.radius + bolt.radius) {
    bolt.grazed = true;
    state.stats.grazes += 1;
    const base = SCORE.graze * (state.upgradesOwned['graze-field'] ? 2 : 1);
    const gained = addScore(state, base);
    spawnScorePopup(state, player.x, player.y - 30, `GRAZE +${gained}`, '#fef08a', 15);
    spawnSparkBurst(state, bolt.x, bolt.y, '#fef08a', 4);
    playGrazeSound();
  }
}

export function checkBoltHitsPlayer(state, bolt) {
  const player = state.player;
  const dist = Math.hypot(bolt.x - player.x, bolt.y - player.y);
  if (dist >= PLAYER.radius + bolt.radius * 0.75) return;
  bolt.dead = true;
  if (player.invulnTimer > 0) return;
  state.lives -= 1;
  state.deathBannerKind = bolt.kind;
  state.deathBannerTimer = 1.4;
  state.shake = 14;
  resetChain(state);
  player.invulnTimer = PLAYER.invulnSeconds;
  spawnSaltFractureEffect(state, player.x, player.y, Math.atan2(bolt.vy, bolt.vx));
  if (state.lives <= 0) {
    state.killerKind = bolt.kind;
    state.mode = 'gameover';
  }
}

export function checkReflectedBoltHitsEnemies(state, bolt) {
  for (const enemy of state.enemies) {
    const dist = Math.hypot(bolt.x - enemy.x, bolt.y - enemy.y);
    if (dist < enemy.radius + bolt.radius) {
      bolt.dead = true;
      enemy.hp -= bolt.damage;
      enemy.hitFlash = 0.12;
      if (enemy.hp <= 0) killSentry(state, enemy, bolt);
      return;
    }
  }
  if (state.boss) {
    const boss = state.boss;
    const dist = Math.hypot(bolt.x - boss.x, bolt.y - boss.y);
    if (dist < boss.radius + bolt.radius) {
      bolt.dead = true;
      boss.hp -= bolt.damage;
      boss.hitFlash = 0.12;
      const gained = addScore(state, SCORE.bossHit * (bolt.perfect ? 2 : 1));
      spawnScorePopup(state, boss.x, boss.y - boss.radius - 10, `+${gained}`, '#ffffff', 17);
      if (boss.hp <= 0) killBoss(state, bolt);
    }
  }
}

export function killSentry(state, enemy, bolt) {
  const spec = BOLT_KINDS[enemy.kind];
  const gained = addScore(state, spec.score * (bolt.perfect ? 2 : 1));
  state.salt += spec.salt;
  state.stats.kills += 1;
  spawnScorePopup(state, enemy.x, enemy.y - 24, `+${gained}`, spec.color, 20);
  spawnSparkBurst(state, enemy.x, enemy.y, spec.color, 16);
  playKillSound();
  state.enemies = state.enemies.filter((e) => e !== enemy);
}

export function killBoss(state, bolt) {
  const boss = state.boss;
  const gained = addScore(state, SCORE.bossKill * (bolt.perfect ? 2 : 1));
  state.salt += 60;
  state.stats.kills += 1;
  spawnScorePopup(state, boss.x, boss.y - 70, `GLAZIER DOWN +${gained}`, '#ffffff', 26);
  spawnSaltFractureEffect(state, boss.x, boss.y, 0);
  spawnSparkBurst(state, boss.x, boss.y, '#ffffff', 40);
  state.shake = 10;
  playKillSound();
  state.boss = null;
}

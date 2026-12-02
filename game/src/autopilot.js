// autopilot.js — a competent bot that plays SALT MIRROR by itself (used for
// soak tests: it must reach wave 6), plus the staged scenes used to take the
// four screenshots: cover at wave 6, the boss, the draft and game over.

import { ARENA, BOLT_KINDS } from './config.js';
import { spawnBoltToward, nearestThreatBolt } from './bolts.js';
import { tryStartParry } from './parry.js';
import { spawnSaltFractureEffect } from './fx-fracture.js';
import { applyUpgradeChoice, skipDraftForSalt, startNextWave, startRun } from './world.js';
import { spawnBossGlazier } from './enemies.js';

export function runAutopilotStep(state, dt) {
  const player = state.player;
  if (state.mode === 'title') {
    startRun(state);
    return;
  }
  if (state.mode === 'gameover') {
    startRun(state);
    return;
  }
  if (state.mode === 'draft') {
    chooseAutopilotDraft(state);
    return;
  }

  const threat = nearestThreatBolt(state);
  if (threat) {
    player.aimAngle = Math.atan2(threat.y - player.y, threat.x - player.x);
    const dist = Math.hypot(threat.x - player.x, threat.y - player.y);
    const speed = Math.hypot(threat.vx, threat.vy);
    const timeToHit = dist / Math.max(1, speed);
    if (timeToHit < 0.16 && dist < 110) tryStartParry(state);
  }

  // Movement: drift away from incoming bolts, keep near the arena centre,
  // and strafe so the wedge stays between the player and the densest fire.
  let moveX = (640 - player.x) * 0.0022;
  let moveY = (430 - player.y) * 0.0022;
  for (const bolt of state.bolts) {
    if (bolt.friendly || bolt.dead) continue;
    const dx = player.x - bolt.x;
    const dy = player.y - bolt.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 190 && dist > 1) {
      const weight = (190 - dist) / 190;
      moveX += (dx / dist) * weight * 1.5;
      moveY += (dy / dist) * weight * 1.5;
    }
  }
  const len = Math.hypot(moveX, moveY);
  if (len > 1) {
    moveX /= len;
    moveY /= len;
  }
  const speed = 330 * player.speedScale;
  player.x += moveX * speed * dt;
  player.y += moveY * speed * dt;
  player.x = Math.max(ARENA.x0 + 16, Math.min(ARENA.x1 - 16, player.x));
  player.y = Math.max(ARENA.y0 + 16, Math.min(ARENA.y1 - 16, player.y));
}

export function chooseAutopilotDraft(state) {
  const heartIndex = state.draftOffers.findIndex((o) => o.id === 'salt-heart');
  if (state.lives < 3 && heartIndex >= 0 && state.salt >= state.draftOffers[heartIndex].cost) {
    applyUpgradeChoice(state, heartIndex);
    return;
  }
  let cheapest = -1;
  let cheapestCost = Infinity;
  state.draftOffers.forEach((offer, i) => {
    if (state.salt >= offer.cost && offer.cost < cheapestCost) {
      cheapest = i;
      cheapestCost = offer.cost;
    }
  });
  if (cheapest >= 0) applyUpgradeChoice(state, cheapest);
  else skipDraftForSalt(state);
}

// ---- staged screenshot scenes (real game state, posed for the camera) ----

export function stageCoverShot(state) {
  startRun(state);
  state.wave = 5;
  startNextWave(state); // wave 6: every bolt kind unlocked
  state.score = 12480;
  state.salt = 85;
  state.lives = 3;
  state.chainCount = 9; // CHAIN x5
  state.chainTimer = 2.4;
  state.bestChainMultiplier = 5;
  state.player.x = 640;
  state.player.y = 440;
  state.shotGlow = true;
  state.shotFractureLife = 3.0;
  state.player.parryTimer = 0.16;

  // Fourteen sentries already ring the arena from startNextWave; top up to 14.
  while (state.enemies.length < 14) {
    const i = state.enemies.length;
    const angle = (i / 14) * Math.PI * 2;
    state.enemies.push({
      x: 640 + Math.cos(angle) * 500,
      y: 415 + Math.sin(angle) * 250,
      baseX: 640 + Math.cos(angle) * 500,
      baseY: 415 + Math.sin(angle) * 250,
      radius: 20, hp: 1,
      kind: ['needle', 'orb', 'shard', 'seeker', 'splitter', 'lance'][i % 6],
      fireTimer: 2 + i * 0.2, fireInterval: 2.4, telegraphTimer: 0,
      bobPhase: i, hitFlash: 0,
    });
  }

  // A storm of bolts mid-flight, mixed kinds, several close to the player.
  const kinds = ['needle', 'orb', 'shard', 'seeker', 'splitter', 'needle', 'orb', 'shard', 'seeker', 'needle', 'orb', 'splitter'];
  kinds.forEach((kind, i) => {
    const angle = (i / kinds.length) * Math.PI * 2 + 0.3;
    const dist = 150 + (i % 4) * 90;
    const bx = 640 + Math.cos(angle) * dist;
    const by = 440 + Math.sin(angle) * dist * 0.72;
    const bolt = spawnBoltToward(state, bx, by, 640, 440, kind, false);
    bolt.age = 0.4;
  });
  // Two reflected bolts already flying back at sentries.
  const r1 = spawnBoltToward(state, 560, 360, state.enemies[0].x, state.enemies[0].y, 'shard', true);
  r1.perfect = true;
  spawnBoltToward(state, 720, 380, state.enemies[3].x, state.enemies[3].y, 'needle', true);

  // The nearest threat: a needle inside the kiss band, wedge facing it.
  const needle = spawnBoltToward(state, 640 + 54, 440 - 30, 640, 440, 'needle', false);
  needle.x = 640 + 54;
  needle.y = 440 - 30;
  state.player.aimAngle = Math.atan2(needle.y - 440, needle.x - 640);
  spawnSaltFractureEffect(state, needle.x, needle.y, state.player.aimAngle);
}

export function stageBossShot(state) {
  startRun(state);
  state.wave = 4;
  startNextWave(state); // wave 5: THE GLAZIER
  state.score = 8640;
  state.salt = 64;
  state.lives = 3;
  state.chainCount = 5; // CHAIN x3
  state.chainTimer = 2.2;
  state.player.x = 640;
  state.player.y = 520;
  state.shotGlow = true;
  if (state.boss) {
    state.boss.hp = 20;
    state.boss.x = 640;
    state.boss.y = ARENA.y0 + 150;
    state.boss.beatTimer = 99;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      spawnBoltToward(state, state.boss.x, state.boss.y, state.boss.x + Math.cos(a) * 100, state.boss.y + Math.sin(a) * 100, 'orb', false);
    }
  }
  state.player.aimAngle = -Math.PI / 2;
  spawnBoltToward(state, 500, 430, 640, 520, 'seeker', false);
  spawnBoltToward(state, 780, 430, 640, 520, 'needle', false);
  if (state.enemies[0]) spawnBoltToward(state, 640, 470, state.enemies[0].x, state.enemies[0].y, 'shard', true);
  for (const extra of [
    { x: 240, y: 470, kind: 'seeker' },
    { x: 1040, y: 470, kind: 'splitter' },
  ]) {
    state.enemies.push({
      x: extra.x, y: extra.y, baseX: extra.x, baseY: extra.y,
      radius: 20, hp: 1, kind: extra.kind,
      fireTimer: 3, fireInterval: 2.4, telegraphTimer: 0, bobPhase: 1, hitFlash: 0,
    });
  }
}

export function stageDraftShot(state) {
  startRun(state);
  state.wave = 6;
  state.score = 14920;
  state.salt = 120;
  state.lives = 3;
  state.chainCount = 0;
  state.enemies = [];
  state.boss = null;
  state.bolts = [];
  state.draftOffers = [
    { id: 'wide-mirror', name: 'WIDE MIRROR', cost: 30, blurb: 'Mirror wedge +25% wider' },
    { id: 'fracture-nova', name: 'FRACTURE NOVA', cost: 55, blurb: 'Perfect parries spray 4 salt shards' },
    { id: 'salt-heart', name: 'SALT HEART', cost: 60, blurb: '+1 life, right now' },
  ];
  state.mode = 'draft';
}

export function stageGameOverShot(state) {
  startRun(state);
  state.wave = 7;
  state.score = 18740;
  state.salt = 42;
  state.lives = 0;
  state.bestChainMultiplier = 8;
  state.stats = { reflects: 96, perfects: 31, grazes: 22, kills: 58 };
  state.killerKind = 'needle';
  state.mode = 'gameover';
}

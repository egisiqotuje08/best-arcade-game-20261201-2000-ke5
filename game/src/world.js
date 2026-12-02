// world.js — the whole game state and the wave/draft flow: creating a run,
// starting waves, clearing them, and offering the upgrade draft between waves.

import { ARENA, BOSS, PLAYER, SCORE, UPGRADES, chainMultiplierFor } from './config.js';
import { makeSeededRng, rngShuffle } from './rng.js';
import { spawnWaveSentries, spawnBossGlazier } from './enemies.js';

export function createGameState(seed) {
  const rng = makeSeededRng(seed);
  return {
    rng,
    seed,
    mode: 'title', // title | play | draft | gameover
    time: 0,
    score: 0,
    salt: 0,
    lives: PLAYER.startLives,
    wave: 0,
    player: {
      x: 640, y: 440, vx: 0, vy: 0,
      aimAngle: -Math.PI / 2,
      parryTimer: 0, parryCooldown: 0,
      invulnTimer: 0,
      speedScale: 1,
    },
    enemies: [],
    boss: null,
    bolts: [],
    telegraphs: [],
    particles: [],
    fractures: [],
    popups: [],
    chainCount: 0,
    chainTimer: 0,
    bestChainMultiplier: 1,
    killerKind: null,
    deathBannerTimer: 0,
    deathBannerKind: null,
    shake: 0,
    hitStopTimer: 0,
    draftOffers: [],
    waveClearedBanner: 0,
    upgradesOwned: {},
    stats: { reflects: 0, perfects: 0, grazes: 0, kills: 0 },
    shotGlow: false,
    shotFractureLife: 0.35,
  };
}

export function currentMultiplier(state) {
  return chainMultiplierFor(state.chainCount);
}

export function addScore(state, basePoints) {
  const gained = Math.round(basePoints * currentMultiplier(state));
  state.score += gained;
  return gained;
}

export function bumpChain(state) {
  state.chainCount += 1;
  const windowBonus = state.upgradesOwned['chain-glass'] ? 1.0 : 0;
  state.chainTimer = SCORE.chainWindowSeconds + windowBonus;
  const mult = currentMultiplier(state);
  if (mult > state.bestChainMultiplier) state.bestChainMultiplier = mult;
}

export function resetChain(state) {
  state.chainCount = 0;
  state.chainTimer = 0;
}

export function startRun(state) {
  state.score = 0;
  state.salt = 0;
  state.lives = PLAYER.startLives;
  state.wave = 0;
  state.chainCount = 0;
  state.chainTimer = 0;
  state.bestChainMultiplier = 1;
  state.killerKind = null;
  state.upgradesOwned = {};
  state.stats = { reflects: 0, perfects: 0, grazes: 0, kills: 0 };
  state.player.x = 640;
  state.player.y = 440;
  state.player.speedScale = 1;
  state.player.invulnTimer = 0;
  state.bolts = [];
  state.telegraphs = [];
  state.particles = [];
  state.fractures = [];
  state.popups = [];
  state.mode = 'play';
  startNextWave(state);
}

export function startNextWave(state) {
  state.wave += 1;
  state.bolts = state.bolts.filter((b) => b.friendly);
  state.telegraphs = [];
  if (state.wave % BOSS.everyWaves === 0) {
    state.boss = spawnBossGlazier(state);
    state.enemies = spawnWaveSentries(state, 4);
  } else {
    state.boss = null;
    const sentryCount = Math.min(6 + state.wave, 18);
    state.enemies = spawnWaveSentries(state, sentryCount);
  }
  state.mode = 'play';
}

export function waveIsCleared(state) {
  return state.mode === 'play' && state.enemies.length === 0 && !state.boss;
}

export function openUpgradeDraft(state) {
  const pool = UPGRADES.filter((u) => {
    if (u.id === 'salt-heart') return true;
    return !state.upgradesOwned[u.id];
  });
  state.draftOffers = rngShuffle(state.rng, pool).slice(0, 3);
  state.waveClearedBanner = 2.2;
  state.mode = 'draft';
}

export function applyUpgradeChoice(state, offerIndex) {
  const offer = state.draftOffers[offerIndex];
  if (!offer) return false;
  if (state.salt < offer.cost) return false;
  state.salt -= offer.cost;
  state.upgradesOwned[offer.id] = (state.upgradesOwned[offer.id] || 0) + 1;
  if (offer.id === 'salt-heart') state.lives += 1;
  if (offer.id === 'swift-salt') state.player.speedScale *= 1.15;
  startNextWave(state);
  return true;
}

export function skipDraftForSalt(state) {
  state.salt += 20;
  startNextWave(state);
}

export function clampPlayerToArena(player) {
  player.x = Math.max(ARENA.x0 + PLAYER.radius, Math.min(ARENA.x1 - PLAYER.radius, player.x));
  player.y = Math.max(ARENA.y0 + PLAYER.radius, Math.min(ARENA.y1 - PLAYER.radius, player.y));
}

export function endRunByDeath(state, killerKind) {
  state.killerKind = killerKind;
  state.mode = 'gameover';
}

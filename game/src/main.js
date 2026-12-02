// main.js — wires everything together: the fixed-step game loop, player
// movement, mode transitions, and the ?shot= / ?autopilot= test hooks.

import { PLAYER } from './config.js';
import { createInputState, readMoveVector, consumeFrameInput } from './input.js';
import {
  createGameState, startRun, startNextWave, waveIsCleared,
  openUpgradeDraft, applyUpgradeChoice, skipDraftForSalt, clampPlayerToArena,
} from './world.js';
import { updateSentries, updateBossGlazier } from './enemies.js';
import { updateBolts, updateTelegraphs, nearestThreatBolt } from './bolts.js';
import { tryStartParry, updateParryAndCollisions } from './parry.js';
import { updateEffects } from './fx-fracture.js';
import { drawWholeScene } from './render.js';
import { drawScoreHud, drawBoltLegendChips, drawDeathReasonBanner } from './hud.js';
import { drawTitleScreen, drawUpgradeDraftScreen, drawGameOverScreen, draftCardRect } from './screens.js';
import { runAutopilotStep, stageCoverShot, stageBossShot, stageDraftShot, stageGameOverShot } from './autopilot.js';
import { unlockAudioOnGesture, playDraftSound, playGameOverSound, playHurtSound } from './audio.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const autopilotOn = params.get('autopilot') === '1';
const speedScale = Math.max(1, Math.min(6, Number(params.get('speed') || 1)));

const state = createGameState(seed);
const input = createInputState(canvas);
let lastLives = state.lives;
let gameOverSoundPlayed = false;

if (shotName === 'cover') stageCoverShot(state);
else if (shotName === 'boss') stageBossShot(state);
else if (shotName === 'draft') stageDraftShot(state);
else if (shotName === 'gameover') stageGameOverShot(state);
else if (autopilotOn) startRun(state);

window.__saltMirror = {
  getState() {
    return {
      mode: state.mode,
      wave: state.wave,
      score: state.score,
      lives: state.lives,
      enemies: state.enemies.length,
      bolts: state.bolts.filter((b) => !b.dead).length,
      playerX: Math.round(state.player.x),
      playerY: Math.round(state.player.y),
      reflects: state.stats.reflects,
      perfects: state.stats.perfects,
      kills: state.stats.kills,
      maxWaveReached: state.__maxWave || state.wave,
    };
  },
};

function updatePlayerMovement(dt) {
  const player = state.player;
  const move = readMoveVector(input);
  const speed = PLAYER.speed * player.speedScale;
  player.x += move.x * speed * dt;
  player.y += move.y * speed * dt;
  clampPlayerToArena(player);
  player.aimAngle = Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
}

function handleModeInput(frame) {
  if (frame.pressed.size > 0 || frame.clicked) unlockAudioOnGesture();
  if (frame.pressed.has('r')) {
    startRun(state);
    gameOverSoundPlayed = false;
    return;
  }
  if (state.mode === 'title') {
    if (frame.clicked || frame.pressed.has('enter')) startRun(state);
    return;
  }
  if (state.mode === 'play') {
    if (frame.parryPressed) tryStartParry(state);
    return;
  }
  if (state.mode === 'draft') {
    for (let i = 0; i < 3; i++) {
      if (frame.pressed.has(String(i + 1))) {
        if (applyUpgradeChoice(state, i)) playDraftSound();
        return;
      }
    }
    if (frame.pressed.has('4')) {
      skipDraftForSalt(state);
      playDraftSound();
      return;
    }
    if (frame.clicked) {
      for (let i = 0; i < state.draftOffers.length; i++) {
        const rect = draftCardRect(i);
        if (input.mouseX >= rect.x && input.mouseX <= rect.x + rect.w &&
            input.mouseY >= rect.y && input.mouseY <= rect.y + rect.h) {
          if (applyUpgradeChoice(state, i)) playDraftSound();
          return;
        }
      }
    }
    return;
  }
  if (state.mode === 'gameover') {
    if (frame.clicked) {
      startRun(state);
      gameOverSoundPlayed = false;
    }
  }
}

function stepGame(dt) {
  state.time += dt;
  state.__maxWave = Math.max(state.__maxWave || 0, state.wave);

  if (state.hitStopTimer > 0) {
    state.hitStopTimer -= dt;
    updateEffects(state, dt * 0.25);
    return;
  }

  if (autopilotOn) runAutopilotStep(state, dt);
  if (shotName === 'cover' || shotName === 'boss') directShotScene(state);

  if (state.mode === 'play') {
    if (!autopilotOn) updatePlayerMovement(dt);
    updateSentries(state, dt);
    updateBossGlazier(state, dt);
    updateTelegraphs(state, dt);
    updateBolts(state, dt);
    updateParryAndCollisions(state, dt);
    if (waveIsCleared(state)) openUpgradeDraft(state);
  }
  updateEffects(state, dt);

  if (state.lives < lastLives) playHurtSound();
  lastLives = state.lives;
  if (state.mode === 'gameover' && !gameOverSoundPlayed) {
    gameOverSoundPlayed = true;
    playGameOverSound();
  }
}

// Screenshot director: keeps the posed scenes alive and readable while the
// camera waits — the player parries the nearest threat and cannot die mid-shot.
function directShotScene(state) {
  const player = state.player;
  player.invulnTimer = 2;
  state.deathBannerTimer = 0;
  if (shotName === 'cover') {
    state.chainCount = Math.max(state.chainCount, 9);
    state.chainTimer = Math.max(state.chainTimer, 1.6);
    state.lives = 3;
  }
  const threat = nearestThreatBolt(state);
  if (threat) {
    player.aimAngle = Math.atan2(threat.y - player.y, threat.x - player.x);
    const dist = Math.hypot(threat.x - player.x, threat.y - player.y);
    if (dist < 105) tryStartParry(state);
  }
}

function drawFrame() {
  drawWholeScene(ctx, state);
  drawScoreHud(ctx, state);
  drawBoltLegendChips(ctx, state);
  drawDeathReasonBanner(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx, state);
  else if (state.mode === 'draft') drawUpgradeDraftScreen(ctx, state);
  else if (state.mode === 'gameover') drawGameOverScreen(ctx, state);
}

let lastTimestamp = performance.now();
function gameLoop(timestamp) {
  const rawDt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  const frame = consumeFrameInput(input);
  if (!autopilotOn && !shotName) handleModeInput(frame);
  const subSteps = Math.max(1, Math.round(speedScale));
  const dt = rawDt * (speedScale / subSteps) * (autopilotOn ? 1 : 1);
  for (let i = 0; i < subSteps; i++) stepGame(dt);
  drawFrame();
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

// bolts.js — the six kinds of enemy bolt and how each one travels:
// needle flies straight and fast, orb drifts big and slow, shard bounces off
// walls, seeker curves after the player, splitter forks into two needles,
// and lance arrives along a telegraphed line.

import { ARENA, BOLT_KINDS } from './config.js';
import { rngRange } from './rng.js';

export function spawnBoltToward(state, fromX, fromY, toX, toY, kind, friendly) {
  const spec = BOLT_KINDS[kind];
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const speed = spec.speed * rngRange(state.rng, 0.94, 1.06) * (1 + Math.min(0.25, state.wave * 0.012));
  const bolt = {
    x: fromX,
    y: fromY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    kind,
    radius: spec.radius,
    friendly: !!friendly,
    age: 0,
    bouncesLeft: kind === 'shard' ? 2 : 0,
    splitDone: false,
    grazed: false,
    perfect: false,
    damage: 1,
    spin: rngRange(state.rng, 0, Math.PI * 2),
  };
  state.bolts.push(bolt);
  return bolt;
}

export function spawnLanceTelegraph(state, fromX, fromY, toX, toY) {
  state.telegraphs.push({
    x: fromX,
    y: fromY,
    angle: Math.atan2(toY - fromY, toX - fromX),
    timer: 0.6,
    kind: 'lance',
  });
}

export function updateTelegraphs(state, dt) {
  for (const tele of state.telegraphs) {
    tele.timer -= dt;
    if (tele.timer <= 0 && !tele.fired) {
      tele.fired = true;
      const spec = BOLT_KINDS.lance;
      state.bolts.push({
        x: tele.x,
        y: tele.y,
        vx: Math.cos(tele.angle) * spec.speed,
        vy: Math.sin(tele.angle) * spec.speed,
        kind: 'lance',
        radius: spec.radius,
        friendly: false,
        age: 0,
        bouncesLeft: 0,
        splitDone: true,
        grazed: false,
        perfect: false,
        damage: 1,
        spin: tele.angle,
      });
    }
  }
  state.telegraphs = state.telegraphs.filter((t) => !t.fired);
}

export function updateBolts(state, dt) {
  const player = state.player;
  const spawned = [];
  for (const bolt of state.bolts) {
    bolt.age += dt;
    bolt.spin += dt * 6;

    if (!bolt.friendly && bolt.kind === 'seeker') {
      steerSeekerTowardPlayer(bolt, player, dt);
    }
    if (!bolt.friendly && bolt.kind === 'splitter' && !bolt.splitDone && bolt.age > 1.15) {
      bolt.splitDone = true;
      spawned.push(...splitSplitterBolt(state, bolt));
    }
    if (bolt.friendly) {
      steerReflectedBoltTowardTarget(state, bolt, dt);
    }

    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;

    if (bolt.kind === 'shard' && bolt.bouncesLeft > 0) {
      bounceShardOffWalls(bolt);
    }
  }
  state.bolts.push(...spawned);
  state.bolts = state.bolts.filter((b) => !boltLeftArena(b));
}

export function steerSeekerTowardPlayer(bolt, player, dt) {
  const desired = Math.atan2(player.y - bolt.y, player.x - bolt.x);
  const current = Math.atan2(bolt.vy, bolt.vx);
  let diff = desired - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-1.9 * dt, Math.min(1.9 * dt, diff));
  const speed = Math.hypot(bolt.vx, bolt.vy);
  const next = current + turn;
  bolt.vx = Math.cos(next) * speed;
  bolt.vy = Math.sin(next) * speed;
}

export function splitSplitterBolt(state, bolt) {
  const baseAngle = Math.atan2(bolt.vy, bolt.vx);
  const children = [];
  for (const offset of [-0.45, 0.45]) {
    const spec = BOLT_KINDS.needle;
    children.push({
      x: bolt.x,
      y: bolt.y,
      vx: Math.cos(baseAngle + offset) * spec.speed * 0.85,
      vy: Math.sin(baseAngle + offset) * spec.speed * 0.85,
      kind: 'needle',
      radius: spec.radius,
      friendly: false,
      age: 0,
      bouncesLeft: 0,
      splitDone: true,
      grazed: false,
      perfect: false,
      damage: 1,
      spin: bolt.spin,
    });
  }
  bolt.dead = true;
  return children;
}

export function bounceShardOffWalls(bolt) {
  if (bolt.x < ARENA.x0 + bolt.radius && bolt.vx < 0) {
    bolt.vx = -bolt.vx;
    bolt.bouncesLeft -= 1;
  }
  if (bolt.x > ARENA.x1 - bolt.radius && bolt.vx > 0) {
    bolt.vx = -bolt.vx;
    bolt.bouncesLeft -= 1;
  }
  if (bolt.y < ARENA.y0 + bolt.radius && bolt.vy < 0) {
    bolt.vy = -bolt.vy;
    bolt.bouncesLeft -= 1;
  }
  if (bolt.y > ARENA.y1 - bolt.radius && bolt.vy > 0) {
    bolt.vy = -bolt.vy;
    bolt.bouncesLeft -= 1;
  }
}

export function steerReflectedBoltTowardTarget(state, bolt, dt) {
  const target = nearestEnemyTo(state, bolt.x, bolt.y);
  if (!target) return;
  const desired = Math.atan2(target.y - bolt.y, target.x - bolt.x);
  const current = Math.atan2(bolt.vy, bolt.vx);
  let diff = desired - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-7 * dt, Math.min(7 * dt, diff));
  const speed = Math.hypot(bolt.vx, bolt.vy);
  const next = current + turn;
  bolt.vx = Math.cos(next) * speed;
  bolt.vy = Math.sin(next) * speed;
}

export function nearestEnemyTo(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - x, enemy.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = enemy;
    }
  }
  if (state.boss) {
    const d = Math.hypot(state.boss.x - x, state.boss.y - y);
    if (d < bestDist) best = state.boss;
  }
  return best;
}

export function nearestThreatBolt(state) {
  const player = state.player;
  let best = null;
  let bestDist = Infinity;
  for (const bolt of state.bolts) {
    if (bolt.friendly || bolt.dead) continue;
    const d = Math.hypot(bolt.x - player.x, bolt.y - player.y);
    if (d < bestDist) {
      bestDist = d;
      best = bolt;
    }
  }
  return best;
}

export function boltLeftArena(bolt) {
  if (bolt.dead) return true;
  const margin = 60;
  return bolt.x < ARENA.x0 - margin || bolt.x > ARENA.x1 + margin ||
    bolt.y < ARENA.y0 - margin || bolt.y > ARENA.y1 + margin;
}

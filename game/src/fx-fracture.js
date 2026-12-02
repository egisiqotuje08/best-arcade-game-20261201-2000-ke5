// fx-fracture.js — the salt-glass fracture signature: jagged crack lines and
// flying shards on every perfect parry, plus score popups and spark bursts.

import { rngRange } from './rng.js';

export function spawnSaltFractureEffect(state, x, y, baseAngle) {
  const rng = state.rng;
  const cracks = [];
  const crackCount = 7;
  for (let i = 0; i < crackCount; i++) {
    const angle = baseAngle + (i / crackCount) * Math.PI * 2 + rngRange(rng, -0.3, 0.3);
    const points = [{ x, y }];
    let px = x;
    let py = y;
    let heading = angle;
    const segments = 4;
    for (let s = 0; s < segments; s++) {
      const step = rngRange(rng, 11, 21);
      heading += rngRange(rng, -0.45, 0.45);
      px += Math.cos(heading) * step;
      py += Math.sin(heading) * step;
      points.push({ x: px, y: py });
    }
    cracks.push(points);
  }
  const shards = [];
  for (let i = 0; i < 12; i++) {
    const angle = rngRange(rng, 0, Math.PI * 2);
    const speed = rngRange(rng, 60, 240);
    shards.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: rngRange(rng, 4, 10),
      spin: rngRange(rng, 0, Math.PI * 2),
      spinSpeed: rngRange(rng, -6, 6),
    });
  }
  state.fractures.push({
    x, y, cracks, shards,
    age: 0,
    life: state.shotFractureLife || 0.35,
  });
}

export function spawnScorePopup(state, x, y, text, color, size) {
  state.popups.push({ x, y, text, color, size: size || 16, age: 0, life: 0.9 });
  const cap = state.shotGlow ? 5 : 14;
  while (state.popups.length > cap) state.popups.shift();
}

export function spawnSparkBurst(state, x, y, color, count) {
  const rng = state.rng;
  for (let i = 0; i < count; i++) {
    const angle = rngRange(rng, 0, Math.PI * 2);
    const speed = rngRange(rng, 50, 260);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: rngRange(rng, 2, 5),
      age: 0,
      life: rngRange(rng, 0.25, 0.6),
    });
  }
}

export function updateEffects(state, dt) {
  for (const fracture of state.fractures) {
    fracture.age += dt;
    for (const shard of fracture.shards) {
      shard.x += shard.vx * dt;
      shard.y += shard.vy * dt;
      shard.vx *= 0.92;
      shard.vy *= 0.92;
      shard.spin += shard.spinSpeed * dt;
    }
  }
  state.fractures = state.fractures.filter((f) => f.age < f.life);

  for (const particle of state.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.94;
    particle.vy *= 0.94;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);

  for (const popup of state.popups) {
    popup.age += dt;
    popup.y -= 34 * dt;
  }
  state.popups = state.popups.filter((p) => p.age < p.life);

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
}

export function drawSaltFractureEffects(ctx, state) {
  for (const fracture of state.fractures) {
    const fade = 1 - fracture.age / fracture.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const crack of fracture.cracks) {
      ctx.beginPath();
      ctx.moveTo(crack[0].x, crack[0].y);
      for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i].x, crack[i].y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 1.5;
    for (const crack of fracture.cracks) {
      ctx.beginPath();
      ctx.moveTo(crack[0].x, crack[0].y);
      for (let i = 1; i < crack.length; i++) ctx.lineTo(crack[i].x + 3, crack[i].y + 3);
      ctx.stroke();
    }
    for (const shard of fracture.shards) {
      ctx.save();
      ctx.translate(shard.x, shard.y);
      ctx.rotate(shard.spin);
      ctx.fillStyle = '#e0fbff';
      ctx.beginPath();
      ctx.moveTo(-shard.size, 0);
      ctx.lineTo(0, -shard.size * 0.6);
      ctx.lineTo(shard.size, 0);
      ctx.lineTo(0, shard.size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawSparkParticles(ctx, state) {
  for (const particle of state.particles) {
    const fade = 1 - particle.age / particle.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawScorePopups(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const popup of state.popups) {
    const fade = 1 - popup.age / popup.life;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.font = `900 ${popup.size}px "Arial Black", Arial, sans-serif`;
    ctx.fillStyle = popup.color;
    ctx.strokeStyle = 'rgba(5,7,15,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.restore();
}

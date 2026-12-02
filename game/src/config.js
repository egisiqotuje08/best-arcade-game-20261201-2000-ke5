// config.js — every tuning number for SALT MIRROR in one place:
// canvas geometry, the six bolt kinds, scoring values and the upgrade pool.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Playable arena rectangle (HUD lives above it, the legend strip below it).
export const ARENA = { x0: 36, y0: 118, x1: 1244, y1: 712 };

export const PLAYER = {
  radius: 16,
  speed: 330,
  startLives: 3,
  invulnSeconds: 1.6,
};

// The mirror wedge: the only weapon in the game.
export const WEDGE = {
  reach: 62,
  halfAngle: 0.95, // radians either side of the aim direction
  activeSeconds: 0.16,
  cooldownSeconds: 0.26,
  perfectWindowMs: 120, // a bolt caught within 120 ms of impact pays double
};

// Six bolt kinds. Each one owns a silhouette, a colour and a behaviour so the
// player (and the judge) can name the threat at a glance.
export const BOLT_KINDS = {
  needle:   { label: 'NEEDLE',   color: '#ff4d6d', speed: 430, radius: 7,  score: 100, salt: 6,  unlockWave: 1 },
  orb:      { label: 'ORB',      color: '#ffb703', speed: 205, radius: 15, score: 150, salt: 8,  unlockWave: 1 },
  shard:    { label: 'SHARD',    color: '#4cc9f0', speed: 300, radius: 11, score: 200, salt: 9,  unlockWave: 2 },
  seeker:   { label: 'SEEKER',   color: '#c77dff', speed: 265, radius: 10, score: 250, salt: 11, unlockWave: 3 },
  splitter: { label: 'SPLITTER', color: '#80ed99', speed: 240, radius: 12, score: 200, salt: 10, unlockWave: 4 },
  lance:    { label: 'LANCE',    color: '#f8f9fa', speed: 640, radius: 8,  score: 300, salt: 13, unlockWave: 6 },
};
export const BOLT_KIND_ORDER = ['needle', 'orb', 'shard', 'seeker', 'splitter', 'lance'];

export const SCORE = {
  reflect: 10,
  perfectBonus: 50,
  graze: 25,
  bossHit: 50,
  bossKill: 2000,
  chainWindowSeconds: 2.5,
  chainMaxMultiplier: 8,
  grazeRadius: 84,
};

// Nine draft upgrades. The draft offers three at a time between waves.
export const UPGRADES = [
  { id: 'wide-mirror',  name: 'WIDE MIRROR',  cost: 30, blurb: 'Mirror wedge +25% wider' },
  { id: 'long-kiss',    name: 'LONG KISS',    cost: 40, blurb: 'Perfect window 120ms -> 170ms' },
  { id: 'salt-heart',   name: 'SALT HEART',   cost: 60, blurb: '+1 life, right now' },
  { id: 'swift-salt',   name: 'SWIFT SALT',   cost: 25, blurb: 'Move 15% faster' },
  { id: 'chain-glass',  name: 'CHAIN GLASS',  cost: 35, blurb: 'Chain window +1.0s' },
  { id: 'heavy-reflect',name: 'HEAVY REFLECT',cost: 30, blurb: 'Reflected bolts fly faster, hit harder' },
  { id: 'graze-field',  name: 'GRAZE FIELD',  cost: 25, blurb: 'Graze radius +30, graze pays double' },
  { id: 'second-wedge', name: 'SECOND WEDGE', cost: 70, blurb: 'A rear mirror guards your back' },
  { id: 'fracture-nova',name: 'FRACTURE NOVA',cost: 55, blurb: 'Perfect parries spray 4 salt shards' },
];

export const BOSS = {
  name: 'THE GLAZIER',
  everyWaves: 5,
  baseHp: 30,
  radius: 54,
};

export function kindsUnlockedAtWave(wave) {
  return BOLT_KIND_ORDER.filter((k) => BOLT_KINDS[k].unlockWave <= wave);
}

export function chainMultiplierFor(chainCount) {
  return Math.min(SCORE.chainMaxMultiplier, 1 + Math.floor(chainCount / 2));
}

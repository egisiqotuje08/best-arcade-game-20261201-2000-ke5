// audio.js — tiny WebAudio blips synthesized in code (no sound files, no
// network). The context is created lazily on the first real key or click.

let audioContext = null;

export function unlockAudioOnGesture() {
  if (audioContext) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  } catch (err) {
    audioContext = null;
  }
}

function playTone(frequency, seconds, type, volume, slideTo) {
  if (!audioContext) return;
  try {
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds);
  } catch (err) {
    // Sound is decoration; never let it break the game.
  }
}

export function playParrySound() {
  playTone(880, 0.07, 'square', 0.05, 660);
}

export function playPerfectParrySound() {
  playTone(1320, 0.09, 'square', 0.06);
  playTone(1980, 0.12, 'triangle', 0.05);
}

export function playGrazeSound() {
  playTone(1560, 0.05, 'sine', 0.035);
}

export function playKillSound() {
  playTone(520, 0.1, 'triangle', 0.06, 240);
}

export function playHurtSound() {
  playTone(160, 0.22, 'sawtooth', 0.08, 60);
}

export function playDraftSound() {
  playTone(660, 0.08, 'triangle', 0.05);
  playTone(990, 0.1, 'triangle', 0.05);
}

export function playGameOverSound() {
  playTone(440, 0.5, 'triangle', 0.07, 110);
}

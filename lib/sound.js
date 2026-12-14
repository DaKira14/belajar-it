// Suara catur dibuat langsung dengan Web Audio API (tanpa file audio).
let ctx = null;
let on = localStorage.getItem('catur-suara') !== 'mati';

export const soundOn = () => on;
export function setSound(v) { on = v; localStorage.setItem('catur-suara', v ? 'nyala' : 'mati'); }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// ketukan kayu: semburan noise pendek lewat filter band-pass
function knock(t, freq = 1100, gain = 0.55, len = 0.07) {
  const a = ac();
  const n = Math.floor(a.sampleRate * len);
  const buf = a.createBuffer(1, n, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const src = a.createBufferSource(); src.buffer = buf;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.4;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(bp).connect(g).connect(a.destination);
  src.start(a.currentTime + t);
}

function tone(t, freq, len = 0.12, gain = 0.18, type = 'sine') {
  const a = ac();
  const o = a.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = a.createGain();
  const s = a.currentTime + t;
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(gain, s + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, s + len);
  o.connect(g).connect(a.destination);
  o.start(s); o.stop(s + len + 0.02);
}

// jenis: move, capture, check, castle, promote, end, illegal
export function play(kind) {
  if (!on) return;
  try {
    switch (kind) {
      case 'capture': knock(0, 700, 0.8, 0.09); knock(0.045, 1300, 0.45); break;
      case 'castle': knock(0, 1100); knock(0.11, 950); break;
      case 'check': knock(0, 1100); tone(0.03, 880, 0.12); tone(0.14, 1175, 0.16); break;
      case 'promote': knock(0, 1100); tone(0.05, 660, 0.1); tone(0.13, 880, 0.1); tone(0.21, 1320, 0.2); break;
      case 'end': tone(0, 523, 0.5, 0.14); tone(0.12, 659, 0.5, 0.14); tone(0.24, 784, 0.7, 0.14); break;
      case 'illegal': tone(0, 180, 0.15, 0.15, 'square'); break;
      default: knock(0, 1100);
    }
  } catch { /* audio tidak tersedia */ }
}

// pilih suara dari objek langkah chess.js dan posisi sesudahnya
export function playForMove(mv, after) {
  if (after.isGameOver()) { play(mv.captured ? 'capture' : 'move'); setTimeout(() => play('end'), 160); return; }
  if (after.inCheck()) return play('check');
  if (mv.promotion) return play('promote');
  if (mv.san.startsWith('O-O')) return play('castle');
  if (mv.captured) return play('capture');
  play('move');
}

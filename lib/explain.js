// Menjelaskan langkah dengan fakta yang bisa dihitung dari posisi (bukan tebakan).
import { Chess } from './chess.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const NAMA = { p: 'pion', n: 'kuda', b: 'gajah', r: 'benteng', q: 'menteri', k: 'raja' };
const PUSAT = ['d4', 'e4', 'd5', 'e5'];

export function material(g) {
  let w = 0, b = 0;
  for (const row of g.board()) for (const p of row) if (p) { if (p.color === 'w') w += VAL[p.type]; else b += VAL[p.type]; }
  return { w, b };
}

export function uciToMove(fen, uci) {
  const g = new Chess(fen);
  try { return g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
}

// ubah PV (uci) jadi teks SAN bernomor, mis. "12.Nf3 Nc6 13.Bb5"
export function pvToSan(fen, pv, max = 8) {
  const g = new Chess(fen); const out = [];
  for (const u of pv.slice(0, max)) {
    let mv; try { mv = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    if (mv.color === 'w') out.push(`${moveNo(fen, out.length)}.${mv.san}`);
    else out.push(out.length === 0 ? `${moveNo(fen, 0)}...${mv.san}` : mv.san);
  }
  return out.join(' ');
}
function moveNo(fen, idx) {
  const g = new Chess(fen); const start = g.moveNumber(); const black = g.turn() === 'b';
  return start + Math.floor((idx + (black ? 1 : 0)) / 2);
}

// selisih bahan (dari sudut pandang `color`) di ujung PV dibanding sekarang
export function pvMaterialSwing(fen, pv, color) {
  const g = new Chess(fen); const m0 = material(g);
  let n = 0;
  for (const u of pv) { try { g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); n++; } catch { break; } }
  const m1 = material(g);
  const d = (m1.w - m1.b) - (m0.w - m0.b);
  return { swing: color === 'w' ? d : -d, plies: n };
}

// fitur langkah: makan, skak, rokade, promosi, pengembangan, pusat, ancaman
export function describe(fen, mv) {
  const parts = [];
  const before = new Chess(fen);
  const after = new Chess(mv.after);
  const nm = NAMA[mv.piece];
  if (mv.san.startsWith('O-O-O')) parts.push('rokade panjang, raja ke sayap menteri');
  else if (mv.san.startsWith('O-O')) parts.push('rokade pendek, raja diamankan');
  else if (mv.captured) parts.push(`${nm} memakan ${NAMA[mv.captured]} di ${mv.to}`);
  else parts.push(`${nm} ke ${mv.to}`);
  if (mv.promotion) parts.push(`promosi menjadi ${NAMA[mv.promotion]}`);
  if (after.isCheckmate()) { parts.push('skakmat'); return parts; }
  if (after.inCheck()) parts.push('memberi skak');
  const homeRank = mv.color === 'w' ? '1' : '8';
  if ('nb'.includes(mv.piece) && mv.from[1] === homeRank) parts.push(`mengembangkan ${nm}`);
  if (mv.piece === 'p' && PUSAT.includes(mv.to)) parts.push('merebut pusat');
  // ancaman baru: bidak lawan yang kini diserang bidak yang baru jalan, dan bernilai lebih tinggi atau tidak dijaga
  const opp = mv.color === 'w' ? 'b' : 'w';
  const threats = [];
  for (const row of after.board()) for (const p of row) {
    if (!p || p.color !== opp || p.type === 'k') continue;
    const atk = after.attackers(p.square, mv.color);
    if (!atk.includes(mv.to)) continue;
    const defended = after.attackers(p.square, opp).length > 0;
    const myVal = VAL[mv.promotion || mv.piece];
    if (VAL[p.type] > myVal || !defended) threats.push(`${NAMA[p.type]} ${p.square}`);
  }
  if (threats.length) parts.push('menyerang ' + threats.join(' dan '));
  // bidak sendiri yang tadinya tergantung dan kini aman (langkah menyelamatkan)
  if (!mv.captured && before.attackers(mv.from, opp).length && !before.attackers(mv.from, mv.color).length && !after.attackers(mv.to, opp).length && mv.piece !== 'p' && mv.piece !== 'k')
    parts.push(`menyelamatkan ${nm} yang tadi diserang`);
  return parts;
}

export function sentence(parts) {
  if (!parts.length) return '';
  const s = parts.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

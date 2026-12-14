// Papan catur DOM + panah SVG. Dipakai game dan simulasi.
import { PIECE_IMG } from './pieces.js';

export const BOARD_CSS = `
.cb { position: relative; width: 100%; aspect-ratio: 1; border: 2px solid #5a4632; user-select: none; }
.cb .grid { display: grid; grid-template-columns: repeat(8, 1fr); grid-template-rows: repeat(8, 1fr); width: 100%; height: 100%; }
.cb .sq { position: relative; display: flex; align-items: center; justify-content: center; min-height: 0; cursor: pointer; }
.cb .sq.l { background: #ecdab9; } .cb .sq.d { background: #ae8a68; }
.cb .sq.last::before, .cb .sq.sel::before { content: ""; position: absolute; inset: 0; background: rgba(205,210,106,.75); }
.cb .sq.sel::before { background: rgba(20,85,30,.5); }
.cb .sq.target::after { content: ""; position: absolute; width: 26%; height: 26%; border-radius: 50%; background: rgba(0,0,0,.22); }
.cb .sq.target.cap::after { width: 86%; height: 86%; background: none; border: 5px solid rgba(0,0,0,.22); }
.cb .sq.check { background: radial-gradient(circle, #e74c3c 0, rgba(231,76,60,.4) 45%, transparent 75%), #ecdab9; }
.cb .sq.d.check { background: radial-gradient(circle, #e74c3c 0, rgba(231,76,60,.4) 45%, transparent 75%), #ae8a68; }
.cb .pc { position: relative; z-index: 1; width: 90%; height: 90%; pointer-events: none; }
.cb .coord { position: absolute; font: bold 11px Arial, sans-serif; z-index: 1; }
.cb .coord.f { right: 3px; bottom: 1px; } .cb .coord.r { left: 3px; top: 2px; }
.cb .sq.l .coord { color: #ae8a68; } .cb .sq.d .coord { color: #ecdab9; }
.cb .badge { position: absolute; z-index: 4; top: -4%; right: -4%; width: 42%; height: 42%; border-radius: 50%; color: #fff; font-weight: bold; font-size: clamp(10px, 2.2vw, 15px); display: flex; align-items: center; justify-content: center; border: 2px solid #fff; box-shadow: 0 1px 3px rgba(0,0,0,.4); }
.cb svg.arrows { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
`;

const FILES = 'abcdefgh';

export function renderBoard(el, g, o = {}) {
  // o: flipped, last {from,to}, sel, targets[] (verbose moves), badge {sq,text,color}, arrows [{from,to,color}], onClick(sq)
  el.classList.add('cb');
  el.innerHTML = '';
  const grid = document.createElement('div'); grid.className = 'grid'; el.appendChild(grid);
  const fl = !!o.flipped;
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const f = fl ? 7 - col : col, r = fl ? row : 7 - row;
    const sq = FILES[f] + (r + 1);
    const d = document.createElement('div');
    d.className = 'sq ' + ((f + r) % 2 ? 'l' : 'd');
    d.dataset.sq = sq;
    if (o.last && (sq === o.last.from || sq === o.last.to)) d.classList.add('last');
    if (sq === o.sel) d.classList.add('sel');
    const t = (o.targets || []).find(m => m.to === sq);
    if (t) { d.classList.add('target'); if (t.captured) d.classList.add('cap'); }
    const p = g.get(sq);
    if (p) {
      if (p.type === 'k' && p.color === g.turn() && g.inCheck()) d.classList.add('check');
      const img = document.createElement('img'); img.className = 'pc'; img.alt = ''; img.src = PIECE_IMG[p.color + p.type]; d.appendChild(img);
    }
    if (o.badge && o.badge.sq === sq) {
      const b = document.createElement('div'); b.className = 'badge'; b.style.background = o.badge.color; b.textContent = o.badge.text; d.appendChild(b);
    }
    if (col === 0) d.insertAdjacentHTML('beforeend', `<span class="coord r">${r + 1}</span>`);
    if (row === 7) d.insertAdjacentHTML('beforeend', `<span class="coord f">${FILES[f]}</span>`);
    if (o.onClick) d.onclick = () => o.onClick(sq);
    grid.appendChild(d);
  }
  if (o.arrows && o.arrows.length) el.appendChild(arrowsSvg(o.arrows, fl));
}

function center(sq, fl) {
  const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
  return fl ? [7 - f + 0.5, r + 0.5] : [f + 0.5, 7 - r + 0.5];
}

function arrowsSvg(arrows, fl) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 8 8'); svg.setAttribute('class', 'arrows');
  arrows.forEach((a, i) => {
    const [x1, y1] = center(a.from, fl), [x2, y2] = center(a.to, fl);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len;
    const head = 0.42, w = 0.16;
    const bx = x2 - ux * head, by = y2 - uy * head;
    const px = -uy, py = ux;
    const sx = x1 + ux * 0.25, sy = y1 + uy * 0.25;
    const pts = [
      [sx + px * w / 2, sy + py * w / 2], [bx + px * w / 2, by + py * w / 2], [bx + px * 0.24, by + py * 0.24],
      [x2, y2], [bx - px * 0.24, by - py * 0.24], [bx - px * w / 2, by - py * w / 2], [sx - px * w / 2, sy - py * w / 2],
    ];
    const poly = document.createElementNS(NS, 'polygon');
    poly.setAttribute('points', pts.map(p => p.map(v => v.toFixed(3)).join(',')).join(' '));
    poly.setAttribute('fill', a.color || 'rgba(21,120,27,.8)');
    poly.setAttribute('opacity', a.opacity || 0.85);
    svg.appendChild(poly);
  });
  return svg;
}

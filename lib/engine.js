// Pembungkus Stockfish (Web Worker) + rumus peluang menang.
export class Engine {
  constructor(url) {
    this.w = new Worker(url);
    this.q = Promise.resolve();
    this.onLine = null;
    this.w.onmessage = e => { const l = typeof e.data === 'string' ? e.data : ''; this.onLine && this.onLine(l); };
  }
  cmd(c) { this.w.postMessage(c); }
  init() {
    return new Promise(res => {
      this.onLine = l => { if (l === 'readyok') { this.onLine = null; res(); } };
      this.cmd('uci'); this.cmd('isready');
    });
  }
  job(fn) { const p = this.q.then(fn); this.q = p.catch(() => {}); return p; }
  // hasil: { cp, mate, best, pv[] } dari sisi yang mendapat giliran
  search(fen, goCmd, skill = 20) {
    return this.job(() => new Promise(res => {
      let last = { cp: 0, mate: null, pv: [] };
      this.onLine = l => {
        if (l.startsWith('info') && l.includes(' score ') && !l.includes('bound')) {
          const m = l.match(/score (cp|mate) (-?\d+)/);
          if (m && (!l.includes(' multipv ') || l.includes(' multipv 1 '))) {
            const pv = (l.split(' pv ')[1] || '').trim().split(/\s+/).filter(Boolean);
            last = m[1] === 'cp' ? { cp: +m[2], mate: null, pv } : { cp: null, mate: +m[2], pv };
          }
        } else if (l.startsWith('bestmove')) {
          this.onLine = null;
          const bm = l.split(' ')[1];
          res({ ...last, best: bm && bm !== '(none)' ? bm : null });
        }
      };
      this.cmd('setoption name Skill Level value ' + skill);
      this.cmd('position fen ' + fen);
      this.cmd(goCmd);
    }));
  }
}

// rumus Lichess: skor (sisi giliran) -> peluang menang Putih 0..100
export function whiteWin(res, turn) {
  let p;
  if (res.mate !== null) p = res.mate > 0 ? 100 : 0;
  else p = 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * res.cp)) - 1);
  return turn === 'w' ? p : 100 - p;
}

export function evalText(res, turn) {
  const sign = turn === 'w' ? 1 : -1;
  if (res.mate !== null) {
    if (res.mate === 0) return '#';
    const m = res.mate * sign; return (m > 0 ? '' : '-') + 'M' + Math.abs(res.mate);
  }
  const v = res.cp * sign / 100; return (v > 0 ? '+' : '') + v.toFixed(1);
}

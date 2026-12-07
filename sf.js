// Kids Chess Club · Stockfish in the browser, shared by the practice players, game review, hints and the evaluation bar.
// Stockfish (free, open-source chess engine, GPL v3: https://github.com/official-stockfish/Stockfish)
// browser build stockfish.js 10.0.2 by nmrugg (https://github.com/nmrugg/stockfish.js), loaded from cdnjs in a web worker.
// (Newer Stockfish versions need a 40 MB neural network download, too heavy for children's phones.)
// Needs engine.js (parseFEN, legal, makeMove, san, uci, isMate).
(function () {
  const URL_ = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.min.js';
  const MATE = 100000;
  let w = null, ready = false, readyP = null, readyRes = null, job = null;
  const queue = [];

  function start() {
    if (readyP) return readyP;
    readyP = new Promise(res => {
      readyRes = res;
      if (typeof Worker === 'undefined') return res(false);
      try {
        w = new Worker(URL.createObjectURL(new Blob(['importScripts("' + URL_ + '")'], { type: 'application/javascript' })));
        w.onmessage = e => onLine(String(e.data));
        w.onerror = () => { ready = false; res(false); };
        w.postMessage('uci'); w.postMessage('isready');
        setTimeout(() => res(ready), 60000);
      } catch (e) { res(false); }
    });
    return readyP;
  }
  function onLine(l) {
    if (l === 'readyok') { if (!ready) { ready = true; readyRes && readyRes(true); next(); } return; }
    if (!job) return;
    if (l.startsWith('info')) {
      const k = / multipv (\d+)/.exec(l), sc = / score (cp|mate) (-?\d+)/.exec(l), pv = / pv (.+)$/.exec(l), d = / depth (\d+)/.exec(l);
      if (!sc || !pv || / (lowerbound|upperbound)/.test(l)) return;
      const v = sc[1] === 'mate' ? (+sc[2] > 0 ? MATE - +sc[2] : -MATE - +sc[2]) : +sc[2];
      job.lines[k ? k[1] : '1'] = { u: pv[1].split(' ')[0], pv: pv[1].split(' '), s: v, d: +d[1] };
    } else if (l.startsWith('bestmove')) {
      const j = job; job = null; clearTimeout(j.t);
      j.res({ best: l.split(' ')[1], lines: Object.values(j.lines).sort((a, b) => b.s - a.s) });
      next();
    }
  }
  function next() {
    if (job || !ready || !queue.length) return;
    job = queue.shift(); job.lines = {};
    w.postMessage('setoption name Skill Level value 20');
    w.postMessage('setoption name MultiPV value ' + (job.multipv || 1));
    w.postMessage('position fen ' + job.fen);
    w.postMessage('go depth ' + (job.depth || 10) + (job.ms ? ' movetime ' + job.ms : ''));
    job.t = setTimeout(() => { try { w.postMessage('stop'); } catch (e) {} }, (job.ms || 3000) + 6000);
  }
  // analyse one position: scores are from the side to move, in centipawns (mate = ±100000)
  function analyse(fen, opt) {
    opt = opt || {};
    return start().then(ok => ok ? new Promise(res => { queue.push({ fen, depth: opt.depth, multipv: opt.multipv, ms: opt.ms, res }); next(); }) : null);
  }
  function clear() { queue.length = 0; }

  // ---- helpers ----
  const sqName = s => 'abcdefgh'[s & 7] + (8 - (s >> 3));
  const uciOf = m => sqName(m.from) + sqName(m.to) + (m.promo ? String(m.promo).toLowerCase() : '');
  function toFEN(pos, ply) {
    const rows = [];
    for (let r = 0; r < 8; r++) { let s = '', e = 0; for (let f = 0; f < 8; f++) { const p = pos.b[r * 8 + f]; if (!p) e++; else { if (e) s += e; e = 0; s += p; } } if (e) s += e; rows.push(s); }
    return rows.join('/') + ' ' + pos.turn + ' ' + (pos.castle || '-') + ' ' + (pos.ep >= 0 ? sqName(pos.ep) : '-') + ' 0 ' + (Math.floor((ply || 0) / 2) + 1);
  }
  const findMove = (pos, u) => legal(pos).find(m => uciOf(m) === u || uciOf(m) === u + 'q');
  // winning chances (0..100) for the side the score belongs to, as Lichess counts them
  const winPct = cp => { if (cp >= MATE / 2) return 100; if (cp <= -MATE / 2) return 0; const c = Math.max(-1000, Math.min(1000, cp)); return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1); };
  const moveAcc = drop => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));
  // White's view of a score given from the side to move
  const whiteView = (pos, s) => pos.turn === 'w' ? s : -s;
  const fmt = s => s >= MATE / 2 ? 'M' + (MATE - s) : s <= -MATE / 2 ? '-M' + (MATE + s) : (s > 0 ? '+' : '') + (s / 100).toFixed(1);

  // ---- review a whole game: accuracy for both sides and the biggest mistakes ----
  // moves: list of UCI moves; startFen optional. onProgress(done, total).
  async function review(moves, startFen, onProgress, depth) {
    const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    let pos = parseFEN(startFen || START);
    const fens = [toFEN(pos, 0)], poss = [pos], played = [];
    for (let i = 0; i < moves.length; i++) {
      const m = findMove(pos, moves[i]); if (!m) break;
      played.push({ u: uciOf(m), san: san(pos, m) }); pos = makeMove(pos, m); poss.push(pos); fens.push(toFEN(pos, i + 1));
    }
    const ev = [], best = [];
    for (let i = 0; i < fens.length; i++) {
      const p = poss[i];
      if (!legal(p).length) { ev.push(isMate(p) ? (p.turn === 'w' ? -MATE : MATE) : 0); best.push(null); }
      else {
        const r = await window.CCSF.analyse(fens[i], { depth: depth || 10, ms: 900 });
        if (!r || !r.lines.length) return null;
        ev.push(whiteView(p, r.lines[0].s)); best.push({ u: r.lines[0].u, s: r.lines[0].s });
      }
      onProgress && onProgress(i + 1, fens.length);
    }
    const acc = { w: [], b: [] }, mistakes = [];
    for (let i = 0; i < played.length; i++) {
      const side = poss[i].turn, sign = side === 'w' ? 1 : -1;
      const before = winPct(sign * ev[i]), after = winPct(sign * ev[i + 1]), drop = Math.max(0, before - after);
      acc[side].push(moveAcc(drop));
      const b = best[i];
      if (drop >= (i < 8 ? 20 : 10) && b && b.u !== played[i].u) {   // opening moves: only real mistakes
        const bm = findMove(poss[i], b.u);
        mistakes.push({
          ply: i, side, fen: fens[i], played: played[i].u, playedSan: played[i].san, best: b.u, bestSan: bm ? san(poss[i], bm) : b.u,
          drop: Math.round(drop), type: drop >= 30 ? 'blunder' : drop >= 20 ? 'mistake' : 'inaccuracy',
          bestEval: b.s,                                                  // the best move's score for the side to move
          kind: b.s >= MATE / 2 ? 'missedMate' : (sign * ev[i + 1]) <= -MATE / 2 ? 'walkedIntoMate' : 'material'
        });
      }
    }
    const mean = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
    return { v: 1, acc: { w: mean(acc.w), b: mean(acc.b) }, evals: ev, mistakes: mistakes.sort((a, b) => b.drop - a.drop) };
  }

  // ---- evaluation bar: who is better, from White's side (used when watching games) ----
  let barStyle = false;
  function bar(el, fen) {
    if (!el) return;
    if (!barStyle) {
      barStyle = true;
      const st = document.createElement('style');
      st.textContent = '.evb{display:flex;align-items:center;gap:8px;font:700 13px/1.2 system-ui,sans-serif;margin:6px 0}.evb .t{flex:1;height:14px;border-radius:99px;background:#2b2b2b;overflow:hidden;border:1px solid #888}.evb .t i{display:block;height:100%;background:#f4f1e8;transition:width .5s}.evb .n{min-width:46px;text-align:right}.evb small{opacity:.7;font-weight:600}';
      document.head.appendChild(st);
    }
    el.dataset.fen = fen;
    if (!el.innerHTML) el.innerHTML = '<span>⚖️</span><span class="t"><i style="width:50%"></i></span><span class="n">…</span>';
    queue.length = 0;   // only the newest position matters
    analyse(fen, { depth: 11, ms: 1200 }).then(r => {
      if (el.dataset.fen !== fen) return;
      if (!r || !r.lines.length) { el.innerHTML = '<small>⚖️ The evaluation could not run on this device.</small>'; return; }
      const turn = fen.split(' ')[1], s = turn === 'w' ? r.lines[0].s : -r.lines[0].s, pct = Math.round(winPct(s));
      el.innerHTML = '<span title="Who is better (Stockfish)">⚖️</span><span class="t" title="White ' + pct + '% · Black ' + (100 - pct) + '%"><i style="width:' + pct + '%"></i></span><span class="n">' + fmt(s) + '</span>';
      el.title = s > 60 ? 'White is better' : s < -60 ? 'Black is better' : 'About equal';
    });
  }

  window.CCSF = { bar, start, analyse, clear, review, toFEN, uciOf, winPct, fmt, whiteView, MATE, ready: () => ready };
})();

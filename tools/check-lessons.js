// Checks every lesson in learn-data.js with the site's own chess rules:  node tools/check-lessons.js
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const window = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'learn-data.js'), 'utf8'))(window);
const C = window.COURSES;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const sq = n => E.sqIdx(n);
let bad = 0;
const fail = (id, msg) => { bad++; console.log('FAIL ' + id + ': ' + msg); };

// one white piece on a board with black targets and own blockers (same rules as learn.html)
function pieceMoves(b, from) {
  const p = b[from], r0 = from >> 3, f0 = from & 7, out = [];
  const add = (r, f) => { if (r < 0 || r > 7 || f < 0 || f > 7) return false; const t = b[r * 8 + f]; if (t && t === t.toUpperCase()) return false; out.push(r * 8 + f); return !t; };
  const slide = dirs => dirs.forEach(([dr, df]) => { let r = r0 + dr, f = f0 + df; while (add(r, f)) { r += dr; f += df; } });
  const R = [[0, 1], [1, 0], [0, -1], [-1, 0]], B = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (p === 'R') slide(R); if (p === 'B') slide(B); if (p === 'Q') slide(R.concat(B));
  if (p === 'K') R.concat(B).forEach(([dr, df]) => add(r0 + dr, f0 + df));
  if (p === 'N') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([dr, df]) => add(r0 + dr, f0 + df));
  if (p === 'P') {
    const one = (r0 - 1) * 8 + f0;
    if (r0 > 0 && !b[one]) { out.push(one); if (r0 === 6 && !b[one - 8]) out.push(one - 8); }
    [-1, 1].forEach(df => { const f = f0 + df, t = (r0 - 1) * 8 + f; if (f >= 0 && f < 8 && r0 > 0 && b[t] && b[t] === b[t].toLowerCase()) out.push(t); });
  }
  return out;
}
function starsSolvable(L) {
  const b0 = Array(64).fill('');
  (L.own || []).forEach(s => b0[sq(s)] = 'P');
  (L.targets || []).forEach(s => b0[sq(s)] = 'p');
  Object.entries(L.enemy || {}).forEach(([s, p]) => b0[sq(s)] = p);
  b0[sq(L.from)] = L.piece;
  const goals = [...(L.stars || []), ...(L.targets || [])].map(sq);
  const seen = new Set(), queue = [[b0, sq(L.from), 0, 0]];
  while (queue.length) {
    const [b, at, got, d] = queue.shift();
    if (got === (1 << goals.length) - 1) return d;
    if (d > 12) continue;
    for (const to of pieceMoves(b, at)) {
      const nb = b.slice(); nb[to] = b[at]; nb[at] = '';
      if (nb[to] === 'P' && to < 8) nb[to] = 'Q';
      let g = got; goals.forEach((s, i) => { if (s === to) g |= 1 << i; });
      const key = nb.join(',') + '|' + g;
      if (!seen.has(key)) { seen.add(key); queue.push([nb, to, g, d + 1]); }
    }
  }
  return -1;
}
function checkRule(L) {
  const pos = E.parseFEN(L.fen);
  if (E.inCheck({ ...pos, turn: pos.turn === 'w' ? 'b' : 'w' })) return fail(L.id, 'illegal position');
  const ms = E.legal(pos);
  if (L.kind === 'quiz') {
    if (L.options && !L.options.includes(L.answer)) return fail(L.id, 'answer is not one of the options');
    if (!L.options && typeof L.answer !== 'boolean') return fail(L.id, 'yes/no quiz needs answer true/false');
    const t = L.test || {};
    if (t.move && ms.some(m => E.uci(m) === t.move) !== L.answer) return fail(L.id, 'engine disagrees: move ' + t.move);
    if (t.piece && (ms.some(m => m.from === E.sqIdx(t.piece))) !== L.answer) return fail(L.id, 'engine disagrees: piece on ' + t.piece);
    if (t.stalemate && !(ms.length === 0 && !E.inCheck(pos))) return fail(L.id, 'not a stalemate');
    return console.log('ok   ' + L.id + ' quiz: ' + L.q);
  }
  const good = ms.filter(m => ruleOk(L, pos, m));
  if (!good.length) return fail(L.id, 'no move does the task');
  if (L.accept === 'mate' && ms.some(m => { const a = E.makeMove(pos, m); return !E.legal(a).length && !E.inCheck(a); }))
    console.log('     (' + L.id + ' has a stalemate trap, as intended)');
  console.log('ok   ' + L.id + ' task answers: ' + good.map(m => E.san(pos, m)).join(' '));
}
function ruleOk(L, pos, m) {
  const a = E.makeMove(pos, m), A = L.accept, k = pos.b[m.from].toLowerCase() === 'k';
  if (Array.isArray(A)) return A.includes(E.uci(m));
  if (A === 'check') return E.inCheck(a);
  if (A === 'mate') return E.isMate(a);
  if (A === 'promo') return !!m.promo;
  if (A === 'king') return k;
  const chk = E.legal({ ...pos, turn: pos.turn === 'w' ? 'b' : 'w' }).filter(x => pos.b[x.to] && pos.b[x.to].toLowerCase() === 'k').map(x => x.from);
  if (A === 'capture') return chk.includes(m.to);
  if (A === 'block') return !k && !chk.includes(m.to);
  return false;
}
const ids = new Set();
for (const [cid, course] of Object.entries(C)) {
  for (const L of course.lessons) {
    if (ids.has(L.id)) fail(L.id, 'duplicate id'); ids.add(L.id);
    if (L.piece) {
      if (!C.basics.pieces[L.piece]) fail(L.id, 'no rules text for piece ' + L.piece);
      const n = starsSolvable(L);
      if (n < 0) fail(L.id, 'stars cannot all be collected'); else if (n > 7) fail(L.id, 'too long for kids (' + n + ' moves)'); else console.log('ok   ' + L.id + ' stars in ' + n + ' moves');
    } else if (L.kind === 'quiz' || L.kind === 'task') {
      checkRule(L);
    } else if (L.type === 'escape' || L.type === 'mate' || L.fen && !('answer' in L)) {
      const pos = E.parseFEN(L.fen);
      if (E.inCheck({ ...pos, turn: pos.turn === 'w' ? 'b' : 'w' })) { fail(L.id, 'illegal position'); continue; }
      if (L.type === 'escape') { if (!E.inCheck(pos)) fail(L.id, 'not in check'); else console.log('ok   ' + L.id + ' escape: ' + E.legal(pos).length + ' moves'); continue; }
      if (L.type === 'mate') { const m = E.legal(pos).filter(x => E.isMate(E.makeMove(pos, x))); if (!m.length) fail(L.id, 'no mate'); else console.log('ok   ' + L.id + ' mate: ' + m.map(x => E.san(pos, x)).join(',')); continue; }
      // tactic line
      let p = pos, okLine = true; const sans = [];
      for (const u of L.sol) { const m = E.legal(p).find(x => E.uci(x) === u); if (!m) { fail(L.id, 'illegal move ' + u); okLine = false; break; } sans.push(E.san(p, m)); p = E.makeMove(p, m); }
      if (!okLine) continue;
      if (L.mate && !E.isMate(p)) { fail(L.id, 'does not end in mate'); continue; }
      if (!C.tactics.types[L.tactic]) fail(L.id, 'unknown tactic ' + L.tactic);
      console.log('ok   ' + L.id + ' ' + sans.join(' '));
    } else if ('move' in L && 'answer' in L) {
      const pos = E.parseFEN(L.fen), has = E.legal(pos).some(m => E.san(pos, m).replace(/[+#]/g, '') === L.move);
      if (has !== L.answer) fail(L.id, 'castling answer is wrong (engine says ' + has + ')'); else console.log('ok   ' + L.id + ' ' + L.move + ' ' + (has ? 'allowed' : 'not allowed'));
    } else if (L.moves) {
      let p = E.parseFEN(START), okLine = true;
      for (const s of L.moves.split(' ')) { const m = E.legal(p).find(x => E.san(p, x).replace(/[+#]/g, '') === s); if (!m) { fail(L.id, 'illegal move ' + s); okLine = false; break; } p = E.makeMove(p, m); }
      if (okLine && !E.isMate(p)) fail(L.id, 'game does not end in checkmate'); else if (okLine) console.log('ok   ' + L.id + ' ' + L.title);
    }
  }
}
console.log(bad ? bad + ' lesson(s) need fixing' : 'All ' + ids.size + ' lessons check out.');
process.exit(bad ? 1 : 0);

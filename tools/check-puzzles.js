// Checks every puzzle in puzzles-data.js with the site's own chess rules.
//   node tools/check-puzzles.js          -> report
//   node tools/check-puzzles.js --write  -> also fill in each one-move puzzle's accepted answers ("ok")
// One-move kinds: mate (any checkmate is accepted), win (grab material), save (rescue an attacked piece or king).
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const FILE = path.join(__dirname, '..', 'puzzles-data.js');
const src = fs.readFileSync(FILE, 'utf8');
const window = {}; new Function('window', src)(window);
const PUZZLES = window.PUZZLES;

const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const mat = pos => pos.b.reduce((s, p) => p ? s + (p === p.toUpperCase() ? V[p.toLowerCase()] : -V[p]) : s, 0);
function qs(pos, al, be, d) {
  const sg = pos.turn === 'w' ? 1 : -1, ms = E.legal(pos);
  if (!ms.length) return E.inCheck(pos) ? -1000 : 0;
  const stand = sg * mat(pos); if (d > 8) return stand;
  if (!E.inCheck(pos)) { if (stand >= be) return stand; if (stand > al) al = stand; }
  else al = Math.max(al, -1e9);
  for (const m of ms) {
    if (!E.inCheck(pos) && !pos.b[m.to] && !m.promo) continue;
    const v = -qs(E.makeMove(pos, m), -be, -al, d + 1);
    if (v >= be) return v; if (v > al) al = v;
  }
  return E.inCheck(pos) && al < -1e8 ? -1000 : al;
}
function search(pos, d, al, be) {
  const ms = E.legal(pos); if (!ms.length) return E.inCheck(pos) ? -1000 - d : 0;
  if (d === 0) return qs(pos, al, be, 0);
  let best = -1e9;
  for (const m of ms) { const v = -search(E.makeMove(pos, m), d - 1, -be, -al); if (v > best) best = v; if (v > al) al = v; if (al >= be) break; }
  return best;
}
const DEPTH = 2;
let bad = 0;
for (const P of PUZZLES) {
  const pos = E.parseFEN(P.fen), sg = pos.turn === 'w' ? 1 : -1, tag = '#' + P.id + ' ' + (P.kind || P.cat);
  const problems = [];
  if (E.legal(pos).length === 0) problems.push('no legal moves');
  if (E.inCheck({ ...pos, turn: pos.turn === 'w' ? 'b' : 'w' })) problems.push('side NOT to move is in check (illegal position)');
  if (P.sol) { // multi-move line: every move must be legal
    let p = pos; for (const u of P.sol) { const m = E.legal(p).find(x => E.uci(x) === u || E.uci(x) === u + 'q'); if (!m) { problems.push('illegal move in sol: ' + u); break; } p = E.makeMove(p, m); }
    if (P.mate && !E.isMate(p)) problems.push('sol does not end in mate');
    if (P.kind === 'mate2' || P.kind === 'win2') {
      // the first move must be the only good one, and every good final move is accepted
      const first = E.legal(pos).map(m => ({ u: E.uci(m), v: -search(E.makeMove(pos, m), 2, -1e9, 1e9), m }));
      const firstMate = P.kind === 'mate2' ? first.filter(x => { const a = E.makeMove(pos, x.m); if (E.isMate(a)) return false; const rs = E.legal(a); return rs.length && rs.every(r => E.legal(E.makeMove(a, r)).some(f => E.isMate(E.makeMove(E.makeMove(a, r), f)))); }) : null;
      if (firstMate && (firstMate.length !== 1 || firstMate[0].u !== P.sol[0])) problems.push('first move is not the only mate in 2: ' + firstMate.map(x => x.u).join(','));
      if (P.kind === 'win2') { // other first moves must be clearly worse, unless they are listed in "alt"
        first.sort((x, y) => y.v - x.v); const okFirst = [P.sol[0], ...Object.keys(P.alt || {})];
        const top = first[0].v; if (!okFirst.includes(first[0].u) || first.some(x => !okFirst.includes(x.u) && x.v > top - 2)) problems.push('first move not clearly best');
        for (const [u, alt] of Object.entries(P.alt || {})) { let q = pos; for (const mv of [u, ...alt.sol]) { const m = E.legal(q).find(x => E.uci(x) === mv); if (!m) { problems.push('illegal alt move ' + mv); break; } q = E.makeMove(q, m); } }
      }
      let q = pos; for (const u of P.sol.slice(0, 2)) q = E.makeMove(q, E.legal(q).find(x => E.uci(x) === u));
      const fin = E.legal(q).map(m => ({ u: E.uci(m), v: -search(E.makeMove(q, m), 0, -1e9, 1e9), mate: E.isMate(E.makeMove(q, m)) }));
      const bestV = Math.max(...fin.map(x => x.v));
      P.last = P.kind === 'mate2' ? fin.filter(x => x.mate).map(x => x.u) : fin.filter(x => x.v >= bestV && q.b[E.sqIdx(x.u.slice(2, 4))]).map(x => x.u);
      if (!P.last.includes(P.sol[2])) problems.push('final move in sol is not among the best');
      if (P.kind === 'win2' && bestV < sg * mat(pos) + 3) problems.push('does not win material');
    }
    console.log((problems.length ? 'FAIL ' : 'ok   ') + tag + ' line ' + P.sol.join(' ') + (P.last ? '  final answers: ' + P.last.join(',') : '') + (problems.length ? ' -> ' + problems.join('; ') : ''));
    if (problems.length) bad++; continue;
  }
  const moves = E.legal(pos).map(m => ({ m, s: E.san(pos, m), u: E.uci(m), v: -search(E.makeMove(pos, m), DEPTH - 1, -1e9, 1e9) }));
  const start = sg * mat(pos);
  let ok;
  if (P.kind === 'mate') {
    ok = moves.filter(x => E.isMate(E.makeMove(pos, x.m)));
    if (!ok.length) problems.push('no mate in 1');
  } else {
    const best = Math.max(...moves.map(x => x.v));
    ok = moves.filter(x => x.v >= (P.kind === 'win' ? best : best - 1) && x.v > -500);
    if (P.kind === 'win' && best < start + 1) problems.push('no material to win (best ' + best + ', now ' + start + ')');
    if (P.kind === 'save') { // is something really under attack? let the opponent move first
      const flip = { ...pos, turn: pos.turn === 'w' ? 'b' : 'w', ep: -1 };
      const inChk = E.inCheck(pos);
      const threat = inChk ? 99 : start - (-qs(flip, -1e9, 1e9, 0));
      if (threat < 1) problems.push('nothing is under attack');
    }
    if (ok.length > 20) problems.push('too many answers (' + ok.length + ')');
  }
  const list = ok.map(x => x.s).join(' ');
  console.log((problems.length ? 'FAIL ' : 'ok   ') + tag + ' answers: ' + list + (problems.length ? '  -> ' + problems.join('; ') : ''));
  if (problems.length) bad++;
  P.ok = ok.map(x => x.u);
}
if (process.argv.includes('--write')) {
  let out = src;
  for (const P of PUZZLES) if (P.last) {
    const re = new RegExp("(\\{id:" + P.id + ",[^\\n]*?sol:\\[[^\\]]*\\])(, last:\\[[^\\]]*\\])?");
    out = out.replace(re, (m0, a) => a + ", last:['" + P.last.join("','") + "']");
  }
  for (const P of PUZZLES) if (P.ok) {
    const re = new RegExp('(\\{\\s*id:\\s*' + P.id + ',[^\\n]*?)(,\\s*ok:\\s*\\[[^\\]]*\\])?(\\s*,\\s*fen:)');
    out = out.replace(re, (m0, a, _b, c) => a + ", ok:['" + P.ok.join("','") + "']" + c);
  }
  fs.writeFileSync(FILE, out); console.log('answers written to puzzles-data.js');
}
console.log(bad ? bad + ' puzzle(s) need fixing' : 'All ' + PUZZLES.length + ' puzzles check out.');
process.exit(bad ? 1 : 0);

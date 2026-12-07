// Daily: add new puzzles to every level from tools/puzzle-pool.json (Lichess puzzles, public domain).
// Writes puzzles-extra.js (loaded after puzzles-data.js) and remembers progress in tools/puzzle-pool-state.json.
// Usage: node tools/add-daily-puzzles.js [perLevel=20]
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = {};
(0, eval)(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8') + '\n;globalThis.E={parseFEN,legal,makeMove,uci,san,isMate};');
(0, eval)(fs.readFileSync(path.join(ROOT, 'puzzles-data.js'), 'utf8'));
const PER = +process.argv[2] || 20;
const pool = JSON.parse(fs.readFileSync(path.join(__dirname, 'puzzle-pool.json'), 'utf8'));
const stFile = path.join(__dirname, 'puzzle-pool-state.json');
const st = fs.existsSync(stFile) ? JSON.parse(fs.readFileSync(stFile, 'utf8')) : { next: {}, nextId: 10000, days: [], puzzles: [] };

const today = new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);   // Dubai date
if (st.days.includes(today) && !process.argv.includes('--force')) { console.log('already added today', today); process.exit(0); }

// ---- words for children, by Lichess theme ----
const T = {
  backRankMate: ['The king is stuck behind its own pawns. Check on the back row!', 'The king has no escape square on the back row.'],
  smotheredMate: ['The king is surrounded by its own pieces. Which piece can jump in?', 'A knight checkmate: the king is smothered by its own pieces.'],
  hangingPiece: ['One black piece is not protected. Find it and take it!', 'That piece had no defender, so it was free.'],
  fork: ['Look for a move that attacks two things at the same time.', 'That is a fork: one piece attacks two at once, and Black can only save one.'],
  pin: ['Is a black piece stuck in front of its king or queen? Attack it!', 'That piece was pinned: it could not move without exposing something bigger.'],
  skewer: ['Attack a big piece so it must move, and win the piece behind it.', 'That is a skewer: the big piece moved away and the one behind it was lost.'],
  discoveredAttack: ['Move one piece out of the way to uncover an attack by another.', 'A discovered attack: moving one piece opened a line for another.'],
  doubleCheck: ['Find a move that gives check with two pieces at once.', 'Double check: the king had to move, it could not block both checks.'],
  deflection: ['Pull a defender away from its job.', 'The defender was pulled away, so what it guarded was lost.'],
  attraction: ['Lure the king or a piece onto a bad square.', 'The piece was lured onto a square where it could be attacked.'],
  trappedPiece: ['A black piece has no safe squares. Attack it!', 'The piece was trapped: it had nowhere safe to go.'],
  sacrifice: ['Sometimes you have to give something to win more.', 'The sacrifice opened the way to win more.'],
  promotion: ['Can a pawn reach the last row?', 'The pawn became a queen!'],
  capturingDefender: ['Take the piece that is doing the defending.', 'Without its defender, the other piece fell.'],
  interference: ['Put a piece in the way between two black pieces.', 'The blocking move cut the defence.'],
  quietMove: ['The best move is not a check or a capture. Look for a quiet threat.', 'A quiet move set up a threat Black could not stop.'],
  defensiveMove: ['First stop the threat, then strike.', 'Good defence came first.'],
  mate: ['Look for a check the king cannot escape.', 'Checkmate!']
};
const ORDER = ['smotheredMate', 'backRankMate', 'doubleCheck', 'fork', 'skewer', 'pin', 'discoveredAttack', 'deflection', 'attraction', 'capturingDefender', 'interference', 'trappedPiece', 'promotion', 'quietMove', 'sacrifice', 'hangingPiece', 'defensiveMove', 'mate'];
const theme = q => ORDER.find(k => q.t.includes(k) || (k === 'mate' && q.mate));
const sqOf = u => u.slice(0, 2);
function why(q) {
  const k = theme(q), line = q.san.map((s, i) => i % 2 ? s : s).join(' ');
  const end = q.mate ? ' Checkmate!' : '';
  return line + '. ' + (k ? T[k][1] : 'That wins.') + (k !== 'mate' ? end : '');
}
function hint(q) { const k = theme(q); return k ? T[k][0] : 'Look at checks, captures and threats first.'; }
function allMates(fen, upTo) {   // every mating last move
  let p = E.parseFEN(fen); for (const u of upTo) p = E.makeMove(p, E.legal(p).find(m => E.uci(m) === u));
  return E.legal(p).filter(m => E.isMate(E.makeMove(p, m))).map(m => E.uci(m));
}
const L = window.PUZZLE_LEVELS;
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function nextSet(level) {
  const lv = L.find(x => x.level === level), used = new Set(lv.sets.concat(st.puzzles.filter(p => p.level === level).map(p => p.set)));
  if (level === 9 || level === 10) { const base = level === 9 ? 'Challenge' : 'Super Hard'; for (let n = 2; ; n++) if (!used.has(base + ' ' + n)) return base + ' ' + n; }
  for (let n = 0; ; n++) { const nm = 'Set ' + (n < 26 ? letters[n] : letters[Math.floor(n / 26) - 1] + letters[n % 26]); if (!used.has(nm)) return nm; }
}
let added = 0;
for (const lvKey of Object.keys(pool)) {
  const level = +lvKey, list = pool[lvKey], set = nextSet(level);
  let i = st.next[lvKey] || 0, n = 0;
  while (n < PER && i < list.length) {
    const q = list[i++];
    // check the line once more with the engine
    let p = E.parseFEN(q.fen), ok = p.turn === 'w';
    for (const u of q.sol) { const m = ok && E.legal(p).find(x => E.uci(x) === u); if (!m) { ok = false; break; } p = E.makeMove(p, m); }
    if (!ok || E.isMate(p) !== q.mate) continue;
    const id = st.nextId++, base = { id, level, set, fen: q.fen, src: 'lichess:' + q.lid };
    let P;
    if (level === 1) P = { ...base, kind: q.mate ? 'mate' : 'win', ok: q.mate ? allMates(q.fen, []) : [q.sol[0]], hint: hint(q), why: why(q) };
    else if (level <= 4) P = { ...base, kind: q.mate ? 'mate2' : 'win2', ...(q.mate ? { mate: true } : {}), sol: q.sol, last: q.mate ? allMates(q.fen, q.sol.slice(0, -1)) : [q.sol[q.sol.length - 1]], hint: hint(q), why: why(q) };
    else {
      const moves = Math.ceil(q.sol.length / 2), mat = ['hangingPiece', 'fork', 'pin', 'skewer', 'trappedPiece', 'discoveredAttack', 'capturingDefender', 'deflection', 'attraction', 'promotion'].some(k => q.t.includes(k));
      P = { ...base, cat: q.mate ? 'Mate' : mat ? 'Win material' : 'Best move', goal: q.mate ? 'Checkmate in ' + moves + ' moves' : mat ? 'Win material' : 'Find the winning line', ...(q.mate ? { mate: true } : {}), sol: q.sol, hint: hint(q), hintSq: sqOf(q.sol[0]), why: why(q) };
    }
    st.puzzles.push(P); n++; added++;
  }
  st.next[lvKey] = i;
  console.log('level', level, set, '+' + n, '(pool left ' + (list.length - i) + ')');
}
st.days.push(today);
fs.writeFileSync(stFile, JSON.stringify(st));
// puzzles-extra.js: new sets go after each level's own puzzles, so the order and unlocking stay right
const out = '// Generated by tools/add-daily-puzzles.js from Lichess puzzles (public domain). Do not edit by hand.\n' +
  '// Last update: ' + today + ' · ' + st.puzzles.length + ' extra puzzles.\n(function () {\n' +
  '  const X = ' + JSON.stringify(st.puzzles) + ';\n' +
  '  const P = window.PUZZLES, L = window.PUZZLE_LEVELS; if (!P || !L) return;\n' +
  '  X.forEach(p => { const lv = L.find(l => l.level === p.level); if (!lv) return; if (!lv.sets.includes(p.set)) lv.sets.push(p.set);\n' +
  '    let k = -1; P.forEach((q, i) => { if (q.level === p.level) k = i; }); P.splice(k + 1, 0, p); });\n' +
  '})();\n';
fs.writeFileSync(path.join(ROOT, 'puzzles-extra.js'), out);
console.log('added', added, 'total extra', st.puzzles.length);

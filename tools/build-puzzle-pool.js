// One-time: read the Lichess puzzle database (lichess_db_puzzle.csv.zst, public domain / CC0)
// and keep the best puzzles for each level of the club in tools/puzzle-pool.json.
// Usage: node tools/build-puzzle-pool.js <path to lichess_db_puzzle.csv.zst>
// The daily job (tools/add-daily-puzzles.js) takes new puzzles from that pool.
const fs = require('fs'), z = require('zlib'), path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = {};
(0, eval)(fs.readFileSync(path.join(ROOT, 'engine.js'), 'utf8') + '\n;globalThis.E={parseFEN,legal,makeMove,uci,san,isMate,inCheck};');

const PER_LEVEL = +process.argv[3] || 3000;
const has = (t, ...k) => k.some(x => t.includes(x));
// which level a Lichess puzzle fits (null = none). n = number of moves after the opponent's first move.
function levelOf(r, n, t) {
  const mate = t.includes('mate');
  if (n === 1 && r >= 400 && r <= 950 && (t.includes('mateIn1') || (t.includes('hangingPiece') && t.includes('oneMove')))) return 1;
  if (n === 3 && r >= 500 && r <= 1150 && t.includes('mateIn2')) return 2;
  if (n === 3 && r >= 600 && r <= 1200 && !mate && t.includes('fork')) return 3;
  if (n === 3 && r >= 1000 && r <= 1450 && (mate ? t.includes('mateIn2') : has(t, 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'deflection', 'attraction', 'fork', 'trappedPiece'))) return 4;
  if ((n === 3 || n === 5) && r >= 1450 && r <= 1800 && (mate || t.includes('crushing') || t.includes('advantage'))) return 9;
  if ((n === 5 || n === 7) && r >= 1800 && r <= 2250 && (mate || t.includes('crushing'))) return 10;
  return null;
}
const mirrorSq = u => u.replace(/[1-8]/g, d => String(9 - +d));
function toFEN(pos) {
  const rows = [];
  for (let r = 0; r < 8; r++) { let s = '', e = 0; for (let f = 0; f < 8; f++) { const p = pos.b[r * 8 + f]; if (!p) e++; else { if (e) s += e; e = 0; s += p; } } if (e) s += e; rows.push(s); }
  const ep = pos.ep >= 0 ? 'abcdefgh'[pos.ep & 7] + (8 - (pos.ep >> 3)) : '-';
  return rows.join('/') + ' ' + pos.turn + ' ' + (pos.castle || '-') + ' ' + ep + ' 0 1';
}
// flip the board so White is to move: ranks reversed, colours swapped
function mirrorFEN(fen) {
  const [b, t, c, ep] = fen.split(' ');
  const swap = s => s.replace(/[a-zA-Z]/g, ch => ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase());
  const board = b.split('/').reverse().map(swap).join('/');
  let cs = c === '-' ? '-' : swap(c).split('').sort((x, y) => 'KQkq'.indexOf(x) - 'KQkq'.indexOf(y)).join('');
  return board + ' ' + (t === 'w' ? 'b' : 'w') + ' ' + cs + ' ' + (ep === '-' ? '-' : mirrorSq(ep)) + ' 0 1';
}
// position after the opponent's move, White to move, and the child's line; checked move by move
function convert(fen, moves) {
  let pos = E.parseFEN(fen);
  const m0 = E.legal(pos).find(m => E.uci(m) === moves[0]); if (!m0) return null;
  pos = E.makeMove(pos, m0);
  let f = toFEN(pos), line = moves.slice(1);
  if (pos.turn === 'b') { f = mirrorFEN(f); line = line.map(mirrorSq); }
  let p = E.parseFEN(f); if (p.turn !== 'w') return null;
  const sans = [];
  for (const u of line) { const m = E.legal(p).find(x => E.uci(x) === u); if (!m) return null; sans.push(E.san(p, m)); p = E.makeMove(p, m); }
  return { fen: f, sol: line, sans, mates: E.isMate(p) };
}

const file = process.argv[2];
const buf = fs.readFileSync(file);
const cand = { 1: [], 2: [], 3: [], 4: [], 9: [], 10: [] };
let rest = '', rows = 0, header = null;
function line(l) {
  if (!l) return;
  if (!header) { header = l.split(','); return; }
  rows++;
  const c = l.split(',');
  if (c.length < 8) return;
  const [id, fen, mv, rating, rd, pop, plays, themes] = c;
  const r = +rating, P = +pop, N = +plays;
  if (P < 88 || N < 800 || +rd > 90) return;
  const moves = mv.split(' '), t = themes.split(' ');
  const lv = levelOf(r, moves.length - 1, t);
  if (!lv) return;
  cand[lv].push({ id, fen, moves, r, P, N, t });
}
// The file is in "pzstd" form: many zstd frames, each after a small skippable frame that holds its size.
// Plain zstd (one frame) works too.
const opt = { params: { [z.constants.ZSTD_d_windowLogMax]: 31 } };
let off = 0;
while (off < buf.length) {
  const magic = buf.readUInt32LE(off);
  let frame;
  if ((magic & 0xFFFFFFF0) === 0x184D2A50) {
    const sz = buf.readUInt32LE(off + 4);
    if (sz === 4) { const n = buf.readUInt32LE(off + 8); frame = buf.subarray(off + 12, off + 12 + n); off += 12 + n; }
    else { off += 8 + sz; continue; }
  } else { frame = buf.subarray(off); off = buf.length; }
  const s = rest + z.zstdDecompressSync(frame, opt).toString('utf8');
  const ls = s.split('\n'); rest = ls.pop(); ls.forEach(line);
}
line(rest);
finish();
function finish() {
  console.log('rows read', rows);
  const pool = {};
  for (const lv of Object.keys(cand)) {
    // best first: popular and much played, then spread over the rating band
    const list = cand[lv].sort((a, b) => (b.P * Math.log(b.N)) - (a.P * Math.log(a.N)));
    const out = [], seen = new Set();
    for (const q of list) {
      if (out.length >= PER_LEVEL) break;
      const conv = convert(q.fen, q.moves); if (!conv) continue;
      if (seen.has(conv.fen.split(' ')[0])) continue; seen.add(conv.fen.split(' ')[0]);
      const mateT = q.t.includes('mate');
      if (mateT !== conv.mates) continue;               // a "mate" puzzle must end in mate, others must not
      out.push({ lid: q.id, r: q.r, t: q.t.filter(x => !/^(short|long|veryLong|oneMove|middlegame|endgame|opening|master|masterVsMaster|superGM|crushing|advantage)$/.test(x)), fen: conv.fen, sol: conv.sol, san: conv.sans, mate: conv.mates });
    }
    // shuffle so each day mixes ratings and themes (fixed seed: the same order every run)
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    pool[lv] = out;
    console.log('level', lv, 'candidates', cand[lv].length, 'kept', out.length);
  }
  fs.writeFileSync(path.join(__dirname, 'puzzle-pool.json'), JSON.stringify(pool));
  console.log('pool size', fs.statSync(path.join(__dirname, 'puzzle-pool.json')).size);
}

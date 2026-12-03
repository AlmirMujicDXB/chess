// Checks every game in famous-data.js: all moves legal, ids g1..g100 unique, checkmate flag right.
// Run: node tools/check-games.js
const fs = require('fs'), path = require('path');
const E = require('../engine.js');
const window = {}; new Function('window', fs.readFileSync(path.join(__dirname, '..', 'famous-data.js'), 'utf8'))(window);
const G = window.FAMOUS_GAMES, START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
let bad = 0; const ids = new Set(), seen = new Set();
G.forEach((g, i) => {
  const fail = m => { bad++; console.log('FAIL ' + g.id + ' ' + g.title + ': ' + m); };
  if (g.id !== 'g' + (i + 1)) fail('id should be g' + (i + 1));
  if (ids.has(g.id)) fail('duplicate id'); ids.add(g.id);
  if (seen.has(g.moves)) fail('same moves as another game'); seen.add(g.moves);
  if (!['1-0', '0-1', '1/2-1/2'].includes(g.result)) fail('bad result');
  for (const k of ['title', 'white', 'black', 'story']) if (!g[k]) fail('missing ' + k);
  let p = E.parseFEN(START);
  const sans = g.moves.split(' ');
  for (let j = 0; j < sans.length; j++) {
    const m = E.legal(p).find(x => E.san(p, x) === sans[j]);
    if (!m) { fail('illegal move ' + (j + 1) + ': ' + sans[j]); return; }
    p = E.makeMove(p, m);
  }
  if (E.isMate(p) !== !!g.mate) fail('checkmate flag is wrong');
  if (E.isMate(p) && (p.turn === 'w') !== (g.result === '0-1')) fail('mated side does not match the result');
});
console.log(bad ? bad + ' problem(s)' : 'All ' + G.length + ' famous games check out.');
process.exit(bad ? 1 : 0);

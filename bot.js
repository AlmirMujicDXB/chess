// Kevin (about 1300–1600 Elo), Ranjith (about 1000–1300 Elo) and Eric (about 800–1000 Elo): move choice, a different level each day.
// Uses engine.js (legal, makeMove, isMate, inCheck). Runs on the page of the child who plays against them.
(function () {
  const BOTS = ['ranjith', 'eric', 'kevin'];
  const VAL = { p: 100, n: 300, b: 310, r: 500, q: 900, k: 0 };
  const isBot = id => BOTS.includes(String(id || '').toLowerCase());
  // today's playing strength, the same all day for everyone
  function elo(id) {
    const day = new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10);
    let h = 7;
    for (const c of id + '|' + day) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const n = String(id).toLowerCase();
    return n === 'kevin' ? 1300 + (h % 301) : n === 'ranjith' ? 1000 + (h % 301) : 800 + (h % 201);
  }
  function material(pos, side) {
    let s = 0;
    for (const p of pos.b) {
      if (!p) continue;
      const v = VAL[p.toLowerCase()] || 0;
      s += ((p === p.toUpperCase()) === (side === 'w')) ? v : -v;
    }
    return s;
  }
  // score of a move = material after the opponent's best reply (one move of look-ahead)
  function scoreMove(pos, m, side) {
    const p1 = makeMove(pos, m);
    const replies = legal(p1);
    if (!replies.length) return inCheck(p1) ? 1e6 : -300 + material(p1, side) * 0; // mate wins; stalemate is avoided
    let worst = Infinity;
    for (const r of replies) {
      const p2 = makeMove(p1, r);
      if (inCheck(p2) && !legal(p2).length) return -1e6;   // walks into mate
      const s = material(p2, side);
      if (s < worst) worst = s;
    }
    return worst;
  }
  // tournament games: 30% weaker (Kevin about 910–1120, Ranjith 700–910, Eric 560–700)
  const TOURNEY_FACTOR = 0.7;
  function pick(pos, id, opts) {
    const moves = legal(pos);
    if (!moves.length) return null;
    const e = elo(id) * (opts && opts.tournament ? TOURNEY_FACTOR : 1), strong = e >= 1000, top = e >= 1300, low = e < 800;
    const cl = x => Math.max(0, Math.min(1, x));
    const skill = cl(top ? (e - 1300) / 300 : strong ? (e - 1000) / 300 : low ? (e - 500) / 300 : (e - 800) / 200);   // 0 … 1 inside the band
    const side = pos.turn;
    const scored = moves.map(m => ({ m, s: scoreMove(pos, m, side) + Math.random() * 40 }));
    scored.sort((a, b) => b.s - a.s);
    if (scored[0].s >= 1e6 && (strong || Math.random() < (low ? 0.55 + 0.45 * skill : 0.8 + 0.2 * skill))) return scored[0].m;  // sees mate in one
    const r = Math.random();
    const best = top ? 0.95 + 0.05 * skill : strong ? 0.86 + 0.12 * skill : low ? 0.42 + 0.2 * skill : 0.62 + 0.2 * skill;   // plays the best move this often
    if (r < best) return scored[0].m;
    const safe = scored.filter(x => x.s > -1e6);
    if ((strong || r < best + 0.40) && safe.length) return safe[Math.floor(Math.random() * Math.min(top ? 2 : 4, safe.length))].m;  // a decent move
    return (safe.length ? safe : scored)[Math.floor(Math.random() * (safe.length || scored.length))].m;       // a beginner's move
  }
  // a short "thinking" pause so it feels like a person
  const thinkMs = pos => 1200 + Math.random() * 2600 + (pos.b.filter(Boolean).length < 12 ? 800 : 0);
  window.CCBot = { BOTS, isBot, elo, pick, thinkMs };
})();

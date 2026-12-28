// Computer opponents: move choice. The Practice room's Easy, Medium and Hard levels use the strengths kept under the old ids eric, ranjith and kevin (those players were removed from the club on 9 Dec 2026).
// Each one adapts its level to each child (see bot_elo).
// Uses engine.js (legal, makeMove, inCheck): a small alpha-beta search with piece-square tables. Runs on the page of the child who plays against them.
(function () {
  // Practice players: the database says who they are (players.is_bot). Mujo, Mak and Almir are the coach's own accounts:
  // they play as practice players until the real person logs in, then they stop.
  const BOTS = ['mujo', 'almir', 'jenny'];
  async function loadBots() {
    try {
      if (!window.CC || !CC.online) return;
      const r = await CC.read('players?select=id&is_bot=eq.true');
      if (Array.isArray(r)) { BOTS.length = 0; r.forEach(x => BOTS.push(x.id)); }
    } catch (e) {}
  }
  setTimeout(loadBots, 0); setInterval(loadBots, 60000);
  const VAL = { p: 100, n: 300, b: 310, r: 500, q: 900, k: 0 };
  const RETIRED = ['eric', 'ranjith', 'kevin']; // old practice players: their past games still count for the children, but they are not players any more
  const isBot = id => BOTS.includes(String(id || '').toLowerCase()) || RETIRED.includes(String(id || '').toLowerCase());
  // Each practice player has its own level against each child (table bot_elo, updated by the database after every game):
  // a child's win raises it, a loss lowers it (100 points in their first 10 games together, 50 after), never below the floor.
  const START = { eric: 900, ranjith: 1150, kevin: 1450, mujo: 400, mak: 500, almir: 500, jenny: 300 }, FLOOR = { eric: 800, ranjith: 1000, kevin: 1200, mujo: 400, mak: 500, almir: 500, jenny: 300 },
    CEIL = { mujo: 400, mak: 500, almir: 500, jenny: 300 }; // fixed strengths: Mujo 400, Almir 500, Jenny 300 (28 Dec 2026; Mak removed from the club)
  const REL = {};
  const setElo = (bot, player, v) => { REL[String(bot).toLowerCase() + '|' + String(player).toLowerCase()] = +v; };
  function elo(id, opp) {
    const b = String(id).toLowerCase(), v = opp != null ? REL[b + '|' + String(opp).toLowerCase()] : undefined;
    return Math.min(CEIL[b] || 99999, Math.max(FLOOR[b] || 800, v || START[b] || 900));
  }
  // alpha-beta search used by bot.js (needs engine.js: legal, makeMove, inCheck)
  const SV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  // piece-square tables, a8 = index 0, from White's view
  const PST = {
   p:[0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
   n:[-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
   b:[-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
   r:[0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
   q:[-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
   k:[-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20],
   ke:[-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50]
  };
  function evaluate(pos) {               // from the side to move
    let s = 0, mat = 0;
    for (const p of pos.b) if (p && p.toLowerCase() !== 'p' && p.toLowerCase() !== 'k') mat += SV[p.toLowerCase()];
    const end = mat <= 2600;
    for (let i = 0; i < 64; i++) {
      const p = pos.b[i]; if (!p) continue;
      const t = p.toLowerCase(), w = p !== t, tab = PST[t === 'k' && end ? 'ke' : t];
      const v = SV[t] + tab[w ? i : (7 - (i >> 3)) * 8 + (i & 7)];
      s += w ? v : -v;
    }
    return pos.turn === 'w' ? s : -s;
  }
  const MATE = 1e5;
  function order(pos, moves) {
    return moves.map(m => { const c = pos.b[m.to]; return { m, k: (c ? 10 * SV[c.toLowerCase()] - SV[pos.b[m.from].toLowerCase()] / 10 : 0) + (m.promo ? 800 : 0) }; })
      .sort((a, b) => b.k - a.k).map(x => x.m);
  }
  function quiesce(pos, a, b, budget, d) {
    budget.n++;
    const stand = evaluate(pos);
    if (stand >= b) return stand;
    if (stand > a) a = stand;
    if (d > 4 || budget.n > budget.max * 2) return stand;
    const caps = legal(pos).filter(m => pos.b[m.to] || m.promo);
    for (const m of order(pos, caps)) {
      const v = -quiesce(makeMove(pos, m), -b, -a, budget, d + 1);
      if (v >= b) return v;
      if (v > a) a = v;
    }
    return a;
  }
  function negamax(pos, depth, a, b, budget, ply) {
    budget.n++;
      const moves = legal(pos);
    if (!moves.length) return inCheck(pos) ? -MATE + ply : 0;
    if (depth <= 0) return quiesce(pos, a, b, budget, 0);
    let best = -Infinity;
    for (const m of order(pos, moves)) {
      const v = -negamax(makeMove(pos, m), depth - 1, -b, -a, budget, ply + 1);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  // every root move with its score. Iterative deepening: a deeper search only counts if it finished in its node budget
  function rootScores(pos, depth, maxNodes) {
    let moves = order(pos, legal(pos)), done = null;
    for (let d = 1; d <= depth; d++) {
      const budget = { n: 0, max: maxNodes, hit: false };
      const res = [];
      for (const m of moves) {
        res.push({ m, s: -negamax(makeMove(pos, m), d - 1, -Infinity, Infinity, budget, 1) });
        if (budget.n > maxNodes) { budget.hit = true; break; }
      }
      if (budget.hit && done) break;
      done = res.length === moves.length ? res : (done || res);
      moves = done.slice().sort((a, b) => b.s - a.s).map(x => x.m);
      if (budget.hit) break;
    }
    return done;
  }
  // How each level plays (Elo of the day; tournament games are 30% weaker):
  //   depth = how many moves ahead it looks · noise = random score wobble · slip = chance of a weaker move · blunder = chance of a random move
  function style(e) {
    if (e >= 1300) return { depth: 3, noise: Math.max(4, 8 + (1600 - e) / 30), slip: 0.04, win: 60, blunder: 0 };
    if (e >= 1000) return { depth: 2, noise: 20 + (1300 - e) / 15, slip: 0.10, win: 90, blunder: 0.01 };
    if (e >= 800) return { depth: 2, noise: 40, slip: 0.16, win: 150, blunder: 0.03 };
    if (e >= 450) return { depth: 1, noise: 60, slip: 0.22, win: 220, blunder: 0.07 };
    if (e >= 350) return { depth: 1, noise: 80, slip: 0.28, win: 260, blunder: 0.10 };
    return { depth: 1, noise: 100, slip: 0.33, win: 300, blunder: 0.14 };
  }
  // tournament games: 30% weaker
  const TOURNEY_FACTOR = 1; // bots play at full strength in tournaments too (10 Dec 2026)
  function pick(pos, id, opts) {
    const moves = legal(pos);
    if (!moves.length) return null;
    if (moves.length === 1) return moves[0];
    const e = ((opts && opts.elo) || elo(id, opts && opts.opp)) * (opts && opts.tournament ? TOURNEY_FACTOR : 1), st = style(e);
    const sc = rootScores(pos, st.depth, st.depth >= 3 ? 18000 : 12000)
      .map(x => ({ m: x.m, s: x.s + (Math.abs(x.s) > MATE / 2 ? 0 : (Math.random() * 2 - 1) * st.noise) }))
      .sort((a, b) => b.s - a.s);
    const best = sc[0];
    if (best.s > MATE / 2) return best.m;                       // always takes a mate it sees
    const r = Math.random();
    if (r < st.blunder) { const ok = sc.filter(x => x.s > -MATE / 2); return ok.length ? ok[Math.floor(Math.random() * ok.length)].m : best.m; }
    if (r < st.blunder + st.slip) { const near = sc.filter(x => x.s >= best.s - st.win); return near[Math.floor(Math.random() * near.length)].m; }
    return best.m;
  }
  // ===== Kevin: Stockfish (free, open-source chess engine, GPL v3: https://github.com/official-stockfish/Stockfish ;
  // browser build stockfish.js 10.0.2 by nmrugg: https://github.com/nmrugg/stockfish.js), loaded from cdnjs in a web worker.
  // While it loads (first time can take ~15 s on a slow phone) or if it fails, Kevin uses the engine above.
  // The engine itself lives in sf.js (window.CCSF), shared with game review, hints and the evaluation bar.
  const warm = () => { if (window.CCSF) CCSF.start(); };
  const sfReady = () => !!(window.CCSF && CCSF.ready());
  // full-strength Stockfish, 6 best moves with scores; the level is chosen below (more reliable than Stockfish's own Skill Level)
  async function sfMove(fen, depth, ms) {
    if (!sfReady()) return null;
    const r = await CCSF.analyse(fen, { depth, multipv: 6, ms });
    return r ? r.lines.map(x => ({ u: x.u, s: x.s, d: x.d })) : null;
  }
  const uciOf = m => { const f = s => 'abcdefgh'[s & 7] + (8 - (s >> 3)); return f(m.from) + f(m.to) + (m.promo ? String(m.promo).toLowerCase() : ''); };
  // Every practice player uses Stockfish once it has loaded. The Elo sets how deep it looks and how often it slips:
  //   800 → looks 3 moves deep, small slips now and then · 1300 → 5 deep · 1600 → 8 deep, almost no slips · 2000+ → 10–12 deep
  function sfLevel(e) {
    const depth = e < 700 ? 2 : e < 900 ? 3 : e < 1100 ? 4 : e < 1300 ? 5 : e < 1500 ? 6 : e < 1700 ? 8 : e < 2000 ? 10 : 12;
    return { depth, noise: Math.max(4, 120 - e / 15), slip: Math.max(0.01, 0.35 - e / 5000), win: Math.max(30, 300 - e / 7), blunder: Math.max(0, 0.12 - e / 10000) };
  }
  async function pickAsync(pos, id, opts, fen) {
    if (isBot(id) && fen) {
      warm();
      const e = ((opts && opts.elo) || elo(id, opts && opts.opp)) * (opts && opts.tournament ? TOURNEY_FACTOR : 1), L = sfLevel(e);
      const lines = await sfMove(fen, L.depth, e >= 1700 ? 900 : 450);
      const all = legal(pos);
      const sc = (lines || []).map(x => ({ m: all.find(m => uciOf(m) === x.u), s: x.s + (Math.abs(x.s) > MATE / 2 ? 0 : (Math.random() * 2 - 1) * L.noise) })).filter(x => x.m).sort((a, b) => b.s - a.s);
      if (sc.length) {
        const best = sc[0], r = Math.random();
        if (best.s > MATE / 2) return best.m;                                                 // always takes a mate it sees
        if (r < L.blunder) { const ok = sc.filter(x => x.s > best.s - 400); return ok[ok.length - 1].m; }   // an outright weaker move
        if (r < L.blunder + L.slip) { const near = sc.filter(x => x.s >= best.s - L.win); return near[Math.floor(Math.random() * near.length)].m; }
        return best.m;
      }
    }
    return pick(pos, id, opts);   // built-in engine while Stockfish loads, or if it fails
  }
  // a short "thinking" pause so it feels like a person
  const thinkMs = pos => 600 + Math.random() * 1800 + (pos.b.filter(Boolean).length < 12 ? 800 : 0);
  window.CCBot = { BOTS, isBot, elo, setElo, START, FLOOR, pick, pickAsync, warm, thinkMs, sfState: () => (sfReady() ? 'ready' : window.CCSF ? 'loading' : 'off') };
})();

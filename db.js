// Shared player data for the competition.
// Online (Supabase) when supabase-config.js is filled in; otherwise players are kept on this device.
// Every page saves progress to localStorage as before (keys cc_<name>_solved/_mem/_coord/_game),
// then calls CC.push(name) to copy it to the shared leaderboard.
// Database setup: supabase-setup.sql
(function () {
  const cfg = window.SUPABASE_CONFIG || {};
  const online = !!(cfg.url && cfg.key);
  const ls = {
    get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }
  };
  const idOf = n => String(n).trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanName = n => String(n).trim().replace(/\s+/g, ' ');

  async function api(path, body) {
    const h = { apikey: cfg.key, 'Content-Type': 'application/json' };
    if (cfg.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + cfg.key; // older "anon" keys
    const r = await fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/' + path,
      body === undefined ? { headers: h } : { method: 'POST', headers: h, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('server ' + r.status + ' ' + await r.text());
    return r.json();
  }

  async function hash(name, pin) {
    const d = new TextEncoder().encode('cc|' + idOf(name) + '|' + pin);
    const h = await crypto.subtle.digest('SHA-256', d);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Progress stored on this device for a player
  function localStats(name) {
    let solved = [];
    try { solved = JSON.parse(ls.get('cc_' + name + '_solved') || '[]') } catch (e) {}
    return {
      solved: solved.filter(i => Number.isInteger(i) && i >= 0 && i < 1000),
      mem: +(ls.get('cc_' + name + '_mem') || 0),
      coord: +(ls.get('cc_' + name + '_coord') || 0),
      game: ls.get('cc_' + name + '_game') === '1',
      pscores: readScores(name)
    };
  }
  // Points earned per puzzle id (10, minus 2 per wrong move and 1 per hint; fixed at the first solve)
  function readScores(name) {
    try { const o = JSON.parse(ls.get('cc_' + name + '_pscore') || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function mergeScores(a, b) {
    const out = { ...(a || {}) };
    for (const [k, v] of Object.entries(b || {})) out[k] = k in out ? Math.min(out[k], v) : v;
    return out;
  }
  const puzzlePoints = s => (s.solved || []).reduce((t, id) => t + (s.pscores && s.pscores[id] != null ? +s.pscores[id] : 10), 0);
  function writeLocal(name, s) {
    ls.set('cc_' + name + '_solved', JSON.stringify(s.solved || []));
    ls.set('cc_' + name + '_mem', String(s.mem || 0));
    ls.set('cc_' + name + '_coord', String(s.coord || 0));
    ls.set('cc_' + name + '_game', s.game ? '1' : '0');
    ls.set('cc_' + name + '_pscore', JSON.stringify(s.pscores || {}));
  }
  // Best of two records (never lose progress when switching devices)
  function best(a, b) {
    return {
      solved: [...new Set([...(a.solved || []), ...(b.solved || [])])].sort((x, y) => x - y),
      mem: Math.max(a.mem || 0, b.mem || 0),
      coord: Math.max(a.coord || 0, b.coord || 0),
      game: !!(a.game || b.game),
      pscores: mergeScores(a.pscores, b.pscores)
    };
  }

  // Puzzle ids of Level 1 (all, or one set); falls back to the known ids if puzzles-data.js isn't loaded
  function setIds(set) {
    const P = window.PUZZLES;
    if (P) return P.filter(p => p.level === 1 && (!set || p.set === set)).map(p => p.id);
    const all = Array.from({ length: 27 }, (_, i) => 100 + i);
    return set === 'Set A' ? all.slice(0, 9) : all;
  }
  const puzzleTotal = () => (window.PUZZLES ? window.PUZZLES.length : 36);

  // Weekly homework and points: one place so every page agrees
  function homework(s) {
    return [
      { t: 'Finish Level 1 · Set A (9 puzzles)', d: setIds('Set A').every(i => s.solved.includes(i)) },
      { t: 'Finish all of Level 1 (27 puzzles)', d: setIds().every(i => s.solved.includes(i)) },
      { t: 'Pass the Medium level of the memory game', d: s.mem >= 2 },
      { t: 'Score 15 or more in the coordinates race', d: s.coord >= 15 },
      { t: 'Play one full game and write down all the moves', d: s.game, manual: true },
      { t: 'Play 3 games in the game room this week (' + Math.min(s.weekGames || 0, 3) + '/3)', d: (s.weekGames || 0) >= 3, pts: 50 }
    ];
  }
  // Points: puzzles up to 10 each (minus 2 per wrong move, 1 per hint), memory level 10 each, best race 1 per square, homework 5 per task (the weekly
  // games task is worth 50), and games in the game room: win 25, draw 15, loss 5.
  const GAME_PTS = { win: 25, draw: 15, loss: 5 };
  function points(s) {
    const hw = homework(s).filter(g => g.d).reduce((t, g) => t + (g.pts || 5), 0);
    return puzzlePoints(s) + s.mem * 10 + s.coord + hw
      + (s.wins || 0) * GAME_PTS.win + (s.draws || 0) * GAME_PTS.draw + (s.losses || 0) * GAME_PTS.loss;
  }
  // Monday 00:00 of this week, on this device's clock
  function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  // Wins / draws / losses / games this week for every player. A game counts once both players have moved.
  async function gameStats() {
    const out = {}, ws = weekStart();
    if (!online) return out;
    let gs = [];
    try { gs = await api('games?select=white,black,result,moves,updated&status=eq.finished'); } catch (e) { return out; }
    const add = (id, k) => { out[id] = out[id] || { wins: 0, draws: 0, losses: 0, weekGames: 0 }; out[id][k]++; };
    for (const g of gs) {
      if ((g.moves || []).length < 2) continue;
      const w = g.result === '1-0' ? 'wins' : g.result === '0-1' ? 'losses' : 'draws';
      const b = g.result === '1-0' ? 'losses' : g.result === '0-1' ? 'wins' : 'draws';
      add(g.white, w); add(g.black, b);
      if (Date.parse(g.updated) >= ws) { add(g.white, 'weekGames'); add(g.black, 'weekGames'); }
    }
    return out;
  }

  const localPlayers = () => { try { return JSON.parse(ls.get('cc_players') || '[]') } catch (e) { return [] } };

  async function register(name, pin, icon, color, phone) {
    name = cleanName(name);
    const pinH = await hash(name, pin);
    if (online) {
      let ok;
      try { ok = await api('rpc/cc_register', { p_name: name, p_pin: pinH, p_icon: icon, p_color: color, p_phone: phone }); }
      catch (e) { if (/phone/.test(e.message)) throw new Error('phone'); throw e; }
      if (!ok) throw new Error('taken');
      notifyCoach(name, phone, icon);
    } else {
      const list = localPlayers();
      if (list.some(p => idOf(p.name) === idOf(name))) throw new Error('taken');
      list.push({ name, pin: pinH, icon, color, created: Date.now() });
      ls.set('cc_players', JSON.stringify(list));
    }
    ls.set('cc_pin_' + idOf(name), pinH);
    ls.set('cc_student', name);
    if (online) await push(name);
    return name;
  }

  // Email the coach about a new player (FormSubmit.co; the address is set in supabase-config.js)
  function notifyCoach(name, phone, icon) {
    const to = window.COACH_EMAIL;
    if (!to) return;
    const when = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai' });
    fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ _subject: 'New chess player: ' + name, _template: 'table', _captcha: 'false',
        Name: name, 'Parent mobile': phone, Piece: icon, 'Registered (Dubai time)': when, Website: location.origin + location.pathname })
    }).catch(e => console.warn('Coach email not sent', e));
  }

  async function login(name, pin) {
    name = cleanName(name);
    const pinH = await hash(name, pin);
    let p;
    if (online) {
      p = await api('rpc/cc_login', { p_name: name, p_pin: pinH });
      if (p && p.error) throw new Error(p.error);
      writeLocal(p.name, best(localStats(p.name), p)); // bring progress to this device
    } else {
      p = localPlayers().find(x => idOf(x.name) === idOf(name));
      if (!p) throw new Error('notfound');
      if (p.pin !== pinH) throw new Error('pin');
    }
    ls.set('cc_pin_' + idOf(p.name), pinH);
    ls.set('cc_student', p.name);
    return p.name;
  }

  function logout() { ls.set('cc_student', '') }

  // Copy this device's progress for a player to the shared leaderboard
  async function push(name) {
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !name || !pinH) return;
    try {
      const s = localStats(name);
      await api('rpc/cc_push', { p_name: name, p_pin: pinH, p_solved: s.solved, p_mem: s.mem, p_coord: s.coord, p_game: s.game, p_pscores: s.pscores });
    } catch (e) { console.warn('Could not save to leaderboard', e) }
  }

  async function listPlayers() {
    let list;
    if (online) {
      list = await api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores');
      const me = ls.get('cc_student');
      list = list.map(p => p.name === me ? { ...p, ...best(p, localStats(p.name)), game: localStats(p.name).game } : p);
    } else {
      list = localPlayers().map(p => ({ ...p, ...localStats(p.name) }));
    }
    const gst = await gameStats();
    return list.map(p => {
      const s = { solved: p.solved || [], mem: p.mem || 0, coord: p.coord || 0, game: !!p.game, pscores: p.pscores || {},
        wins: 0, draws: 0, losses: 0, weekGames: 0, ...(gst[idOf(p.name)] || {}) };
      return { name: p.name, icon: p.icon || '♟', color: p.color || '#1f6b45', updated: p.updated ? Date.parse(p.updated) || p.updated : 0, ...s,
        hw: homework(s).filter(g => g.d).length, hwTotal: homework(s).length, points: points(s) };
    });
  }

  // For the Play page: raw access to the shared database, and this device's PIN hash for a player
  const pinOf = name => ls.get('cc_pin_' + idOf(name));
  const rpc = (fn, body) => api('rpc/' + fn, body);
  const read = path => api(path);

  // Ahan and Kartik keep the name cards and the progress keys they already have.
  const BUILT_IN = [
    { name: 'Ahan', color: '#d9822b', icon: '♞' },
    { name: 'Kartik', color: '#2b6fd9', icon: '♜' }
  ];
  const NOTES = [
    { id: 'checks', title: 'Before every move' },
    { id: 'values', title: 'What the pieces are worth' },
    { id: 'opening', title: 'Opening golden rules' }
  ];
  const isBuiltIn = name => BUILT_IN.some(s => s.name === name);

  function countOf(k) {
    const n = Math.floor(+(ls.get(k) || 0));
    return Number.isFinite(n) && n > 0 ? Math.min(n, 1000000) : 0;
  }
  function bump(k) { ls.set(k, String(countOf(k) + 1)); }
  function tryMap(name) {
    try {
      const v = JSON.parse(ls.get('cc_' + name + '_tries') || '{}');
      if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
      const out = {};
      for (const k of Object.keys(v)) {
        const id = +k, n = Math.floor(+v[k]);
        if (Number.isInteger(id) && id >= 0 && id < 10000 && n > 0) out[id] = Math.min(n, 1000000);
      }
      return out;
    } catch (e) { return {}; }
  }
  function idList(name, suffix, max) {
    try {
      const v = JSON.parse(ls.get('cc_' + name + '_' + suffix) || '[]');
      if (!Array.isArray(v)) return [];
      const out = [];
      v.forEach(n => { if (Number.isInteger(n) && n >= 0 && n < max && out.indexOf(n) === -1) out.push(n); });
      return out;
    } catch (e) { return []; }
  }
  // Everything this device has saved for one student, including the original solved / memory / race / homework keys.
  function activity(name) {
    const base = localStats(name);
    const tries = tryMap(name) || {};
    const tried = Object.keys(tries).map(Number);
    base.solved.forEach(id => { if (tried.indexOf(id) === -1) tried.push(id); });
    let attempts = 0;
    Object.keys(tries).forEach(k => { attempts += tries[k]; });
    const pstars = readObj(name, 'pstars');
    let puzzleStars = 0;
    Object.keys(pstars).forEach(k => { const n = +pstars[k] || 0; if (n > 0) puzzleStars += Math.min(3, n); });
    const rawPieces = readObj(name, 'pieces');
    const pieceStars = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    Object.keys(pieceStars).forEach(k => { pieceStars[k] = Math.max(0, Math.min(3, +rawPieces[k] || 0)); });
    const st = streakOf(name);
    const out = {
      ...base, tries, tried, attempts,
      hints: countOf('cc_' + name + '_hints'),
      wrong: countOf('cc_' + name + '_wrong'),
      memRounds: countOf('cc_' + name + '_mrounds'),
      memPerfect: countOf('cc_' + name + '_mperfect'),
      coordRaces: countOf('cc_' + name + '_craces'),
      coordLast: countOf('cc_' + name + '_clast'),
      coordLastMiss: countOf('cc_' + name + '_clastmiss'),
      notes: readNotes(name),
      writing: ls.get('cc_' + name + '_writing') || '',
      tips: idList(name, 'tips', 40),
      puzzleStars, pieceStars, streak: st.n, trainedToday: st.today, week: weekCounts(name)
    };
    out.badges = badgeList(out);
    return out;
  }
  // notes are stored as string ids, not numbers. idList filters integers, so read notes separately.
  function readNotes(name) {
    try {
      const v = JSON.parse(ls.get('cc_' + name + '_notes') || '[]');
      if (!Array.isArray(v)) return [];
      return NOTES.map(n => n.id).filter(id => v.indexOf(id) !== -1);
    } catch (e) { return []; }
  }
  function writeNotes(name, ids) {
    const arr = NOTES.map(n => n.id).filter(id => ids.indexOf(id) !== -1);
    ls.set('cc_' + name + '_notes', JSON.stringify(arr));
    return arr;
  }
  function recordTry(name, id) {
    if (!name || !Number.isInteger(id) || id < 0 || id >= 10000) return;
    const map = tryMap(name);
    map[id] = (map[id] || 0) + 1;
    ls.set('cc_' + name + '_tries', JSON.stringify(map));
  }
  function recordHint(name) { if (name) bump('cc_' + name + '_hints'); }
  function recordWrong(name) { if (name) bump('cc_' + name + '_wrong'); }
  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(iso, delta) {
    const p = iso.split('-').map(Number);
    const dt = new Date(p[0], p[1] - 1, p[2]);
    dt.setDate(dt.getDate() + delta);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }
  function readLog(name) {
    try {
      const v = JSON.parse(ls.get('cc_' + name + '_log') || '[]');
      if (!Array.isArray(v)) return [];
      return v.filter(x => x && typeof x.d === 'string' && typeof x.k === 'string').slice(-400);
    } catch (e) { return []; }
  }
  function logAct(name, kind) {
    if (!name || !kind) return;
    const log = readLog(name);
    log.push({ d: todayStr(), k: kind });
    ls.set('cc_' + name + '_log', JSON.stringify(log.slice(-400)));
  }
  function streakOf(name) {
    const set = new Set(readLog(name).map(x => x.d));
    const today = todayStr(), yday = addDays(today, -1);
    let cursor = set.has(today) ? today : set.has(yday) ? yday : null;
    if (!cursor) return { n: 0, today: false };
    let n = 0;
    while (set.has(cursor)) { n++; cursor = addDays(cursor, -1); }
    return { n, today: set.has(today) };
  }
  function weekCounts(name) {
    const today = todayStr();
    const monday = addDays(today, -((new Date().getDay() + 6) % 7));
    const counts = { puzzle: 0, memory: 0, race: 0, piece: 0, note: 0 };
    readLog(name).forEach(x => { if (x.d >= monday && counts[x.k] != null) counts[x.k]++; });
    return counts;
  }
  function readObj(name, suffix) {
    try {
      const v = JSON.parse(ls.get('cc_' + name + '_' + suffix) || '{}');
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch (e) { return {}; }
  }
  function awardPuzzleStars(name, id, stars) {
    if (!name || !Number.isInteger(id)) return 0;
    const map = readObj(name, 'pstars');
    const next = Math.max(+map[id] || 0, Math.max(1, Math.min(3, stars | 0)));
    map[id] = next;
    ls.set('cc_' + name + '_pstars', JSON.stringify(map));
    logAct(name, 'puzzle');
    return next;
  }
  function awardPiece(name, piece, stars) {
    if (!name || !'pnbrqk'.includes(piece)) return 0;
    const map = readObj(name, 'pieces');
    const next = Math.max(+map[piece] || 0, Math.max(0, Math.min(3, stars | 0)));
    map[piece] = next;
    ls.set('cc_' + name + '_pieces', JSON.stringify(map));
    logAct(name, 'piece');
    return next;
  }
  const MATE_IDS = [100, 101, 102, 109, 110, 111, 118, 119, 120, 0, 1, 2];
  function badgeList(a) {
    const solved = new Set(a.solved || []);
    const pc = a.pieceStars || {};
    const mate = window.PUZZLES
      ? window.PUZZLES.some(p => solved.has(p.id) && (p.kind === 'mate' || p.kind === 'mate2' || p.cat === 'Mate' || p.mate))
      : MATE_IDS.some(id => solved.has(id));
    return [
      { id: 'mate', icon: '👑', name: 'First Checkmate', on: mate },
      { id: 'knight', icon: '♞', name: 'Knight Master', on: (pc.n || 0) >= 3 },
      { id: 'pawn', icon: '♟', name: 'Pawn Pal', on: (pc.p || 0) >= 3 },
      { id: 'streak3', icon: '🔥', name: '3-day streak', on: a.streak >= 3 },
      { id: 'streak7', icon: '🌟', name: '7-day streak', on: a.streak >= 7 },
      { id: 'stars', icon: '⭐', name: 'Star Collector', on: a.puzzleStars >= 9 },
      { id: 'memory', icon: '🧠', name: 'Memory Star', on: a.mem >= 2 },
      { id: 'race', icon: '🏁', name: 'Square Finder', on: a.coord >= 10 }
    ];
  }
  function recordMemRound(name, perfect) {
    if (!name) return;
    bump('cc_' + name + '_mrounds');
    if (perfect) bump('cc_' + name + '_mperfect');
    logAct(name, 'memory');
  }
  function recordRace(name, score, misses) {
    if (!name) return;
    bump('cc_' + name + '_craces');
    ls.set('cc_' + name + '_clast', String(Math.max(0, Math.min(1000000, Math.floor(+score || 0)))));
    ls.set('cc_' + name + '_clastmiss', String(Math.max(0, Math.min(1000000, Math.floor(+misses || 0)))));
    logAct(name, 'race');
  }
  function markTip(name, index) {
    if (!name || !Number.isInteger(index) || index < 0 || index > 30) return;
    const tips = idList(name, 'tips', 40);
    if (tips.indexOf(index) === -1) { tips.push(index); ls.set('cc_' + name + '_tips', JSON.stringify(tips)); }
  }
  function saveWriting(name, text) {
    if (!name) return false;
    ls.set('cc_' + name + '_writing', String(text == null ? '' : text).slice(0, 8000));
    return true;
  }
  function markNoteRead(name, id) {
    if (!name || !NOTES.some(n => n.id === id)) return null;
    const cur = readNotes(name);
    if (cur.indexOf(id) === -1) { cur.push(id); logAct(name, 'note'); }
    return writeNotes(name, cur);
  }
  function toggleNote(name, id) {
    if (!name || !NOTES.some(n => n.id === id)) return null;
    const cur = readNotes(name);
    return writeNotes(name, NOTES.map(n => n.id).filter(nid => nid === id ? cur.indexOf(nid) === -1 : cur.indexOf(nid) !== -1));
  }

  function listLocalStudents() {
    const names = new Set(BUILT_IN.map(s => s.name));
    try {
      const saved = JSON.parse(ls.get('cc_players') || '[]');
      if (Array.isArray(saved)) saved.forEach(p => { if (p && p.name) names.add(p.name); });
    } catch (e) {}
    const cur = ls.get('cc_student');
    if (cur) names.add(cur);
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const m = k.match(/^cc_(.+)_solved$/);
        if (m && m[1] && m[1] !== 'guest') names.add(m[1]);
      }
    } catch (e) {}
    return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b));
  }

  window.CC = { puzzlePoints, gameStats, homework, points, GAME_PTS, pinOf, rpc, read, puzzleTotal, online, register, login, logout, push, listPlayers, localStats, idOf, cleanName,
    BUILT_IN, NOTES, isBuiltIn, activity, recordTry, recordHint, recordWrong, recordMemRound, recordRace, markTip, saveWriting, markNoteRead, toggleNote, readNotes,
    awardPuzzleStars, awardPiece, listLocalStudents, streakOf, weekCounts };
})();

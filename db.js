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
  // a name from an id when the player row is not at hand: 'ranjith' -> 'Ranjith'
  const cap = id => String(id || '').replace(/(^|\s)\S/g, c => c.toUpperCase());
  const cleanName = n => String(n).trim().replace(/\s+/g, ' ');
  // New players must use a real name: letters only, at least 3 of them, and not a word like "AI" or "Bot" (also checked by the server, update 36)
  const NOT_NAMES = ['ai','a i','al','bot','robot','chatgpt','gpt','claude','gemini','copilot','computer','engine','stockfish','test','tester','admin','coach','player','guest','user','unknown','anonymous','nobody','someone','chess','kid','kids'];
  const realName = n => { n = cleanName(n); const w = n.toLowerCase().replace(/[.'-]/g, ' ').split(/\s+/).filter(Boolean);
    return /^\p{L}[\p{L} .'-]{1,19}$/u.test(n) && (n.match(/\p{L}/gu) || []).length >= 3 && !NOT_NAMES.includes(w.join(' ')) && !w.some(x => ['bot','robot','gpt','chatgpt'].includes(x)); };

  async function api(path, body) {
    const h = { apikey: cfg.key, 'Content-Type': 'application/json' };
    if (cfg.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + cfg.key; // older "anon" keys
    const r = await fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/' + path,
      body === undefined ? { headers: h, cache: 'no-store' } : { method: 'POST', headers: h, body: JSON.stringify(body), cache: 'no-store' });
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
      pscores: readScores(name),
      learned: readLearned(name)
    };
  }
  // Beginners' School lessons finished (ids like b1, t12, c3, m20)
  const LESSON_ID = /^([btcm][0-9]{1,2}|g([1-9][0-9]?|100))$/;
  function readLearned(name) {
    try { return Object.keys(JSON.parse(ls.get('cc_' + name + '_learn') || '{}') || {}).filter(k => LESSON_ID.test(k)); } catch (e) { return []; }
  }
  // lessons that still exist (removed lessons don't count)
  function lessonCount(ids) {
    const C = window.COURSES; if (!C) return (ids || []).length;
    const all = new Set(window.RETIRED_LESSONS || []); for (const c of Object.values(C)) for (const l of c.lessons) all.add(l.id);
    return (ids || []).filter(id => all.has(id)).length;
  }
  // Famous games watched to the end (ids g1-g100)
  const famousCount = ids => (ids || []).filter(id => /^g([1-9]\d?|100)$/.test(id)).length;
  // ===== POINTS TABLE (change the numbers here) =====
  const PTS = { lesson: 5, famous: 10, puzzle: 10, challenge: 50, superHard: 100, memoryLevel: 10, raceSquare: 2, homeworkTask: 50, homeworkGames: 200, tourney1: 500, tourney2: 300, tourney3: 200 };
  // Points earned per puzzle id (by level: 2, 5, 10, 20, 50, 100; minus 0, 1, 2, 5, 10, 20 per wrong move or hint; fixed at the first solve)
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
    const lp = {}; (s.learned || []).forEach(id => { lp[id] = 1; }); ls.set('cc_' + name + '_learn', JSON.stringify(lp));
  }
  // Best of two records (never lose progress when switching devices)
  function best(a, b) {
    return {
      solved: [...new Set([...(a.solved || []), ...(b.solved || [])])].sort((x, y) => x - y),
      mem: Math.max(a.mem || 0, b.mem || 0),
      coord: Math.max(a.coord || 0, b.coord || 0),
      game: !!(a.game || b.game),
      pscores: mergeScores(a.pscores, b.pscores),
      learned: [...new Set([...(a.learned || []), ...(b.learned || [])])]
    };
  }

  // Puzzle ids of Level 1 (all, or one set); falls back to the known ids if puzzles-data.js isn't loaded
  function setIds(set) {
    const P = window.PUZZLES;
    if (P) return P.filter(p => p.level === 1 && p.id < 1000 && (!set || p.set === set)).map(p => p.id);   // the club's own Level 1 (not the daily extra sets)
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
      { t: 'Play 3 games in the game room this week (' + Math.min(s.weekGames || 0, 3) + '/3)', d: (s.weekGames || 0) >= 3, pts: PTS.homeworkGames }
    ];
  }
  // Points: see PTS above. Games in the game room: win 200, draw 100, loss 50.
  // tournament prizes (s.places = list of final places, e.g. [1, 3])
  const tourneyBonus = s => (s.places || []).reduce((t, pl) => t + (pl === 1 ? PTS.tourney1 : pl === 2 ? PTS.tourney2 : pl === 3 ? PTS.tourney3 : 0), 0);
  async function tourneyPlaces() {
    const out = {};
    if (!online) return out;
    try { (await api('tourney_players?select=player,place&place=lte.3')).forEach(r => { (out[r.player] = out[r.player] || []).push(r.place); }); } catch (e) {}
    return out;
  }
  // Sunday 14:58–19:30 Dubai time: pages keep the tournament moving
  // who cannot start a new game right now: { id: 'playing' | 'tournament' }
  async function busyMap() {
    const out = {};
    if (!online) return out;
    try {
      const [gs, ts] = await Promise.all([api('games?select=white,black&status=eq.active'), api('tournaments?select=id&status=eq.running')]);
      gs.forEach(g => { out[g.white] = out[g.white] || 'playing'; out[g.black] = out[g.black] || 'playing'; });
      if (ts.length) (await api('tourney_players?select=player&tid=in.(' + ts.map(t => t.id).join(',') + ')')).forEach(r => { out[r.player] = 'tournament'; });
    } catch (e) {}
    return out;
  }
  // extra tournaments (any day): start times of open/running ones, refreshed every 5 minutes
  let extraT = [], extraAt = 0;
  async function loadExtraT() {
    if (!online || Date.now() - extraAt < 3e5) return; extraAt = Date.now();
    try { extraT = (await api('tournaments?select=starts,status&status=in.(open,running)')).map(t => ({ s: Date.parse(t.starts), run: t.status === 'running' })); } catch (e) {}
  }
  const tourneyWindow = () => {
    loadExtraT();
    const now = Date.now(), d = new Date(now + 4 * 36e5), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    if (d.getUTCDay() === 0 && m >= 595 && m <= 1260) return true;   // Sunday 9:55–21:00 Dubai
    return extraT.some(t => t.run || (now >= t.s - 5 * 6e4 && now <= t.s + 4 * 36e5));
  };
  const GAME_PTS = { win: 200, draw: 100, loss: 50, shortDraw: -500 };
  // A draw agreed before move 5 (fewer than 10 half-moves) is treated as trying to farm points: -500 for both players
  const isShortDraw = g => g.result === '1/2-1/2' && g.reason === 'agreed' && (g.moves || []).length < 10;
  function points(s) {
    const hw = homework(s).filter(g => g.d).reduce((t, g) => t + (g.pts || PTS.homeworkTask), 0);
    return puzzlePoints(s) + lessonCount(s.learned) * PTS.lesson + famousCount(s.learned) * PTS.famous + s.mem * PTS.memoryLevel + s.coord * PTS.raceSquare + hw
      + (s.wins || 0) * GAME_PTS.win + (s.draws || 0) * GAME_PTS.draw + (s.losses || 0) * GAME_PTS.loss + (s.shortDraws || 0) * GAME_PTS.shortDraw + tourneyBonus(s) + (s.bonus || 0) + (s.extra || 0);
  }
  // Monday 00:00 of this week, on this device's clock
  function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  // Wins / draws / losses / games this week for every player. A game counts once both players have moved.
  async function gameStats() {
    const out = {}, ws = weekStart();
    if (!online) return out;
    let gs = [];
    try { gs = await api('games?select=white,black,result,reason,moves,updated&status=eq.finished'); } catch (e) { return out; }
    const add = (id, k) => { out[id] = out[id] || { wins: 0, draws: 0, losses: 0, weekGames: 0, shortDraws: 0 }; out[id][k]++; };
    for (const g of gs) {
      if (isShortDraw(g)) { add(g.white, 'shortDraws'); add(g.black, 'shortDraws'); continue; }
      if ((g.moves || []).length < 2) continue;
      const w = g.result === '1-0' ? 'wins' : g.result === '0-1' ? 'losses' : 'draws';
      const b = g.result === '1-0' ? 'losses' : g.result === '0-1' ? 'wins' : 'draws';
      add(g.white, w); add(g.black, b);
      if (Date.parse(g.updated) >= ws) { add(g.white, 'weekGames'); add(g.black, 'weekGames'); }
    }
    return out;
  }

  const localPlayers = () => { try { return JSON.parse(ls.get('cc_players') || '[]') } catch (e) { return [] } };

  async function register(name, pin, icon, color, phone, pet, petColor) {
    name = cleanName(name);
    const pinH = await hash(name, pin);
    if (online) {
      let ok;
      try { ok = await api('rpc/cc_register', { p_name: name, p_pin: pinH, p_icon: icon, p_color: color, p_phone: phone, p_pet: pet || null, p_pet_color: petColor || null }); }
      catch (e) { if (/realname/.test(e.message)) throw new Error('realname'); if (/phone/.test(e.message)) throw new Error('phone'); throw e; }
      if (!ok) throw new Error('taken');
      notifyCoach(name, phone, icon);
      ls.set('cc_pin_' + idOf(name), pinH);
      return null; // waits for the coach to accept it in the Coach's room (supabase-update-37)
    } else {
      const list = localPlayers();
      if (list.some(p => idOf(p.name) === idOf(name))) throw new Error('taken');
      list.push({ name, pin: pinH, icon, color, created: Date.now() });
      ls.set('cc_players', JSON.stringify(list));
    }
    ls.set('cc_pin_' + idOf(name), pinH);
    ls.set('cc_student', name); lastVisit = 0; setTimeout(visit, 500);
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
    ls.set('cc_student', p.name); lastVisit = 0; setTimeout(visit, 500);
    return p.name;
  }

  // Chess Buddy: rename or recolour the pet (supabase-update-38)
  async function pet(name, petName, petColor) {
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return true;
    return api('rpc/cc_pet', { p_name: name, p_pin: pinH, p_pet: petName, p_color: petColor });
  }
  // Chess Buddy shop (supabase-update-39): save character/name/colour/outfit, buy an item with coins
  async function petSave(name, d) {
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return false;
    return api('rpc/cc_pet_save', { p_name: name, p_pin: pinH, p_char: d.char || null, p_pet: d.name || null, p_color: d.color || null, p_equip: d.equip || null });
  }
  async function petFlag(name, flag) { // buddy's national flag (supabase-update-43)
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return false;
    return api('rpc/cc_pet_flag', { p_name: name, p_pin: pinH, p_flag: flag || null });
  }
  // Battle Arena (supabase-update-45): the server rolls all dice
  const arenaCall = (fn, extra) => { const me = ls.get('cc_student'), pinH = me && ls.get('cc_pin_' + idOf(me)); if (!online || !pinH) return Promise.resolve(null); return api('rpc/' + fn, Object.assign({ p_name: me, p_pin: pinH }, extra)); };
  const arena = {
    start: (opp, live, pts) => arenaCall('cc_arena_start', { p_opp: opp, p_live: !!live, p_points: Math.floor(pts || 0) }),
    answer: (id, yes, pts) => arenaCall('cc_arena_answer', { p_id: id, p_accept: !!yes, p_points: Math.floor(pts || 0) }),
    cancel: id => arenaCall('cc_arena_cancel', { p_id: id }),
    roll: id => arenaCall('cc_arena_roll', { p_id: id }),
    get: id => api('cc_arena?id=eq.' + (+id) + '&select=*').then(r => r[0] || null),
    invites: me => api('cc_arena?b=eq.' + encodeURIComponent(idOf(me)) + '&status=eq.invite&order=created.desc&limit=3&select=*'),
    recent: () => api('cc_arena?status=eq.done&winner=not.is.null&order=updated.desc&limit=400&select=a,b,winner,updated'),
    diamonds: name => api('rpc/cc_diamonds', { p_id: idOf(name) }),
    bots: () => api('players?is_bot=eq.true&select=name').then(r => r.map(x => idOf(x.name)))
  };
  async function petTrain(name, stat, pts) { // Training Gym level (supabase-update-46)
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return { error: 'offline' };
    return api('rpc/cc_pet_train', { p_name: name, p_pin: pinH, p_stat: stat, p_points: Math.floor(pts || 0) });
  }
  async function petLv(name, lv) { // keep the buddy level others see up to date
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return false;
    return api('rpc/cc_pet_lv', { p_name: name, p_pin: pinH, p_lv: lv });
  }
  async function petBuy(name, item, pts) {
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH) return { error: 'offline' };
    return api('rpc/cc_pet_buy', { p_name: name, p_pin: pinH, p_item: item, p_points: Math.floor(pts || 0) });
  }

  function logout() { ls.set('cc_student', '') }

  // Copy this device's progress for a player to the shared leaderboard
  async function push(name) {
    const pinH = ls.get('cc_pin_' + idOf(name));
    if (!online || !name || !pinH) return;
    try {
      const s = localStats(name);
      await api('rpc/cc_push', { p_name: name, p_pin: pinH, p_solved: s.solved, p_mem: s.mem, p_coord: s.coord, p_game: s.game, p_pscores: s.pscores, p_learned: s.learned })
        .catch(() => api('rpc/cc_push', { p_name: name, p_pin: pinH, p_solved: s.solved, p_mem: s.mem, p_coord: s.coord, p_game: s.game, p_pscores: s.pscores }));
    } catch (e) { console.warn('Could not save to leaderboard', e) }
  }

  // Log a visit for the coach (the database counts one visit per 30 minutes)
  let lastVisit = 0;
  function visit() {
    const name = ls.get('cc_student'), pinH = name && ls.get('cc_pin_' + idOf(name));
    if (!online || !pinH || Date.now() - lastVisit < 5 * 60000) return;
    lastVisit = Date.now();
    api('rpc/cc_visit', { p_name: name, p_pin: pinH }).catch(() => {});
  }
  if (typeof document !== 'undefined' && !/coach\.html/.test(location.pathname)) {
    setTimeout(visit, 1500);
    // heartbeat: Mujo, Mak and Almir play as bots only while the real person is away (supabase-update-28)
    const here = () => { const n = ls.get('cc_student'), p = n && ls.get('cc_pin_' + idOf(n)); if (online && p && !document.hidden) api('rpc/cc_here', { p_name: n, p_pin: p }).catch(() => {}); };
    setTimeout(here, 2000); setInterval(here, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) here(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) visit(); });
  }

  // Practice room points (drills, openings, bot ladder, daily challenge, guesses, blindfold): totals per child
  async function extraTotals() {
    const out = {};
    if (!online) return out;
    try { (await api('extra_points?select=player,pts')).forEach(r => { out[r.player] = (out[r.player] || 0) + r.pts; }); } catch (e) {}
    return out;
  }
  // claim practice points once per key; the server caps them
  async function extra(name, key, pts) {
    if (!online || !name) return 0;
    try { return await api('rpc/cc_extra', { p_name: name, p_pin: pinOf(name), p_key: key, p_pts: pts }); } catch (e) { return 0; }
  }
  async function myExtras(name) {
    if (!online || !name) return {};
    try { const o = {}; (await api('extra_points?select=key,pts&player=eq.' + encodeURIComponent(idOf(name)))).forEach(r => { o[r.key] = r.pts; }); return o; } catch (e) { return {}; }
  }
  async function listPlayers() {
    let list;
    if (online) {
      list = await api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus,rating,rated_games,pet_name,pet_color,pet_char,pet_items,pet_equip,pet_spent,pet_lv,pet_flag,pet_train')
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus,rating,rated_games,pet_name,pet_color,pet_char,pet_items,pet_equip,pet_spent,pet_lv,pet_flag'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus,rating,rated_games,pet_name,pet_color,pet_char,pet_items,pet_equip,pet_spent'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus,rating,rated_games,pet_name,pet_color'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus,rating,rated_games'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen,bonus'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned,last_seen'))
        .catch(() => api('players?select=name,icon,color,solved,mem,coord,game,updated,pscores,learned'));
      const me = ls.get('cc_student');
      list = list.map(p => p.name === me ? { ...p, ...best(p, localStats(p.name)), game: localStats(p.name).game } : p);
    } else {
      list = localPlayers().map(p => ({ ...p, ...localStats(p.name) }));
    }
    const [gst, tpl, ext] = await Promise.all([gameStats(), tourneyPlaces(), extraTotals()]);
    return list.map(p => {
      const s = { solved: p.solved || [], mem: p.mem || 0, coord: p.coord || 0, game: !!p.game, pscores: p.pscores || {}, learned: p.learned || [],
        wins: 0, draws: 0, losses: 0, weekGames: 0, shortDraws: 0, ...(gst[idOf(p.name)] || {}), places: tpl[idOf(p.name)] || [], bonus: p.bonus || 0, extra: ext[idOf(p.name)] || 0 };
      return { name: p.name, icon: p.icon || '♟', color: p.color || '#1f6b45', last_seen: p.last_seen || null, rating: p.rating || 1000, rated_games: p.rated_games || 0, pet_name: p.pet_name || null, pet_color: p.pet_color || null, pet_char: p.pet_char || null, pet_flag: p.pet_flag || null, pet_train: p.pet_train || {}, pet_items: p.pet_items || [], pet_equip: p.pet_equip || {}, pet_spent: p.pet_spent || 0, updated: p.updated ? Date.parse(p.updated) || p.updated : 0, ...s,
        hw: homework(s).filter(g => g.d).length, hwTotal: homework(s).length, points: points(s) };
    });
  }

  // For the Play page: raw access to the shared database, and this device's PIN hash for a player
  const pinOf = name => ls.get('cc_pin_' + idOf(name));
  const rpc = (fn, body) => api('rpc/' + fn, body);
  const read = path => api(path);

  window.CC = { arena, realName, pet, petSave, petBuy, petTrain, petLv, petFlag, extra, myExtras, cap, busyMap, tourneyBonus, tourneyPlaces, tourneyWindow, isShortDraw, PTS, famousCount, visit, lessonCount, puzzlePoints, gameStats, homework, points, GAME_PTS, pinOf, rpc, read, puzzleTotal, online, register, login, logout, push, listPlayers, localStats, homework, points, idOf, cleanName };
})();

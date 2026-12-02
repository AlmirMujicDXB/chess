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
      game: ls.get('cc_' + name + '_game') === '1'
    };
  }
  function writeLocal(name, s) {
    ls.set('cc_' + name + '_solved', JSON.stringify(s.solved || []));
    ls.set('cc_' + name + '_mem', String(s.mem || 0));
    ls.set('cc_' + name + '_coord', String(s.coord || 0));
    ls.set('cc_' + name + '_game', s.game ? '1' : '0');
  }
  // Best of two records (never lose progress when switching devices)
  function best(a, b) {
    return {
      solved: [...new Set([...(a.solved || []), ...(b.solved || [])])].sort((x, y) => x - y),
      mem: Math.max(a.mem || 0, b.mem || 0),
      coord: Math.max(a.coord || 0, b.coord || 0),
      game: !!(a.game || b.game)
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
      { t: 'Play one full game and write down all the moves', d: s.game, manual: true }
    ];
  }
  function points(s) {
    return s.solved.length * 10 + s.mem * 10 + s.coord + homework(s).filter(g => g.d).length * 5;
  }

  const localPlayers = () => { try { return JSON.parse(ls.get('cc_players') || '[]') } catch (e) { return [] } };

  async function register(name, pin, icon, color) {
    name = cleanName(name);
    const pinH = await hash(name, pin);
    if (online) {
      const ok = await api('rpc/cc_register', { p_name: name, p_pin: pinH, p_icon: icon, p_color: color });
      if (!ok) throw new Error('taken');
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
      await api('rpc/cc_push', { p_name: name, p_pin: pinH, p_solved: s.solved, p_mem: s.mem, p_coord: s.coord, p_game: s.game });
    } catch (e) { console.warn('Could not save to leaderboard', e) }
  }

  async function listPlayers() {
    let list;
    if (online) {
      list = await api('players?select=name,icon,color,solved,mem,coord,game,updated');
      const me = ls.get('cc_student');
      list = list.map(p => p.name === me ? { ...p, ...best(p, localStats(p.name)), game: localStats(p.name).game } : p);
    } else {
      list = localPlayers().map(p => ({ ...p, ...localStats(p.name) }));
    }
    return list.map(p => {
      const s = { solved: p.solved || [], mem: p.mem || 0, coord: p.coord || 0, game: !!p.game };
      return { name: p.name, icon: p.icon || '♟', color: p.color || '#1f6b45', updated: p.updated ? Date.parse(p.updated) || p.updated : 0, ...s,
        hw: homework(s).filter(g => g.d).length, points: points(s) };
    });
  }

  // For the Play page: raw access to the shared database, and this device's PIN hash for a player
  const pinOf = name => ls.get('cc_pin_' + idOf(name));
  const rpc = (fn, body) => api('rpc/' + fn, body);
  const read = path => api(path);

  window.CC = { pinOf, rpc, read, puzzleTotal, online, register, login, logout, push, listPlayers, localStats, homework, points, idOf, cleanName };
})();

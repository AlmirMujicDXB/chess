// Shared player data for the competition.
// Online (Firebase Firestore) when firebase-config.js is filled in; otherwise players are kept on this device.
// Every page saves progress to localStorage as before (keys cc_<name>_solved/_mem/_coord/_game),
// then calls CC.push(name) to copy it to the shared leaderboard.
(function () {
  const VER = '10.12.2';
  const cfg = window.FIREBASE_CONFIG || {};
  const online = !!(cfg.apiKey && cfg.projectId);
  const ls = {
    get(k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} }
  };
  const idOf = n => String(n).trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanName = n => String(n).trim().replace(/\s+/g, ' ');

  let fsP = null;
  function fs() {
    if (!fsP) fsP = Promise.all([
      import('https://www.gstatic.com/firebasejs/' + VER + '/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/' + VER + '/firebase-firestore.js')
    ]).then(([a, f]) => ({ db: f.getFirestore(a.initializeApp(cfg)), f }));
    return fsP;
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
      solved: solved.filter(i => Number.isInteger(i) && i >= 0 && i < 9),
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

  // Weekly homework and points: one place so every page agrees
  function homework(s) {
    return [
      { t: 'Solve all 3 mate puzzles', d: [0, 1, 2].every(i => s.solved.includes(i)) },
      { t: 'Solve 6 puzzles in total', d: s.solved.length >= 6 },
      { t: 'Pass the Medium level of the memory game', d: s.mem >= 2 },
      { t: 'Score 15 or more in the coordinates race', d: s.coord >= 15 },
      { t: 'Play one full game and write down all the moves', d: s.game, manual: true }
    ];
  }
  function points(s) {
    return s.solved.length * 10 + s.mem * 10 + s.coord + homework(s).filter(g => g.d).length * 5;
  }

  const localPlayers = () => { try { return JSON.parse(ls.get('cc_players') || '[]') } catch (e) { return [] } };

  async function getRemote(name) {
    const { db, f } = await fs();
    const snap = await f.getDoc(f.doc(db, 'players', idOf(name)));
    return snap.exists() ? snap.data() : null;
  }

  async function register(name, pin, icon, color) {
    name = cleanName(name);
    const pinH = await hash(name, pin);
    if (online) {
      if (await getRemote(name)) throw new Error('taken');
      const { db, f } = await fs();
      const s = localStats(name);
      await f.setDoc(f.doc(db, 'players', idOf(name)), {
        name, pin: pinH, icon, color, ...s, created: Date.now(), updated: Date.now()
      });
    } else {
      const list = localPlayers();
      if (list.some(p => idOf(p.name) === idOf(name))) throw new Error('taken');
      list.push({ name, pin: pinH, icon, color, created: Date.now() });
      ls.set('cc_players', JSON.stringify(list));
    }
    ls.set('cc_student', name);
    return name;
  }

  async function login(name, pin) {
    const pinH = await hash(name, pin);
    let p;
    if (online) p = await getRemote(name);
    else p = localPlayers().find(x => idOf(x.name) === idOf(name));
    if (!p) throw new Error('notfound');
    if (p.pin !== pinH) throw new Error('pin');
    if (online) writeLocal(p.name, best(localStats(p.name), p)); // bring progress to this device
    ls.set('cc_student', p.name);
    return p.name;
  }

  function logout() { ls.set('cc_student', '') }

  // Copy this device's progress for a player to the shared leaderboard
  async function push(name) {
    if (!online || !name) return;
    try {
      const { db, f } = await fs();
      const ref = f.doc(db, 'players', idOf(name));
      const snap = await f.getDoc(ref);
      if (!snap.exists()) return;
      const local = localStats(name);
      const merged = { ...best(snap.data(), local), game: local.game }; // the homework tick can be undone
      await f.updateDoc(ref, { ...merged, updated: Date.now() });
    } catch (e) { console.warn('Could not save to leaderboard', e) }
  }

  async function listPlayers() {
    let list;
    if (online) {
      const { db, f } = await fs();
      const snap = await f.getDocs(f.collection(db, 'players'));
      list = snap.docs.map(d => d.data());
      const me = ls.get('cc_student');
      list = list.map(p => p.name === me ? { ...p, ...best(p, localStats(p.name)), game: localStats(p.name).game } : p);
    } else {
      list = localPlayers().map(p => ({ ...p, ...localStats(p.name) }));
    }
    return list.map(p => {
      const s = { solved: p.solved || [], mem: p.mem || 0, coord: p.coord || 0, game: !!p.game };
      return { name: p.name, icon: p.icon || '♟', color: p.color || '#1f6b45', updated: p.updated || 0, ...s,
        hw: homework(s).filter(g => g.d).length, points: points(s) };
    });
  }

  window.CC = { online, register, login, logout, push, listPlayers, localStats, homework, points, idOf, cleanName };
})();

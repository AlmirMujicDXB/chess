// Live layer for every page except the game room (play.html has its own):
// keeps the logged-in child "online", shows challenges from friends as a pop-up on any page,
// and takes the challenger into the game as soon as the friend accepts.
(function () {
  if (!window.CC || !CC.online || /play\.html/.test(location.pathname)) return;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } } };
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const me = ls.get('cc_student'); if (!me) return;
  const myId = CC.idOf(me), pin = ls.get('cc_pin_' + myId); if (!pin) return;
  const SEEN_EVERY = 30000, POLL_EVERY = 12000, POLL_FAST = 4000;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const names = {};
  async function who(id) {
    if (names[id]) return names[id];
    try { const r = await CC.read('players?select=name,icon,color&id=eq.' + encodeURIComponent(id)); names[id] = r && r[0] ? r[0] : { name: id, icon: '♟', color: '#1f6b45' }; }
    catch (e) { names[id] = { name: id, icon: '♟', color: '#1f6b45' }; }
    return names[id];
  }

  // ---- styles and the pop-up box ----
  const css = document.createElement('style');
  css.textContent = `
  .ccl{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9999;width:min(460px,calc(100vw - 24px));background:#fff;color:#14211a;border-radius:18px;border:3px solid #e3a72f;box-shadow:0 22px 50px -14px rgba(0,0,0,.5);padding:14px 16px;font:15px/1.4 Archivo,Inter,system-ui,sans-serif;animation:cclIn .35s ease}
  .ccl .top{display:flex;align-items:center;gap:12px}
  .ccl .av{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:26px;font-family:"Segoe UI Symbol","Noto Sans Symbols2","DejaVu Sans",serif}
  .ccl b{font-size:17px}.ccl small{display:block;color:#566a5d;font-size:13px}
  .ccl .row{display:flex;gap:8px;margin-top:12px}
  .ccl button{flex:1;min-height:46px;border-radius:12px;border:0;font:800 16px Archivo,Inter,sans-serif;cursor:pointer}
  .ccl .yes{background:#1f6b45;color:#fff}.ccl .no{background:#eef3ee;color:#14211a;border:1px solid #d3ded5}
  .ccl.wait{border-color:#1f6b45}
  @keyframes cclIn{from{opacity:0;transform:translate(-50%,-14px)}}
  @media(prefers-reduced-motion:reduce){.ccl{animation:none}}`;
  document.head.appendChild(css);
  let box = null, showing = null;
  function close() { if (box) box.remove(); box = null; showing = null; }
  function ding() { try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(.18, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + .5); o.start(); o.stop(a.currentTime + .5); } catch (e) {} }

  async function showTourney(g) {
    if (showing === 'tg' + g.id) return;
    const o = await who(g.white === myId ? g.black : g.white);
    close(); showing = 'tg' + g.id; ding();
    box = document.createElement('div'); box.className = 'ccl'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Tournament game ready');
    box.innerHTML = '<div class="top"><span class="av" style="background:' + esc(o.color) + '">' + esc(o.icon) + '&#xFE0E;</span><div><b>🏆 Round ' + (g.round || 1) + ': you play ' + esc(o.name) + '!</b><small>Sunday tournament · your clock is already running</small></div></div>' +
      '<div class="row"><button class="yes">Play now</button></div>';
    document.body.appendChild(box);
    box.querySelector('.yes').onclick = () => { location.href = 'play.html?game=' + g.id; };
  }
  async function showInvite(g) {
    if (showing === 'in' + g.id) return;
    const o = await who(g.challenger);
    close(); showing = 'in' + g.id; ding();
    box = document.createElement('div'); box.className = 'ccl'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Chess challenge');
    box.innerHTML = '<div class="top"><span class="av" style="background:' + esc(o.color) + '">' + esc(o.icon) + '&#xFE0E;</span><div><b>⚔️ ' + esc(o.name) + ' challenges you!</b><small>A ' + (g.minutes || 10) + '-minute game. Ready to play?</small></div></div>' +
      '<div class="row"><button class="yes">Accept and play</button><button class="no">Not now</button></div>';
    document.body.appendChild(box);
    box.querySelector('.yes').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Starting…';
      try { if (await CC.rpc('cc_respond', { p_name: me, p_pin: pin, p_game: g.id, p_answer: 'accept' })) { location.href = 'play.html?game=' + g.id; return; } } catch (x) {}
      close(); };
    box.querySelector('.no').onclick = async () => { close(); try { await CC.rpc('cc_respond', { p_name: me, p_pin: pin, p_game: g.id, p_answer: 'decline' }); } catch (x) {} };
  }
  async function showWaiting(g) {
    if (showing === 'out' + g.id) return;
    const o = await who(g.white === myId ? g.black : g.white);
    close(); showing = 'out' + g.id;
    box = document.createElement('div'); box.className = 'ccl wait'; box.setAttribute('role', 'status');
    box.innerHTML = '<div class="top"><span class="av" style="background:' + esc(o.color) + '">' + esc(o.icon) + '&#xFE0E;</span><div><b>Waiting for ' + esc(o.name) + '…</b><small>Your ' + (g.minutes || 10) + '-minute challenge was sent. The game starts when they accept.</small></div></div>' +
      '<div class="row"><button class="no">Cancel challenge</button></div>';
    document.body.appendChild(box);
    box.querySelector('.no').onclick = async () => { close(); try { await CC.rpc('cc_respond', { p_name: me, p_pin: pin, p_game: g.id, p_answer: 'cancel' }); } catch (x) {} poll(); };
  }

  // ---- online heartbeat ----
  const seen = () => { if (!document.hidden) CC.rpc('cc_seen', { p_name: me, p_pin: pin }).catch(() => {}); };
  seen(); setInterval(seen, SEEN_EVERY);

  // ---- poll my open challenges and games ----
  let timer = null, fast = false;
  async function poll() {
    clearTimeout(timer);
    if (!document.hidden) {
      try {
        const q = '"' + myId.replace(/"/g, '') + '"';
        if (CC.tourneyWindow()) { try { await CC.rpc('cc_tourney_tick', {}); } catch (e) {} }
        const gs = await CC.read('games?select=id,white,black,challenger,status,minutes,updated,tid,round&status=in.(invited,active)&or=' + encodeURIComponent('(white.eq.' + q + ',black.eq.' + q + ')') + '&order=updated.desc&limit=6');
        const sent = (ss.get('cc_live_sent') || '').split(',').filter(Boolean).map(Number);
        const accepted = gs.find(g => g.status === 'active' && g.challenger === myId && sent.includes(g.id));
        const incoming = gs.find(g => g.status === 'invited' && g.challenger !== myId);
        const waiting = gs.find(g => g.status === 'invited' && g.challenger === myId);
        const tgame = gs.find(g => g.status === 'active' && g.tid);
        if (accepted) { location.href = 'play.html?game=' + accepted.id; return; }
        if (tgame) { showTourney(tgame); fast = false; timer = setTimeout(poll, POLL_EVERY); return; }
        if (incoming) showInvite(incoming); else if (waiting) showWaiting(waiting); else if (showing) close();
        fast = !!waiting;
      } catch (e) { /* offline for a moment: try again later */ }
    }
    timer = setTimeout(poll, fast ? POLL_FAST : POLL_EVERY);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { seen(); poll(); } });
  setTimeout(poll, 1500);

  // ---- used by the homepage "Online now" panel ----
  window.CCLive = {
    async challenge(opp, minutes) {
      const id = await CC.rpc('cc_challenge', { p_name: me, p_pin: pin, p_opp: opp, p_minutes: minutes });
      if (!id) throw new Error('challenge');
      const sent = (ss.get('cc_live_sent') || '').split(',').filter(Boolean); sent.push(String(id)); ss.set('cc_live_sent', sent.slice(-10).join(','));
      fast = true; poll(); return id;
    }
  };
})();

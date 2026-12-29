// Battle Arena invitations on every page: "Karthuik challenges you to a character battle! Fight / No thanks"
(function () {
  if (!window.CC || !CC.arena || /arena\.html/.test(location.pathname)) return;
  let me = ''; try { me = localStorage.getItem('cc_student') || ''; } catch (e) {}
  if (!me) return;
  const seen = new Set(), esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = document.createElement('style');
  css.textContent = '.arInv{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:200;width:min(94vw,520px);background:linear-gradient(135deg,#7a1f2b,#c0392b 60%,#e3a72f);color:#fff;border-radius:22px;padding:14px 16px;box-shadow:0 16px 40px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;gap:10px;align-items:center;font:800 16px Archivo,system-ui,sans-serif;animation:arIn .4s cubic-bezier(.3,1.5,.5,1)}' +
    '.arInv b{flex:1 1 220px;font-size:17px}.arInv button{border:0;border-radius:999px;padding:10px 18px;font:900 16px Archivo,system-ui,sans-serif;cursor:pointer}' +
    '.arInv .y{background:#ffd451;color:#3b2400}.arInv .n{background:rgba(255,255,255,.2);color:#fff}@keyframes arIn{from{transform:translate(-50%,40px);opacity:0}}';
  document.head.appendChild(css);
  // a short two-note "ding" so the child notices the challenge
  function ding() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const c = new A(), t = c.currentTime;
      [[880, 0], [1320, 0.16]].forEach(([f, s]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + s); g.gain.exponentialRampToValueAtTime(0.25, t + s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + s + 0.35);
        o.connect(g); g.connect(c.destination); o.start(t + s); o.stop(t + s + 0.4); });
    } catch (e) {}
  }
  async function check() {
    if (document.hidden) return;
    let list = [];
    try { list = await CC.arena.invites(me); } catch (e) { return; }
    const v = list.find(x => !seen.has(x.id) && Date.now() - Date.parse(x.created) < 170000);
    if (!v || document.querySelector('.arInv')) return;
    seen.add(v.id);
    const who = (v.sa && v.sa.name) || v.a;
    const d = document.createElement('div'); d.className = 'arInv';
    d.innerHTML = '<b>⚔️ ' + esc(who) + ' challenges you to a character battle! <small style="display:block;font-size:13px;opacity:.9">Costs 💎 1 diamond each</small></b><button class="y">Fight!</button><button class="n">No thanks</button>';
    d.querySelector('.y').onclick = async () => {
      let pts = 0; try { const ps = await CC.listPlayers(); const m = ps.find(p => CC.idOf(p.name) === CC.idOf(me)); pts = m ? m.points : 0; } catch (e) {}
      const r = await CC.arena.answer(v.id, true, pts).catch(() => null);
      if (r === 'ok') { location.href = 'arena.html?battle=' + v.id; return; }
      d.querySelector('b').textContent = r === 'diamonds' ? '💎 You need 1 diamond to battle. Play a chess game to earn one!' : '⏰ This challenge has expired.';
      d.querySelector('.y').remove(); d.querySelector('.n').textContent = 'OK'; d.querySelector('.n').onclick = () => d.remove();
    };
    d.querySelector('.n').onclick = () => { d.remove(); CC.arena.answer(v.id, false, 0).catch(() => 0); };
    document.body.appendChild(d);
    ding(); try { navigator.vibrate && navigator.vibrate([120, 80, 120]); } catch (e) {}
    setTimeout(() => d.remove(), 60000);
  }
  setTimeout(check, 2000); setInterval(check, 6000);
})();

/* Sounds, confetti and the knight mascot. No sound files: tones come from the browser. */
(function () {
  'use strict';
  let actx = null;
  function muted() { try { return localStorage.getItem('cc_mute') === '1'; } catch (e) { return false; } }
  function setMuted(on) { try { localStorage.setItem('cc_mute', on ? '1' : '0'); } catch (e) {} }
  function ctx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = actx || new AC();
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function play(notes, type) {
    if (muted()) return;
    try {
      const c = ctx();
      if (!c) return;
      let t = c.currentTime;
      notes.forEach(function (n) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'triangle';
        o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        o.connect(g); g.connect(c.destination);
        o.start(t); o.stop(t + n[1] + 0.02);
        t += n[1] * 0.72;
      });
    } catch (e) {}
  }
  function cheer() { play([[523, 0.12], [659, 0.12], [784, 0.14], [1047, 0.28]], 'triangle'); }
  function star() { play([[784, 0.08], [1047, 0.16]], 'triangle'); }
  function tryAgain() { play([[440, 0.12], [349, 0.2]], 'sine'); }
  function confetti(n) {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const fx = document.createElement('div');
    fx.className = 'fx';
    const bits = ['🎉', '⭐', '♞', '👑', '✨', '🏆'];
    for (let i = 0; i < (n || 18); i++) {
      const s = document.createElement('span');
      s.textContent = bits[i % bits.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.animationDelay = (Math.random() * 0.4) + 's';
      s.style.fontSize = (22 + Math.random() * 16) + 'px';
      fx.appendChild(s);
    }
    document.body.appendChild(fx);
    setTimeout(function () { fx.remove(); }, 2600);
  }
  const MASCOT = '<svg class="mascot" viewBox="0 0 64 64" role="img" aria-label="Sir Knight"><circle cx="32" cy="38" r="20" fill="#1f6b45"/><path d="M18 32 L32 10 L46 32 Z" fill="#e3a72f"/><circle cx="32" cy="36" r="11" fill="#ffe7c2"/><circle cx="28" cy="35" r="1.5" fill="#14211a"/><circle cx="36" cy="35" r="1.5" fill="#14211a"/><path d="M27 41 Q32 46 37 41" fill="none" stroke="#14211a" stroke-width="2" stroke-linecap="round"/><rect x="46" y="16" width="3" height="16" rx="1" fill="#d5dbe3"/><rect x="42" y="14" width="12" height="4" rx="1" fill="#f4f7fb"/></svg>';
  if (document.head && !document.getElementById('kid-fx')) {
    const css = document.createElement('style');
    css.id = 'kid-fx';
    css.textContent = '.fx{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:40}.fx span{position:absolute;top:-12px;animation:kidfall 1.6s linear forwards}@keyframes kidfall{to{transform:translateY(105vh) rotate(160deg)}}@media(prefers-reduced-motion:reduce){.fx{display:none}}';
    document.head.appendChild(css);
  }
  window.Kid = { cheer: cheer, star: star, tryAgain: tryAgain, confetti: confetti, muted: muted, setMuted: setMuted, toggleMute: function () { setMuted(!muted()); return muted(); }, MASCOT: MASCOT };
})();

// Pawn promotion picker: when a pawn reaches the last row, the child chooses queen, rook, bishop or knight.
// CCPromo.pick('w'|'b') returns a Promise with 'q', 'r', 'b', 'n', or null if they tap outside (the move is not made).
(function () {
  const NAMES = { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' };
  function css() {
    if (document.getElementById('promo-css')) return;
    const s = document.createElement('style'); s.id = 'promo-css';
    s.textContent = '.prOver{position:fixed;inset:0;z-index:120;display:grid;place-items:center;background:rgba(0,0,0,.5);padding:16px;animation:prIn .15s ease-out}' +
      '.prBox{background:#fff;color:#14211a;border-radius:22px;padding:18px 16px 14px;box-shadow:0 20px 50px rgba(0,0,0,.4);text-align:center;max-width:420px;width:100%;border:4px solid #e3a72f}' +
      '.prBox h4{margin:0 0 12px;font:800 19px Archivo,Inter,sans-serif}' +
      '.prRow{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}' +
      '.prRow button{border:2px solid #dfe6df;background:#f4f7f2;border-radius:16px;padding:8px 4px 6px;cursor:pointer;display:grid;justify-items:center;gap:2px;font:800 13px Archivo,Inter,sans-serif;color:#14211a}' +
      '.prRow button:hover,.prRow button:focus{border-color:#e3a72f;background:#fff6dd;outline:none}' +
      '.prRow button.q{border-color:#e3a72f;background:#fff6dd}' +
      '.prRow img{width:100%;max-width:70px;aspect-ratio:1}' +
      '.prBox small{display:block;margin-top:10px;color:#5b6b61;font-size:13px}' +
      '@keyframes prIn{from{opacity:0}to{opacity:1}}';
    document.head.appendChild(s);
  }
  function pick(color) {
    css();
    const c = color === 'b' ? 'b' : 'w';
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'prOver';
      d.innerHTML = '<div class="prBox" role="dialog" aria-label="Choose a piece"><h4>\u{1F451} Your pawn becomes\u2026</h4><div class="prRow">' +
        'qrbn'.split('').map(p => '<button type="button" class="' + p + '" data-p="' + p + '"><img src="pieces/' + c + p.toUpperCase() + '.svg" alt="">' + NAMES[p] + '</button>').join('') +
        '</div><small>Tap outside to cancel</small></div>';
      const done = v => { d.remove(); document.removeEventListener('keydown', key); res(v); };
      const key = e => { if (e.key === 'Escape') done(null); const k = e.key.toLowerCase(); if (NAMES[k]) done(k); };
      d.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) done(b.dataset.p); else if (!e.target.closest('.prBox')) done(null); });
      document.addEventListener('keydown', key);
      document.body.appendChild(d);
      const q = d.querySelector('button.q'); if (q) q.focus();
    });
  }
  // pick the move to play from the legal moves to one square: asks only when it is a promotion
  async function choose(moves, color) {
    if (!moves || !moves.length) return null;
    if (moves.length === 1 || !moves.some(m => m.promo)) return moves[0];
    const p = await pick(color);
    return p ? moves.find(m => String(m.promo).toLowerCase() === p) || null : null;
  }
  window.CCPromo = { pick, choose };
})();

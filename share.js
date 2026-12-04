// Share with a picture: draws a card (board position or score) and shares it with the text and the station link.
// On phones that can share files (Android and iPhone) the share sheet opens with the picture, so the child picks WhatsApp.
// Everywhere else the button keeps its normal WhatsApp link (text and link only, WhatsApp links cannot carry pictures).
(function () {
  const PIECES = {};
  const loadPiece = k => PIECES[k] || (PIECES[k] = new Promise(res => {
    const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'pieces/' + k + '.svg';
  }));
  const FILES = 'abcdefgh';
  const sqOf = s => typeof s === 'number' ? s : (8 - +s[1]) * 8 + FILES.indexOf(s[0]);

  // Writes text over several lines; stops with … before maxY so it never runs into the footer
  function wrap(ctx, text, x, y, maxW, lh, maxY) {
    const words = String(text).split(' '); let line = '', yy = y; maxY = maxY || 1e9;
    for (let k = 0; k < words.length; k++) {
      const t = line ? line + ' ' + words[k] : words[k];
      if (ctx.measureText(t).width > maxW && line) {
        if (yy + lh > maxY) { while (line && ctx.measureText(line + '…').width > maxW) line = line.slice(0, -1); ctx.fillText(line.trimEnd() + '…', x, yy); return yy + lh; }
        ctx.fillText(line, x, yy); line = words[k]; yy += lh;
      } else line = t;
    }
    if (line) ctx.fillText(line, x, yy);
    return yy + lh;
  }

  // opts: {title, sub, lines:[...], fen or board (64 squares, a8 first), last:[from,to], flip, big, bigLabel, url}
  async function card(opts) {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), F = 'Archivo, Inter, Arial, sans-serif';
    x.fillStyle = '#eef3ee'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1f6b45'; x.fillRect(0, 0, W, 230);
    x.fillStyle = '#e3a72f'; x.font = '800 34px ' + F; x.fillText('♟ KIDS CHESS CLUB', 60, 72);
    x.fillStyle = '#fff'; x.font = '800 56px ' + F; wrap(x, opts.title || '', 60, 142, W - 120, 62);
    let y = 270;
    if (opts.fen || opts.board) {
      const size = 760, sq = size / 8, bx = (W - size) / 2, by = y;
      x.fillStyle = '#5b3a21'; x.fillRect(bx - 22, by - 22, size + 44, size + 44);
      let cells = [];
      if (opts.board) cells = Array.from(opts.board, p => p || '');
      else opts.fen.split(' ')[0].split('/').forEach(row => { for (const ch of row) { if (/\d/.test(ch)) for (let k = 0; k < +ch; k++) cells.push(''); else cells.push(ch); } });
      const last = (opts.last || []).map(sqOf);
      const imgs = await Promise.all(cells.map(p => p ? loadPiece((p === p.toUpperCase() ? 'w' : 'b') + p.toUpperCase()) : null));
      for (let i = 0; i < 64; i++) {
        const s = opts.flip ? 63 - i : i, r = Math.floor(i / 8), f = i % 8, sr = s >> 3, sf = s & 7;
        x.fillStyle = (sr + sf) % 2 ? '#b58863' : '#f0d9b5'; x.fillRect(bx + f * sq, by + r * sq, sq, sq);
        if (last.includes(s)) { x.fillStyle = 'rgba(240,205,60,.5)'; x.fillRect(bx + f * sq, by + r * sq, sq, sq); }
        if (imgs[s]) x.drawImage(imgs[s], bx + f * sq + sq * .05, by + r * sq + sq * .05, sq * .9, sq * .9);
      }
      y = by + size + 70;
    } else if (opts.big != null) {
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect ? x.roundRect(90, y + 20, W - 180, 560, 40) : x.rect(90, y + 20, W - 180, 560); x.fill();
      x.fillStyle = '#1f6b45'; x.font = '900 300px ' + F; x.textAlign = 'center'; x.fillText(String(opts.big), W / 2, y + 380);
      x.fillStyle = '#566a5d'; x.font = '700 46px ' + F; x.fillText(opts.bigLabel || '', W / 2, y + 490); x.textAlign = 'left';
      y += 660;
    }
    x.fillStyle = '#14211a'; x.font = '800 40px ' + F;
    if (opts.sub) y = wrap(x, opts.sub, 60, y, W - 120, 48, H - 120);
    x.font = '600 34px ' + F; x.fillStyle = '#3c4d42';
    for (const l of opts.lines || []) { if (y > H - 120) break; y = wrap(x, l, 60, y, W - 120, 42, H - 120); }
    x.fillStyle = '#1f6b45'; x.fillRect(0, H - 90, W, 90);
    x.fillStyle = '#fff'; x.font = '700 30px ' + F; x.textAlign = 'center';
    x.fillText((opts.url || location.href).replace(/^https?:\/\//, ''), W / 2, H - 34); x.textAlign = 'left';
    return new Promise(res => c.toBlob(b => res(b), 'image/png'));
  }

  // Attach to a WhatsApp <a> button. getInfo() returns {text, url, card:{...}} for the current moment.
  // A picture is prepared in advance (prepare()) so the share sheet opens straight away on tap.
  function attach(a, getInfo) {
    let ready = null, key = '';
    async function prepare() {
      const info = getInfo(); if (!info) return;
      const k = JSON.stringify(info); if (k === key) return; key = k; ready = null;
      try {
        const blob = await card({ ...info.card, url: info.url });
        if (k === key && blob) ready = { file: new File([blob], 'kids-chess-club.png', { type: 'image/png' }), info };
      } catch (e) { console.warn('share card', e); }
    }
    a.addEventListener('click', e => {
      if (a.classList.contains('off')) return;
      if (!ready || !navigator.canShare || !navigator.canShare({ files: [ready.file] })) return; // keep the normal WhatsApp link
      e.preventDefault();
      navigator.share({ files: [ready.file], text: ready.info.text + '\n' + ready.info.url }).catch(() => {});
    });
    return prepare;
  }
  window.CCShare = { card, attach };
})();

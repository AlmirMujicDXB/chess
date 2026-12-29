/* Chess Buddy: each child picks one of 30 characters and dresses it up with items from the shop.
   Coins = points earned (spending coins never lowers leaderboard points).
   Level = 1 per 1000 points (max 100); the best items also need a level. */
(function () {
  const PER = 1000, MAX = 100;
  const level = pts => Math.max(1, Math.min(MAX, Math.floor((+pts || 0) / PER) + 1));
  const toNext = pts => { const l = level(pts); return l >= MAX ? { have: PER, need: PER, left: 0 } : { have: (+pts || 0) % PER, need: PER, left: PER - (+pts || 0) % PER }; };
  const coins = (pts, spent) => Math.max(0, Math.round((+pts || 0) - (+spent || 0)));

  // colour helpers
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, a) => { const A = hx(h), B = hx(t); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * a).toString(16).padStart(2, '0')).join(''); };
  const dark = (h, a = .38) => mix(h, '#000000', a), light = (h, a = .5) => mix(h, '#ffffff', a);
  const COLORS = [
    { id: 'green', name: 'Forest', c: '#2f9e63' }, { id: 'blue', name: 'Ocean', c: '#3d7be0' },
    { id: 'purple', name: 'Magic', c: '#8e5ad8' }, { id: 'red', name: 'Fire', c: '#e0524a' },
    { id: 'orange', name: 'Sunset', c: '#f08a24' }, { id: 'pink', name: 'Candy', c: '#e45ca8' },
    { id: 'teal', name: 'Lagoon', c: '#16a89b' }, { id: 'gold', name: 'Golden', c: '#d9a521' }
  ];
  const colorOf = id => (COLORS.find(c => c.id === id) || COLORS[0]).c;

  // ---------- the 30 characters ----------
  // palette: c main, b belly/muzzle, d outline, a arms, f feet
  const CHARS = [
    { id: 'pawn', name: 'Pawn', g: 'piece' }, { id: 'knight', name: 'Knight', g: 'piece' }, { id: 'bishop', name: 'Bishop', g: 'piece' },
    { id: 'rook', name: 'Rook', g: 'piece' }, { id: 'queen', name: 'Queen', g: 'piece' }, { id: 'king', name: 'King', g: 'piece' },
    { id: 'cat', name: 'Cat', c: '#f4a259', b: '#fde3c4', d: '#9a5a22' },
    { id: 'dog', name: 'Puppy', c: '#c98b4f', b: '#f3dcc0', d: '#6e4523' },
    { id: 'dragon', name: 'Dragon', c: '#3fb37f', b: '#ffe08a', d: '#1d6b45' },
    { id: 'cow', name: 'Cow', c: '#ffffff', b: '#ffffff', d: '#5a5a5a' },
    { id: 'monkey', name: 'Monkey', c: '#8a5a34', b: '#ecc9a0', d: '#4f2f16' },
    { id: 'bunny', name: 'Bunny', c: '#f4f4f6', b: '#ffffff', d: '#a1a1ac' },
    { id: 'panda', name: 'Panda', c: '#ffffff', b: '#ffffff', d: '#2b2b2b', a: '#2b2b2b', f: '#2b2b2b' },
    { id: 'fox', name: 'Fox', c: '#f07a2a', b: '#fff3e6', d: '#9a4510', f: '#3b2414' },
    { id: 'lion', name: 'Lion', c: '#f2b84b', b: '#fbe3b0', d: '#9a6a12' },
    { id: 'tiger', name: 'Tiger', c: '#f28c28', b: '#ffffff', d: '#7a3e08' },
    { id: 'bear', name: 'Bear', c: '#a0673a', b: '#e8c9a4', d: '#5d3a1d' },
    { id: 'penguin', name: 'Penguin', c: '#2b3440', b: '#ffffff', d: '#141a22', f: '#f29b1e' },
    { id: 'owl', name: 'Owl', c: '#8a6240', b: '#ecd5ae', d: '#4f3520', f: '#f29b1e' },
    { id: 'frog', name: 'Frog', c: '#6cc24a', b: '#d8f0b8', d: '#3a7a22' },
    { id: 'unicorn', name: 'Unicorn', c: '#ffffff', b: '#fff4fb', d: '#b48ccf' },
    { id: 'koala', name: 'Koala', c: '#a8acb4', b: '#e6e8ec', d: '#5e626a' },
    { id: 'pig', name: 'Piggy', c: '#f7a8b8', b: '#fcd3dc', d: '#c0607a' },
    { id: 'chick', name: 'Chick', c: '#ffd84d', b: '#fff1a8', d: '#c89b00', f: '#f29b1e' },
    { id: 'mouse', name: 'Mouse', c: '#b8b8c4', b: '#ececf2', d: '#6a6a78' },
    { id: 'elephant', name: 'Elephant', c: '#9fb4c7', b: '#d6e2ec', d: '#58708a' },
    { id: 'dino', name: 'Dino', c: '#7bc950', b: '#e2f5c4', d: '#3d7a22' },
    { id: 'robot', name: 'Robot', c: '#c3ccd6', b: '#e8edf2', d: '#5f6b79' },
    { id: 'alien', name: 'Alien', c: '#8be06b', b: '#d6f7c8', d: '#3f8a2a' },
    { id: 'ghost', name: 'Ghost', c: '#ffffff', b: '#ffffff', d: '#9aa6c0' },
    { id: 'donkey', name: 'Donkey', c: '#9a9aa8', b: '#ecebf1', d: '#55555f' },
    { id: 'camel', name: 'Camel', c: '#d9a866', b: '#f5dfb8', d: '#8a5f26' },
    // Coach Almir's own buddy: only the coach's account can use it (checked in the database too)
    { id: 'coach', name: 'Coach Almir', c: '#d9a866', b: '#f5dfb8', d: '#8a5f26', only: 'almir' }
  ];
  const charOf = id => CHARS.find(c => c.id === id) || CHARS[0];
  // the main colour of a character (cards and frames use it)
  const charColor = (id, color) => { const c = charOf(id); return c.g === 'piece' ? colorOf(color) : (c.id === 'cow' || c.id === 'ghost' || c.id === 'bunny' || c.id === 'panda' || c.id === 'unicorn' ? c.d : c.c); };

  const O = (d, w = 3.5) => `stroke="${d}" stroke-width="${w}" stroke-linejoin="round"`;

  // chess-piece heads (anchors: top of head, face centre)
  function pieceHead(id, C, D, L) {
    const o = O(D, 4);
    switch (id) {
      case 'pawn': return { top: 50, fx: 100, fy: 84, svg: `<circle cx="100" cy="82" r="31" fill="${C}" ${o}/><ellipse cx="90" cy="70" rx="10" ry="7" fill="${L}" opacity=".55"/>` };
      case 'knight': return { top: 44, fx: 104, fy: 78, svg: `<path d="M70 122 C62 98 64 70 80 54 L84 34 L96 48 C114 42 134 54 140 76 C144 90 138 100 126 100 C118 100 113 96 108 99 C116 106 121 113 123 122 Z" fill="${C}" ${o}/><path d="M80 56 C72 70 70 92 74 110" stroke="${D}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/><circle cx="133" cy="84" r="3" fill="${D}"/>` };
      case 'bishop': return { top: 44, fx: 100, fy: 86, svg: `<ellipse cx="100" cy="84" rx="27" ry="36" fill="${C}" ${o}/><circle cx="100" cy="42" r="8" fill="${C}" ${o}/><path d="M108 58 L94 76" stroke="${D}" stroke-width="5" stroke-linecap="round"/><ellipse cx="90" cy="70" rx="8" ry="10" fill="${L}" opacity=".5"/>` };
      case 'rook': return { top: 46, fx: 100, fy: 88, svg: `<path d="M68 120 L72 62 L68 42 L82 42 L82 52 L93 52 L93 42 L107 42 L107 52 L118 52 L118 42 L132 42 L128 62 L132 120 Z" fill="${C}" ${o}/><rect x="74" y="60" width="52" height="5" rx="2" fill="${D}" opacity=".35"/>` };
      case 'queen': return { top: 50, fx: 100, fy: 90, svg: `<path d="M70 66 L66 40 L80 56 L88 34 L100 54 L112 34 L120 56 L134 40 L130 66 Z" fill="${C}" ${o}/>` + [66, 88, 112, 134].map((x, i) => `<circle cx="${x}" cy="${[40, 34, 34, 40][i]}" r="5" fill="${L}" ${o}/>`).join('') + `<circle cx="100" cy="90" r="28" fill="${C}" ${o}/><ellipse cx="90" cy="78" rx="9" ry="6" fill="${L}" opacity=".55"/>` };
      default: return { top: 50, fx: 100, fy: 92, svg: `<rect x="95" y="20" width="10" height="30" rx="3" fill="${C}" ${o}/><rect x="86" y="28" width="28" height="9" rx="3" fill="${C}" ${o}/><path d="M70 70 C70 54 82 48 100 48 C118 48 130 54 130 70 Z" fill="${C}" ${o}/><circle cx="100" cy="92" r="29" fill="${C}" ${o}/><ellipse cx="90" cy="80" rx="9" ry="6" fill="${L}" opacity=".55"/>` };
    }
  }

  // returns the layers of a character + anchor points for the gear
  function charParts(ch, color) {
    if (ch.g === 'piece') {
      const C = colorOf(color), D = dark(C), L = light(C, .45);
      const H = pieceHead(ch.id, C, D, L);
      return {
        A: { top: H.top, fx: H.fx, fy: H.fy, ny: 116, hx: 134, hy: 140, lx: 66, ly: 140 },
        back: '',
        body: `<path d="M76 116 Q70 156 58 184 L142 184 Q130 156 124 116 Z" fill="${C}" ${O(D, 4)}/><path d="M84 124 Q80 150 72 176" stroke="${L}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".5"/><rect x="48" y="182" width="104" height="18" rx="9" fill="${C}" ${O(D, 4)}/><ellipse cx="100" cy="116" rx="28" ry="7" fill="${D}" opacity=".35"/><ellipse cx="66" cy="140" rx="10" ry="12" fill="${C}" ${O(D, 4)}/><ellipse cx="134" cy="140" rx="10" ry="12" fill="${C}" ${O(D, 4)}/>`,
        head: H.svg, front: '', face: {}
      };
    }
    const k = ch, o = O(k.d), A = { top: 52, fx: 100, fy: 90, ny: 124, hx: 138, hy: 152, lx: 62, ly: 152 };
    let back = '', head = `<circle cx="100" cy="88" r="38" fill="${k.c}" ${o}/>`, front = '', face = {};
    let body = `<ellipse cx="82" cy="193" rx="14" ry="8" fill="${k.f || k.d}"/><ellipse cx="118" cy="193" rx="14" ry="8" fill="${k.f || k.d}"/>` +
      `<ellipse cx="100" cy="160" rx="37" ry="33" fill="${k.c}" ${o}/><ellipse cx="100" cy="166" rx="23" ry="21" fill="${k.b}"/>` +
      `<ellipse cx="62" cy="152" rx="11" ry="14" fill="${k.a || k.c}" ${o}/><ellipse cx="138" cy="152" rx="11" ry="14" fill="${k.a || k.c}" ${o}/>`;
    const muzzle = (rx = 17, ry = 12, col = k.b) => `<ellipse cx="100" cy="104" rx="${rx}" ry="${ry}" fill="${col}"/>`;
    const nose = (col = '#2b1d14') => `<ellipse cx="100" cy="98" rx="6" ry="4.5" fill="${col}"/>`;
    const whisk = `<g stroke="${k.d}" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M74 100 L56 96 M74 106 L56 108 M126 100 L144 96 M126 106 L144 108"/></g>`;
    switch (ch.id) {
      case 'cat':
        back = `<path d="M128 178 C160 176 168 146 152 126" stroke="${k.d}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M128 178 C160 176 168 146 152 126" stroke="${k.c}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
        head = `<path d="M66 72 L72 38 L96 58 Z M134 72 L128 38 L104 58 Z" fill="${k.c}" ${o}/><path d="M72 64 L75 46 L88 57 Z M128 64 L125 46 L112 57 Z" fill="#ffb3c1"/>` + head;
        front = `<path d="M96 98 L104 98 L100 103 Z" fill="#e8607a"/>` + whisk; break;
      case 'dog':
        back = `<path d="M130 172 C150 168 156 150 150 140" stroke="${k.d}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
        head += `<ellipse cx="64" cy="90" rx="13" ry="25" transform="rotate(18 64 90)" fill="#7a4f2a" ${o}/><ellipse cx="136" cy="90" rx="13" ry="25" transform="rotate(-18 136 90)" fill="#7a4f2a" ${o}/>` + muzzle();
        front = nose(); break;
      case 'bunny':
        back = `<circle cx="134" cy="182" r="11" fill="#fff" ${o}/>`;
        head = `<ellipse cx="84" cy="40" rx="11" ry="30" fill="${k.c}" ${o}/><ellipse cx="116" cy="40" rx="11" ry="30" fill="${k.c}" ${o}/><ellipse cx="84" cy="42" rx="5" ry="22" fill="#ffb3c1"/><ellipse cx="116" cy="42" rx="5" ry="22" fill="#ffb3c1"/>` + head;
        front = `<path d="M96 99 L104 99 L100 104 Z" fill="#ff8fa3"/>` + whisk; A.top = 50; break;
      case 'bear':
        head = `<circle cx="68" cy="58" r="13" fill="${k.c}" ${o}/><circle cx="132" cy="58" r="13" fill="${k.c}" ${o}/><circle cx="68" cy="58" r="6" fill="${k.b}"/><circle cx="132" cy="58" r="6" fill="${k.b}"/>` + head + muzzle();
        front = nose(); break;
      case 'panda':
        head = `<circle cx="68" cy="58" r="13" fill="#2b2b2b"/><circle cx="132" cy="58" r="13" fill="#2b2b2b"/>` + head + `<ellipse cx="86" cy="91" rx="12" ry="14" transform="rotate(20 86 91)" fill="#2b2b2b"/><ellipse cx="114" cy="91" rx="12" ry="14" transform="rotate(-20 114 91)" fill="#2b2b2b"/>`;
        front = nose('#2b2b2b'); face.white = true; break;
      case 'fox':
        back = `<path d="M128 176 C168 180 176 140 156 120 C150 140 140 150 128 156 Z" fill="${k.c}" ${o}/><path d="M156 120 C164 130 166 140 162 150 C156 142 152 132 156 120 Z" fill="#fff"/>`;
        head = `<path d="M64 76 L68 36 L96 58 Z M136 76 L132 36 L104 58 Z" fill="${k.c}" ${o}/><path d="M68 44 L70 36 L80 46 Z M132 44 L130 36 L120 46 Z" fill="#3b2414"/>` + head + `<path d="M64 96 C76 120 124 120 136 96 C124 104 112 100 100 112 C88 100 76 104 64 96 Z" fill="#fff"/>`;
        front = nose(); break;
      case 'lion':
        back = [0, 40, 80, 120, 160, 200, 240, 280, 320].map(a => { const r = a * Math.PI / 180; return `<circle cx="${(100 + 44 * Math.cos(r)).toFixed(1)}" cy="${(88 + 44 * Math.sin(r)).toFixed(1)}" r="18" fill="#c0661d"/>`; }).join('') + `<circle cx="100" cy="88" r="46" fill="#d77a26"/>`;
        head = `<circle cx="70" cy="60" r="10" fill="${k.c}" ${o}/><circle cx="130" cy="60" r="10" fill="${k.c}" ${o}/>` + head + muzzle(18, 13);
        front = `<path d="M94 97 L106 97 L100 104 Z" fill="#6b3d1a"/>`; break;
      case 'tiger':
        head = `<circle cx="70" cy="58" r="12" fill="${k.c}" ${o}/><circle cx="130" cy="58" r="12" fill="${k.c}" ${o}/><circle cx="70" cy="58" r="5" fill="#2b1d14"/><circle cx="130" cy="58" r="5" fill="#2b1d14"/>` + head +
          `<path d="M100 50 L96 64 L104 64 Z M64 82 L78 86 L64 92 Z M136 82 L122 86 L136 92 Z M82 54 L86 66 L90 54 Z M118 54 L114 66 L110 54 Z" fill="#2b1d14"/>` + muzzle(18, 13, '#fff');
        body += `<path d="M66 150 L78 154 L66 160 Z M134 150 L122 154 L134 160 Z" fill="#2b1d14"/>`;
        front = nose('#e8607a'); break;
      case 'cow':
        head = `<path d="M72 60 C64 50 66 42 72 38 C72 46 76 52 80 56 Z M128 60 C136 50 134 42 128 38 C128 46 124 52 120 56 Z" fill="#f5e6c8" ${O('#a08a5a', 2.5)}/><ellipse cx="60" cy="80" rx="14" ry="8" transform="rotate(-20 60 80)" fill="#f7c7d0" ${o}/><ellipse cx="140" cy="80" rx="14" ry="8" transform="rotate(20 140 80)" fill="#f7c7d0" ${o}/>` + head +
          `<ellipse cx="80" cy="70" rx="12" ry="9" fill="#2b2b2b"/><ellipse cx="122" cy="62" rx="8" ry="6" fill="#2b2b2b"/>` + `<ellipse cx="100" cy="108" rx="24" ry="14" fill="#f7b6c2" ${O('#c0607a', 2.5)}/>`;
        body += `<ellipse cx="80" cy="150" rx="9" ry="7" fill="#2b2b2b"/><ellipse cx="122" cy="168" rx="8" ry="6" fill="#2b2b2b"/>`;
        front = `<ellipse cx="92" cy="108" rx="3" ry="4" fill="#9a3a52"/><ellipse cx="108" cy="108" rx="3" ry="4" fill="#9a3a52"/>`; face.my = 116; break;
      case 'monkey':
        back = `<path d="M130 176 C160 178 164 150 150 146 C140 144 140 156 148 156" stroke="${k.d}" stroke-width="8" fill="none" stroke-linecap="round"/>`;
        head = `<circle cx="60" cy="90" r="14" fill="${k.c}" ${o}/><circle cx="140" cy="90" r="14" fill="${k.c}" ${o}/><circle cx="60" cy="90" r="7" fill="${k.b}"/><circle cx="140" cy="90" r="7" fill="${k.b}"/>` + head + `<path d="M100 74 C82 66 70 80 74 94 C70 112 86 122 100 122 C114 122 130 112 126 94 C130 80 118 66 100 74 Z" fill="${k.b}"/>`;
        front = `<ellipse cx="96" cy="100" rx="2" ry="2.5" fill="#4f2f16"/><ellipse cx="104" cy="100" rx="2" ry="2.5" fill="#4f2f16"/>`; break;
      case 'pig':
        back = `<path d="M134 168 c8 -4 12 4 6 8 c-6 4 -2 10 4 8" stroke="${k.d}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
        head = `<path d="M68 70 L70 48 L88 60 Z M132 70 L130 48 L112 60 Z" fill="${k.c}" ${o}/>` + head + `<ellipse cx="100" cy="104" rx="15" ry="11" fill="#f48aa0" ${O(k.d, 2.5)}/>`;
        front = `<ellipse cx="94" cy="104" rx="3" ry="4" fill="#a8455e"/><ellipse cx="106" cy="104" rx="3" ry="4" fill="#a8455e"/>`; face.my = 114; break;
      case 'mouse':
        back = `<path d="M130 180 C160 186 170 160 158 150" stroke="${k.d}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
        head = `<circle cx="64" cy="58" r="22" fill="${k.c}" ${o}/><circle cx="136" cy="58" r="22" fill="${k.c}" ${o}/><circle cx="64" cy="58" r="13" fill="#ffb3c1"/><circle cx="136" cy="58" r="13" fill="#ffb3c1"/>` + head;
        front = `<circle cx="100" cy="100" r="5" fill="#ff8fa3"/>` + whisk; break;
      case 'koala':
        head = `<circle cx="62" cy="70" r="22" fill="${k.c}" ${o}/><circle cx="138" cy="70" r="22" fill="${k.c}" ${o}/><circle cx="62" cy="70" r="13" fill="${k.b}"/><circle cx="138" cy="70" r="13" fill="${k.b}"/>` + head;
        front = `<ellipse cx="100" cy="100" rx="10" ry="13" fill="#3a3d44"/>`; face.my = 114; break;
      case 'elephant':
        head = `<ellipse cx="58" cy="96" rx="28" ry="34" fill="${k.c}" ${o}/><ellipse cx="142" cy="96" rx="28" ry="34" fill="${k.c}" ${o}/><ellipse cx="60" cy="98" rx="16" ry="22" fill="#f4c6d0"/><ellipse cx="140" cy="98" rx="16" ry="22" fill="#f4c6d0"/>` + head;
        front = `<path d="M100 96 C100 116 96 126 104 134" stroke="${k.d}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="M100 96 C100 116 96 126 104 134" stroke="${k.c}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
        face.my = 999; break;
      case 'penguin':
        head += `<circle cx="88" cy="92" r="17" fill="#fff"/><circle cx="112" cy="92" r="17" fill="#fff"/><ellipse cx="100" cy="104" rx="22" ry="14" fill="#fff"/>`;
        body = body.replace(`rx="23" ry="21" fill="${k.b}"`, `rx="27" ry="27" fill="${k.b}"`);
        front = `<path d="M92 102 L108 102 L100 112 Z" fill="#f29b1e" ${O('#b86a00', 2)}/>`; face.my = 999; break;
      case 'owl':
        head = `<path d="M66 66 L64 42 L84 56 Z M134 66 L136 42 L116 56 Z" fill="${k.c}" ${o}/>` + head + `<circle cx="84" cy="88" r="16" fill="${k.b}"/><circle cx="116" cy="88" r="16" fill="${k.b}"/>`;
        body += `<path d="M88 156 l4 5 4 -5 M100 166 l4 5 4 -5 M88 176 l4 5 4 -5 M106 154 l4 5 4 -5" stroke="${k.d}" stroke-width="2" fill="none"/>`;
        front = `<path d="M95 100 L105 100 L100 110 Z" fill="#f29b1e"/>`; face.ex = 16; face.fy = 88; face.my = 999; break;
      case 'chick':
        head += `<path d="M100 52 C96 40 92 36 86 36 M100 52 C100 38 104 32 110 30 M100 52 C104 42 110 40 116 42" stroke="${k.d}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
        front = `<path d="M92 100 L108 100 L100 110 Z" fill="#f29b1e" ${O('#b86a00', 2)}/>`; face.my = 999; A.top = 48; break;
      case 'frog':
        head = `<ellipse cx="100" cy="92" rx="42" ry="32" fill="${k.c}" ${o}/><circle cx="78" cy="62" r="17" fill="${k.c}" ${o}/><circle cx="122" cy="62" r="17" fill="${k.c}" ${o}/>`;
        face = { ex: 22, fy: 62, my: 98, wide: true }; A.top = 44; break;
      case 'unicorn':
        back = `<path d="M70 64 C54 70 50 92 58 110 C62 96 66 88 74 84 Z" fill="#ff8fc8"/><path d="M76 58 C60 58 54 76 58 94 C64 82 70 76 80 72 Z" fill="#b48cff"/>`;
        head = `<path d="M92 54 L100 18 L108 54 Z" fill="#ffd451" ${O('#c99a00', 2.5)}/><path d="M94 46 L106 42 M95 36 L105 32" stroke="#c99a00" stroke-width="2"/><path d="M70 66 L72 46 L86 58 Z M130 66 L128 46 L114 58 Z" fill="${k.c}" ${o}/>` + head + `<path d="M74 60 C70 72 72 82 78 90" stroke="#7fd6ff" stroke-width="8" fill="none" stroke-linecap="round"/>`;
        front = `<ellipse cx="94" cy="104" rx="2.5" ry="3" fill="#c49ad8"/><ellipse cx="106" cy="104" rx="2.5" ry="3" fill="#c49ad8"/>`; break;
      case 'dragon':
        back = `<path d="M70 140 C44 110 30 112 22 122 C34 126 32 136 40 140 C34 146 40 154 48 152 C52 160 62 160 66 154 Z M130 140 C156 110 170 112 178 122 C166 126 168 136 160 140 C166 146 160 154 152 152 C148 160 138 160 134 154 Z" fill="#7fd6a8" ${O(k.d, 3)}/>` +
          `<path d="M128 180 C160 186 172 166 170 150" stroke="${k.d}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M128 180 C160 186 172 166 170 150" stroke="${k.c}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M164 148 L178 138 L176 154 Z" fill="#ffb44a"/>`;
        head = `<path d="M74 60 C68 46 70 36 78 30 C78 40 82 48 88 54 Z M126 60 C132 46 130 36 122 30 C122 40 118 48 112 54 Z" fill="#fff1c8" ${O('#b8964a', 2.5)}/>` + head + `<path d="M92 52 L100 40 L108 52 Z" fill="#ffb44a"/>` + muzzle(16, 11, '#6fd0a0');
        front = `<ellipse cx="94" cy="102" rx="2.5" ry="3" fill="${k.d}"/><ellipse cx="106" cy="102" rx="2.5" ry="3" fill="${k.d}"/>`; face.my = 112; break;
      case 'dino':
        back = `<path d="M128 182 C164 190 178 168 176 150" stroke="${k.d}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M128 182 C164 190 178 168 176 150" stroke="${k.c}" stroke-width="10" fill="none" stroke-linecap="round"/>`;
        head = `<path d="M80 56 L86 40 L94 52 L100 36 L106 52 L114 40 L120 56 Z" fill="#ffb44a" ${O('#c47a10', 2.5)}/>` + head; break;
      case 'robot':
        head = `<path d="M100 50 L100 32" stroke="${k.d}" stroke-width="4"/><circle cx="100" cy="28" r="7" fill="#ff5a5a" ${O('#a81e1e', 2.5)}/><rect x="60" y="50" width="80" height="74" rx="18" fill="${k.c}" ${o}/><rect x="70" y="66" width="60" height="44" rx="12" fill="#1f2a37"/>` +
          `<circle cx="56" cy="88" r="7" fill="${k.d}"/><circle cx="144" cy="88" r="7" fill="${k.d}"/>`;
        body = body.replace(`<ellipse cx="100" cy="160" rx="37" ry="33" fill="${k.c}" ${o}/>`, `<rect x="64" y="128" width="72" height="62" rx="16" fill="${k.c}" ${o}/>`).replace(`<ellipse cx="100" cy="166" rx="23" ry="21" fill="${k.b}"/>`, `<rect x="80" y="140" width="40" height="32" rx="8" fill="${k.b}"/><circle cx="92" cy="156" r="5" fill="#ff5a5a"/><circle cx="108" cy="156" r="5" fill="#4fd1c5"/>`);
        face = { robot: true, fy: 86 }; A.top = 50; break;
      case 'alien':
        head = `<path d="M84 56 L74 30 M116 56 L126 30" stroke="${k.d}" stroke-width="4" stroke-linecap="round"/><circle cx="74" cy="28" r="7" fill="#ffe14d" ${O('#c99a00', 2.5)}/><circle cx="126" cy="28" r="7" fill="#ffe14d" ${O('#c99a00', 2.5)}/><ellipse cx="100" cy="86" rx="44" ry="40" fill="${k.c}" ${o}/>`;
        face = { alien: true, fy: 88 }; A.top = 48; break;
      case 'donkey':
        back = `<path d="M128 176 C150 178 156 166 154 150" stroke="${k.d}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M150 146 l8 -4 -2 9 z" fill="#3a3a44"/>`;
        head = `<ellipse cx="80" cy="44" rx="10" ry="27" transform="rotate(-14 80 44)" fill="${k.c}" ${o}/><ellipse cx="120" cy="44" rx="10" ry="27" transform="rotate(14 120 44)" fill="${k.c}" ${o}/><ellipse cx="80" cy="46" rx="4.5" ry="18" transform="rotate(-14 80 46)" fill="#f2c6d0"/><ellipse cx="120" cy="46" rx="4.5" ry="18" transform="rotate(14 120 46)" fill="#f2c6d0"/>` + head +
          `<path d="M90 52 C94 42 106 42 110 52 C104 48 96 48 90 52 Z" fill="#3a3a44"/><ellipse cx="100" cy="106" rx="22" ry="15" fill="${k.b}"/>`;
        front = `<ellipse cx="93" cy="104" rx="2.6" ry="3.2" fill="#3a3a44"/><ellipse cx="107" cy="104" rx="2.6" ry="3.2" fill="#3a3a44"/>` +
          `<path d="M100 111 C94 108 86 108 80 112 C76 115 74 110 76 106 C74 114 84 118 92 114 C96 112 98 112 100 113 C102 112 104 112 108 114 C116 118 126 114 124 106 C126 110 124 115 120 112 C114 108 106 108 100 111 Z" fill="#2b2b33"/>`;
        face.my = 119; break;
      case 'coach': {
        // Coach Almir: one big camel head (drawn at 0.6 scale from a 400-unit sketch), white bike helmet,
        // sports glasses and a big handlebar moustache. No body.
        const C = k.c, L = k.b, D = '#7a5220', S = `stroke="${D}" stroke-width="6" stroke-linejoin="round"`;
        const T = '<g transform="translate(4 27) scale(.48)">', g = T +
          `<path d="M150 210 C146 270 138 312 128 352 L272 352 C262 312 254 270 250 210 Z" fill="${C}" ${S}/>` +
          `<path d="M160 300 C185 310 215 310 240 300 M152 330 C182 342 218 342 248 330" stroke="#b9853f" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>` +
          `<ellipse cx="126" cy="112" rx="22" ry="13" transform="rotate(-28 126 112)" fill="${C}" ${S}/><ellipse cx="274" cy="112" rx="22" ry="13" transform="rotate(28 274 112)" fill="${C}" ${S}/>` +
          `<path d="M200 46 C252 46 278 92 278 150 C278 196 268 214 262 226 L138 226 C132 214 122 196 122 150 C122 92 148 46 200 46 Z" fill="${C}" ${S}/>` +
          `<ellipse cx="200" cy="238" rx="78" ry="56" fill="${L}" ${S}/>` +
          `<path d="M172 266 Q200 290 228 266" stroke="${D}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M188 276 Q200 292 212 276" fill="#e5484d" stroke="${D}" stroke-width="4"/>` +
          `<ellipse cx="146" cy="186" rx="15" ry="9" fill="#f08a8a" opacity=".55"/><ellipse cx="254" cy="186" rx="15" ry="9" fill="#f08a8a" opacity=".55"/>` +
          // white bike helmet with vents, green club stripe and straps
          `<path d="M124 112 L146 206 M276 112 L254 206" stroke="#2b2b35" stroke-width="5" stroke-linecap="round"/>` +
          `<path d="M112 114 C100 42 148 14 200 14 C254 14 302 42 288 114 C262 98 232 92 200 92 C168 92 138 98 112 114 Z" fill="#ffffff" stroke="#5f6b79" stroke-width="6" stroke-linejoin="round"/>` +
          `<path d="M124 76 C150 40 250 40 276 76" stroke="#2f9e63" stroke-width="10" fill="none" stroke-linecap="round"/>` +
          `<path d="M152 38 L162 74 M182 28 L186 70 M218 28 L214 70 M248 38 L238 74" stroke="#5f6b79" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="M112 114 C138 100 168 96 200 96 C232 96 262 100 288 114" stroke="#2b2b35" stroke-width="6" fill="none"/>` +
          '</g>';
        const fr = T +
          // sports glasses
          `<path d="M124 138 C126 128 138 124 150 124 L250 124 C262 124 274 128 276 138" stroke="#1d1d24" stroke-width="7" fill="none" stroke-linecap="round"/>` +
          `<path d="M128 134 C150 128 250 128 272 134 C276 152 268 172 246 174 C226 176 212 166 206 154 C203 149 197 149 194 154 C188 166 174 176 154 174 C132 172 124 152 128 134 Z" fill="#4b5cff" stroke="#1d1d24" stroke-width="6" stroke-linejoin="round"/>` +
          `<path d="M136 156 C142 168 152 171 162 170 M238 170 C248 171 258 168 264 156" stroke="#ff4fa3" stroke-width="8" fill="none" stroke-linecap="round" opacity=".85"/>` +
          `<path d="M134 138 C146 135 160 135 172 137 M228 137 C240 135 254 135 266 138" stroke="#36d1ff" stroke-width="7" fill="none" stroke-linecap="round"/>` +
          `<path d="M148 164 L162 136 M160 166 L168 150 M232 164 L246 136 M244 166 L252 150" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>` +
          `<path d="M128 138 L110 130 M272 138 L290 130" stroke="#1d1d24" stroke-width="7" stroke-linecap="round"/>` +
          // handlebar moustache
          '<g transform="translate(200 238) scale(2.25) translate(-100 -112)"><path d="M100 109 C92 102 80 102 71 108 C63 114 56 111 55 102 C50 116 63 126 79 121 C89 118 95 116 100 117 C105 116 111 118 121 121 C137 126 150 116 145 102 C144 111 137 114 129 108 C120 102 108 102 100 109 Z" fill="#3a2414" stroke="#22150b" stroke-width="2" stroke-linejoin="round"/><path d="M84 108 C88 106 94 107 97 110 M103 110 C106 107 112 106 116 108" stroke="#7a5532" stroke-width="2" fill="none" stroke-linecap="round"/></g>' +
          '</g>';
        body = '';
        head = g; front = fr; face.my = 999;
        A.top = 33; A.fx = 100; A.fy = 99; A.ny = 180; A.hx = 158; A.hy = 186; A.lx = 42; A.ly = 186;
        break;
      }
      case 'camel':
        back = `<path d="M108 140 C110 104 136 100 142 122 C148 98 176 104 170 142 Z" fill="${k.c}" ${o}/><path d="M118 112 C124 106 132 108 136 114 M150 108 C156 104 164 106 166 112" stroke="#c08a48" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M128 178 C146 180 150 168 150 156" stroke="${k.d}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
        head = `<ellipse cx="66" cy="74" rx="10" ry="7" transform="rotate(-30 66 74)" fill="${k.c}" ${o}/><ellipse cx="134" cy="74" rx="10" ry="7" transform="rotate(30 134 74)" fill="${k.c}" ${o}/>` + `<ellipse cx="100" cy="90" rx="34" ry="41" fill="${k.c}" ${o}/>` +
          `<path d="M86 54 C90 46 96 50 100 46 C104 50 110 46 114 54" stroke="${k.d}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="112" rx="23" ry="17" fill="${k.b}" ${O(k.d, 2.5)}/>`;
        front = `<path d="M91 107 q3 3 6 0 M103 107 q3 3 6 0" stroke="${k.d}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M78 83 Q88 76 98 83 M102 83 Q112 76 122 83" stroke="${k.d}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
        face.my = 117; A.top = 50;
        break;
      case 'ghost':
        body = `<path d="M62 92 C62 54 138 54 138 92 L138 186 L126 176 L114 190 L100 178 L86 190 L74 176 L62 186 Z" fill="#fff" ${o} opacity=".97"/><ellipse cx="58" cy="140" rx="9" ry="12" fill="#fff" ${o}/><ellipse cx="142" cy="140" rx="9" ry="12" fill="#fff" ${o}/>`;
        head = ''; A.ny = 128; A.hx = 142; A.hy = 140; A.lx = 58; A.ly = 140; break;
    }
    return { A, back, body, head, front, face };
  }

  // ---------- face (mood: happy / ok / sleepy) ----------
  function faceSVG(A, F, mood) {
    const fx = A.fx, fy = F.fy || A.fy, ex = F.ex || 12;
    if (mood === 'ko') {
      const X = (x, c) => `<path d="M${x - 7} ${fy - 7} L${x + 7} ${fy + 7} M${x + 7} ${fy - 7} L${x - 7} ${fy + 7}" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`;
      const c = F.robot ? '#4fd1c5' : '#1d2a22', e2 = F.robot ? 14 : F.alien ? 17 : ex;
      const my = F.my === 999 ? null : (F.my || fy + 15);
      return X(fx - e2, c) + X(fx + e2, c) + (my == null ? '' : `<path d="M${fx - 10} ${my} q5 -5 10 0 t10 0" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`);
    }
    if (F.robot) {
      const eye = x => mood === 'sleepy' ? `<rect x="${x - 9}" y="${fy}" width="18" height="4" rx="2" fill="#4fd1c5"/>` : mood === 'happy' ? `<path d="M${x - 9} ${fy + 4} Q${x} ${fy - 8} ${x + 9} ${fy + 4}" stroke="#4fd1c5" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<rect class="pb-eye" x="${x - 7}" y="${fy - 9}" width="14" height="18" rx="5" fill="#4fd1c5"/>`;
      return eye(fx - 14) + eye(fx + 14) + `<path d="M${fx - 12} ${fy + 14} Q${fx} ${fy + (mood === 'sleepy' ? 14 : 20)} ${fx + 12} ${fy + 14}" stroke="#4fd1c5" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    }
    if (F.alien) {
      const eye = (x, r) => mood === 'sleepy' ? `<path d="M${x - 11} ${fy} Q${x} ${fy + 6} ${x + 11} ${fy}" stroke="#14211a" stroke-width="4" fill="none" stroke-linecap="round"/>` : `<g class="pb-eye"><ellipse cx="${x}" cy="${fy}" rx="11" ry="15" transform="rotate(${r} ${x} ${fy})" fill="#14211a"/><circle cx="${x + 3}" cy="${fy - 5}" r="3.5" fill="#fff"/></g>`;
      return eye(fx - 17, 20) + eye(fx + 17, -20) + `<path d="M${fx - 8} ${fy + 22} Q${fx} ${fy + (mood === 'happy' ? 30 : 26)} ${fx + 8} ${fy + 22}" stroke="#14211a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    const e = x => mood === 'sleepy' ? `<path d="M${x - 7} ${fy} Q${x} ${fy + 5} ${x + 7} ${fy}" stroke="#1d2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : mood === 'happy' ? `<path d="M${x - 7} ${fy + 2} Q${x} ${fy - 7} ${x + 7} ${fy + 2}" stroke="#1d2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
        : `<g class="pb-eye"><ellipse cx="${x}" cy="${fy}" rx="7" ry="8.5" fill="#fff"/><circle cx="${x + 1.5}" cy="${fy + 1}" r="4.6" fill="#1d2a22"/><circle cx="${x + 3}" cy="${fy - 1.5}" r="1.7" fill="#fff"/></g>`;
    const my = F.my === 999 ? null : (F.my || fy + 13);
    const mouth = my == null ? '' : mood === 'sleepy' ? `<ellipse cx="${fx}" cy="${my + 3}" rx="4" ry="3" fill="#1d2a22" opacity=".7"/>`
      : F.wide ? `<path d="M${fx - 22} ${my} Q${fx} ${my + 16} ${fx + 22} ${my}" stroke="#1d2a22" stroke-width="3.5" fill="${mood === 'happy' ? '#e85a6b' : 'none'}" stroke-linecap="round"/>`
        : `<path d="M${fx - 8} ${my} Q${fx} ${my + 8} ${fx + 8} ${my}" stroke="#1d2a22" stroke-width="3.2" fill="${mood === 'happy' ? '#e85a6b' : 'none'}" stroke-linecap="round"/>`;
    const ck = F.white ? '' : `<circle cx="${fx - ex - 9}" cy="${fy + 11}" r="5" fill="#ff8fa3" opacity=".55"/><circle cx="${fx + ex + 9}" cy="${fy + 11}" r="5" fill="#ff8fa3" opacity=".55"/>`;
    return e(fx - ex) + e(fx + ex) + ck + mouth;
  }

  // ---------- the shop ----------
  const SLOTS = [
    { id: 'head', name: 'Hats', ico: '🎩' }, { id: 'eyes', name: 'Glasses', ico: '🕶️' }, { id: 'neck', name: 'Neck', ico: '🎀' },
    { id: 'back', name: 'Back', ico: '🪽' }, { id: 'hand', name: 'Hand', ico: '🗡️' }, { id: 'aura', name: 'Magic', ico: '✨' }, { id: 'bg', name: 'Places', ico: '🏝️' },
    { id: 'ride', name: 'Rides', ico: '🛴', scene: true }, { id: 'home', name: 'Homes', ico: '🏠', scene: true }
  ];
  const METAL = { wood: ['#b07a3f', '#7a4f22'], steel: ['#d7e0e6', '#8a99a6'], gold: ['#ffd451', '#b88a12'] };
  const sword = (A, t, fire) => { const [m, md] = METAL[t], x = A.hx; return `<path d="M${x + 11} ${A.hy - 6} L${x + 11} ${A.hy - 86} L${x + 16} ${A.hy - 96} L${x + 21} ${A.hy - 86} L${x + 21} ${A.hy - 6} Z" fill="${m}" ${O(md, 3)}/><rect x="${x + 2}" y="${A.hy - 10}" width="28" height="7" rx="3" fill="${md}"/><rect x="${x + 13}" y="${A.hy - 4}" width="6" height="16" rx="3" fill="#6b3d1a"/>` + (fire ? `<path d="M${x + 16} ${A.hy - 92} C${x + 6} ${A.hy - 106} ${x + 14} ${A.hy - 118} ${x + 12} ${A.hy - 128} C${x + 24} ${A.hy - 116} ${x + 28} ${A.hy - 104} ${x + 20} ${A.hy - 92} Z" fill="#ff9a2e" opacity=".9"/>` : ''); };
  const wingFeather = (col, line, big) => { const s = big ? 1 : .7; const w = d => `<g transform="translate(${100 + d * 26} 132) scale(${d * s} ${s})"><path d="M0 0 C20 -40 60 -60 86 -50 C70 -36 74 -30 62 -22 C70 -14 64 -6 52 -4 C58 6 48 12 36 10 C26 18 12 14 0 6 Z" fill="${col}" ${O(line, 3 / s)}/></g>`; return `<g class="pb-wing">${w(-1)}${w(1)}</g>`; };
  const star4 = (x, y, r, col) => `<path transform="translate(${x} ${y})" d="M0 ${-r} L${r * .3} ${-r * .3} L${r} 0 L${r * .3} ${r * .3} L0 ${r} L${-r * .3} ${r * .3} L${-r} 0 L${-r * .3} ${-r * .3} Z" fill="${col}"/>`;
  const star5 = (x, y, r, col, line) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1) + ' '; } return `<path d="${p}Z" fill="${col}"${line ? ` ${O(line, 2)}` : ''}/>`; };
  const heart = (x, y, s, col) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-10 -2 -10 -10 -4 -12 C-1 -13 0 -10 0 -9 C0 -10 1 -13 4 -12 C10 -10 10 -2 0 6 Z" fill="${col}"/>`;

  const ITEMS = [
    // hats (t = top of the head)
    { id: 'cap', slot: 'head', name: 'Sports cap', price: 150, lvl: 1, f: A => { const t = A.top, x = A.fx; return `<path d="M${x - 32} ${t + 10} C${x - 32} ${t - 18} ${x + 32} ${t - 18} ${x + 32} ${t + 10} Z" fill="#3d7be0" ${O('#1f4a8a', 3)}/><path d="M${x + 20} ${t + 8} L${x + 56} ${t + 10} L${x + 50} ${t + 17} L${x + 18} ${t + 14} Z" fill="#1f4a8a"/><circle cx="${x}" cy="${t - 10}" r="4" fill="#fff"/>`; } },
    { id: 'party', slot: 'head', name: 'Party hat', price: 200, lvl: 1, f: A => { const t = A.top, x = A.fx; return `<path d="M${x - 18} ${t + 8} L${x} ${t - 42} L${x + 18} ${t + 8} Z" fill="#e45ca8" ${O('#9a2d6b', 3)}/><path d="M${x - 12} ${t - 8} L${x + 12} ${t - 8} M${x - 6} ${t - 24} L${x + 6} ${t - 24}" stroke="#ffd451" stroke-width="4"/><circle cx="${x}" cy="${t - 44}" r="7" fill="#ffd451"/>`; } },
    { id: 'flowers', slot: 'head', name: 'Flower crown', price: 300, lvl: 1, f: A => { const t = A.top + 6, x = A.fx; return [-30, -15, 0, 15, 30].map((d, i) => { const y = t + Math.abs(d) * .25; const c = ['#ff8fc8', '#ffd451', '#ff6b6b', '#b48cff', '#7fd6ff'][i]; return `<g transform="translate(${x + d} ${y})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(6 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(6 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="5" fill="${c}"/>`).join('')}<circle r="3.5" fill="#fff6b0"/></g>`; }).join('') + `<path d="M${x - 36} ${t + 8} Q${x} ${t - 4} ${x + 36} ${t + 8}" stroke="#3fae5f" stroke-width="3" fill="none"/>`; } },
    { id: 'beanie', slot: 'head', name: 'Cozy beanie', price: 300, lvl: 1, f: A => { const t = A.top, x = A.fx; return `<path d="M${x - 33} ${t + 12} C${x - 33} ${t - 22} ${x + 33} ${t - 22} ${x + 33} ${t + 12} Z" fill="#8e5ad8" ${O('#5b2f9a', 3)}/><rect x="${x - 36}" y="${t + 4}" width="72" height="12" rx="6" fill="#b48cff" ${O('#5b2f9a', 3)}/><circle cx="${x}" cy="${t - 22}" r="9" fill="#ffd451"/>`; } },
    { id: 'phones', slot: 'head', name: 'Headphones', price: 400, lvl: 1, f: A => { const y = A.fy, x = A.fx; return `<path d="M${x - 38} ${y} C${x - 40} ${A.top - 26} ${x + 40} ${A.top - 26} ${x + 38} ${y}" stroke="#2b2b35" stroke-width="7" fill="none"/><rect x="${x - 50}" y="${y - 14}" width="16" height="28" rx="7" fill="#e0524a" ${O('#8d1d1d', 3)}/><rect x="${x + 34}" y="${y - 14}" width="16" height="28" rx="7" fill="#e0524a" ${O('#8d1d1d', 3)}/>`; } },
    { id: 'cowboy', slot: 'head', name: 'Cowboy hat', price: 600, lvl: 2, f: A => { const t = A.top + 4, x = A.fx; return `<ellipse cx="${x}" cy="${t + 4}" rx="54" ry="10" fill="#a8693a" ${O('#5d3a1d', 3)}/><path d="M${x - 24} ${t + 2} C${x - 26} ${t - 30} ${x - 6} ${t - 24} ${x} ${t - 18} C${x + 6} ${t - 24} ${x + 26} ${t - 30} ${x + 24} ${t + 2} Z" fill="#a8693a" ${O('#5d3a1d', 3)}/><rect x="${x - 24}" y="${t - 6}" width="48" height="6" fill="#5d3a1d"/>`; } },
    { id: 'pirate', slot: 'head', name: 'Pirate hat', price: 800, lvl: 2, f: A => { const t = A.top + 4, x = A.fx; return `<path d="M${x - 50} ${t + 4} C${x - 30} ${t - 36} ${x + 30} ${t - 36} ${x + 50} ${t + 4} C${x + 30} ${t - 6} ${x - 30} ${t - 6} ${x - 50} ${t + 4} Z" fill="#22252d" ${O('#000', 3)}/><path d="M${x - 46} ${t} C${x - 20} ${t - 10} ${x + 20} ${t - 10} ${x + 46} ${t}" stroke="#ffd451" stroke-width="3" fill="none"/><circle cx="${x}" cy="${t - 16}" r="7" fill="#fff"/><path d="M${x - 8} ${t - 6} L${x + 8} ${t - 2} M${x + 8} ${t - 6} L${x - 8} ${t - 2}" stroke="#fff" stroke-width="3"/>`; } },
    { id: 'chef', slot: 'head', name: 'Chef hat', price: 800, lvl: 2, f: A => { const t = A.top + 6, x = A.fx; return `<circle cx="${x - 16}" cy="${t - 22}" r="15" fill="#fff" ${O('#c8cdd4', 3)}/><circle cx="${x + 16}" cy="${t - 22}" r="15" fill="#fff" ${O('#c8cdd4', 3)}/><circle cx="${x}" cy="${t - 32}" r="17" fill="#fff" ${O('#c8cdd4', 3)}/><rect x="${x - 26}" y="${t - 18}" width="52" height="24" rx="6" fill="#fff" ${O('#c8cdd4', 3)}/>`; } },
    { id: 'wizard', slot: 'head', name: 'Wizard hat', price: 1200, lvl: 2, f: A => { const t = A.top + 6, x = A.fx; return `<path d="M${x - 30} ${t} C${x - 14} ${t - 30} ${x - 4} ${t - 54} ${x + 14} ${t - 66} C${x + 6} ${t - 40} ${x + 20} ${t - 20} ${x + 30} ${t} Z" fill="#2c3e9e" ${O('#16205a', 3)}/><ellipse cx="${x}" cy="${t + 2}" rx="44" ry="9" fill="#2c3e9e" ${O('#16205a', 3)}/>` + star5(x - 4, t - 24, 6, '#ffd451') + star5(x + 10, t - 46, 4, '#ffd451') + `<circle cx="${x + 14}" cy="${t - 66}" r="5" fill="#ffd451"/>`; } },
    { id: 'viking', slot: 'head', name: 'Viking helmet', price: 1500, lvl: 3, f: A => { const t = A.top + 2, x = A.fx; return `<path d="M${x - 34} ${t + 4} C${x - 50} ${t - 6} ${x - 54} ${t - 26} ${x - 46} ${t - 38} C${x - 44} ${t - 24} ${x - 38} ${t - 14} ${x - 28} ${t - 10} Z M${x + 34} ${t + 4} C${x + 50} ${t - 6} ${x + 54} ${t - 26} ${x + 46} ${t - 38} C${x + 44} ${t - 24} ${x + 38} ${t - 14} ${x + 28} ${t - 10} Z" fill="#fff1c8" ${O('#a08a5a', 3)}/><path d="M${x - 34} ${t + 10} C${x - 34} ${t - 24} ${x + 34} ${t - 24} ${x + 34} ${t + 10} Z" fill="#c4ccd4" ${O('#6b7785', 3)}/><rect x="${x - 36}" y="${t + 4}" width="72" height="9" rx="4" fill="#b88a12"/>`; } },
    { id: 'helmet', slot: 'head', name: 'Knight helmet', price: 2000, lvl: 3, f: A => { const t = A.top, x = A.fx; return `<path d="M${x - 36} ${A.fy - 4} C${x - 36} ${t - 22} ${x + 36} ${t - 22} ${x + 36} ${A.fy - 4} L${x + 30} ${A.fy - 4} L${x + 30} ${A.fy - 12} L${x - 30} ${A.fy - 12} L${x - 30} ${A.fy - 4} Z" fill="#d7e0e6" ${O('#6b7785', 3)}/><path d="M${x} ${t - 18} C${x + 12} ${t - 42} ${x + 34} ${t - 40} ${x + 40} ${t - 22} C${x + 26} ${t - 30} ${x + 14} ${t - 24} ${x + 6} ${t - 14} Z" fill="#e0524a" ${O('#8d1d1d', 2.5)}/>`; } },
    { id: 'crown', slot: 'head', name: 'Royal crown', price: 3000, lvl: 5, f: A => { const t = A.top + 4, x = A.fx; return `<path d="M${x - 30} ${t + 6} L${x - 34} ${t - 22} L${x - 16} ${t - 8} L${x} ${t - 30} L${x + 16} ${t - 8} L${x + 34} ${t - 22} L${x + 30} ${t + 6} Z" fill="#ffd451" ${O('#b88a12', 3)}/><circle cx="${x}" cy="${t - 6}" r="5" fill="#e0245e"/><circle cx="${x - 18}" cy="${t - 1}" r="3.5" fill="#3d7be0"/><circle cx="${x + 18}" cy="${t - 1}" r="3.5" fill="#16a89b"/>`; } },
    { id: 'halo', slot: 'head', name: 'Angel halo', price: 5000, lvl: 8, f: A => `<ellipse cx="${A.fx}" cy="${A.top - 16}" rx="30" ry="8" fill="none" stroke="#fff6b0" stroke-width="10" opacity=".6"/><ellipse cx="${A.fx}" cy="${A.top - 16}" rx="28" ry="7" fill="none" stroke="#ffd451" stroke-width="5"/>` },
    { id: 'dcrown', slot: 'head', name: 'Diamond crown', price: 10000, lvl: 12, f: A => { const t = A.top + 4, x = A.fx; return `<path d="M${x - 34} ${t + 6} L${x - 38} ${t - 26} L${x - 18} ${t - 10} L${x} ${t - 36} L${x + 18} ${t - 10} L${x + 38} ${t - 26} L${x + 34} ${t + 6} Z" fill="#bff3ff" ${O('#2f8fb0', 3)}/>` + [-38, 0, 38].map(d => `<path d="M${x + d} ${t + (d ? -34 : -44)} l6 8 -6 8 -6 -8z" fill="#fff" ${O('#2f8fb0', 2)}/>`).join('') + star4(x - 26, t - 32, 6, '#fff') + star4(x + 30, t - 40, 5, '#fff'); } },
    // glasses (fx, fy = eyes)
    { id: 'glasses', slot: 'eyes', name: 'Smart glasses', price: 150, lvl: 1, f: A => `<g fill="none" stroke="#2b2b35" stroke-width="3.5"><circle cx="${A.fx - 12}" cy="${A.fy}" r="11"/><circle cx="${A.fx + 12}" cy="${A.fy}" r="11"/><path d="M${A.fx - 1} ${A.fy} L${A.fx + 1} ${A.fy}"/></g>` },
    { id: 'shades', slot: 'eyes', name: 'Cool shades', price: 300, lvl: 1, f: A => `<rect x="${A.fx - 27}" y="${A.fy - 8}" width="24" height="15" rx="6" fill="#1d1d24"/><rect x="${A.fx + 3}" y="${A.fy - 8}" width="24" height="15" rx="6" fill="#1d1d24"/><path d="M${A.fx - 3} ${A.fy - 3} L${A.fx + 3} ${A.fy - 3}" stroke="#1d1d24" stroke-width="3"/><path d="M${A.fx - 22} ${A.fy - 4} L${A.fx - 15} ${A.fy - 4}" stroke="#fff" stroke-width="2" opacity=".6"/>` },
    { id: 'hearts', slot: 'eyes', name: 'Heart glasses', price: 500, lvl: 1, f: A => heart(A.fx - 13, A.fy - 2, 1.3, '#ff4d7d') + heart(A.fx + 13, A.fy - 2, 1.3, '#ff4d7d') + `<path d="M${A.fx - 4} ${A.fy - 4} L${A.fx + 4} ${A.fy - 4}" stroke="#c2185b" stroke-width="3"/>` },
    { id: 'eyepatch', slot: 'eyes', name: 'Pirate eyepatch', price: 600, lvl: 2, f: A => `<path d="M${A.fx - 36} ${A.fy - 14} L${A.fx + 34} ${A.fy + 4}" stroke="#1d1d24" stroke-width="3"/><ellipse cx="${A.fx + 12}" cy="${A.fy}" rx="11" ry="10" fill="#1d1d24"/>` },
    { id: 'stars', slot: 'eyes', name: 'Star glasses', price: 800, lvl: 2, f: A => star5(A.fx - 13, A.fy, 14, '#ffd451', '#b88a12') + star5(A.fx + 13, A.fy, 14, '#ffd451', '#b88a12') + `<circle cx="${A.fx - 13}" cy="${A.fy + 1}" r="5" fill="#1d1d24" opacity=".7"/><circle cx="${A.fx + 13}" cy="${A.fy + 1}" r="5" fill="#1d1d24" opacity=".7"/>` },
    { id: 'monocle', slot: 'eyes', name: 'Gold monocle', price: 1000, lvl: 3, f: A => `<circle cx="${A.fx + 12}" cy="${A.fy}" r="12" fill="#bff3ff" fill-opacity=".25" stroke="#ffd451" stroke-width="3.5"/><path d="M${A.fx + 22} ${A.fy + 8} C${A.fx + 30} ${A.fy + 24} ${A.fx + 24} ${A.fy + 34} ${A.fx + 30} ${A.fy + 44}" stroke="#ffd451" stroke-width="2" fill="none"/>` },
    { id: 'visor', slot: 'eyes', name: 'Laser visor', price: 2500, lvl: 4, f: A => `<rect x="${A.fx - 34}" y="${A.fy - 9}" width="68" height="17" rx="8" fill="#ff3b5c" opacity=".85" ${O('#9a0f2a', 2.5)}/><rect x="${A.fx - 30}" y="${A.fy - 5}" width="60" height="4" rx="2" fill="#fff" opacity=".7"/>` },
    // neck (ny)
    { id: 'bowtie', slot: 'neck', name: 'Bow tie', price: 100, lvl: 1, f: A => `<path d="M${A.fx} ${A.ny} L${A.fx - 16} ${A.ny - 9} L${A.fx - 16} ${A.ny + 9} Z M${A.fx} ${A.ny} L${A.fx + 16} ${A.ny - 9} L${A.fx + 16} ${A.ny + 9} Z" fill="#e0524a" ${O('#8d1d1d', 2.5)}/><circle cx="${A.fx}" cy="${A.ny}" r="4.5" fill="#8d1d1d"/>` },
    { id: 'scarf', slot: 'neck', name: 'Winter scarf', price: 200, lvl: 1, f: A => `<path d="M72 ${A.ny - 6} Q100 ${A.ny + 8} 128 ${A.ny - 6} L130 ${A.ny + 4} Q100 ${A.ny + 18} 70 ${A.ny + 4} Z" fill="#16a89b" ${O('#0c665e', 2.5)}/><path d="M116 ${A.ny + 6} L126 ${A.ny + 34} L116 ${A.ny + 36} L110 ${A.ny + 10} Z" fill="#16a89b" ${O('#0c665e', 2.5)}/><path d="M118 ${A.ny + 18} L124 ${A.ny + 17} M120 ${A.ny + 26} L126 ${A.ny + 25}" stroke="#fff" stroke-width="2"/>` },
    { id: 'bandana', slot: 'neck', name: 'Bandana', price: 250, lvl: 1, f: A => `<path d="M76 ${A.ny - 4} L124 ${A.ny - 4} L100 ${A.ny + 22} Z" fill="#e0524a" ${O('#8d1d1d', 2.5)}/><circle cx="92" cy="${A.ny + 2}" r="2" fill="#fff"/><circle cx="106" cy="${A.ny + 4}" r="2" fill="#fff"/><circle cx="100" cy="${A.ny + 12}" r="2" fill="#fff"/>` },
    { id: 'medal', slot: 'neck', name: 'Champion medal', price: 1000, lvl: 2, f: A => `<path d="M86 ${A.ny - 6} L100 ${A.ny + 18} L114 ${A.ny - 6}" stroke="#3d7be0" stroke-width="7" fill="none"/><circle cx="100" cy="${A.ny + 26}" r="11" fill="#ffd451" ${O('#b88a12', 3)}/>` + star5(100, A.ny + 26, 6, '#b88a12') },
    { id: 'chain', slot: 'neck', name: 'Gold chain', price: 2000, lvl: 3, f: A => `<path d="M76 ${A.ny - 4} Q100 ${A.ny + 22} 124 ${A.ny - 4}" stroke="#ffd451" stroke-width="5" fill="none" stroke-dasharray="5 3"/><path d="M100 ${A.ny + 10} l9 10 -9 12 -9 -12z" fill="#ffd451" ${O('#b88a12', 2.5)}/><text x="100" y="${A.ny + 27}" font-size="11" text-anchor="middle" font-family="Arial Black,sans-serif" fill="#8a5a00">♞</text>` },
    // back
    { id: 'backpack', slot: 'back', name: 'School backpack', price: 300, lvl: 1, f: A => ({ back: `<rect x="122" y="128" width="38" height="50" rx="12" fill="#f08a24" ${O('#9a4d00', 3)}/><rect x="130" y="150" width="22" height="14" rx="4" fill="#ffb066"/>`, front: `<path d="M82 128 L84 172 M118 128 L116 172" stroke="#9a4d00" stroke-width="5" stroke-linecap="round"/>` }) },
    { id: 'cape', slot: 'back', name: 'Red cape', price: 800, lvl: 1, f: A => `<path d="M74 ${A.ny - 4} C58 150 52 178 48 200 L152 200 C148 178 142 150 126 ${A.ny - 4} Z" fill="#c8323c" ${O('#7d1620', 3)}/>` },
    { id: 'hero', slot: 'back', name: 'Super hero cape', price: 1500, lvl: 2, f: A => ({ back: `<path d="M72 ${A.ny - 4} C50 150 40 180 34 204 L166 204 C160 180 150 150 128 ${A.ny - 4} Z" fill="#3d3fd8" ${O('#1d1f7a', 3)}/>`, front: `<path d="M100 ${A.ny + 18} l10 0 -8 10 10 0 -18 18 6 -14 -10 0z" fill="#ffd451" ${O('#b88a12', 2)}/>` }) },
    { id: 'fairy', slot: 'back', name: 'Fairy wings', price: 1500, lvl: 2, f: A => `<g class="pb-wing" opacity=".85"><ellipse cx="62" cy="118" rx="30" ry="20" transform="rotate(-30 62 118)" fill="#ffc8ee" ${O('#d06ab0', 2.5)}/><ellipse cx="138" cy="118" rx="30" ry="20" transform="rotate(30 138 118)" fill="#ffc8ee" ${O('#d06ab0', 2.5)}/><ellipse cx="68" cy="150" rx="20" ry="13" transform="rotate(20 68 150)" fill="#c8e8ff" ${O('#5aa0d0', 2.5)}/><ellipse cx="132" cy="150" rx="20" ry="13" transform="rotate(-20 132 150)" fill="#c8e8ff" ${O('#5aa0d0', 2.5)}/></g>` },
    { id: 'angel', slot: 'back', name: 'Angel wings', price: 3000, lvl: 5, f: A => wingFeather('#ffffff', '#b8c4d6', true) },
    { id: 'jetpack', slot: 'back', name: 'Rocket jetpack', price: 4000, lvl: 6, f: A => `<rect x="54" y="122" width="22" height="50" rx="10" fill="#c4ccd4" ${O('#5f6b79', 3)}/><rect x="124" y="122" width="22" height="50" rx="10" fill="#c4ccd4" ${O('#5f6b79', 3)}/><g class="pb-spark"><path d="M58 172 C60 190 66 196 65 206 C72 194 74 184 72 172 Z M128 172 C130 190 136 196 135 206 C142 194 144 184 142 172 Z" fill="#ff9a2e"/><path d="M62 172 C63 182 66 186 65 192 C69 184 70 178 69 172 Z M132 172 C133 182 136 186 135 192 C139 184 140 178 139 172 Z" fill="#ffe14d"/></g>` },
    { id: 'dragonw', slot: 'back', name: 'Dragon wings', price: 5000, lvl: 7, f: A => { const w = s => `<path d="M100 132 C${100 + s * 40} 82 ${100 + s * 80} 70 ${100 + s * 96} 82 C${100 + s * 86} 96 ${100 + s * 92} 108 ${100 + s * 84} 120 C${100 + s * 74} 116 ${100 + s * 70} 128 ${100 + s * 62} 136 C${100 + s * 52} 130 ${100 + s * 46} 140 ${100 + s * 40} 148 Z" fill="#5b2a86" ${O('#2e1247', 3)}/>`; return `<g class="pb-wing">${w(-1)}${w(1)}</g>`; } },
    { id: 'rainbow', slot: 'back', name: 'Rainbow wings', price: 9000, lvl: 10, f: A => { const w = d => `<g transform="translate(${100 + d * 26} 132) scale(${d} 1)">${['#ff5a5a', '#ffb44a', '#ffe14d', '#5ad17a', '#4fa8ff', '#9a6bff'].map((c, i) => `<path d="M0 ${i * 2} C${20 - i * 2} ${-40 + i * 6} ${60 - i * 6} ${-60 + i * 8} ${86 - i * 8} ${-50 + i * 8} C${70 - i * 6} ${-30 + i * 6} ${60 - i * 6} ${-6 + i * 3} ${36 - i * 4} ${10 + i}  C${26} ${14} ${12} ${12} 0 ${6 + i * 2} Z" fill="${c}"/>`).join('')}</g>`; return `<g class="pb-wing">${w(-1)}${w(1)}</g>`; } },
    // hand (hx, hy = right hand)
    { id: 'lolly', slot: 'hand', name: 'Lollipop', price: 100, lvl: 1, f: A => `<rect x="${A.hx + 3}" y="${A.hy - 44}" width="5" height="48" rx="2" fill="#fff" ${O('#c8cdd4', 1.5)}/><circle cx="${A.hx + 5}" cy="${A.hy - 52}" r="16" fill="#ff8fc8" ${O('#c2185b', 3)}/><path d="M${A.hx + 5} ${A.hy - 52} m-10 0 a10 10 0 1 1 10 10 a6 6 0 1 1 -6 -6" stroke="#fff" stroke-width="3" fill="none"/>` },
    { id: 'balloon', slot: 'hand', name: 'Balloon', price: 250, lvl: 1, f: A => `<path d="M${A.hx + 4} ${A.hy - 4} C${A.hx + 14} ${A.hy - 40} ${A.hx + 2} ${A.hy - 70} ${A.hx + 14} ${A.hy - 96}" stroke="#555" stroke-width="2" fill="none"/><ellipse cx="${A.hx + 16}" cy="${A.hy - 116}" rx="18" ry="22" fill="#ff5a5a" ${O('#a81e1e', 3)}/><ellipse cx="${A.hx + 10}" cy="${A.hy - 124}" rx="5" ry="7" fill="#fff" opacity=".6"/>` },
    { id: 'icecream', slot: 'hand', name: 'Ice cream', price: 300, lvl: 1, f: A => `<path d="M${A.hx - 6} ${A.hy - 20} L${A.hx + 18} ${A.hy - 20} L${A.hx + 6} ${A.hy + 8} Z" fill="#e8b46a" ${O('#a8752a', 2.5)}/><circle cx="${A.hx + 6}" cy="${A.hy - 28}" r="12" fill="#ffb3d1"/><circle cx="${A.hx + 6}" cy="${A.hy - 44}" r="10" fill="#c8f0c8"/><circle cx="${A.hx + 6}" cy="${A.hy - 56}" r="4" fill="#e0245e"/>` },
    { id: 'flag', slot: 'hand', name: 'Club flag', price: 400, lvl: 1, f: A => `<rect x="${A.hx + 2}" y="${A.hy - 92}" width="5" height="100" rx="2" fill="#7a4f22"/><path d="M${A.hx + 7} ${A.hy - 90} L${A.hx + 52} ${A.hy - 80} L${A.hx + 7} ${A.hy - 64} Z" fill="#1f6b45" ${O('#0e3d26', 2.5)}/><text x="${A.hx + 22}" y="${A.hy - 72}" font-size="13" fill="#ffd451" font-family="Arial Black,sans-serif">♞</text>` },
    { id: 'wsword', slot: 'hand', name: 'Wooden sword', price: 600, lvl: 1, f: A => sword(A, 'wood') },
    { id: 'wand', slot: 'hand', name: 'Magic wand', price: 800, lvl: 2, f: A => `<rect x="${A.hx + 2}" y="${A.hy - 50}" width="5" height="54" rx="2" fill="#2b2b35" transform="rotate(14 ${A.hx} ${A.hy})"/>` + star5(A.hx + 18, A.hy - 54, 12, '#ffd451', '#b88a12') + `<g class="pb-spark">${star4(A.hx + 36, A.hy - 70, 5, '#fff6b0')}${star4(A.hx + 6, A.hy - 76, 4, '#fff6b0')}</g>` },
    { id: 'knightfig', slot: 'hand', name: 'Golden knight', price: 1500, lvl: 2, f: A => `<g transform="translate(${A.hx - 8} ${A.hy - 52}) scale(.42)"><path d="M10 100 C2 76 4 48 20 32 L24 12 L36 26 C54 20 74 32 80 54 C84 68 78 78 66 78 C58 78 53 74 48 77 C56 84 61 91 63 100 Z" fill="#ffd451" ${O('#b88a12', 6)}/><rect x="0" y="96" width="74" height="16" rx="6" fill="#ffd451" ${O('#b88a12', 6)}/></g>` },
    { id: 'trophy', slot: 'hand', name: 'Trophy', price: 2000, lvl: 3, f: A => `<path d="M${A.hx - 10} ${A.hy - 54} L${A.hx + 26} ${A.hy - 54} C${A.hx + 26} ${A.hy - 30} ${A.hx + 18} ${A.hy - 22} ${A.hx + 8} ${A.hy - 20} C${A.hx - 2} ${A.hy - 22} ${A.hx - 10} ${A.hy - 30} ${A.hx - 10} ${A.hy - 54} Z" fill="#ffd451" ${O('#b88a12', 3)}/><path d="M${A.hx - 10} ${A.hy - 48} C${A.hx - 22} ${A.hy - 48} ${A.hx - 20} ${A.hy - 32} ${A.hx - 6} ${A.hy - 32} M${A.hx + 26} ${A.hy - 48} C${A.hx + 38} ${A.hy - 48} ${A.hx + 36} ${A.hy - 32} ${A.hx + 22} ${A.hy - 32}" stroke="#b88a12" stroke-width="3" fill="none"/><rect x="${A.hx + 3}" y="${A.hy - 20}" width="10" height="12" fill="#b88a12"/><rect x="${A.hx - 6}" y="${A.hy - 10}" width="28" height="9" rx="3" fill="#7a4f22"/>` },
    { id: 'ssword', slot: 'hand', name: 'Steel sword', price: 2500, lvl: 4, f: A => sword(A, 'steel') },
    { id: 'staff', slot: 'hand', name: 'Wizard staff', price: 3500, lvl: 5, f: A => `<rect x="${A.hx + 8}" y="${A.hy - 84}" width="7" height="100" rx="3" fill="#6b3d1a"/><circle cx="${A.hx + 11.5}" cy="${A.hy - 92}" r="20" fill="#9ff0ff" opacity=".35"/><circle cx="${A.hx + 11.5}" cy="${A.hy - 92}" r="12" fill="#9ff0ff" ${O('#2f8fb0', 3)}/>` },
    { id: 'gsword', slot: 'hand', name: 'Golden fire sword', price: 6000, lvl: 8, f: A => sword(A, 'gold', true) },
    // magic effects
    { id: 'sparkle', slot: 'aura', name: 'Sparkles', price: 500, lvl: 1, f: A => ({ front: `<g class="pb-spark">${star4(26, 70, 9, '#ffd451')}${star4(176, 100, 7, '#ffd451')}${star4(34, 160, 6, '#fff6b0')}${star4(170, 176, 8, '#fff6b0')}</g>` }) },
    { id: 'hearts2', slot: 'aura', name: 'Floating hearts', price: 800, lvl: 1, f: A => ({ front: `<g class="pb-zzz">${heart(30, 80, 1.4, '#ff4d7d')}${heart(172, 64, 1.1, '#ff8fb0')}${heart(170, 150, 1.5, '#ff4d7d')}</g>` }) },
    { id: 'notes', slot: 'aura', name: 'Music notes', price: 800, lvl: 1, f: A => ({ front: `<g class="pb-zzz" fill="#3d3fd8" font-family="Arial,sans-serif" font-weight="900"><text x="20" y="90" font-size="26">♪</text><text x="160" y="70" font-size="30">♫</text><text x="166" y="150" font-size="22">♪</text></g>` }) },
    { id: 'snow', slot: 'aura', name: 'Snowflakes', price: 1200, lvl: 2, f: A => ({ front: `<g class="pb-spark" fill="#9fd8ff" font-family="Arial,sans-serif"><text x="18" y="70" font-size="22">❄</text><text x="164" y="58" font-size="18">❄</text><text x="22" y="170" font-size="16">❄</text><text x="168" y="160" font-size="24">❄</text></g>` }) },
    { id: 'fire', slot: 'aura', name: 'Fire aura', price: 3000, lvl: 5, f: A => ({ back: `<g class="pb-spark"><path d="M40 200 C30 160 44 140 40 110 C60 130 56 90 70 70 C76 100 92 96 100 60 C108 96 124 100 130 70 C144 90 140 130 160 110 C156 140 170 160 160 200 Z" fill="#ff7a1a" opacity=".8"/><path d="M58 200 C52 170 62 156 60 136 C72 150 74 124 84 112 C88 132 96 130 100 106 C104 130 112 132 116 112 C126 124 128 150 140 136 C138 156 148 170 142 200 Z" fill="#ffd451" opacity=".85"/></g>` }) },
    { id: 'orbit', slot: 'aura', name: 'Orbiting stars', price: 4000, lvl: 6, f: A => ({ front: `<g class="pb-orb">${[0, 120, 240].map(a => { const r = a * Math.PI / 180; return star4((100 + 84 * Math.cos(r)).toFixed(1), (124 + 40 * Math.sin(r)).toFixed(1), 9, '#fff6b0'); }).join('')}</g>` }) },
    { id: 'thunder', slot: 'aura', name: 'Thunder power', price: 5000, lvl: 7, f: A => ({ front: `<g class="pb-spark"><path d="M24 60 L38 60 L28 80 L42 80 L18 110 L26 86 L14 86 Z" fill="#ffe14d" ${O('#c99a00', 2)}/><path d="M168 140 L180 140 L172 156 L184 156 L162 182 L168 162 L158 162 Z" fill="#ffe14d" ${O('#c99a00', 2)}/></g>` }) },
    { id: 'raura', slot: 'aura', name: 'Rainbow aura', price: 8000, lvl: 10, f: (A, id) => ({ back: `<circle cx="100" cy="124" r="96" fill="url(#${id}r)"/>`, defs: `<radialGradient id="${id}r"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ff9ad5" stop-opacity=".55"/><stop offset=".75" stop-color="#7fd6ff" stop-opacity=".4"/><stop offset="1" stop-color="#7fd6ff" stop-opacity="0"/></radialGradient>` }) },
    // places (backgrounds)
    { id: 'park', slot: 'bg', name: 'Sunny park', price: 300, lvl: 1, f: () => `<rect width="200" height="222" fill="#bfe6ff"/><circle cx="164" cy="40" r="18" fill="#ffd451"/><ellipse cx="60" cy="236" rx="120" ry="60" fill="#7bc950"/><ellipse cx="170" cy="240" rx="100" ry="54" fill="#5fb43c"/><circle cx="30" cy="150" r="20" fill="#3d8f2a"/><rect x="27" y="160" width="6" height="30" fill="#7a4f22"/>` },
    { id: 'beach', slot: 'bg', name: 'Beach day', price: 600, lvl: 1, f: () => `<rect width="200" height="222" fill="#9fdcff"/><circle cx="40" cy="40" r="16" fill="#ffe14d"/><rect y="130" width="200" height="40" fill="#3da8e0"/><path d="M0 140 Q25 134 50 140 T100 140 T150 140 T200 140" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/><rect y="168" width="200" height="54" fill="#f6dca0"/>` },
    { id: 'dunes', slot: 'bg', name: 'Dubai desert', price: 1200, lvl: 2, f: () => `<defs><linearGradient id="dsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb46a"/><stop offset="1" stop-color="#ffe0b0"/></linearGradient></defs><rect width="200" height="222" fill="url(#dsk)"/><circle cx="150" cy="60" r="20" fill="#fff1c8"/><path d="M120 150 L124 60 L126 40 L128 60 L132 150 Z M140 150 L140 110 L148 110 L148 150 Z M100 150 L100 120 L110 120 L110 150 Z" fill="#c88a5a" opacity=".55"/><path d="M0 170 Q50 140 100 165 T200 160 L200 222 L0 222 Z" fill="#e9a85a"/><path d="M0 190 Q60 168 120 188 T200 182 L200 222 L0 222 Z" fill="#d68a3c"/>` },
    { id: 'sea', slot: 'bg', name: 'Under the sea', price: 2000, lvl: 3, f: () => `<rect width="200" height="222" fill="#1f8fc8"/><rect y="150" width="200" height="72" fill="#e8d29a"/><path d="M20 200 C10 170 30 160 20 130 M30 200 C40 176 26 160 36 140 M176 200 C166 170 186 160 176 136" stroke="#2fae6a" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#fff" opacity=".6"><circle cx="40" cy="60" r="5"/><circle cx="50" cy="40" r="3"/><circle cx="170" cy="80" r="6"/><circle cx="160" cy="50" r="3"/></g>` },
    { id: 'space', slot: 'bg', name: 'Outer space', price: 1500, lvl: 2, f: () => `<rect width="200" height="222" fill="#141a3a"/>${[[20, 30], [60, 18], [120, 40], [180, 24], [34, 120], [176, 110], [90, 70], [150, 160], [24, 190]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')}<circle cx="166" cy="56" r="22" fill="#ff9a5a"/><ellipse cx="166" cy="56" rx="34" ry="7" fill="none" stroke="#ffd2a8" stroke-width="3"/><ellipse cx="100" cy="236" rx="140" ry="40" fill="#5b6aa8"/>` },
    { id: 'castle', slot: 'bg', name: 'Royal castle', price: 2500, lvl: 4, f: () => `<rect width="200" height="222" fill="#c9e4ff"/><path d="M20 190 L20 90 L14 90 L14 76 L26 76 L26 84 L34 84 L34 76 L46 76 L46 90 L40 90 L40 120 L160 120 L160 90 L154 90 L154 76 L166 76 L166 84 L174 84 L174 76 L186 76 L186 90 L180 90 L180 190 Z" fill="#b8bfca"/><path d="M84 190 L84 150 Q100 132 116 150 L116 190 Z" fill="#7a4f22"/><path d="M30 76 L30 50 L52 60 L30 66" fill="#e0524a"/><rect y="186" width="200" height="36" fill="#7bc950"/>` },
    { id: 'volcano', slot: 'bg', name: 'Volcano island', price: 4000, lvl: 6, f: () => `<rect width="200" height="222" fill="#3a1a2a"/><path d="M20 200 L80 80 L120 80 L180 200 Z" fill="#5a3a2a"/><path d="M80 80 C90 60 110 60 120 80 C110 74 90 74 80 80 Z" fill="#ff5a1a"/><path d="M92 82 C90 110 84 130 88 160 M108 82 C112 110 118 130 114 160" stroke="#ff7a1a" stroke-width="5" fill="none"/><g fill="#ffb44a" opacity=".8"><circle cx="100" cy="40" r="6"/><circle cx="86" cy="30" r="4"/><circle cx="116" cy="24" r="5"/></g><rect y="196" width="200" height="26" fill="#2a5a7a"/>` },
    { id: 'palace', slot: 'bg', name: 'Golden palace', price: 10000, lvl: 12, f: () => `<defs><linearGradient id="gpl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1c8"/><stop offset="1" stop-color="#ffd451"/></linearGradient></defs><rect width="200" height="222" fill="url(#gpl)"/>${[20, 70, 120, 170].map(x => `<path d="M${x - 16} 200 L${x - 16} 110 Q${x} 86 ${x + 16} 110 L${x + 16} 200" fill="none" stroke="#c99a00" stroke-width="5"/>`).join('')}<rect y="196" width="200" height="26" fill="#c8323c"/>${star4(40, 40, 8, '#fff')}${star4(160, 30, 6, '#fff')}` }
    ,
    // rides (only in the buddy room and the buddy card): ground rides at the bottom left, flying ones in the sky
    { id: 'skate', slot: 'ride', name: 'Skateboard', price: 500, lvl: 1, f: () => `<rect x="6" y="200" width="66" height="7" rx="3.5" fill="#e0524a" stroke="#8d1d1d" stroke-width="2"/><circle cx="18" cy="210" r="4.5" fill="#2b2b35"/><circle cx="60" cy="210" r="4.5" fill="#2b2b35"/>` },
    { id: 'scooter', slot: 'ride', name: 'Scooter', price: 1000, lvl: 1, f: () => `<rect x="10" y="198" width="48" height="6" rx="3" fill="#3d7be0"/><path d="M56 200 L64 150" stroke="#2b2b35" stroke-width="4"/><path d="M56 150 L72 150" stroke="#2b2b35" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="207" r="7" fill="#2b2b35"/><circle cx="58" cy="207" r="7" fill="#2b2b35"/><circle cx="14" cy="207" r="2.5" fill="#ccc"/><circle cx="58" cy="207" r="2.5" fill="#ccc"/>` },
    { id: 'bike', slot: 'ride', name: 'Bicycle', price: 3000, lvl: 1, f: () => `<g fill="none" stroke="#2b2b35" stroke-width="3.5"><circle cx="18" cy="196" r="14"/><circle cx="66" cy="196" r="14"/></g><path d="M18 196 L36 170 L58 170 L66 196 M36 170 L44 196 L18 196 M44 196 L58 170 M58 170 L60 160 M54 160 L66 160 M32 166 L42 166" stroke="#16a89b" stroke-width="3.5" fill="none" stroke-linecap="round"/>` },
    { id: 'roadbike', slot: 'ride', name: 'Road racing bike', price: 30000, lvl: 1, only: 'almir', f: () => `<g fill="none" stroke="#1d1d24" stroke-width="3"><circle cx="17" cy="196" r="15"/><circle cx="69" cy="196" r="15"/></g><g fill="none" stroke="#3a3a46" stroke-width="5"><circle cx="17" cy="196" r="10"/><circle cx="69" cy="196" r="10"/></g><circle cx="17" cy="196" r="2.5" fill="#c9ced6"/><circle cx="69" cy="196" r="2.5" fill="#c9ced6"/>` +
      `<circle cx="42" cy="196" r="6" fill="none" stroke="#9aa4ae" stroke-width="2.5"/><path d="M17 196 L42 196 L35 165 L61 163 L64 175 L42 196 M35 165 L17 196 M64 175 L69 196" stroke="#e5302b" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M37 170 L58 169" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M35 165 L34 158 M27 157 C31 155 38 155 42 157" stroke="#1d1d24" stroke-width="3.2" fill="none" stroke-linecap="round"/>` +
      `<path d="M61 163 L68 160 C76 160 78 167 73 172 C71 175 67 174 67 171" stroke="#1d1d24" stroke-width="3" fill="none" stroke-linecap="round"/>` },
    { id: 'moto', slot: 'ride', name: 'Motorcycle', price: 7500, lvl: 1, f: () => `<circle cx="18" cy="196" r="15" fill="#2b2b35"/><circle cx="68" cy="196" r="15" fill="#2b2b35"/><circle cx="18" cy="196" r="6" fill="#9aa4ae"/><circle cx="68" cy="196" r="6" fill="#9aa4ae"/><path d="M18 196 L30 172 L62 170 L70 186 L52 192 Z" fill="#e0524a" stroke="#8d1d1d" stroke-width="2.5"/><rect x="28" y="164" width="24" height="7" rx="3" fill="#2b2b35"/><path d="M62 170 L70 152 M64 152 L76 152" stroke="#2b2b35" stroke-width="3.5" stroke-linecap="round"/><circle cx="72" cy="170" r="4" fill="#ffe14d"/>` },
    { id: 'car', slot: 'ride', name: 'Family car', price: 40000, lvl: 1, f: () => `<path d="M2 198 L4 180 C6 172 12 170 20 170 L28 156 C30 152 34 150 40 150 L60 150 C66 150 70 154 72 160 L78 172 C82 174 84 180 84 188 L84 198 Z" fill="#3d7be0" stroke="#1f4a8a" stroke-width="3"/><path d="M32 158 L40 154 L50 154 L50 170 L28 170 Z M54 154 L62 154 C64 154 66 156 68 160 L72 170 L54 170 Z" fill="#cfeaff"/><circle cx="20" cy="200" r="10" fill="#2b2b35"/><circle cx="66" cy="200" r="10" fill="#2b2b35"/><circle cx="20" cy="200" r="4" fill="#ccc"/><circle cx="66" cy="200" r="4" fill="#ccc"/><circle cx="82" cy="182" r="3" fill="#ffe14d"/>` },
    { id: 'sports', slot: 'ride', name: 'Sports car', price: 100000, lvl: 1, f: () => `<path d="M0 200 L2 186 L10 182 L34 168 L58 168 L86 184 L88 200 Z" fill="#ffd21f" stroke="#b88a12" stroke-width="3"/><path d="M38 172 L56 172 L72 182 L32 182 Z" fill="#1f2a37"/><path d="M0 178 L12 178 L12 184" stroke="#1f2a37" stroke-width="4" fill="none"/><circle cx="20" cy="202" r="9" fill="#2b2b35"/><circle cx="70" cy="202" r="9" fill="#2b2b35"/><circle cx="20" cy="202" r="3.5" fill="#e0524a"/><circle cx="70" cy="202" r="3.5" fill="#e0524a"/>` },
    { id: 'yacht', slot: 'ride', name: 'Yacht', price: 250000, lvl: 1, f: () => `<rect x="0" y="198" width="100" height="24" fill="#3da8e0"/><path d="M0 204 Q12 200 24 204 T48 204 T72 204 T96 204" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/><path d="M2 182 L92 182 L80 202 L10 202 Z" fill="#fff" stroke="#5f6b79" stroke-width="2.5"/><rect x="24" y="166" width="40" height="16" rx="4" fill="#fff" stroke="#5f6b79" stroke-width="2.5"/><path d="M30 172 L58 172" stroke="#3d7be0" stroke-width="4"/><path d="M44 166 L44 146" stroke="#5f6b79" stroke-width="2"/><path d="M44 146 l12 4 -12 4z" fill="#e0524a"/>` },
    { id: 'heli', slot: 'ride', name: 'Helicopter', price: 1000000, lvl: 1, f: () => `<g class="pb-zzz"><path d="M8 26 L78 26" stroke="#2b2b35" stroke-width="3.5" stroke-linecap="round"/><path d="M42 26 L42 32" stroke="#2b2b35" stroke-width="3"/><ellipse cx="38" cy="46" rx="22" ry="14" fill="#e0524a" stroke="#8d1d1d" stroke-width="2.5"/><path d="M44 40 C52 40 56 44 58 48 L44 48 Z" fill="#cfeaff"/><path d="M16 44 L-2 40 L-2 50 L16 50" fill="#e0524a" stroke="#8d1d1d" stroke-width="2"/><path d="M26 60 L52 60 M30 58 L30 62 M48 58 L48 62" stroke="#2b2b35" stroke-width="2.5"/></g>` },
    { id: 'pjet', slot: 'ride', name: 'Private jet', price: 5000000, lvl: 1, f: () => `<g class="pb-zzz"><path d="M4 46 C10 38 30 36 76 38 C84 38 88 42 88 46 C88 50 84 52 76 52 L20 52 C10 52 4 50 4 46 Z" fill="#fff" stroke="#5f6b79" stroke-width="2.5"/><path d="M14 40 L4 24 L14 24 L26 40 Z M38 52 L28 68 L42 68 L52 52 Z" fill="#c4ccd4" stroke="#5f6b79" stroke-width="2"/>${[36, 46, 56, 66].map(x => `<circle cx="${x}" cy="44" r="2.5" fill="#3d7be0"/>`).join('')}<path d="M4 46 L12 46" stroke="#ffd451" stroke-width="3"/></g>` },
    { id: 'fjet', slot: 'ride', name: 'Fighter jet', price: 10000000, lvl: 1, f: () => `<g class="pb-zzz" transform="rotate(-12 46 46)"><path d="M10 46 L22 40 L84 44 L92 46 L84 48 L22 52 Z" fill="#8a99a6" stroke="#3f4b57" stroke-width="2.5"/><path d="M36 42 L22 18 L32 18 L54 42 Z M36 50 L22 74 L32 74 L54 50 Z" fill="#6b7a87" stroke="#3f4b57" stroke-width="2"/><path d="M18 42 L8 30 L16 30 L26 42 Z" fill="#6b7a87"/><path d="M62 43 C66 40 74 40 78 44 C74 46 68 46 62 45 Z" fill="#9ff0ff"/><path d="M10 46 L-6 42 L-2 46 L-6 50 Z" fill="#ff9a2e"/><path d="M10 46 L0 44 L2 46 L0 48 Z" fill="#ffe14d"/></g>` },
    // homes (only in the buddy room and the buddy card): behind the buddy on the right
    { id: 'tent', slot: 'home', name: 'Camping tent', price: 5000, lvl: 1, f: () => `<path d="M134 206 L166 148 L198 206 Z" fill="#f08a24" stroke="#9a4d00" stroke-width="3"/><path d="M166 148 L157 206 L175 206 Z" fill="#7a3a00"/><path d="M166 148 L166 136" stroke="#5a3a1d" stroke-width="3"/><path d="M166 136 l12 4 -12 4z" fill="#e0524a"/>` },
    { id: 'treehouse', slot: 'home', name: 'Treehouse', price: 25000, lvl: 1, f: () => `<rect x="160" y="118" width="12" height="88" fill="#7a4f22"/><circle cx="150" cy="96" r="22" fill="#3fae5f"/><circle cx="182" cy="92" r="20" fill="#3fae5f"/><circle cx="166" cy="76" r="22" fill="#4cc06c"/><rect x="144" y="112" width="44" height="28" fill="#b07a3f" stroke="#6b3d1a" stroke-width="2.5"/><path d="M140 114 L166 96 L192 114 Z" fill="#e0524a" stroke="#8d1d1d" stroke-width="2.5"/><rect x="160" y="122" width="11" height="18" fill="#6b3d1a"/><path d="M148 140 L148 206 M156 140 L156 206 M148 152 L156 152 M148 166 L156 166 M148 180 L156 180 M148 194 L156 194" stroke="#6b3d1a" stroke-width="2.5"/>` },
    { id: 'flat', slot: 'home', name: 'Apartment', price: 500000, lvl: 1, f: () => `<rect x="136" y="84" width="60" height="122" fill="#c4ccd8" stroke="#5f6b79" stroke-width="3"/>${[0, 1, 2, 3, 4, 5].map(r => [0, 1, 2].map(c => `<rect x="${143 + c * 18}" y="${92 + r * 17}" width="11" height="10" fill="${(r + c) % 3 ? '#ffe9a8' : '#6b7a8a'}"/>`).join('')).join('')}<rect x="159" y="190" width="14" height="16" fill="#3d7be0"/>` },
    { id: 'house', slot: 'home', name: 'Family house', price: 2000000, lvl: 1, f: () => `<rect x="136" y="148" width="58" height="58" fill="#f5e6c8" stroke="#8a6a3a" stroke-width="3"/><path d="M128 150 L165 116 L202 150 Z" fill="#e0524a" stroke="#8d1d1d" stroke-width="3"/><rect x="178" y="120" width="10" height="20" fill="#8d1d1d"/><rect x="158" y="176" width="14" height="30" rx="2" fill="#7a4f22"/><rect x="142" y="160" width="12" height="12" fill="#bfe6ff" stroke="#8a6a3a" stroke-width="2"/><rect x="176" y="160" width="12" height="12" fill="#bfe6ff" stroke="#8a6a3a" stroke-width="2"/>` },
    { id: 'hotel', slot: 'home', name: 'Grand hotel', price: 5000000, lvl: 1, f: () => `<rect x="132" y="62" width="66" height="144" fill="#ead7b0" stroke="#8a6a3a" stroke-width="3"/><rect x="138" y="48" width="54" height="14" rx="3" fill="#c8323c"/><text x="165" y="59" font-size="10" text-anchor="middle" fill="#fff" font-family="Arial Black,sans-serif">HOTEL</text>${[0, 1, 2, 3, 4, 5, 6].map(r => [0, 1, 2, 3].map(c => `<rect x="${138 + c * 15}" y="${70 + r * 17}" width="9" height="10" fill="${(r * 3 + c) % 4 ? '#ffe9a8' : '#8a99a6'}"/>`).join('')).join('')}<path d="M152 194 L178 194 L182 200 L148 200 Z" fill="#c8323c"/><rect x="158" y="196" width="14" height="10" fill="#7a4f22"/><text x="165" y="44" font-size="9" text-anchor="middle" fill="#ffd451">★★★★★</text>` },
    { id: 'dpalace', slot: 'home', name: 'Desert villa', price: 6000000, lvl: 1, f: () => `<path d="M188 206 C186 170 188 130 190 100" stroke="#8a5a2a" stroke-width="5" fill="none"/><path d="M190 100 C178 90 166 92 160 100 M190 100 C182 84 170 80 162 84 M190 100 C192 84 200 80 208 82 M190 100 C200 92 208 94 212 100 M190 100 C188 88 190 80 194 74" stroke="#3fae5f" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="136" y="166" width="64" height="40" fill="#f3e6cc" stroke="#a08a5a" stroke-width="2.5"/><rect x="146" y="136" width="54" height="30" fill="#ffffff" stroke="#a08a5a" stroke-width="2.5"/><rect x="142" y="132" width="62" height="6" fill="#6b4a2a"/><rect x="132" y="162" width="72" height="6" fill="#6b4a2a"/><rect x="152" y="142" width="26" height="18" fill="#9fd8f5" stroke="#5f6b79" stroke-width="2"/><path d="M165 142 L165 160" stroke="#5f6b79" stroke-width="1.5"/><rect x="183" y="140" width="11" height="24" fill="#b07a3f"/><path d="M183 146 L194 146 M183 152 L194 152 M183 158 L194 158" stroke="#8a5a2a" stroke-width="1.2"/><rect x="142" y="174" width="30" height="26" fill="#9fd8f5" stroke="#5f6b79" stroke-width="2"/><path d="M157 174 L157 200" stroke="#5f6b79" stroke-width="1.5"/><rect x="178" y="178" width="14" height="28" fill="#7a4f22"/><circle cx="189" cy="192" r="1.6" fill="#ffd451"/><rect x="132" y="204" width="68" height="6" rx="2" fill="#3da8e0"/>` },


    { id: 'arab', slot: 'home', name: 'Burj Al Arab', price: 8000000, lvl: 1, f: () => `<path d="M144 206 L144 52 C170 62 194 118 198 206 Z" fill="#f2f6fa" stroke="#7d8c99" stroke-width="3"/><path d="M144 52 L140 40 M144 206 L140 206" stroke="#7d8c99" stroke-width="3"/>${[80, 100, 120, 140, 160, 180].map(y => `<path d="M146 ${y} C${160 + (y - 60) * .12} ${y + 4} ${176 + (y - 60) * .12} ${y + 10} ${180 + (y - 60) * .12} ${y + 16}" stroke="#c4ccd8" stroke-width="2" fill="none"/>`).join('')}<circle cx="156" cy="92" r="6" fill="none" stroke="#7d8c99" stroke-width="2"/>` },
    { id: 'khalifa', slot: 'home', name: 'Burj Khalifa', price: 10000000, lvl: 1, f: () => `<path d="M150 206 L154 164 L158 164 L160 124 L164 124 L166 84 L168 84 L169 40 L170 4 L171 40 L172 84 L174 84 L176 124 L180 124 L182 164 L186 164 L190 206 Z" fill="#d7e0ea" stroke="#5f6b79" stroke-width="2.5"/><path d="M170 10 L170 200" stroke="#fff" stroke-width="1.5" opacity=".8"/>${[176, 186, 196, 140, 150, 104, 114, 64, 74].map(y => `<path d="M${y > 164 ? 154 : y > 124 ? 160 : y > 84 ? 165 : 167} ${y} L${y > 164 ? 186 : y > 124 ? 180 : y > 84 ? 175 : 173} ${y}" stroke="#9fb4c7" stroke-width="1.5"/>`).join('')}${[[160, 30], [184, 22], [140, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#fff6b0"/>`).join('')}` }
  ];
  const itemOf = id => ITEMS.find(i => i.id === id);

  /** Draw a buddy. opts: { char, color, equip: {slot: itemId}, mood, anim, bg, size } */
  let uid = 0;
  function svg(opts = {}) {
    const ch = charOf(opts.char), id = 'pb' + (++uid), mood = opts.mood || 'ok', eq = opts.equip || {};
    const P = charParts(ch, opts.color), A = P.A;
    const layers = { bg: '', back: '', front: '', over: '', defs: '' };
    const put = (slot, where) => { const it = itemOf(eq[slot]); if (!it || it.slot !== slot) return; const r = it.f(A, id); if (typeof r === 'string') layers[where] += r; else { if (r.back) layers.back += r.back; if (r.front) layers.over += r.front; if (r.defs) layers.defs += r.defs; } };
    if (opts.bg !== false) put('bg', 'bg');
    if (opts.scene) { put('home', 'bg'); put('ride', 'bg'); } // homes and rides: only in the buddy room and on the buddy card
    put('aura', 'back'); put('back', 'back');
    const neck = (() => { const it = itemOf(eq.neck); return it && it.slot === 'neck' ? it.f(A) : ''; })();
    const eyes = (() => { const it = itemOf(eq.eyes); return it && it.slot === 'eyes' ? it.f(A) : ''; })();
    const hat = (() => { const it = itemOf(eq.head); return it && it.slot === 'head' ? it.f(A) : ''; })();
    const hand = (() => { const it = itemOf(eq.hand); return it && it.slot === 'hand' ? it.f(A) : ''; })();
    const fx = [];
    if (mood === 'sleepy') fx.push(`<g class="pb-zzz" font-family="Archivo Black,Arial Black,sans-serif" font-weight="900" fill="#5b6b8a"><text x="140" y="${A.top + 4}" font-size="22">Z</text><text x="158" y="${A.top - 14}" font-size="16">z</text><text x="170" y="${A.top - 28}" font-size="12">z</text></g>`);
    const anim = opts.anim ? `<style>
      #${id} .pb-bob{animation:${id}b 2.6s ease-in-out infinite;transform-origin:100px 200px}
      #${id} .pb-eye{animation:${id}e 4.5s infinite;transform-box:fill-box;transform-origin:center}
      #${id} .pb-wing{animation:${id}w 1.6s ease-in-out infinite;transform-origin:100px 130px}
      #${id} .pb-orb{animation:${id}o 6s linear infinite;transform-origin:100px 124px}
      #${id} .pb-zzz{animation:${id}z 2.4s ease-in-out infinite}
      #${id} .pb-spark{animation:${id}s 1.4s ease-in-out infinite}
      @keyframes ${id}b{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(-6px) scale(1.02,.98)}}
      @keyframes ${id}e{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
      @keyframes ${id}w{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.86)}}
      @keyframes ${id}o{to{transform:rotate(360deg)}}
      @keyframes ${id}z{0%,100%{opacity:.4;transform:translateY(0)}50%{opacity:1;transform:translateY(-6px)}}
      @keyframes ${id}s{0%,100%{opacity:.35}50%{opacity:1}}
      @media (prefers-reduced-motion:reduce){#${id} *{animation:none!important}}</style>` : '';
    const shadow = layers.bg ? '' : `<ellipse cx="100" cy="212" rx="54" ry="8" fill="#000" opacity=".16"/>`;
    return `<svg id="${id}" viewBox="0 0 200 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ch.name}"${opts.size ? ` width="${opts.size}" height="${Math.round(opts.size * 1.11)}"` : ''}><defs>${layers.defs}</defs>${anim}${layers.bg}${shadow}` +
      `<g class="pb-bob">${layers.back}${P.back}${P.body}${neck}${P.head}${faceSVG(A, P.face, mood)}${P.front}${eyes}${hat}${hand}${layers.over}${fx.join('')}</g></svg>`;
  }

  // mood from the last time the child trained: today happy, yesterday ok, 2+ days sleepy
  function mood(lastTrained) {
    if (!lastTrained) return 'sleepy';
    const d = (Date.now() - Date.parse(lastTrained)) / 864e5;
    return d < 1 ? 'happy' : d < 2 ? 'ok' : 'sleepy';
  }


  // Battle Arena strength (same formulas as cc_pet_stats / cc_train_cost on the server; supabase-update-46)
  const itemStat = it => {
    const z = { atk: 0, def: 0, en: 0 };
    if (!it) return z;
    const v = Math.log(it.price / 50 + 1), r = Math.round;
    switch (it.slot) {
      case 'hand': return { atk: r(4 * v) + 3, def: 0, en: 0 };
      case 'head': case 'eyes': case 'neck': case 'back': return { atk: 0, def: r(3 * v) + 2, en: 0 };
      case 'aura': return { atk: r(2 * v) + 2, def: r(2 * v) + 2, en: 0 };
      case 'bg': return { atk: 0, def: 0, en: r(10 * v) + 10 };
      case 'ride': return { atk: r(1.5 * v) + 1, def: 0, en: r(8 * v) + 8 };
      case 'home': return { atk: 0, def: r(1.5 * v) + 1, en: r(14 * v) + 15 };
    }
    return z;
  };
  // Training Gym: 20 levels each; Power +4 Attack, Armour +4 Defence, Heart training +25 Life per level
  const TRAIN = [
    { id: 'atk', name: 'Power training', short: 'Attack', ico: '⚔️', gym: '🥊', per: 4, col: '#e5484d', tip: 'Hit harder in battles!' },
    { id: 'def', name: 'Armour training', short: 'Defence', ico: '🛡️', gym: '🧱', per: 4, col: '#3d7be0', tip: 'Block more of every hit!' },
    { id: 'en', name: 'Heart training', short: 'Life', ico: '❤️', gym: '💖', per: 25, col: '#e8436f', tip: 'More hearts: last longer in battles!' }
  ], TRAIN_MAX = 20;
  const trainCost = l => Math.round(150 * Math.pow(l + 1, 1.6) / 50) * 50;
  const stats = (equip, lv, train) => {
    const t = train || {}, s = { atk: 12 + 4 * (+t.atk || 0), def: 8 + 4 * (+t.def || 0), en: 200 + 3 * (lv || 1) + 25 * (+t.en || 0) };
    Object.entries(equip || {}).forEach(([slot, id]) => { const it = ITEMS.find(i => i.id === id && i.slot === slot); const x = itemStat(it); s.atk += x.atk; s.def += x.def; s.en += x.en; });
    s.hp = s.en; s.power = s.atk * 2 + s.def * 2 + Math.round(s.en / 5);
    return s;
  };
  // rarity by price: Common, Rare, Epic, Legendary, Mythic
  const rarity = it => { const p = it.price; return p >= 100000 ? { id: 'myth', name: 'Mythic' } : p >= 10000 ? { id: 'leg', name: 'Legendary' } : p >= 2000 ? { id: 'epic', name: 'Epic' } : p >= 500 ? { id: 'rare', name: 'Rare' } : { id: 'com', name: 'Common' }; };
  // National flags (free to choose in the Buddy room; others see it on your buddy). Pictures from flagcdn.com.
  const FLAGS = 'ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw'.split(' ');
  const FLAG_TOP = ['ae', 'ba', 'in', 'pk', 'gb', 'us', 'ph', 'eg', 'sa', 'ru', 'ua', 'cn', 'de', 'fr', 'lb', 'jo', 'ca', 'au', 'za', 'ng', 'bd', 'lk', 'np', 'ir', 'tr', 'hr', 'rs', 'it', 'es', 'nl'];
  let DN = null; try { DN = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) {}
  const flagName = c => { const k = String(c || '').toUpperCase(); if (k === 'XK') return 'Kosovo'; try { return (DN && DN.of(k)) || k; } catch (e) { return k; } };
  const flagOk = c => /^[a-z]{2}$/.test(String(c || '')) && FLAGS.includes(c);
  // UAE drawn here in its official proportions (1:2, red band a quarter of the length) and colours
  const AE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 6"><rect width="12" height="2" fill="#00843D"/><rect y="2" width="12" height="2" fill="#FFFFFF"/><rect y="4" width="12" height="2" fill="#000000"/><rect width="3" height="6" fill="#EF3340"/></svg>');
  const flagUrl = c => !flagOk(c) ? '' : c === 'ae' ? AE : 'https://flagcdn.com/' + c + '.svg';
  const flagImg = (c, cls) => flagOk(c) ? `<img class="${cls || 'pflagI'}" src="${flagUrl(c)}" alt="${flagName(c)} flag" title="${flagName(c)}" loading="lazy" draggable="false">` : '';

  // A player's buddy as their picture everywhere (leaderboard, game room, tournaments, coach room).
  // p: { pet_char, pet_color, pet_equip, pet_lv or points, name }. Backgrounds and magic are left out at this size.
  function avatar(p, opts = {}) {
    p = p || {};
    const lv = p.pet_lv > 1 ? p.pet_lv : p.points != null ? level(p.points) : (p.pet_lv || 1);
    const eq = Object.assign({}, p.pet_equip || {}); delete eq.bg; delete eq.aura;
    const col = charColor(p.pet_char || 'pawn', p.pet_color || 'green');
        return `<span class="pav${opts.cls ? ' ' + opts.cls : ''}" style="--pc:${col}${opts.size ? `;width:${opts.size}px;height:${opts.size}px` : ''}" title="${(p.name || '').replace(/"/g, '')}${p.name ? ' · ' : ''}${charOf(p.pet_char || 'pawn').name} · level ${lv}">` +
      svg({ char: p.pet_char || 'pawn', color: p.pet_color || 'green', equip: eq, mood: opts.mood || 'happy', bg: false }).replace('<svg ', '<svg class="pavS" preserveAspectRatio="xMidYMid meet" ') +
      (opts.noFlag ? '' : flagImg(p.pet_flag, 'pflag')) + (opts.noLv ? '' : `<b class="plv">${lv}</b>`) + (opts.dot ? `<i class="dot${opts.on ? ' on' : ''}"></i>` : '') + `</span>`;
  }
  try {
    if (!document.getElementById('pav-css')) {
      const st = document.createElement('style'); st.id = 'pav-css';
      st.textContent = '.pav,.av.pav{position:relative;display:inline-block;container-type:inline-size;flex:none;border-radius:30%;color:inherit;font-size:0;background:radial-gradient(circle at 50% 40%,#fff,color-mix(in srgb,var(--pc) 28%,#fff) 85%);box-shadow:0 0 0 2px var(--pc);vertical-align:middle;overflow:visible}' +
        '.pav .pavS{position:absolute;inset:8% 6% 4%;width:88%;height:88%}.pav .pavS ellipse[ry="8"][fill="#000"]{display:none}' +
        '.pav .plv{position:absolute;right:-5px;bottom:-5px;min-width:clamp(14px,34cqw,20px);height:clamp(14px,34cqw,20px);padding:0 clamp(2px,6cqw,5px);border-radius:999px;background:#14211a;color:#ffd451;font:900 clamp(9px,21cqw,12px)/clamp(14px,34cqw,20px) Archivo,Arial,sans-serif;text-align:center;box-shadow:0 0 0 1.5px #fff;letter-spacing:-.3px}' +
        '.pav .pflag{position:absolute;left:-5px;top:-5px;height:clamp(10px,26cqw,19px);width:auto;max-width:clamp(20px,52cqw,38px);border-radius:2px;box-shadow:0 0 0 1.5px #fff,0 1px 2px rgba(0,0,0,.35);background:#fff}' +
        '.pav .dot{position:absolute;left:-3px;bottom:-3px;width:11px;height:11px;border-radius:50%;background:#b8c1bb;box-shadow:0 0 0 2px #fff}.pav .dot.on{background:#22c55e}';
      document.head.appendChild(st);
    }
  } catch (e) {}

  // Old cached pages (before the shop) call svg(level, opts) and stage(level): keep them working
  const svgAny = (a, b) => typeof a === 'object' && a !== null ? svg(a) : svg(Object.assign({ char: 'pawn' }, b || {}));
  const stage = lv => ({ level: lv, piece: { id: 'pawn', name: 'Pawn', from: 1, n: 15 }, k: 0, n: 15, name: 'Pawn', gear: 'new items in the shop', evolved: false });
  const PIECES = [{ id: 'pawn', name: 'Pawn', from: 1, n: 100 }];

  window.CCPet = { PER, MAX, COLORS, CHARS, SLOTS, ITEMS, PIECES, itemStat, stats, TRAIN, TRAIN_MAX, trainCost, rarity, FLAGS, FLAG_TOP, flagName, flagUrl, flagImg, flagOk, avatar, level, toNext, coins, svg: svgAny, stage, mood, colorOf, charOf, charColor, itemOf };

  // an old cached buddy page: load the new one (a fresh address skips the browser's copy)
  try {
    if (/pet\.html/.test(location.pathname) && !document.getElementById('pickChars') && !sessionStorage.getItem('cc_pet_reload')) {
      sessionStorage.setItem('cc_pet_reload', '1');
      location.replace(location.pathname + '?fresh=' + Date.now());
    }
  } catch (e) {}
})();

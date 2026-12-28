/* Chess Buddy: every child's pet grows with their points.
   1 level per 1000 points, 100 levels. It starts as a Pawn and evolves:
   Pawn 1-15 · Knight 16-30 · Bishop 31-45 · Rook 46-60 · Queen 61-80 · King 81-100.
   Each piece gains gear stage by stage: scarf, shield, weapon, boots, helmet, cape, armour,
   wings, glowing weapons, big wings and a legendary aura (Queen and King go further:
   jewels, thunder, dragon wings, orbiting stars and a rainbow aura). */
(function () {
  const PIECES = [
    { id: 'pawn', name: 'Pawn', from: 1, n: 15, weapon: 'sword' },
    { id: 'knight', name: 'Knight', from: 16, n: 15, weapon: 'lance' },
    { id: 'bishop', name: 'Bishop', from: 31, n: 15, weapon: 'staff' },
    { id: 'rook', name: 'Rook', from: 46, n: 15, weapon: 'hammer' },
    { id: 'queen', name: 'Queen', from: 61, n: 20, weapon: 'scepter' },
    { id: 'king', name: 'King', from: 81, n: 20, weapon: 'royal' }
  ];
  const SLOTS = ['base', 'scarf', 'shield1', 'weapon1', 'boots', 'helmet1', 'cape', 'shield2', 'weapon2', 'armor',
    'wingsS', 'helmet2', 'weapon3', 'wingsB', 'legend', 'gems', 'thunder', 'dragon', 'stars', 'rainbow'];
  const ADJ = ['Baby', 'Cozy', 'Brave', 'Fighter', 'Speedy', 'Helmeted', 'Caped', 'Guardian', 'Warrior', 'Armored',
    'Winged', 'Champion', 'Blazing', 'Sky', 'Legendary', 'Jeweled', 'Thunder', 'Dragon', 'Star', 'Mythic'];
  const GEAR = ['Hatched!', 'a cozy scarf', 'a wooden shield', 'a first weapon', 'speedy boots', 'a helmet', 'a hero cape',
    'a steel shield', 'a steel weapon', 'shiny armour', 'little wings', 'a plumed helmet', 'a blazing weapon', 'big sky wings',
    'a legendary aura', 'jewelled armour', 'thunder powers', 'dragon wings', 'orbiting stars', 'a rainbow aura'];
  const COLORS = [
    { id: 'green', name: 'Forest', c: '#2f9e63' }, { id: 'blue', name: 'Ocean', c: '#3d7be0' },
    { id: 'purple', name: 'Magic', c: '#8e5ad8' }, { id: 'red', name: 'Fire', c: '#e0524a' },
    { id: 'orange', name: 'Sunset', c: '#f08a24' }, { id: 'pink', name: 'Candy', c: '#e45ca8' },
    { id: 'teal', name: 'Lagoon', c: '#16a89b' }, { id: 'gold', name: 'Golden', c: '#d9a521' }
  ];
  const PER = 1000, MAX = 100;

  const level = pts => Math.max(1, Math.min(MAX, Math.floor((+pts || 0) / PER) + 1));
  const toNext = pts => { const l = level(pts); return l >= MAX ? { have: PER, need: PER, left: 0 } : { have: (+pts || 0) % PER, need: PER, left: PER - (+pts || 0) % PER }; };
  function stage(lv) {
    lv = Math.max(1, Math.min(MAX, lv | 0));
    const P = PIECES.slice().reverse().find(p => lv >= p.from);
    const k = lv - P.from; // 0-based stage inside this piece
    return { level: lv, piece: P, k, n: P.n, slot: SLOTS[k], name: ADJ[k] + ' ' + P.name, gear: GEAR[k],
      evolved: k === 0 && lv > 1, last: k === P.n - 1 };
  }
  const colorOf = id => (COLORS.find(c => c.id === id) || COLORS[0]).c;

  // colour helpers
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (h, t, a) => { const A = hx(h), B = hx(t); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * a).toString(16).padStart(2, '0')).join(''); };
  const dark = (h, a = .35) => mix(h, '#000000', a), light = (h, a = .45) => mix(h, '#ffffff', a);

  let uid = 0;
  const METAL = { wood: ['#b07a3f', '#7a4f22'], steel: ['#d7e0e6', '#8a99a6'], gold: ['#ffd451', '#b88a12'], diamond: ['#bff3ff', '#4fb6d6'] };

  // piece heads: shape + where the face, the top of the head and the hands are
  function head(id, C, D, L) {
    const o = `stroke="${D}" stroke-width="4" stroke-linejoin="round"`;
    switch (id) {
      case 'pawn': return { top: 50, fx: 100, fy: 84, svg: `<circle cx="100" cy="82" r="31" fill="${C}" ${o}/><ellipse cx="90" cy="70" rx="10" ry="7" fill="${L}" opacity=".55"/>` };
      case 'knight': return { top: 40, fx: 104, fy: 78, svg:
        `<path d="M70 122 C62 98 64 70 80 54 L84 34 L96 48 C114 42 134 54 140 76 C144 90 138 100 126 100 C118 100 113 96 108 99 C116 106 121 113 123 122 Z" fill="${C}" ${o}/>` +
        `<path d="M80 56 C72 70 70 92 74 110" stroke="${D}" stroke-width="7" fill="none" stroke-linecap="round" opacity=".5"/><circle cx="133" cy="84" r="3" fill="${D}"/>` };
      case 'bishop': return { top: 34, fx: 100, fy: 86, svg:
        `<ellipse cx="100" cy="84" rx="27" ry="36" fill="${C}" ${o}/><circle cx="100" cy="42" r="8" fill="${C}" ${o}/>` +
        `<path d="M108 58 L94 76" stroke="${D}" stroke-width="5" stroke-linecap="round"/><ellipse cx="90" cy="70" rx="8" ry="10" fill="${L}" opacity=".5"/>` };
      case 'rook': return { top: 40, fx: 100, fy: 88, svg:
        `<path d="M68 120 L72 62 L68 42 L82 42 L82 52 L93 52 L93 42 L107 42 L107 52 L118 52 L118 42 L132 42 L128 62 L132 120 Z" fill="${C}" ${o}/>` +
        `<rect x="74" y="60" width="52" height="5" rx="2" fill="${D}" opacity=".35"/>` };
      case 'queen': return { top: 30, fx: 100, fy: 90, svg:
        `<path d="M70 66 L66 40 L80 56 L88 34 L100 54 L112 34 L120 56 L134 40 L130 66 Z" fill="${C}" ${o}/>` +
        [66, 88, 112, 134].map((x, i) => `<circle cx="${x}" cy="${[40, 34, 34, 40][i]}" r="5" fill="${L}" ${o}/>`).join('') +
        `<circle cx="100" cy="90" r="28" fill="${C}" ${o}/><ellipse cx="90" cy="78" rx="9" ry="6" fill="${L}" opacity=".55"/>` };
      default: return { top: 22, fx: 100, fy: 92, svg:
        `<rect x="95" y="20" width="10" height="30" rx="3" fill="${C}" ${o}/><rect x="86" y="28" width="28" height="9" rx="3" fill="${C}" ${o}/>` +
        `<path d="M70 70 C70 54 82 48 100 48 C118 48 130 54 130 70 Z" fill="${C}" ${o}/>` +
        `<circle cx="100" cy="92" r="29" fill="${C}" ${o}/><ellipse cx="90" cy="80" rx="9" ry="6" fill="${L}" opacity=".55"/>` };
    }
  }

  function face(fx, fy, mood) {
    const e = (x) => mood === 'sleepy'
      ? `<path d="M${x - 7} ${fy} Q${x} ${fy + 5} ${x + 7} ${fy}" stroke="#1d2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      : mood === 'happy'
        ? `<path d="M${x - 7} ${fy + 2} Q${x} ${fy - 7} ${x + 7} ${fy + 2}" stroke="#1d2a22" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
        : `<g class="pb-eye"><ellipse cx="${x}" cy="${fy}" rx="7" ry="8.5" fill="#fff"/><circle cx="${x + 1.5}" cy="${fy + 1}" r="4.6" fill="#1d2a22"/><circle cx="${x + 3}" cy="${fy - 1.5}" r="1.7" fill="#fff"/></g>`;
    const mouth = mood === 'sleepy' ? `<ellipse cx="${fx}" cy="${fy + 16}" rx="4" ry="3" fill="#1d2a22" opacity=".7"/>`
      : `<path d="M${fx - 8} ${fy + 13} Q${fx} ${fy + 21} ${fx + 8} ${fy + 13}" stroke="#1d2a22" stroke-width="3.2" fill="${mood === 'happy' ? '#e85a6b' : 'none'}" stroke-linecap="round"/>`;
    return e(fx - 12) + e(fx + 12) + `<circle cx="${fx - 21}" cy="${fy + 11}" r="5" fill="#ff8fa3" opacity=".6"/><circle cx="${fx + 21}" cy="${fy + 11}" r="5" fill="#ff8fa3" opacity=".6"/>` + mouth;
  }

  function weapon(type, tier) {
    const [m, md] = METAL[tier];
    const glow = tier === 'gold' || tier === 'diamond';
    const fl = glow ? `<path d="M151 64 C142 50 150 40 147 28 C158 38 164 50 156 64 Z" fill="${tier === 'diamond' ? '#9ff0ff' : '#ff9a2e'}" opacity=".85"/>` : '';
    switch (type) {
      case 'lance': return `<path d="M146 150 L156 40 L162 150 Z" fill="${m}" stroke="${md}" stroke-width="3"/><circle cx="153" cy="148" r="9" fill="${md}"/>` + (glow ? `<circle cx="156" cy="44" r="7" fill="${tier === 'diamond' ? '#bff3ff' : '#ffd451'}" opacity=".7"/>` : '');
      case 'staff': return `<rect x="148" y="66" width="7" height="92" rx="3" fill="${tier === 'wood' ? '#9a6430' : md}"/><circle cx="151.5" cy="60" r="${glow ? 12 : 9}" fill="${glow ? (tier === 'diamond' ? '#9ff0ff' : '#ffe27a') : m}" stroke="${md}" stroke-width="3"/>` + (glow ? `<circle cx="151.5" cy="60" r="20" fill="${tier === 'diamond' ? '#9ff0ff' : '#ffd451'}" opacity=".3"/>` : '');
      case 'hammer': return `<rect x="149" y="78" width="7" height="80" rx="3" fill="#7a4f22"/><rect x="134" y="62" width="38" height="24" rx="5" fill="${m}" stroke="${md}" stroke-width="3"/>` + (glow ? `<path d="M140 74 L148 66 L146 74 L156 70" stroke="#fff" stroke-width="2" fill="none"/>` : '');
      case 'scepter': return `<rect x="149" y="76" width="6" height="82" rx="3" fill="${md}"/><path d="M152 46 L158 62 L174 62 L161 72 L166 88 L152 78 L138 88 L143 72 L130 62 L146 62 Z" fill="${m}" stroke="${md}" stroke-width="2.5"/>` + (glow ? `<circle cx="152" cy="68" r="22" fill="${m}" opacity=".25"/>` : '');
      case 'royal': return `<path d="M148 146 L148 52 L154 40 L160 52 L160 146 Z" fill="${m}" stroke="${md}" stroke-width="3"/><rect x="138" y="140" width="32" height="8" rx="3" fill="${md}"/><rect x="150" y="146" width="8" height="18" rx="3" fill="#6b3d1a"/><circle cx="154" cy="144" r="4" fill="#e0524a"/>` + fl;
      default: return `<path d="M149 146 L149 66 L154 56 L159 66 L159 146 Z" fill="${m}" stroke="${md}" stroke-width="3"/><rect x="140" y="140" width="28" height="7" rx="3" fill="${md}"/><rect x="151" y="146" width="6" height="16" rx="3" fill="#6b3d1a"/>` + fl;
    }
  }
  function shield(tier, C) {
    const [m, md] = METAL[tier];
    return `<path d="M30 118 L58 110 L86 118 C86 146 74 162 58 170 C42 162 30 146 30 118 Z" fill="${m}" stroke="${md}" stroke-width="4"/>` +
      (tier === 'wood' ? `<path d="M58 112 L58 168 M32 132 L84 132" stroke="${md}" stroke-width="3"/>`
        : `<path d="M58 124 L62 136 L75 136 L64 144 L68 156 L58 148 L48 156 L52 144 L41 136 L54 136 Z" fill="${C}"/>`);
  }
  function wings(kind, C) {
    if (kind === 'dragon') {
      const w = s => `<path d="M100 120 C${100 + s * 40} 70 ${100 + s * 80} 58 ${100 + s * 96} 70 C${100 + s * 86} 84 ${100 + s * 92} 96 ${100 + s * 84} 108 C${100 + s * 74} 104 ${100 + s * 70} 116 ${100 + s * 62} 124 C${100 + s * 52} 118 ${100 + s * 46} 128 ${100 + s * 40} 136 Z" fill="#5b2a86" stroke="#2e1247" stroke-width="3"/>`;
      return `<g class="pb-wing">${w(-1)}${w(1)}</g>`;
    }
    const big = kind === 'big', s = big ? 1 : .62, col = big ? '#ffffff' : light(C, .7);
    const w = d => `<g transform="translate(${100 + d * (big ? 30 : 26)} 118) scale(${d * s} ${s})"><path d="M0 0 C20 -40 60 -60 86 -50 C70 -36 74 -30 62 -22 C70 -14 64 -6 52 -4 C58 6 48 12 36 10 C26 18 12 14 0 6 Z" fill="${col}" stroke="${dark(C, .2)}" stroke-width="${3 / s}"/></g>`;
    return `<g class="pb-wing">${w(-1)}${w(1)}</g>`;
  }

  /** Draw the buddy at a level. opts: { color, mood: 'happy'|'ok'|'sleepy', anim, size } */
  function svg(lv, opts = {}) {
    const st = stage(lv), P = st.piece, k = st.k, id = 'pb' + (++uid);
    const C = colorOf(opts.color), D = dark(C), L = light(C);
    const has = s => SLOTS.indexOf(s) <= k;
    const mood = opts.mood || 'ok';
    const legend = has('legend'), mythic = has('rainbow');
    const sc = (.84 + .16 * (k / (P.n - 1))) * (P.n === 20 ? 1.02 : 1);
    const H = head(P.id, C, D, L);
    const back = [], front = [];
    // aura behind everything
    if (legend) back.push(`<circle cx="100" cy="112" r="92" fill="url(#${id}a)"/>`);
    // wings / cape behind the body
    if (has('dragon')) back.push(wings('dragon', C)); else if (has('wingsB')) back.push(wings('big', C)); else if (has('wingsS')) back.push(wings('small', C));
    if (has('cape')) back.push(`<path d="M74 118 C60 150 54 176 50 196 L150 196 C146 176 140 150 126 118 Z" fill="${P.id === 'king' || P.id === 'queen' ? '#b3202e' : '#c8323c'}" stroke="#7d1620" stroke-width="3"/>`);
    // body
    const body = `<path d="M76 116 Q70 156 58 184 L142 184 Q130 156 124 116 Z" fill="${C}" stroke="${D}" stroke-width="4" stroke-linejoin="round"/>` +
      `<path d="M84 124 Q80 150 72 176" stroke="${L}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".5"/>` +
      `<rect x="48" y="182" width="104" height="18" rx="9" fill="${C}" stroke="${D}" stroke-width="4"/>` +
      `<ellipse cx="100" cy="116" rx="28" ry="7" fill="${D}" opacity=".35"/>`;
    const arms = `<ellipse cx="66" cy="140" rx="10" ry="12" fill="${C}" stroke="${D}" stroke-width="4"/><ellipse cx="134" cy="140" rx="10" ry="12" fill="${C}" stroke="${D}" stroke-width="4"/>`;
    if (has('armor')) front.push(`<path d="M80 126 L120 126 L124 166 Q100 176 76 166 Z" fill="${has('gems') ? '#ffd451' : '#d7e0e6'}" stroke="${has('gems') ? '#b88a12' : '#8a99a6'}" stroke-width="3"/>` +
      `<circle cx="88" cy="134" r="2.5" fill="#8a99a6"/><circle cx="112" cy="134" r="2.5" fill="#8a99a6"/>` +
      (has('gems') ? `<path d="M100 136 L108 146 L100 158 L92 146 Z" fill="#e0245e" stroke="#8a1238" stroke-width="2"/><circle cx="86" cy="152" r="4" fill="#3d7be0"/><circle cx="114" cy="152" r="4" fill="#16a89b"/>` : `<path d="M100 132 L100 168" stroke="#8a99a6" stroke-width="2.5"/>`));
    if (has('boots')) front.push(`<rect x="66" y="188" width="26" height="14" rx="7" fill="#6b3d1a"/><rect x="108" y="188" width="26" height="14" rx="7" fill="#6b3d1a"/><rect x="66" y="188" width="26" height="4" rx="2" fill="#f2c14e"/><rect x="108" y="188" width="26" height="4" rx="2" fill="#f2c14e"/>`);
    if (has('scarf')) front.push(`<path d="M72 112 Q100 126 128 112 L130 122 Q100 136 70 122 Z" fill="#f2c14e" stroke="#b88a12" stroke-width="2.5"/><path d="M118 122 L130 150 L120 152 L112 126 Z" fill="#f2c14e" stroke="#b88a12" stroke-width="2.5"/>`);
    // head
    let top = H.svg;
    // helmet
    let helm = '';
    if (has('helmet1')) {
      const t2 = has('helmet2');
      const met = t2 ? METAL.gold : METAL.steel;
      if (P.id === 'pawn') helm = `<path d="M68 80 C68 52 84 46 100 46 C116 46 132 52 132 80 Z" fill="${met[0]}" stroke="${met[1]}" stroke-width="3.5"/><rect x="66" y="74" width="68" height="9" rx="4" fill="${met[1]}"/>`;
      else helm = `<rect x="${H.fx - 34}" y="${H.fy - 26}" width="68" height="10" rx="5" fill="${met[0]}" stroke="${met[1]}" stroke-width="3"/>`;
      if (t2) helm += `<path d="M${P.id === 'pawn' ? 100 : H.fx} ${P.id === 'pawn' ? 46 : H.fy - 26} C${(P.id === 'pawn' ? 100 : H.fx) + 10} ${H.top - 26} ${(P.id === 'pawn' ? 100 : H.fx) + 34} ${H.top - 24} ${(P.id === 'pawn' ? 100 : H.fx) + 40} ${H.top - 4} C${(P.id === 'pawn' ? 100 : H.fx) + 26} ${H.top - 14} ${(P.id === 'pawn' ? 100 : H.fx) + 14} ${H.top - 6} ${(P.id === 'pawn' ? 100 : H.fx) + 6} ${H.top + 4} Z" fill="#e0524a" stroke="#8d1d1d" stroke-width="2.5"/>`;
    }
    const halo = legend && P.id !== 'queen' && P.id !== 'king' ? `<ellipse cx="100" cy="${H.top - 12}" rx="26" ry="7" fill="none" stroke="#ffd451" stroke-width="5"/>`
      : legend ? `<path d="M76 ${H.top - 2} L80 ${H.top - 20} L90 ${H.top - 8} L100 ${H.top - 26} L110 ${H.top - 8} L120 ${H.top - 20} L124 ${H.top - 2} Z" fill="#ffd451" stroke="#b88a12" stroke-width="3"/><circle cx="100" cy="${H.top - 14}" r="3.5" fill="#e0245e"/>` : '';
    // hands: shield left, weapon right
    let hands = '';
    if (has('shield2')) hands += shield('steel', C); else if (has('shield1')) hands += shield('wood', C);
    const wt = has('weapon3') ? (has('gems') ? 'diamond' : 'gold') : has('weapon2') ? 'steel' : has('weapon1') ? 'wood' : null;
    if (wt) hands = weapon(P.weapon, wt) + hands;
    // sparkles in front
    const fx = [];
    if (has('thunder')) fx.push(`<path d="M28 60 L40 60 L32 76 L44 76 L24 102 L30 82 L20 82 Z" fill="#ffe14d" stroke="#c99a00" stroke-width="2"/><path d="M168 150 L178 150 L172 164 L182 164 L164 186 L168 170 L160 170 Z" fill="#ffe14d" stroke="#c99a00" stroke-width="2"/>`);
    if (has('stars')) fx.push(`<g class="pb-orb">${[0, 120, 240].map(a => { const r = a * Math.PI / 180, x = 100 + 84 * Math.cos(r), y = 112 + 40 * Math.sin(r); return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" d="M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z" fill="#fff6b0" stroke="#e3b500" stroke-width="1.5"/>`; }).join('')}</g>`);
    if (mood === 'sleepy') fx.push(`<g class="pb-zzz" font-family="Archivo Black,Arial Black,sans-serif" font-weight="900" fill="#5b6b8a"><text x="140" y="${H.top + 4}" font-size="22">Z</text><text x="158" y="${H.top - 14}" font-size="16">z</text><text x="170" y="${H.top - 28}" font-size="12">z</text></g>`);
    if (mood === 'happy' && k >= 0) fx.push(`<g class="pb-spark" fill="#ffd451"><path d="M30 ${H.top + 10} l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z"/><path d="M168 ${H.top + 30} l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4z"/></g>`);

    const anim = opts.anim ? `<style>
      #${id} .pb-bob{animation:${id}b 2.6s ease-in-out infinite;transform-origin:100px 200px}
      #${id} .pb-eye{animation:${id}e 4.5s infinite;transform-box:fill-box;transform-origin:center}
      #${id} .pb-wing{animation:${id}w 1.6s ease-in-out infinite;transform-origin:100px 120px}
      #${id} .pb-orb{animation:${id}o 6s linear infinite;transform-origin:100px 112px}
      #${id} .pb-zzz{animation:${id}z 2.4s ease-in-out infinite}
      #${id} .pb-spark{animation:${id}s 1.4s ease-in-out infinite}
      @keyframes ${id}b{0%,100%{transform:translateY(0) scale(1,1)}50%{transform:translateY(${mythic ? -12 : -6}px) scale(1.02,.98)}}
      @keyframes ${id}e{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
      @keyframes ${id}w{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.86)}}
      @keyframes ${id}o{to{transform:rotate(360deg)}}
      @keyframes ${id}z{0%,100%{opacity:.35;transform:translateY(0)}50%{opacity:1;transform:translateY(-6px)}}
      @keyframes ${id}s{0%,100%{opacity:.3}50%{opacity:1}}
      @media (prefers-reduced-motion:reduce){#${id} *{animation:none!important}}</style>` : '';
    const aura = mythic
      ? `<radialGradient id="${id}a"><stop offset="0" stop-color="#fff6b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ff9ad5" stop-opacity=".55"/><stop offset=".75" stop-color="#7fd6ff" stop-opacity=".35"/><stop offset="1" stop-color="#7fd6ff" stop-opacity="0"/></radialGradient>`
      : `<radialGradient id="${id}a"><stop offset="0" stop-color="#fff2a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffd451" stop-opacity="0"/></radialGradient>`;
    const shadow = `<ellipse cx="100" cy="212" rx="${mythic ? 40 : 56}" ry="8" fill="#000" opacity="${mythic ? .12 : .18}"/>`;
    return `<svg id="${id}" viewBox="0 0 200 222" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${st.name}"${opts.size ? ` width="${opts.size}" height="${Math.round(opts.size * 1.11)}"` : ''}><defs>${aura}</defs>${anim}${shadow}` +
      `<g class="pb-bob"><g transform="translate(100 200) scale(${sc.toFixed(3)}) translate(-100 -200)">${back.join('')}${body}${front.join('')}${arms}${top}${helm}${face(H.fx, H.fy, mood)}${halo}${hands}${fx.join('')}</g></g></svg>`;
  }

  // mood from the last time the child trained: today happy, yesterday ok, 2+ days sleepy
  function mood(lastTrained) {
    if (!lastTrained) return 'sleepy';
    const d = (Date.now() - Date.parse(lastTrained)) / 864e5;
    return d < 1 ? 'happy' : d < 2 ? 'ok' : 'sleepy';
  }

  window.CCPet = { PIECES, SLOTS, COLORS, PER, MAX, level, toNext, stage, svg, mood, colorOf };
})();

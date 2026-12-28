/* Battle animations for every game (friendly or tournament), starring each player's own Chess Buddy (pet.js).
   CCBattle.intro(me, opp, myColor) -> before the game: both buddies walk onto a chessboard, swords clash, "VS".
   CCBattle.end(me, opp, result, why) -> after the game: the winner celebrates and the loser falls over with X-eyes;
   a draw ends with a handshake. me/opp are player objects with pet_char, pet_color, pet_equip, pet_lv, name.
   Tap anywhere to skip. */
(function () {
  const CSS = `
.btl{position:fixed;inset:0;z-index:200;display:grid;place-items:center;background:radial-gradient(120% 90% at 50% 30%,#1f6b45 0%,#0f3d27 55%,#071d13 100%);overflow:hidden;cursor:pointer;animation:btlIn .3s ease-out both;font-family:Archivo,Inter,system-ui,sans-serif}
.btl.out{animation:btlOut .45s ease-in forwards}
@keyframes btlIn{from{opacity:0}}@keyframes btlOut{to{opacity:0;transform:scale(1.04)}}
.btlBox{position:relative;width:min(760px,96vw);height:min(560px,92vh)}
.btlFloor{position:absolute;left:50%;bottom:6%;width:150%;height:46%;transform:translateX(-50%) perspective(520px) rotateX(58deg);transform-origin:50% 100%;border-radius:12px;
 background:conic-gradient(#e9dcc0 90deg,#9a6b3f 90deg 180deg,#e9dcc0 180deg 270deg,#9a6b3f 270deg) 0 0/12.5% 25%;box-shadow:0 0 0 10px #5a3a1d,0 30px 60px rgba(0,0,0,.5);opacity:.95}
.btlFloor::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0),rgba(7,29,19,.85));border-radius:12px}
.btlTitle{position:absolute;left:0;right:0;top:3%;text-align:center;color:#fff;font-weight:900;font-size:clamp(26px,5.4vw,46px);line-height:1.05;text-shadow:0 4px 18px rgba(0,0,0,.5);animation:btlPop .5s cubic-bezier(.3,1.6,.5,1) both}
.btlTitle small{display:block;margin-top:8px;font-size:clamp(14px,2.6vw,20px);font-weight:700;color:#ffd451;text-shadow:none}
@keyframes btlPop{from{opacity:0;transform:scale(.4)}}
.btlFig{position:absolute;bottom:14%;width:34%;max-width:250px}
.btlFig svg{width:100%;height:auto;display:block;overflow:visible}
.btlFig.L{left:6%}.btlFig.R{right:6%}
.btlFig.R .flip{transform:scaleX(-1)}
.btlFlag{height:.95em;width:auto;margin-left:6px;vertical-align:-1px;border-radius:2px;box-shadow:0 0 0 1px rgba(255,255,255,.7)}.btlTag{position:absolute;left:50%;bottom:-38px;transform:translateX(-50%);white-space:nowrap;background:#fff;color:#14211a;border-radius:999px;padding:5px 14px;font-weight:900;font-size:clamp(13px,2.4vw,17px);box-shadow:0 6px 16px rgba(0,0,0,.35)}
.btlTag i{font-style:normal;color:#8a5a00;margin-left:6px}
.btlTag.w{background:#fff}.btlTag.b{background:#14211a;color:#fff}.btlTag.b i{color:#ffd451}
/* intro */
.btl.intro .btlFig.L{animation:btlInL .8s cubic-bezier(.2,1.2,.4,1) .15s both}
.btl.intro .btlFig.R{animation:btlInR .8s cubic-bezier(.2,1.2,.4,1) .3s both}
@keyframes btlInL{from{transform:translateX(-140%)}}@keyframes btlInR{from{transform:translateX(140%)}}
.btl.intro .btlFig .bob{animation:btlHop .55s ease-in-out 1.1s 4 alternate}
@keyframes btlHop{to{transform:translateY(-14px)}}
.btlSw{position:absolute;left:50%;top:32%;width:24%;max-width:170px;transform:translateX(-50%)}
.btlSw svg{width:100%;height:auto;display:block;overflow:visible}
.btl.intro .btlSw .sL{animation:btlSwL .45s cubic-bezier(.4,1.6,.5,1) .95s both;transform-origin:50% 50%}
.btl.intro .btlSw .sR{animation:btlSwR .45s cubic-bezier(.4,1.6,.5,1) .95s both;transform-origin:50% 50%}
@keyframes btlSwL{from{transform:translate(-90px,-60px) rotate(-60deg);opacity:0}}@keyframes btlSwR{from{transform:translate(90px,-60px) rotate(60deg);opacity:0}}
.btlFlash{position:absolute;left:50%;top:44%;width:180px;height:180px;margin:-90px 0 0 -90px;border-radius:50%;background:radial-gradient(circle,#fff 0,#fff6b0 25%,rgba(255,212,81,0) 70%);opacity:0;animation:btlFlash .6s ease-out 1.35s both}
@keyframes btlFlash{0%{opacity:0;transform:scale(.2)}30%{opacity:1;transform:scale(1.2)}100%{opacity:0;transform:scale(1.8)}}
.btlVs{position:absolute;left:50%;top:56%;transform:translateX(-50%);font-weight:900;font-size:clamp(44px,9vw,78px);color:#ffd451;text-shadow:0 0 0 #000,4px 4px 0 #8a5a00,0 8px 24px rgba(0,0,0,.6);animation:btlVs .5s cubic-bezier(.3,1.8,.5,1) 1.45s both;letter-spacing:2px}
@keyframes btlVs{from{opacity:0;transform:translateX(-50%) scale(.2) rotate(-20deg)}}
.btl.intro .btlTitle{animation-delay:1.7s}
/* end */
.btl.end .btlFig.win .bob{animation:btlJump .5s ease-in-out .4s infinite alternate}
@keyframes btlJump{from{transform:translateY(0) scale(1)}to{transform:translateY(-34px) scale(1.04)}}
.btl.end .btlFig.lose .fall{transform-origin:50% 92%;animation:btlFall .9s cubic-bezier(.6,0,.4,1.4) .6s both}
.btl.end .btlFig.L.lose .fall{--d:-1}.btl.end .btlFig.R.lose .fall{--d:1}
@keyframes btlFall{0%{transform:rotate(0)}35%{transform:rotate(calc(var(--d) * -12deg))}100%{transform:translate(calc(var(--d) * -30%),-4%) rotate(calc(var(--d) * 80deg)) scale(.85)}}
.fall{position:relative}
.btlDizzy{position:absolute;left:50%;top:4%;width:60%;margin-left:-30%;height:30px;animation:btlSpin 1.2s linear 1.3s infinite;opacity:0;transform-origin:50% 50%}
.btl.end .lose .btlDizzy{animation:btlSpin 1.2s linear infinite,btlShow .3s 1.3s forwards}
.btlDizzy b{position:absolute;font-size:22px;line-height:1}
@keyframes btlSpin{to{transform:rotate(360deg)}}@keyframes btlShow{to{opacity:1}}
.btlTrophy{position:absolute;left:50%;top:-22%;transform:translateX(-50%);font-size:clamp(40px,8vw,64px);animation:btlPop .5s cubic-bezier(.3,1.8,.5,1) .5s both;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.btlConf{position:absolute;inset:0;pointer-events:none}
.btlConf i{position:absolute;top:-20px;width:10px;height:16px;border-radius:3px;animation:btlFallC 2.6s linear forwards}
@keyframes btlFallC{to{transform:translateY(110vh) rotate(720deg)}}
.btl.draw .btlFig.L{animation:btlMeetL 1s cubic-bezier(.3,1.2,.5,1) .3s both}
.btl.draw .btlFig.R{animation:btlMeetR 1s cubic-bezier(.3,1.2,.5,1) .3s both}
@keyframes btlMeetL{to{transform:translateX(34%)}}@keyframes btlMeetR{to{transform:translateX(-34%)}}
.btlShake{position:absolute;left:50%;top:46%;transform:translateX(-50%);font-size:clamp(54px,11vw,92px);animation:btlPop .5s cubic-bezier(.3,1.8,.5,1) 1.2s both,btlShk .35s ease-in-out 1.7s 4 alternate;filter:drop-shadow(0 6px 12px rgba(0,0,0,.4))}
@keyframes btlShk{to{transform:translateX(-50%) translateY(-10px) rotate(-6deg)}}
.btlHint{position:absolute;left:0;right:0;bottom:2%;text-align:center;color:#ffffffaa;font-size:13px;font-weight:700}
.btlBtn{position:absolute;left:50%;bottom:-2%;transform:translateX(-50%);border:0;border-radius:999px;background:#ffd451;color:#3b2a00;font:900 18px Archivo,Inter,sans-serif;padding:12px 28px;box-shadow:0 10px 24px rgba(0,0,0,.4);cursor:pointer;animation:btlPop .4s 2.2s both}
@media (prefers-reduced-motion:reduce){.btl *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
@media (max-width:520px){.btlFig{width:40%;bottom:24%}.btlBtn{bottom:4%}.btlFig.L{left:2%}.btlFig.R{right:2%}.btlSw{top:30%}}`;

  function css() { if (document.getElementById('btl-css')) return; const s = document.createElement('style'); s.id = 'btl-css'; s.textContent = CSS; document.head.appendChild(s); }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lvOf = p => p.pet_lv > 1 ? p.pet_lv : (p.points != null && window.CCPet ? CCPet.level(p.points) : (p.pet_lv || 1));
  function buddy(p, mood) {
    const eq = Object.assign({}, p.pet_equip || {}); delete eq.bg;
    return CCPet.svg({ char: p.pet_char || 'pawn', color: p.pet_color || 'green', equip: eq, mood, anim: true, bg: false });
  }
  const SWORDS = `<svg viewBox="0 0 200 200"><g class="sL"><g transform="rotate(-45 100 100)"><path d="M95 20 L100 8 L105 20 L105 128 L95 128 Z" fill="#e4ecf2" stroke="#7d8c99" stroke-width="3"/><path d="M100 14 L100 126" stroke="#fff" stroke-width="2" opacity=".7"/><rect x="76" y="126" width="48" height="10" rx="4" fill="#ffd451" stroke="#b88a12" stroke-width="3"/><rect x="95" y="136" width="10" height="34" rx="4" fill="#7a4f22"/><circle cx="100" cy="176" r="7" fill="#ffd451" stroke="#b88a12" stroke-width="3"/></g></g>` +
    `<g class="sR"><g transform="rotate(45 100 100)"><path d="M95 20 L100 8 L105 20 L105 128 L95 128 Z" fill="#e4ecf2" stroke="#7d8c99" stroke-width="3"/><path d="M100 14 L100 126" stroke="#fff" stroke-width="2" opacity=".7"/><rect x="76" y="126" width="48" height="10" rx="4" fill="#ffd451" stroke="#b88a12" stroke-width="3"/><rect x="95" y="136" width="10" height="34" rx="4" fill="#7a4f22"/><circle cx="100" cy="176" r="7" fill="#ffd451" stroke="#b88a12" stroke-width="3"/></g></g></svg>`;
  const tag = (p, col) => `<span class="btlTag ${col}">${col === 'w' ? '♔' : '♚'} ${esc(p.name)}${window.CCPet && CCPet.flagImg ? CCPet.flagImg(p.pet_flag, 'btlFlag') : ''}<i>Lv ${lvOf(p)}</i></span>`;
  const fig = (side, p, col, mood, cls, extra) => `<div class="btlFig ${side} ${cls || ''}"><div class="bob"><div class="fall"><div class="flip">${buddy(p, mood)}</div>${extra || ''}</div></div>${tag(p, col)}</div>`;

  function show(cls, inner, ms) {
    css();
    return new Promise(res => {
      const d = document.createElement('div'); d.className = 'btl ' + cls; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Game animation');
      d.innerHTML = `<div class="btlBox">${inner}</div><div class="btlHint">Tap to skip</div>`;
      let done = false; const close = () => { if (done) return; done = true; d.classList.add('out'); setTimeout(() => { d.remove(); res(); }, 450); };
      d.addEventListener('click', close); document.body.appendChild(d);
      if (ms) setTimeout(close, ms);
    });
  }
  function confetti() { return '<div class="btlConf">' + Array.from({ length: 60 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${['#ffd451', '#e0524a', '#3d7be0', '#2f9e63', '#e45ca8', '#8e5ad8'][i % 6]};animation-delay:${(.3 + Math.random() * .9).toFixed(2)}s;animation-duration:${(2 + Math.random() * 1.4).toFixed(2)}s"></i>`).join('') + '</div>'; }

  /** Before a game. myColor: 'w' or 'b'. */
  function intro(me, opp, myColor, opts = {}) {
    if (!window.CCPet) return Promise.resolve();
    const oc = myColor === 'w' ? 'b' : 'w';
    return show('intro', `<div class="btlFloor"></div>` + fig('L', me, myColor, 'happy') + fig('R', opp, oc, 'happy') +
      `<div class="btlSw">${SWORDS}</div><div class="btlFlash"></div><div class="btlVs">VS</div>` +
      `<div class="btlTitle">${opts.tournament ? '🏆 Tournament game!' : '⚔️ Let the battle begin!'}<small>${esc(me.name)} plays ${myColor === 'w' ? 'White' : 'Black'} · ${opts.minutes ? opts.minutes + ' min each' : 'Good luck!'}</small></div>`, 3600);
  }

  /** After a game. result: 'win' | 'loss' | 'draw' (for me). why: short reason. */
  function end(me, opp, myColor, result, why) {
    if (!window.CCPet) return Promise.resolve();
    const oc = myColor === 'w' ? 'b' : 'w';
    if (result === 'draw') {
      return show('end draw', `<div class="btlFloor"></div>` + fig('L', me, myColor, 'happy') + fig('R', opp, oc, 'happy') +
        `<div class="btlShake">🤝</div><div class="btlTitle">It's a draw!<small>${esc(why || 'Good game, well played!')}</small></div>` +
        `<button class="btlBtn" type="button">Continue</button>`, 6500);
    }
    const iWon = result === 'win';
    const dizzy = `<div class="btlDizzy"><b style="left:0;top:0">⭐</b><b style="right:0;top:0">💫</b><b style="left:42%;top:14px">⭐</b></div>`;
    const trophy = `<div class="btlTrophy">🏆</div>`;
    const L = fig('L', me, myColor, iWon ? 'happy' : 'ko', iWon ? 'win' : 'lose', iWon ? trophy : dizzy);
    const R = fig('R', opp, oc, iWon ? 'ko' : 'happy', iWon ? 'lose' : 'win', iWon ? dizzy : trophy);
    const title = iWon ? '🎉 You won!' : '💪 ' + esc(opp.name) + ' won this time';
    return show('end ' + (iWon ? 'won' : 'lost'), `<div class="btlFloor"></div>` + L + R + (iWon ? confetti() : '') +
      `<div class="btlTitle">${title}<small>${esc(why || '')}</small></div><button class="btlBtn" type="button">${iWon ? 'Yay! Continue' : 'Try again next time!'}</button>`, 6500);
  }

  window.CCBattle = { intro, end };
})();

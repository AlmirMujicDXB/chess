// Battle Arena sounds: a looping battle theme and effects, all made with Web Audio (no sound files).
(function () {
  let ctx = null, master = null, musicBus = null, sfxBus = null, timer = null, step = 0, next = 0, playing = false;
  let muted = false; try { muted = localStorage.getItem('cc_arena_mute') === '1'; } catch (e) {}
  const A = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    ctx = new C(); master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.16; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    return ctx;
  };
  const noiseBuf = () => { const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  let NB = null;
  function tone(f, t, dur, type, vol, bus, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, ftype, f0, f1, bus) {
    NB = NB || noiseBuf(); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = NB; f.type = ftype || 'bandpass'; f.frequency.setValueAtTime(f0 || 1000, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  // ---- battle theme: 140 bpm, A minor, Am F C G ----
  const BPM = 140, S16 = 60 / BPM / 4, ROOTS = [45, 41, 48, 43], LEAD = [69, 72, 76, 72, 74, 72, 69, 67, 65, 69, 72, 69, 67, 71, 74, 71];
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function schedule() {
    while (next < ctx.currentTime + 0.12) {
      const s = step % 64, bar = Math.floor(s / 16), b16 = s % 16, root = ROOTS[bar], t = next;
      if (b16 % 4 === 0) { tone(mf(root - 12) * 2, t, 0.18, 'sine', 0.9, musicBus, 40); }                       // kick
      if (b16 === 4 || b16 === 12) noise(t, 0.16, 0.6, 'highpass', 1800, 0, musicBus);                        // snare
      noise(t, 0.04, b16 % 2 ? 0.12 : 0.22, 'highpass', 7000, 0, musicBus);                                    // hats
      if (b16 % 2 === 0) tone(mf(root + (b16 % 8 === 6 ? 7 : 0)), t, S16 * 1.7, 'sawtooth', 0.32, musicBus);   // bass
      if (b16 % 2 === 0) { const n = LEAD[(bar * 4 + b16 / 2) % 16] + (bar === 3 && b16 > 8 ? 2 : 0); tone(mf(n), t, S16 * 1.6, 'square', 0.18, musicBus); }
      if (b16 === 0) [0, 3, 7].forEach(k => tone(mf(root + 24 + k), t, S16 * 14, 'triangle', 0.05, musicBus)); // pad
      next += S16; step++;
    }
  }
  const SND = {
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('cc_arena_mute', muted ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.05); return muted; },
    music(on) {
      if (!A()) return;
      if (on && !playing) { playing = true; step = 0; next = ctx.currentTime + 0.05; musicBus.gain.setTargetAtTime(0.16, ctx.currentTime, 0.1); timer = setInterval(schedule, 40); }
      if (!on && playing) { playing = false; clearInterval(timer); musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); setTimeout(() => { if (!playing && musicBus) musicBus.gain.value = 0.16; }, 900); }
    },
    dice() { if (!A()) return; const t = ctx.currentTime; for (let i = 0; i < 9; i++) noise(t + i * 0.095 + Math.random() * 0.03, 0.05, 0.5, 'bandpass', 2500 + Math.random() * 1500); },
    land() { if (!A()) return; const t = ctx.currentTime; noise(t, 0.08, 0.7, 'lowpass', 900); tone(160, t, 0.12, 'sine', 0.5, sfxBus, 90); },
    whoosh() { if (!A()) return; noise(ctx.currentTime, 0.32, 0.6, 'bandpass', 400, 3500); },
    slash() { if (!A()) return; const t = ctx.currentTime; noise(t, 0.22, 0.8, 'highpass', 3000, 9000); tone(1400, t, 0.18, 'sawtooth', 0.12, sfxBus, 500); },
    hit(big) { if (!A()) return; const t = ctx.currentTime; tone(big ? 120 : 160, t, big ? 0.5 : 0.3, 'sine', 1, sfxBus, 40); noise(t, big ? 0.45 : 0.25, big ? 1 : 0.7, 'lowpass', 1200, 150);
      if (big) { tone(90, t + 0.05, 0.4, 'square', 0.25, sfxBus, 45); } },
    block() { if (!A()) return; const t = ctx.currentTime; [1, 2.76, 5.4].forEach((m, i) => tone(620 * m, t, 0.5 - i * 0.12, 'sine', 0.35 / (i + 1))); noise(t, 0.06, 0.5, 'highpass', 4000); },
    win() { if (!A()) return; const t = ctx.currentTime; [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36], [79, 0.6], [84, 0.72]].forEach(([n, s]) => { tone(mf(n), t + s, s > 0.5 ? 0.6 : 0.16, 'square', 0.3); tone(mf(n - 12), t + s, s > 0.5 ? 0.6 : 0.16, 'triangle', 0.3); }); noise(t + 0.72, 0.6, 0.3, 'highpass', 6000); },
    lose() { if (!A()) return; const t = ctx.currentTime; [[67, 0, 64], [66, 0.35, 63], [65, 0.7, 62], [64, 1.05, 52]].forEach(([n, s, to]) => tone(mf(n), t + s, s > 1 ? 0.9 : 0.32, 'sawtooth', 0.22, sfxBus, mf(to))); },
    invite() { if (!A()) return; const t = ctx.currentTime; tone(880, t, 0.2, 'triangle', 0.3); tone(1320, t + 0.16, 0.3, 'triangle', 0.3); }
  };
  window.CCArenaSound = SND;
})();

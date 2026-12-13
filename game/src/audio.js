'use strict';
/* Glassreed Ledger — all sound synthesised with WebAudio.
   No samples, no network: oscillators, filtered noise, envelopes. */
const Snd = (() => {
  let ctx = null, master = null, muted = false, reelTimer = 0;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch (e) { return false; }
    return true;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, q, delay) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.value = freq || 800; f.Q.value = q || 0.8;
    const g = ctx.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    castWhoosh() { noise(0.45, 0.16, 1400, 2.2); tone(320, 0.4, 'sine', 0.05, 90); },
    splash(big) { noise(big ? 0.5 : 0.3, big ? 0.4 : 0.22, 620, 0.6);
                   tone(210, 0.25, 'sine', 0.12, 70); },
    plip() { tone(880, 0.12, 'sine', 0.16, 440); },
    bite() { tone(1180, 0.14, 'triangle', 0.22, 1560); tone(1560, 0.2, 'triangle', 0.18, 1180, 0.1); },
    hook() { noise(0.18, 0.3, 900, 1); tone(520, 0.2, 'triangle', 0.2, 780); },
    reelTick() { const n = performance.now(); if (n - reelTimer < 90) return;
                 reelTimer = n; noise(0.04, 0.1, 2600, 3); },
    surge() { tone(140, 0.5, 'sawtooth', 0.1, 90); noise(0.5, 0.2, 420, 0.7); },
    snap() { noise(0.12, 0.45, 3200, 2); tone(900, 0.35, 'sine', 0.14, 160, 0.03); },
    catchChime(rar) {
      const base = { common:523, uncommon:587, rare:659, epic:784, legendary:880 }[rar] || 523;
      [1, 1.25, 1.5, 2].forEach((m, i) => tone(base * m, 0.5, 'triangle', 0.18, null, i * 0.11));
      if (rar === 'legendary' || rar === 'epic')
        [2.5, 3].forEach((m, i) => tone(base * m, 0.7, 'sine', 0.14, null, 0.45 + i * 0.14));
    },
    coin() { tone(1320, 0.12, 'square', 0.07); tone(1760, 0.28, 'square', 0.07, null, 0.08); },
    buy() { tone(660, 0.15, 'triangle', 0.16); tone(990, 0.3, 'triangle', 0.16, null, 0.1); },
    quest() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, null, i * 0.12)); },
    ui() { tone(740, 0.07, 'sine', 0.08); },
    ambientBird() { const f = 2200 + Math.random() * 900;
      tone(f, 0.16, 'sine', 0.035, f * 1.3); tone(f * 1.15, 0.14, 'sine', 0.03, f * 0.9, 0.2); },
  };
})();

/* Weather ambience: looped filtered noise, gain follows the weather.
   Rain hisses high, wind breathes low, clear/fog stay near-silent. */
const Ambient = (() => {
  let ctx = null, gain = null, filter = null, current = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { /* pinkish noise */
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        d[i] = last * 3.2;
      }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 500;
      gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start();
    } catch (e) { return false; }
    return true;
  }
  return {
    setWeather(id) {
      if (id === current || Snd.muted) { current = id; return; }
      current = id;
      if (!ensure()) return;
      const t = ctx.currentTime;
      const target = { rain: 0.14, wind: 0.1, fog: 0.025, clear: 0.012 }[id] || 0.01;
      const freq = { rain: 2600, wind: 420, fog: 300, clear: 500 }[id] || 500;
      gain.gain.cancelScheduledValues(t);
      gain.gain.linearRampToValueAtTime(target, t + 1.6);
      filter.frequency.linearRampToValueAtTime(freq, t + 1.6);
    },
  };
})();

/* Habira Rush – tiny procedural sound effects (WebAudio, no audio files). */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master = null, muted = false, lastHit = 0;

  function ensure() {
    if (!AC) return false;
    if (!ac) { ac = new AC(); master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
    if (muted || !ensure()) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol = 0.2, freq = 1000, q = 1) {
    if (muted || !ensure()) return;
    const t = ac.currentTime, len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    src.connect(f).connect(g).connect(master); src.start(t);
  }

  window.SFX = {
    unlock: ensure,
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    stretch() { tone(180, 0.12, 'triangle', 0.05, 80); },
    launch() { noise(0.3, 0.35, 900, 0.7); tone(260, 0.2, 'triangle', 0.12, 420); },
    hit(v) { const n = performance.now(); if (n - lastHit < 60) return; lastHit = n; noise(0.09, 0.08 + 0.25 * v, 300, 0.8); },
    break(mat) {
      if (mat === 'glass') { noise(0.35, 0.3, 4200, 2); tone(2400, 0.12, 'square', 0.04, -800); }
      else if (mat === 'steel') { tone(170, 0.4, 'square', 0.1, -60); noise(0.2, 0.2, 1800, 3); }
      else { noise(0.25, 0.35, 700, 1); tone(120, 0.15, 'triangle', 0.15, -40); }
    },
    blast() { noise(0.6, 0.55, 220, 0.6); noise(0.35, 0.3, 2400, 1); tone(90, 0.5, 'sine', 0.35, -50); },
    pop() { tone(380, 0.2, 'sine', 0.25, 700); noise(0.12, 0.15, 2500, 1); },
    ability() { tone(500, 0.22, 'sawtooth', 0.1, 900); },
    inflate() { noise(0.4, 0.3, 500, 0.5); tone(120, 0.4, 'sine', 0.2, 200); },
    star(i) { tone(660 + i * 220, 0.25, 'triangle', 0.18, 0, 0); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.18, 0, i * 0.13)); },
    lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'sine', 0.18, -20, i * 0.18)); },
    click() { tone(900, 0.05, 'square', 0.05); }
  };
})();

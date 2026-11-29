/* Habira Rush – procedural sound effects + original background music (WebAudio, no audio files). */
(function () {
  'use strict';
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  let muted = false, musicWanted = true, lastHit = 0, lastTick = 0;

  function ensure() {
    if (!AC) return false;
    if (!ac) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
      sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return true;
  }

  /* ---------------- generic voices ---------------- */
  function voice(t, freq, dur, type, vol, dest, opt = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opt.slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + opt.slide), t + dur);
    if (opt.detune) o.detune.value = opt.detune;
    const att = opt.attack || 0.005;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opt.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); node = f; }
    node.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.03);
  }
  function noiseHit(t, dur, vol, type, freq, q, dest) {
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  /* ---------------- sound effects ---------------- */
  function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
    if (muted || !ensure()) return;
    voice(ac.currentTime + delay, freq, dur, type, vol, sfxBus, { slide });
  }
  function noise(dur, vol = 0.2, freq = 1000, q = 1) {
    if (muted || !ensure()) return;
    noiseHit(ac.currentTime, dur, vol, 'bandpass', freq, q, sfxBus);
  }

  /* ---------------- original background music ----------------
   * "Gilgaley HaBira" loop: 124 BPM, 8 bars, C - Am - F - G, major-pentatonic melody.
   * Composed for this game; generated live, so there are no audio files and no licences to worry about.
   */
  const BPM = 124, STEP = 60 / BPM / 4;                  // 16th-note step
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]; // C, Am, F, G
  const _ = 0;
  const MELODY = [ // 8 bars x 16 steps (MIDI note numbers, 0 = rest)
    [76, _, 79, _, 81, _, 79, 76, _, 74, _, 76, _, _, 72, _],
    [69, _, 72, _, 76, _, 74, 72, _, 69, _, 72, _, _, _, _],
    [72, _, 74, _, 77, _, 76, 74, _, 72, _, 74, _, 77, _, _],
    [79, _, _, 76, _, 74, _, 71, 74, _, _, _, 79, _, 81, _],
    [84, _, 81, _, 79, _, 76, _, 79, 81, 79, 76, 74, _, 76, _],
    [81, _, 79, _, 76, _, 72, _, 74, 76, 74, 72, 69, _, _, _],
    [77, _, 81, _, 84, _, 81, 77, _, 76, _, 74, 72, _, 74, _],
    [79, _, 79, _, 81, _, 83, _, 84, _, _, _, _, _, _, _]
  ];
  const BASS_STEPS = { 0: 0, 3: 12, 6: 0, 8: 0, 10: 7, 11: 12, 14: 7 }; // step -> interval above root
  let musicTimer = null, nextTime = 0, step = 0;

  function playStep(i, t) {
    const bar = Math.floor(i / 16) % 8, s = i % 16, chord = CHORDS[bar % 4], root = chord[0] - 12;
    // drums
    if (s === 0 || s === 8 || (s === 11 && bar % 2 === 1)) voice(t, 150, 0.16, 'sine', 0.55, musicBus, { slide: -105 });       // kick
    if (s === 4 || s === 12) { noiseHit(t, 0.13, 0.22, 'bandpass', 1900, 0.8, musicBus); voice(t, 210, 0.08, 'triangle', 0.12, musicBus); } // snare
    if (s % 2 === 0) noiseHit(t, s % 4 === 2 ? 0.05 : 0.03, s % 4 === 2 ? 0.07 : 0.04, 'highpass', 7500, 0.7, musicBus); // hats
    // bass
    if (BASS_STEPS[s] !== undefined) voice(t, mtof(root + BASS_STEPS[s]), STEP * 1.6, 'triangle', 0.28, musicBus, { lp: 900 });
    // off-beat chord stabs (bouncy "bike bell" feel)
    if (s === 2 || s === 6 || s === 10 || s === 14) chord.forEach((n, k) => voice(t, mtof(n + 12), STEP * 1.2, 'square', 0.035, musicBus, { lp: 2200, detune: k * 4 }));
    // melody
    const m = MELODY[bar][s];
    if (m) {
      const len = (MELODY[bar][s + 1] === 0 ? 2 : 1) * STEP * 0.95;
      voice(t, mtof(m), len, 'square', 0.07, musicBus, { lp: 3200 });
      voice(t, mtof(m) * 2, len * 0.6, 'triangle', 0.025, musicBus); // sparkle octave
    }
    // little bell flourish at the end of the loop
    if (bar === 7 && s === 12) [84, 88, 91].forEach((n, k) => voice(t + k * STEP * 0.5, mtof(n), 0.35, 'sine', 0.06, musicBus));
  }

  function schedule() {
    if (!ac) return;
    while (nextTime < ac.currentTime + 0.15) { playStep(step, nextTime); nextTime += STEP; step = (step + 1) % 128; }
  }
  function startMusic() {
    if (!musicWanted || muted || musicTimer || !ensure()) return;
    nextTime = ac.currentTime + 0.08; step = 0;
    musicBus.gain.cancelScheduledValues(ac.currentTime);
    musicBus.gain.setValueAtTime(0.0001, ac.currentTime); musicBus.gain.exponentialRampToValueAtTime(0.32, ac.currentTime + 1.2);
    musicTimer = setInterval(schedule, 25); schedule();
  }
  function stopMusic() {
    if (!musicTimer) return;
    clearInterval(musicTimer); musicTimer = null;
    if (ac) { musicBus.gain.cancelScheduledValues(ac.currentTime); musicBus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.1); }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopMusic(); else if (ac) startMusic();
  });

  window.SFX = {
    unlock() { const ok = ensure(); if (ok) startMusic(); return ok; },
    setMuted(m) {
      muted = m;
      if (ac) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.05);
      if (m) stopMusic(); else startMusic();
    },
    isMuted() { return muted; },
    setMusic(on) { musicWanted = on; if (on) startMusic(); else stopMusic(); },
    isMusicOn() { return musicWanted; },
    duck(on) { if (ac && musicTimer) musicBus.gain.setTargetAtTime(on ? 0.12 : 0.32, ac.currentTime, 0.2); },
    stretch() { tone(180, 0.12, 'triangle', 0.05, 80); },
    // ratchet click of the chain while pulling
    tick() { const n = performance.now(); if (n - lastTick < 45) return; lastTick = n; if (muted || !ensure()) return; noiseHit(ac.currentTime, 0.025, 0.18, 'highpass', 3500, 2, sfxBus); voice(ac.currentTime, 1400, 0.02, 'square', 0.03, sfxBus); },
    launch() { noise(0.3, 0.35, 900, 0.7); tone(260, 0.2, 'triangle', 0.12, 420); for (let k = 0; k < 4; k++) setTimeout(() => this.tick(), k * 50); },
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

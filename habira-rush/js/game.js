/* Habira Rush – game loop, input, rules, screens and promotions. */
(function () {
  'use strict';
  const { Engine, Bodies, Body, Composite, Events, Sleeping } = Matter;
  const CFG = window.HABIRA_CONFIG, B = CFG.brand;
  const HW = window.HabiraWorld, R = window.Render, SFX = window.SFX;
  const { W, H, G, MATERIALS, WHEELS, WHEEL_BONUS, LEVELS, ANCHOR, MAX_PULL, POWER } = HW;

  const GRAV_STEP = 0.001 * (1000 / 60) * (1000 / 60);
  const STORE_KEY = 'habiraRush.v1';

  const $ = id => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  let dpr = 1, scale = 1, offX = 0, offY = 0, cw = 0, ch = 0;

  const S = {
    screen: 'title', level: 0, engine: null, gremlins: [], bodies: [], queue: [], current: null,
    phase: 'aim', drag: null, flying: [], abilityUsed: false, score: 0, time: 0, clock: 0,
    particles: [], popups: [], ending: null, paused: false, extraUsed: false, promoIdx: 0, aimWobble: 0,
    progress: load()
  };

  /* ---------------- persistence & analytics ---------------- */
  function load() {
    try { const p = JSON.parse(localStorage.getItem(STORE_KEY)); if (p && Array.isArray(p.stars)) return p; } catch (e) { }
    return { stars: LEVELS.map(() => 0), best: LEVELS.map(() => 0), muted: false, music: true };
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S.progress)); } catch (e) { } }
  function track(name, data = {}) {
    try { if (window.dataLayer) window.dataLayer.push(Object.assign({ event: 'habira_' + name }, data)); } catch (e) { }
    try { CFG.onEvent && CFG.onEvent(name, data); } catch (e) { }
  }
  const totalStars = () => S.progress.stars.reduce((a, b) => a + b, 0);

  /* ---------------- layout ---------------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth; ch = window.innerHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    scale = Math.min(cw / W, ch / H);
    offX = (cw - W * scale) / 2;
    offY = ch - H * scale; // world sits on the bottom, sky extends upward
    $('rotate-hint').classList.toggle('hidden', !(ch > cw * 1.1));
  }
  window.addEventListener('resize', resize);
  const toWorld = (sx, sy) => ({ x: (sx - offX) / scale, y: (sy - offY) / scale });
  const view = () => ({ left: -offX / scale - 10, right: (cw - offX) / scale + 10, top: -offY / scale, bottom: (ch - offY) / scale + 10 });

  /* ---------------- screens ---------------- */
  const screens = ['title', 'levels', 'result', 'promo', 'pause', 'reward'];
  function show(name) {
    screens.forEach(s => $('screen-' + s).classList.toggle('hidden', s !== name));
    SFX.duck(name === 'promo' || name === 'reward');
    $('hud').classList.toggle('hidden', !(name === 'play' || name === 'pause'));
    S.screen = name;
  }

  function ctaHref(cta) {
    if (cta.type === 'call') return 'tel:' + B.phone;
    if (cta.type === 'site') return B.website;
    if (cta.type === 'waze') return B.waze;
    return cta.url || B.website;
  }
  function promoHTML(p, big) {
    const href = ctaHref(p.cta), ext = p.cta.type === 'call' ? '' : ' target="_blank" rel="noopener"';
    return `<div class="picon">${R.icons[p.icon] || R.icons.bike}</div>
      <div class="ptxt"><b>${p.title}</b><span>${p.text}</span><span class="pbrand">${B.name} · ${B.address} · ${B.phoneDisplay}</span></div>
      <a class="btn primary pcta" href="${href}"${ext} data-promo="${p.title}">${p.cta.label}</a>`;
  }
  function nextPromo() { const p = CFG.promos[S.promoIdx % CFG.promos.length]; S.promoIdx++; return p; }
  function fillPromo(el, big) {
    const p = nextPromo(); el.innerHTML = promoHTML(p, big);
    track('promo_impression', { promo: p.title, where: el.id });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-promo]');
    if (a) track('promo_click', { promo: a.dataset.promo });
  });

  function brandMark(el) {
    if (B.logoUrl) { el.classList.add('has-logo'); el.innerHTML = `<img src="${B.logoUrl}" alt="${B.name}">`; }
    else el.innerHTML = `${R.icons.bikeMark}<span>${B.name}</span>`;
  }

  function buildTitle() {
    brandMark($('brand-mark')); brandMark($('brand-mark-2'));
    $('link-site').href = B.website; $('link-call').href = 'tel:' + B.phone; $('link-waze').href = B.waze;
    const heroes = $('heroes'); heroes.innerHTML = '';
    Object.keys(WHEELS).forEach(k => {
      const d = document.createElement('div'); d.className = 'hero';
      const c = document.createElement('canvas'); c.width = 112; c.height = 112;
      const cx = c.getContext('2d'); R.drawWheel(cx, k, 56, 56, 48, 0.3);
      d.appendChild(c); d.insertAdjacentHTML('beforeend', `<b>${WHEELS[k].name}</b>${WHEELS[k].desc}`);
      heroes.appendChild(d);
    });
    const g = document.createElement('div'); g.className = 'hero';
    const c = document.createElement('canvas'); c.width = 112; c.height = 112;
    R.drawGremlin(c.getContext('2d'), { id: 3, angle: 0, position: { x: 56, y: 62 }, hb: { r: 34, hp: 1, maxHp: 1, blink: 1 } }, { x: 0, y: 62 }, 0);
    g.appendChild(c); g.insertAdjacentHTML('beforeend', '<b>החלודונים</b>מקלקלים אופניים – עצרו אותם!');
    heroes.appendChild(g);
  }

  function buildLevels() {
    const grid = $('level-grid'); grid.innerHTML = '';
    LEVELS.forEach((L, i) => {
      const unlocked = i === 0 || S.progress.stars[i - 1] > 0;
      const st = S.progress.stars[i];
      const b = document.createElement('button');
      b.className = 'level-btn' + (unlocked ? '' : ' locked');
      b.innerHTML = `${unlocked ? i + 1 : '🔒'}<small>${L.name}</small><div class="lstars">${[1, 2, 3].map(n => `<span class="${n <= st ? '' : 'off'}">★</span>`).join('')}</div>`;
      if (unlocked) b.onclick = () => { SFX.click(); startLevel(i); };
      grid.appendChild(b);
    });
    const ts = totalStars(), need = CFG.reward.starsRequired;
    $('star-total').textContent = ts >= need ? `★ ${ts}/${LEVELS.length * 3} – ההטבה שלכם נפתחה!` : `★ ${ts}/${LEVELS.length * 3} · אספו ${need} כוכבים לקבלת הטבה מ${B.name}`;
    $('btn-open-reward').classList.toggle('hidden', ts < need);
    const strip = $('promo-strip'); strip.className = 'promo-card'; fillPromo(strip);
  }

  function showReward() {
    $('reward-title').textContent = CFG.reward.title;
    $('reward-text').textContent = CFG.reward.text;
    $('reward-code').textContent = CFG.reward.code;
    $('reward-terms').textContent = CFG.reward.terms;
    $('reward-address').textContent = `${B.name} · ${B.address} · ${B.phoneDisplay}`;
    $('reward-call').href = 'tel:' + B.phone; $('reward-waze').href = B.waze;
    show('reward'); track('reward_view', { stars: totalStars() });
  }

  /* ---------------- level lifecycle ---------------- */
  function startLevel(i) {
    const L = LEVELS[i];
    S.level = i;
    S.engine = Engine.create({ enableSleeping: true });
    S.engine.positionIterations = 10; S.engine.velocityIterations = 8;
    const built = HW.buildLevel(Matter, L);
    Composite.add(S.engine.world, built.all);
    S.bodies = built.all; S.gremlins = built.gremlins.slice();
    S.queue = L.wheels.slice(); S.current = null; S.flying = [];
    S.score = 0; S.time = 0; S.particles = []; S.popups = []; S.ending = null; S.paused = false; S.extraUsed = false;
    S.abilityUsed = false; S.shake = 0;
    rules = window.HabiraRules.createRules(Matter, S, FX);
    Events.on(S.engine, 'collisionStart', rules.onCollision);
    loadNext();
    $('hud-level').textContent = `שלב ${i + 1} · ${L.name}`;
    updateScore();
    show('play');
    tip(L.tip, 4200);
    track('level_start', { level: i + 1 });
  }

  function loadNext() {
    S.flying = []; S.abilityUsed = false;
    if (S.queue.length) { S.current = S.queue.shift(); S.phase = 'aim'; S.aimWobble = 0; }
    else { S.current = null; S.phase = 'out'; S.outTime = 0; }
  }

  let tipTimer = null;
  function tip(text, ms = 2500) {
    const el = $('hud-tip'); if (!text) return;
    el.textContent = text; el.classList.add('show');
    clearTimeout(tipTimer); tipTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  function updateScore() { $('hud-score').textContent = S.score.toLocaleString('en-US'); }
  function addScore(n, x, y, color, big) { // used for the spare-wheel bonus
    if (n <= 0) return; S.score += n; updateScore();
    if (x !== undefined) S.popups.push({ text: n.toLocaleString('en-US'), x, y, life: 1.2, color, big });
  }

  /* ---------------- physics rules (shared with the level solver: js/rules.js) ---------------- */
  let rules = null;
  const MAT_COLORS = { wood: ['#c98d4b', '#7a4f24'], glass: ['#e6f7fb', '#8fd0e2'], steel: ['#9aa3ab', '#5b636b'], co2: ['#e85a5a', '#c0c6cc', '#fff'] };
  const FX = {
    score(n, x, y, kind) {
      updateScore();
      if (x === undefined) return;
      const color = kind === 'gremlin' || kind === 'boss' ? '#e03939' : '#2b5672';
      S.popups.push({ text: n.toLocaleString('en-US'), x, y, life: 1.2, color, big: kind === 'boss' });
    },
    hit(v) { SFX.hit(v); },
    destroyed(body) {
      const h = body.hb, { x, y } = body.position;
      if (h.kind === 'gremlin') {
        burst(x, y, ['#d27a3f', '#9b4a1f', '#5e2c10', '#c0c6cc'], 18, 'chunk');
        S.particles.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: h.r * 2.5, color: '#fff', shape: 'ring', rot: 0 });
        SFX.pop();
      } else if (h.kind === 'block') {
        burst(x, y, MAT_COLORS[h.mat] || ['#999'], 12, h.mat === 'glass' ? 'shard' : 'chunk');
        if (h.mat !== 'co2') SFX.break(h.mat);
      }
    },
    explode(x, y, r) {
      burst(x, y, ['#fff', '#ffd27a', '#e85a5a', '#c0c6cc'], 26, 'chunk');
      S.particles.push({ x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: r, color: '#ffffff', shape: 'ring', rot: 0 });
      S.particles.push({ x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: r * 0.7, color: '#ffd27a', shape: 'ring', rot: 0 });
      S.shake = 0.35;
      SFX.blast();
    },
    ability(type, b) {
      SFX.ability();
      const { x, y } = b.position;
      if (type === 'turbo') burst(x, y, ['#f2b705', '#fff3b0'], 14, 'shard');
      else if (type === 'triple') burst(x, y, ['#e03939', '#fff'], 10, 'shard');
      else if (type === 'pump') { SFX.inflate(); S.particles.push({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 140, color: '#7cbac2', shape: 'ring', rot: 0 }); }
    }
  };
  
  function burst(x, y, colors, n, shape) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 6;
      S.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, life: 0.8 + Math.random() * 0.6, max: 1.4,
        size: 4 + Math.random() * 7, color: colors[i % colors.length], shape, rot: Math.random() * 6, vr: (Math.random() - .5) * .4 });
    }
  }

  /* ---------------- launching & abilities ---------------- */
  function launch(pos) {
    if (!rules.launch(S.current, pos)) { S.phase = 'aim'; return; } // too weak – treat as cancel
    S.phase = 'flying'; S.flyTime = 0; S.slowTime = 0;
    SFX.launch();
    if (S.current !== 'classic') tip('הקישו על המסך באוויר להפעלת הכוח!', 1800);
    track('launch', { level: S.level + 1, wheel: S.current });
  }

  function ability() {
    if (S.phase !== 'flying') return;
    rules.ability();
  }

  function trajectory(pos) {
    let x = pos.x, y = pos.y, vx = (ANCHOR.x - pos.x) * POWER, vy = (ANCHOR.y - pos.y) * POWER;
    const dots = [];
    for (let i = 1; i <= 66; i++) { vy += GRAV_STEP; x += vx; y += vy; if (i % 3 === 0) dots.push({ x, y }); if (y > G) break; }
    return dots;
  }

  /* ---------------- input ---------------- */
  let pointerId = null;
  canvas.addEventListener('pointerdown', e => {
    SFX.unlock();
    if (S.screen !== 'play' || S.paused) return;
    const p = toWorld(e.clientX, e.clientY);
    if (S.phase === 'aim' && Math.hypot(p.x - ANCHOR.x, p.y - ANCHOR.y) < 150) {
      pointerId = e.pointerId; canvas.setPointerCapture(e.pointerId);
      S.phase = 'drag'; S.drag = clampPull(p); SFX.stretch();
    } else if (S.phase === 'flying') ability();
  });
  canvas.addEventListener('pointermove', e => {
    if (S.phase !== 'drag' || e.pointerId !== pointerId) return;
    const prev = S.drag;
    S.drag = clampPull(toWorld(e.clientX, e.clientY));
    // chain ratchet click every ~12px of pull change
    const d0 = Math.hypot(prev.x - ANCHOR.x, prev.y - ANCHOR.y), d1 = Math.hypot(S.drag.x - ANCHOR.x, S.drag.y - ANCHOR.y);
    if (Math.floor(d0 / 12) !== Math.floor(d1 / 12)) SFX.tick();
  });
  const release = e => {
    if (S.phase !== 'drag' || e.pointerId !== pointerId) return;
    pointerId = null; launch(S.drag); S.drag = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', e => { if (S.phase === 'drag') { S.phase = 'aim'; S.drag = null; } });

  function clampPull(p) {
    let dx = p.x - ANCHOR.x, dy = p.y - ANCHOR.y; const d = Math.hypot(dx, dy);
    if (d > MAX_PULL) { dx = dx / d * MAX_PULL; dy = dy / d * MAX_PULL; }
    // keep the wheel above the road
    const y = Math.min(ANCHOR.y + dy, G - 24);
    return { x: ANCHOR.x + dx, y };
  }

  /* ---------------- simulation step ---------------- */
  function step() {
    const dt = 1 / 60;
    Engine.update(S.engine, 1000 / 120); Engine.update(S.engine, 1000 / 120);
    S.time += dt;

    rules.cleanupOutOfBounds();
    if (S.shake > 0) S.shake -= dt;

    // particles & popups
    S.particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.life -= dt; p.rot += p.vr || 0; });
    S.particles = S.particles.filter(p => p.life > 0);
    S.popups.forEach(p => { p.y -= 0.8; p.life -= dt; });
    S.popups = S.popups.filter(p => p.life > 0);

    // turn flow
    if (S.phase === 'flying') {
      S.flyTime += dt;
      S.slowTime = rules.flyingSlow() ? S.slowTime + dt : 0;
      if (!rules.flyingActive().length || S.slowTime > 0.7 || S.flyTime > 9) { S.phase = 'settle'; S.settleTime = 0; }
    } else if (S.phase === 'settle') {
      S.settleTime += dt;
      if (rules.worldQuiet() || S.settleTime > 2.5) {
        rules.removeFlying(b => burst(b.position.x, b.position.y, ['#ddd', '#fff'], 8, 'chunk'));
        if (!S.ending) loadNext();
      }
    } else if (S.phase === 'out') {
      S.outTime += dt;
      if (!S.ending && S.gremlins.length && (rules.worldQuiet() || S.outTime > 3)) { S.ending = { win: false, t: 0 }; }
    }

    if (!S.ending && S.gremlins.length === 0 && S.time > 1.3) S.ending = { win: true, t: 0, bonusGiven: false };
    if (S.ending) {
      S.ending.t += dt;
      if (S.ending.win && !S.ending.bonusGiven && S.ending.t > 1.0) {
        S.ending.bonusGiven = true;
        const spare = S.queue.slice(); if (S.phase === 'aim' || S.phase === 'drag') spare.unshift(S.current);
        spare.forEach((w, i) => setTimeout(() => { addScore(WHEEL_BONUS, 180 - i * 46, G - 70, '#f2b705', true); SFX.star(0); }, i * 350));
        S.ending.bonusWait = 1.2 + spare.length * 0.35;
        S.queue = []; S.current = null; S.phase = 'done';
      }
      if (S.ending.win && S.ending.bonusGiven && S.ending.t > 1.0 + S.ending.bonusWait) { finish(true); return; }
      if (!S.ending.win && S.ending.t > 1.2) { finish(false); return; }
    }
  }

  function finish(win) {
    if (S.screen !== 'play') return;
    const L = LEVELS[S.level], i = S.level;
    S.ending = null; S.phase = 'done';
    let stars = 0;
    if (win) { stars = S.score >= L.stars[2] ? 3 : S.score >= L.stars[1] ? 2 : 1; }
    if (win) {
      const prevTotal = totalStars();
      S.progress.stars[i] = Math.max(S.progress.stars[i], stars);
      S.progress.best[i] = Math.max(S.progress.best[i], S.score);
      save();
      S.justUnlockedReward = prevTotal < CFG.reward.starsRequired && totalStars() >= CFG.reward.starsRequired;
    }
    $('result-title').textContent = win ? (stars === 3 ? 'מושלם! תיקון מקצועי!' : 'כל הכבוד! השלב נוקה!') : 'אוי, החלודה ניצחה הפעם...';
    $('result-stars').innerHTML = [1, 2, 3].map(n => `<span class="${n <= stars ? '' : 'off'}">★</span>`).join('');
    $('result-score').textContent = `ניקוד: ${S.score.toLocaleString('en-US')}` + (win && S.score >= S.progress.best[i] ? ' · שיא!' : '');
    fillPromo($('result-promo'));
    $('btn-result-next').classList.toggle('hidden', !win);
    if (win && i === LEVELS.length - 1) $('btn-result-next').textContent = 'סיום';
    else $('btn-result-next').textContent = 'לשלב הבא';
    $('btn-result-extra').classList.toggle('hidden', win || S.extraUsed);
    show('result');
    if (win) { SFX.win(); for (let s = 0; s < stars; s++) setTimeout(() => SFX.star(s), 300 + s * 250); } else SFX.lose();
    track(win ? 'level_complete' : 'level_fail', { level: i + 1, score: S.score, stars });
  }

  /* ---------------- rendering ---------------- */
  function render(now) {
    const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R.drawSky(ctx, cw, ch);
    const sh = S.shake > 0 ? S.shake * 22 : 0, sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (offX + sx), dpr * (offY + sy));
    const v = view();
    R.drawWorldBack(ctx, v, t);
    if (!S.engine) { R.drawForkBack(ctx, ANCHOR); R.drawForkFront(ctx, ANCHOR); return; }

    // queue of upcoming wheels behind the fork
    const upcoming = S.queue.slice(0, 6);
    upcoming.forEach((w, i) => R.drawWheel(ctx, w, 185 - i * 50, G - WHEELS[w].r, WHEELS[w].r, 0));

    R.drawForkBack(ctx, ANCHOR);

    // projectile at the fork
    let p = null;
    if (S.current && (S.phase === 'aim' || S.phase === 'drag')) {
      S.aimWobble += 0.05;
      p = S.phase === 'drag' && S.drag ? S.drag : { x: ANCHOR.x, y: ANCHOR.y + Math.sin(S.aimWobble) * 1.5 };
      if (S.phase === 'drag') R.drawTrajectory(ctx, trajectory(p));
      R.drawBand(ctx, ANCHOR, p, false);
      R.drawWheel(ctx, S.current, p.x, p.y, WHEELS[S.current].r, S.phase === 'drag' ? -0.3 : 0);
    }

    // bodies
    S.bodies.forEach(b => { if (b.hb && !b.hb.dead && (b.hb.kind === 'block' || b.hb.kind === 'static')) R.drawBlock(ctx, b); });
    const look = S.flying[0] && !S.flying[0].hb.removed ? S.flying[0].position : ANCHOR;
    S.gremlins.forEach(b => R.drawGremlin(ctx, b, look, t));
    S.flying.forEach(b => { if (!b.hb.removed) R.drawWheel(ctx, b.hb.type, b.position.x, b.position.y, b.hb.r, b.angle); });

    if (p) R.drawBand(ctx, ANCHOR, p, true);
    R.drawForkFront(ctx, ANCHOR);
    R.drawParticles(ctx, S.particles);
    R.drawPopups(ctx, S.popups);
  }

  let last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (S.screen === 'play' && !S.paused && S.engine) {
      acc += dt; let n = 0;
      while (acc >= 1 / 60 && n < 5) { step(); acc -= 1 / 60; n++; }
      if (n === 5) acc = 0;
    }
    render(now);
  }

  /* ---------------- buttons ---------------- */
  function bind(id, fn) { $(id).addEventListener('click', e => { SFX.unlock(); SFX.click(); fn(e); }); }
  bind('btn-play', () => { buildLevels(); show('levels'); track('play'); });
  bind('btn-levels-back', () => show('title'));
  bind('btn-open-reward', showReward);
  bind('btn-reward-back', () => { buildLevels(); show('levels'); });
  bind('btn-pause', () => { if (S.screen === 'play') { S.paused = true; show('pause'); $('hud').classList.remove('hidden'); } });
  bind('btn-resume', () => { S.paused = false; show('play'); });
  bind('btn-restart', () => startLevel(S.level));
  bind('btn-pause-restart', () => startLevel(S.level));
  bind('btn-pause-menu', () => { S.engine = null; buildLevels(); show('levels'); });
  function applyMusic(on) {
    SFX.setMusic(on); S.progress.music = on; save();
    $('btn-music').classList.toggle('muted', !on);
    $('btn-title-music').textContent = on ? '♫ מוזיקה: פועלת' : '♫ מוזיקה: כבויה';
  }
  bind('btn-music', () => applyMusic(!SFX.isMusicOn()));
  bind('btn-title-music', () => applyMusic(!SFX.isMusicOn()));
  bind('btn-mute', () => { const m = !SFX.isMuted(); SFX.setMuted(m); $('btn-mute').classList.toggle('muted', m); S.progress.muted = m; save(); });
  bind('btn-result-menu', () => { if (S.justUnlockedReward) { S.justUnlockedReward = false; showReward(); return; } buildLevels(); show('levels'); });
  bind('btn-result-retry', () => startLevel(S.level));
  bind('btn-result-next', () => {
    if (S.justUnlockedReward) { S.justUnlockedReward = false; showReward(); return; }
    if (S.level < LEVELS.length - 1) startLevel(S.level + 1); else { buildLevels(); show('levels'); }
  });
  // Rewarded promo break: watch a short promo card, get one extra wheel and continue the level.
  bind('btn-result-extra', () => {
    S.extraUsed = true; fillPromo($('promo-break-card'), true);
    const btn = $('btn-promo-continue'); btn.disabled = true; let n = 4; $('promo-count').textContent = n;
    btn.innerHTML = `ממשיכים בעוד <span id="promo-count">${n}</span>`;
    show('promo'); track('rewarded_promo_start', { level: S.level + 1 });
    const iv = setInterval(() => {
      n--; if (n > 0) { $('promo-count').textContent = n; return; }
      clearInterval(iv); btn.disabled = false; btn.textContent = 'קבלו גלגל נוסף!';
    }, 1000);
  });
  bind('btn-promo-continue', () => {
    track('rewarded_promo_complete', { level: S.level + 1 });
    S.queue.push('classic'); S.ending = null; loadNext(); show('play'); tip('קיבלתם גלגל נוסף באדיבות ' + B.name + '!', 2500);
  });

  /* ---------------- boot ---------------- */
  if (S.progress.muted) { SFX.setMuted(true); $('btn-mute').classList.add('muted'); }
  if (S.progress.music === false) applyMusic(false);
  // browsers only allow audio after a user gesture: start the music on the first tap anywhere
  document.addEventListener('pointerdown', () => SFX.unlock(), { once: true });
  resize(); buildTitle(); show('title');
  requestAnimationFrame(loop);

  // tiny debug/test surface
  window.HabiraRush = { state: S, startLevel, finish, ANCHOR, launchAt: (dx, dy) => { if (S.phase === 'aim') launch(clampPull({ x: ANCHOR.x + dx, y: ANCHOR.y + dy })); }, ability };
})();

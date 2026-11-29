/* Habira Rush – procedural renderer (all art is drawn in code; no external images). */
(function () {
  'use strict';
  const HW = window.HabiraWorld;
  const CFG = window.HABIRA_CONFIG;
  const { W, G } = HW;

  const R = {};
  let skyline = null; // cached skyline shapes

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  R.roundRect = rr;

  // seeded random for stable decoration
  function srand(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* ---------------- background ---------------- */
  R.drawSky = function (ctx, cw, ch) {
    const g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, '#5aa3b3'); g.addColorStop(0.6, '#bfe3e8'); g.addColorStop(1, '#eaf6f2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  };

  function buildSkyline() {
    const rnd = srand(7), parts = [];
    let x = -1200;
    while (x < W + 1200) {
      const w = 40 + rnd() * 90, h = 50 + rnd() * 110, type = rnd();
      parts.push({ x, w, h, dome: type > 0.78, tower: type < 0.12 });
      x += w - 4;
    }
    return parts;
  }

  R.drawWorldBack = function (ctx, view, t) {
    const L = view.left, Rr = view.right, bottom = view.bottom;
    // sun
    ctx.fillStyle = 'rgba(255, 244, 200, .9)';
    ctx.beginPath(); ctx.arc(1380, 150, 60, 0, Math.PI * 2); ctx.fill();
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    [[200, 140, 1], [760, 90, 1.3], [1150, 210, .9]].forEach(([cx, cy, s], i) => {
      const x = ((cx + t * (6 + i * 3)) % (W + 600)) - 300;
      ctx.beginPath();
      ctx.arc(x, cy, 30 * s, 0, Math.PI * 2); ctx.arc(x + 34 * s, cy - 14 * s, 38 * s, 0, Math.PI * 2);
      ctx.arc(x + 74 * s, cy, 30 * s, 0, Math.PI * 2); ctx.rect(x, cy, 74 * s, 30 * s); ctx.fill();
    });
    // distant hills
    ctx.fillStyle = '#9cc7b9';
    ctx.beginPath(); ctx.moveTo(L, G - 120);
    for (let x = L; x <= Rr + 40; x += 40) ctx.lineTo(x, G - 150 - Math.sin(x / 210) * 40 - Math.sin(x / 90) * 10);
    ctx.lineTo(Rr, G); ctx.lineTo(L, G); ctx.fill();
    // Jerusalem-stone skyline silhouette
    if (!skyline) skyline = buildSkyline();
    ctx.fillStyle = '#e3d3b0';
    ctx.strokeStyle = '#cbb68b'; ctx.lineWidth = 2;
    skyline.forEach(p => {
      if (p.x + p.w < L || p.x > Rr) return;
      const top = G - 40 - p.h;
      ctx.fillRect(p.x, top, p.w, G - top);
      // windows (arched)
      ctx.fillStyle = 'rgba(150,120,80,.35)';
      for (let wy = top + 14; wy < G - 50; wy += 26) for (let wx = p.x + 8; wx < p.x + p.w - 14; wx += 18) { ctx.fillRect(wx, wy + 4, 8, 12); ctx.beginPath(); ctx.arc(wx + 4, wy + 4, 4, Math.PI, 0); ctx.fill(); }
      ctx.fillStyle = '#e3d3b0';
      if (p.dome) { ctx.beginPath(); ctx.arc(p.x + p.w / 2, top, p.w * 0.36, Math.PI, 0); ctx.fill(); }
      if (p.tower) { ctx.fillRect(p.x + p.w / 2 - 8, top - 50, 16, 50); ctx.beginPath(); ctx.moveTo(p.x + p.w / 2 - 10, top - 50); ctx.lineTo(p.x + p.w / 2, top - 70); ctx.lineTo(p.x + p.w / 2 + 10, top - 50); ctx.fill(); }
    });
    // billboard
    R.drawBillboard(ctx, 470, 300);
    // ground: stone wall + bike lane
    ctx.fillStyle = '#d8c59c'; ctx.fillRect(L, G, Rr - L, bottom - G);
    ctx.strokeStyle = 'rgba(140,110,70,.35)'; ctx.lineWidth = 2;
    for (let y = G + 34, row = 0; y < bottom; y += 30, row++) {
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(Rr, y); ctx.stroke();
      for (let x = Math.floor(L / 70) * 70 + (row % 2) * 35; x < Rr; x += 70) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30); ctx.stroke(); }
    }
    ctx.fillStyle = '#4b4f54'; ctx.fillRect(L, G, Rr - L, 30);
    ctx.fillStyle = '#2f8f5b'; ctx.fillRect(L, G, Rr - L, 4);
    ctx.fillStyle = '#f5f5f5';
    for (let x = Math.floor(L / 80) * 80; x < Rr; x += 80) ctx.fillRect(x, G + 14, 40, 4);
  };

  function bikeIcon(ctx, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(-18, 6, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(18, 6, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(-6, -10); ctx.lineTo(10, -10); ctx.lineTo(18, 6);
    ctx.moveTo(-6, -10); ctx.lineTo(0, 6); ctx.lineTo(10, -10); ctx.moveTo(0, 6); ctx.lineTo(-18, 6);
    ctx.moveTo(-8, -15); ctx.lineTo(-3, -15); ctx.moveTo(10, -10); ctx.lineTo(8, -17); ctx.lineTo(14, -17);
    ctx.stroke(); ctx.restore();
  }
  R.bikeIcon = bikeIcon;

  R.drawBillboard = function (ctx, x, y) {
    const w = 360, h = 160, B = CFG.brand;
    ctx.fillStyle = '#5b636b';
    ctx.fillRect(x + 50, y + h, 12, G - y - h); ctx.fillRect(x + w - 62, y + h, 12, G - y - h);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; rr(ctx, x + 6, y + 6, w, h, 14); ctx.fill();
    ctx.fillStyle = '#2b5672'; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, x + 7, y + 7, w - 14, h - 14, 10); ctx.stroke();
    ctx.fillStyle = '#e03939'; ctx.fillRect(x + 7, y + h - 44, w - 14, 6);
    bikeIcon(ctx, x + w - 52, y + 46, 1.1, '#7cbac2');
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
    ctx.font = '800 40px Rubik, Arial, sans-serif'; ctx.fillText(B.name, x + w / 2 - 20, y + 60);
    ctx.font = '600 20px Rubik, Arial, sans-serif'; ctx.fillText(B.slogan, x + w / 2, y + 96);
    ctx.font = '600 18px Rubik, Arial, sans-serif'; ctx.direction = 'ltr'; ctx.fillText(B.phoneDisplay + '  ·  ' + 'habirabike.co.il', x + w / 2, y + h - 16);
    ctx.direction = 'inherit';
  };

  /* ---------------- launcher (bicycle fork + inner-tube band) ---------------- */
  R.drawForkBack = function (ctx, A) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#173447'; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(A.x + 2, A.y + 80); ctx.quadraticCurveTo(A.x + 24, A.y + 40, A.x + 22, A.y - 8); ctx.stroke();
  };
  R.drawForkFront = function (ctx, A) {
    ctx.lineCap = 'round';
    // stem + steerer
    ctx.strokeStyle = '#2b5672'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(A.x, G + 2); ctx.lineTo(A.x, A.y + 80); ctx.stroke();
    ctx.fillStyle = '#e03939'; rr(ctx, A.x - 13, A.y + 92, 26, 26, 4); ctx.fill(); // crown badge
    ctx.strokeStyle = '#2b5672'; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(A.x - 2, A.y + 80); ctx.quadraticCurveTo(A.x - 24, A.y + 40, A.x - 22, A.y - 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(A.x - 5, G - 10); ctx.lineTo(A.x - 5, A.y + 90); ctx.stroke();
    sprocket(ctx, A.x - 22, A.y - 8, 9);
    sprocket(ctx, A.x + 22, A.y - 8, 9);
  };

  /** small chainring on each fork tip */
  function sprocket(ctx, x, y, r) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#aeb5bc';
    for (let i = 0; i < 10; i++) { ctx.save(); ctx.rotate(i / 10 * Math.PI * 2); ctx.fillRect(-1.6, -r - 2.5, 3.2, 4); ctx.restore(); }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6b737b'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#2b5672'; ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** bicycle chain from (x1,y1) to (x2,y2): alternating outer/inner plates with roller pins */
  function drawChain(ctx, x1, y1, x2, y2, front) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 2) return;
    const n = Math.max(2, Math.round(len / 10)), step = len / n;
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(dy, dx));
    // shadow for depth
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(ctx, -2, -3, len + 4, 9, 4); ctx.fill();
    for (let i = 0; i < n; i++) {
      const x = i * step, outer = i % 2 === 0, hh = outer ? 9 : 7;
      ctx.fillStyle = outer ? (front ? '#454b51' : '#363b40') : (front ? '#79818a' : '#5c636a');
      rr(ctx, x - 1.5, -hh / 2, step + 3, hh, hh / 2); ctx.fill();
      if (outer) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x + 1, -hh / 2 + 1, step - 2, 1.5); }
    }
    for (let i = 0; i <= n; i++) {
      ctx.fillStyle = front ? '#d3d8dc' : '#a3aab1';
      ctx.beginPath(); ctx.arc(i * step, 0, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a5056'; ctx.beginPath(); ctx.arc(i * step, 0, 0.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  R.drawChain = drawChain;
  /** the launcher "band" is a bicycle chain running from each fork tip to the wheel */
  R.drawBand = function (ctx, A, p, front) {
    if (front) drawChain(ctx, A.x - 22, A.y - 8, p.x - 6, p.y, true);
    else drawChain(ctx, A.x + 22, A.y - 8, p.x + 6, p.y, false);
  };

  /* ---------------- wheels (heroes) ---------------- */
  R.drawWheel = function (ctx, type, x, y, r, angle, alpha = 1) {
    const def = HW.WHEELS[type];
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(angle);
    const tire = type === 'pump' ? 0.3 : 0.2;
    // tire
    ctx.fillStyle = '#1f1f1f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    // tread
    ctx.strokeStyle = '#3c3c3c'; ctx.lineWidth = Math.max(1.5, r * 0.08);
    const nT = type === 'pump' ? 14 : 18;
    for (let i = 0; i < nT; i++) { const a = i / nT * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); ctx.stroke(); }
    // rim
    const ri = r * (1 - tire);
    ctx.strokeStyle = def.rim; ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath(); ctx.arc(0, 0, ri - r * 0.06, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(235,240,244,.9)'; ctx.beginPath(); ctx.arc(0, 0, ri - r * 0.13, 0, Math.PI * 2); ctx.fill();
    // spokes
    ctx.strokeStyle = '#8d969e'; ctx.lineWidth = Math.max(1, r * 0.04);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12); ctx.lineTo(Math.cos(a + 0.4) * (ri - r * 0.13), Math.sin(a + 0.4) * (ri - r * 0.13)); ctx.stroke(); }
    // hub
    ctx.fillStyle = def.rim; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
    if (type === 'turbo') { // lightning bolt
      ctx.fillStyle = '#fff'; ctx.beginPath(); const s = r * 0.18;
      ctx.moveTo(s * 0.3, -s * 1.1); ctx.lineTo(-s * 0.6, s * 0.15); ctx.lineTo(0, s * 0.15); ctx.lineTo(-s * 0.3, s * 1.1); ctx.lineTo(s * 0.6, -s * 0.15); ctx.lineTo(0, -s * 0.15); ctx.closePath(); ctx.fill();
    } else if (type === 'triple') {
      ctx.fillStyle = '#fff'; [0, 2.09, 4.19].forEach(a => { ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.09, Math.sin(a) * r * 0.09, r * 0.05, 0, 7); ctx.fill(); });
    } else if (type === 'pump') {
      ctx.fillStyle = '#e03939'; ctx.fillRect(r * 0.45, -r * 0.08, r * 0.22, r * 0.16); // valve
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.07, 0, 7); ctx.fill();
    }
    ctx.restore();
  };

  /* ---------------- rust gremlins (villains) ---------------- */
  R.drawGremlin = function (ctx, b, lookAt, t) {
    const h = b.hb, r = h.r, x = b.position.x, y = b.position.y;
    const hurt = 1 - h.hp / h.maxHp;
    ctx.save(); ctx.translate(x, y); ctx.rotate(b.angle);
    // boss gear teeth
    if (h.boss) {
      ctx.fillStyle = '#7a3a17';
      for (let i = 0; i < 10; i++) { ctx.save(); ctx.rotate(i / 10 * Math.PI * 2 + t * 0.5); ctx.fillRect(-r * 0.16, -r * 1.28, r * 0.32, r * 0.4); ctx.restore(); }
    }
    // antenna bolts
    ctx.strokeStyle = '#6e3415'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.8); ctx.lineTo(-r * 0.6, -r * 1.25); ctx.moveTo(r * 0.4, -r * 0.8); ctx.lineTo(r * 0.6, -r * 1.25); ctx.stroke();
    ctx.fillStyle = '#9aa3ab'; ctx.beginPath(); ctx.arc(-r * 0.6, -r * 1.25, r * 0.14, 0, 7); ctx.arc(r * 0.6, -r * 1.25, r * 0.14, 0, 7); ctx.fill();
    // hex-nut body
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; const px = Math.cos(a) * r * 1.08, py = Math.sin(a) * r * 1.08; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath();
    const gg = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
    gg.addColorStop(0, h.boss ? '#d9783c' : '#d27a3f'); gg.addColorStop(1, h.boss ? '#8f3f16' : '#9b4a1f');
    ctx.fillStyle = gg; ctx.fill(); ctx.strokeStyle = '#5e2c10'; ctx.lineWidth = 3; ctx.stroke();
    // rust spots
    const rnd = srand(b.id);
    ctx.fillStyle = 'rgba(94,44,16,.45)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((rnd() - .5) * r * 1.3, (rnd() - .2) * r * 1.0, r * (0.06 + rnd() * 0.08), 0, 7); ctx.fill(); }
    // single big eye
    ctx.restore();
    ctx.save(); ctx.translate(x, y);
    const ex = 0, ey = -r * 0.12, er = r * 0.42;
    const blink = ((t + h.blink) % 3.2) < 0.12;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#5e2c10'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(ex, ey, er, blink ? er * 0.12 : er, 0, 0, 7); ctx.fill(); ctx.stroke();
    if (!blink) {
      const dx = lookAt.x - x, dy = lookAt.y - y, d = Math.hypot(dx, dy) || 1;
      ctx.fillStyle = '#1b1b1b';
      ctx.beginPath(); ctx.arc(ex + dx / d * er * 0.45, ey + dy / d * er * 0.45, er * 0.42, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + dx / d * er * 0.45 - er * 0.12, ey + dy / d * er * 0.45 - er * 0.14, er * 0.12, 0, 7); ctx.fill();
    }
    // brow (single, worried when hurt)
    ctx.strokeStyle = '#5e2c10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-er, ey - er - 3 + (hurt > .4 ? -4 : 2)); ctx.lineTo(er, ey - er - 3 + (hurt > .4 ? 2 : -4)); ctx.stroke();
    // grin with tiny teeth
    ctx.fillStyle = '#3a1606';
    ctx.beginPath(); ctx.moveTo(-r * 0.45, r * 0.42); ctx.quadraticCurveTo(0, r * (hurt > .4 ? 0.5 : 0.78), r * 0.45, r * 0.42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    for (let i = -2; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.18 + r * 0.04, r * 0.44); ctx.lineTo(i * r * 0.18 + r * 0.13, r * 0.44); ctx.lineTo(i * r * 0.18 + r * 0.085, r * 0.56); ctx.fill(); }
    // bandage when hurt
    if (hurt > 0.45) {
      ctx.fillStyle = '#f4f0e6'; ctx.save(); ctx.rotate(-0.5); ctx.fillRect(r * 0.2, -r * 0.95, r * 0.7, r * 0.22); ctx.restore();
    }
    ctx.restore();
  };

  /* ---------------- blocks ---------------- */
  R.drawBlock = function (ctx, b) {
    const h = b.hb, w = h.w, hh = h.h;
    ctx.save(); ctx.translate(b.position.x, b.position.y); ctx.rotate(b.angle);
    const x = -w / 2, y = -hh / 2, dmg = isFinite(h.maxHp) ? 1 - h.hp / h.maxHp : 0;
    if (h.mat === 'wood') {
      ctx.fillStyle = '#c98d4b'; ctx.fillRect(x, y, w, hh);
      ctx.strokeStyle = '#a5703a'; ctx.lineWidth = 1.5;
      const rnd = srand(Math.floor(h.seed * 1000));
      const horiz = w >= hh;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); if (horiz) { const yy = y + hh * i / 4 + (rnd() - .5) * 2; ctx.moveTo(x + 3, yy); ctx.bezierCurveTo(x + w * .3, yy + 2, x + w * .6, yy - 2, x + w - 3, yy); } else { const xx = x + w * i / 4; ctx.moveTo(xx, y + 3); ctx.bezierCurveTo(xx + 2, y + hh * .3, xx - 2, y + hh * .6, xx, y + hh - 3); } ctx.stroke(); }
      ctx.strokeStyle = '#7a4f24'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, w - 2, hh - 2);
    } else if (h.mat === 'glass') {
      ctx.fillStyle = 'rgba(174, 227, 240, .6)'; ctx.fillRect(x, y, w, hh);
      ctx.strokeStyle = '#6fb3c9'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, w - 2, hh - 2);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 5, y + hh - 5); ctx.lineTo(x + Math.min(w, hh) * .5, y + 5); ctx.stroke();
    } else if (h.mat === 'steel') {
      const gr = ctx.createLinearGradient(x, y, x + w, y + hh); gr.addColorStop(0, '#c3cad0'); gr.addColorStop(1, '#7d868e');
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, hh);
      ctx.strokeStyle = '#4f575f'; ctx.lineWidth = 2.5; ctx.strokeRect(x + 1, y + 1, w - 2, hh - 2);
      ctx.fillStyle = '#4f575f';
      [[x + 5, y + 5], [x + w - 5, y + 5], [x + 5, y + hh - 5], [x + w - 5, y + hh - 5]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 2.2, 0, 7); ctx.fill(); });
    } else if (h.mat === 'co2') { // CO2 tyre-inflator cartridge
      const gr = ctx.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#8e1f1f'); gr.addColorStop(0.35, '#e85a5a'); gr.addColorStop(1, '#8e1f1f');
      ctx.fillStyle = gr; rr(ctx, x, y + 8, w, hh - 8, w / 2.2); ctx.fill();
      ctx.fillStyle = '#c0c6cc'; ctx.fillRect(x + w * 0.3, y, w * 0.4, 10);           // neck
      ctx.fillStyle = '#e8ecef'; ctx.fillRect(x + w * 0.2, y + 8, w * 0.6, 4);        // collar
      ctx.save(); ctx.translate(0, y + hh * 0.62); ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#fff'; ctx.font = '800 15px Rubik, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = '#7a1414'; ctx.strokeText('CO₂', 0, 1); ctx.fillText('CO₂', 0, 1); ctx.restore();
      ctx.strokeStyle = '#5e1414'; ctx.lineWidth = 1.5; rr(ctx, x, y + 8, w, hh - 8, w / 2.2); ctx.stroke();
    } else { // stone hill
      ctx.fillStyle = '#cdb98f'; ctx.fillRect(x, y, w, hh);
      ctx.strokeStyle = 'rgba(120,95,60,.45)'; ctx.lineWidth = 2;
      for (let yy = y + 26, row = 0; yy < y + hh; yy += 26, row++) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
      for (let yy = y, row = 0; yy < y + hh; yy += 26, row++) for (let xx = x + (row % 2) * 30; xx < x + w; xx += 60) { ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx, Math.min(y + hh, yy + 26)); ctx.stroke(); }
      ctx.fillStyle = '#2f8f5b'; ctx.fillRect(x, y, w, 6);
    }
    // cracks
    if (dmg > 0.3) {
      ctx.strokeStyle = h.mat === 'glass' ? 'rgba(255,255,255,.95)' : 'rgba(40,25,10,.6)'; ctx.lineWidth = 1.5;
      const rnd = srand(Math.floor(h.seed * 777)), n = dmg > 0.65 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        let cx = x + rnd() * w, cy = y + rnd() * hh; ctx.beginPath(); ctx.moveTo(cx, cy);
        for (let k = 0; k < 4; k++) { cx += (rnd() - .5) * w * .4; cy += (rnd() - .5) * hh * .6; ctx.lineTo(Math.max(x, Math.min(x + w, cx)), Math.max(y, Math.min(y + hh, cy))); }
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  /* ---------------- effects ---------------- */
  R.drawParticles = function (ctx, parts) {
    parts.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      if (p.shape === 'ring') { ctx.strokeStyle = p.color; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - p.life / p.max) + 4, 0, 7); ctx.stroke(); }
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * (p.shape === 'shard' ? 0.4 : 1)); ctx.restore(); }
    });
    ctx.globalAlpha = 1;
  };
  R.drawPopups = function (ctx, pops) {
    ctx.textAlign = 'center';
    pops.forEach(p => {
      ctx.globalAlpha = Math.min(1, p.life / 0.5);
      ctx.font = `800 ${p.big ? 40 : 26}px Rubik, Arial, sans-serif`;
      ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.strokeText(p.text, p.x, p.y);
      ctx.fillStyle = p.color || '#2b5672'; ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;
  };
  R.drawTrajectory = function (ctx, dots) {
    dots.forEach((d, i) => { ctx.fillStyle = `rgba(255,255,255,${0.95 - i / dots.length * 0.8})`; ctx.beginPath(); ctx.arc(d.x, d.y, 5 - i / dots.length * 2.5, 0, 7); ctx.fill(); });
  };

  /* ---------------- UI icons (SVG strings) ---------------- */
  R.icons = {
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16l4-7h6l3 7M9.5 9l3 7 3-7M8 6h3M15.5 9l-1-3h2"/></svg>',
    helmet: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15a9 9 0 0 1 18 0v1H3z"/><path d="M8 8l2 4M13 6.2V11M17 8l-2 4M3 16l2 3h4"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
    bikeMark: '<svg viewBox="0 0 48 32" fill="none" stroke="#7cbac2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="21" r="8"/><circle cx="38" cy="21" r="8"/><path d="M10 21l9-12h13l6 12M19 9l5 12 8-12M16 5h6M32 9l-2-5h5"/></svg>'
  };

  window.Render = R;
})();

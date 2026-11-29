/*
 * Habira Rush – world data: materials, wheels, levels and level builder.
 * Original content. Works in the browser (window.HabiraWorld) and in Node (globalThis.HabiraWorld)
 * so levels can be stability-tested headlessly.
 *
 * Design note (from the APK study): the reference game keeps materials, damage factors and
 * levels as data driven by a scripting layer on top of a Box2D-style rigid-body engine. We follow
 * the same *architecture* (data-driven materials + per-projectile damage multipliers + level data)
 * with our own values, our own characters and Matter.js as the physics engine.
 */
(function (root) {
  'use strict';

  const W = 1600;   // world width  (px)
  const H = 900;    // world height (px)
  const G = 820;    // ground surface y

  // strength = hit points, defence = impulse ignored per hit
  const MATERIALS = {
    wood:  { density: 0.0016, friction: 0.7, restitution: 0.05, hp: 60,  defence: 6,  score: 500,  color: '#c98d4b' },
    glass: { density: 0.0012, friction: 0.35, restitution: 0.05, hp: 26,  defence: 3,  score: 300,  color: '#aee3f0' },
    steel: { density: 0.0040, friction: 0.8, restitution: 0.02, hp: 170, defence: 16, score: 1000, color: '#9aa3ab' },
    stone: { density: 0, friction: 0.9, restitution: 0.0, hp: Infinity, defence: 0, score: 0, color: '#cdb98f' }
  };

  // Our heroes: wheels. Each has a tap-in-flight ability and material affinities.
  const WHEELS = {
    classic: { r: 22, density: 0.0045, name: 'ספוקי',  desc: 'גלגל קלאסי, אמין וחזק',          rim: '#2b5672', vs: {} },
    turbo:   { r: 20, density: 0.0040, name: 'טורבו',  desc: 'הקישו באוויר – האצה חשמלית!',     rim: '#f2b705', vs: { wood: 1.5 } },
    triple:  { r: 18, density: 0.0045, name: 'טריפל',  desc: 'הקישו באוויר – מתפצל לשלושה!',     rim: '#e03939', vs: { glass: 2.2 } },
    pump:    { r: 22, density: 0.0055, name: 'פאמפי',  desc: 'הקישו באוויר – ניפוח ענק!',        rim: '#4a4a4a', vs: { steel: 1.9 } }
  };

  const GREMLIN = { hp: 24, defence: 2, density: 0.0012, score: 5000 };
  const BOSS_HP_MULT = 4;
  const WHEEL_BONUS = 10000;

  // ---------- level construction helpers ----------
  const post  = (x, baseY, m, h = 100) => ({ t: 'block', m, x, y: baseY - h / 2, w: 20, h });
  const plank = (x, baseY, m, w = 140) => ({ t: 'block', m, x, y: baseY - 10, w, h: 20 });
  const box   = (x, baseY, m, s = 50) => ({ t: 'block', m, x, y: baseY - s / 2, w: s, h: s });
  const grem  = (x, baseY, r = 22, boss = false) => ({ t: 'gremlin', x, y: baseY - r - 1, r, boss });
  const hill  = (x, w, h) => ({ t: 'static', m: 'stone', x, y: G - h / 2, w, h });

  /** posts + plank; pushes into out, returns the y of the plank's top surface */
  function frame(out, x, baseY, m, w = 140, h = 100, roof = m) {
    out.push(post(x - w / 2 + 10, baseY, m, h), post(x + w / 2 - 10, baseY, m, h), plank(x, baseY - h, roof, w));
    return baseY - h - 20;
  }

  function L1() {
    const o = [];
    const t1 = frame(o, 1050, G, 'wood');
    o.push(grem(1050, G), grem(1050, t1));
    const t2 = frame(o, 1260, G, 'wood');
    o.push(grem(1260, t2));
    return { name: 'ברוכים הבאים למעבדה', wheels: ['classic', 'classic', 'classic'], items: o,
      tip: 'משכו את הגלגל אחורה ושחררו כדי לשגר!' };
  }

  function L2() {
    const o = [];
    const floor1 = frame(o, 1080, G, 'glass');
    o.push(grem(1080, G));
    const floor2 = frame(o, 1080, floor1, 'glass');
    o.push(grem(1080, floor1));   // inside the second storey
    o.push(grem(1080, floor2));   // on the roof
    const t2 = frame(o, 1300, G, 'wood', 140, 100);
    o.push(grem(1300, G), grem(1300, t2));
    return { name: 'קומה על קומה', wheels: ['classic', 'turbo', 'classic'], items: o,
      tip: 'טורבו: הקישו על המסך באוויר להאצה!' };
  }

  function L3() {
    const o = [];
    const xs = [930, 1090, 1250, 1410];
    xs.forEach(x => { o.push(box(x, G, 'wood'), box(x, G - 50, 'wood')); });
    for (let i = 0; i < 3; i++) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      o.push(plank(cx, G - 100, 'glass', 150));
      o.push(grem(cx, G));
    }
    o.push(grem(1170, G - 120), grem(1330, G - 120));
    return { name: 'שלישייה במדרכה', wheels: ['triple', 'triple', 'classic'], items: o,
      tip: 'טריפל: הקישו באוויר כדי להתפצל לשלושה – מעולה נגד זכוכית!' };
  }

  function L4() {
    const o = [];
    const hb = G - 80;
    o.push(hill(1250, 320, 80));
    const t = frame(o, 1250, hb, 'steel', 150, 100, 'glass');
    o.push(grem(1250, hb), grem(1250, t));
    // wooden towers on the sides
    o.push(post(960, G, 'wood', 120), post(1020, G, 'wood', 120), plank(990, G - 120, 'wood', 100));
    o.push(grem(990, G - 140));
    o.push(post(1480, G, 'wood', 120), post(1540, G, 'wood', 120), plank(1510, G - 120, 'wood', 100));
    o.push(grem(1510, G - 140));
    return { name: 'בונקר הפלדה', wheels: ['turbo', 'pump', 'classic', 'pump'], items: o,
      tip: 'פאמפי: הקישו באוויר לניפוח – חזק במיוחד נגד פלדה!' };
  }

  function L5() {
    const o = [];
    // base row
    [1000, 1140, 1280].forEach(x => { frame(o, x, G, 'wood'); o.push(grem(x, G)); });
    const r1 = G - 120;
    // middle row
    [1070, 1210].forEach(x => { frame(o, x, r1, 'glass'); o.push(grem(x, r1)); });
    const r2 = r1 - 120;
    frame(o, 1140, r2, 'wood');
    o.push(grem(1140, r2), grem(1140, r2 - 120, 24));
    return { name: 'פירמידת החלודה', wheels: ['classic', 'triple', 'turbo', 'pump'], items: o,
      tip: 'כוונו לבסיס כדי להפיל את כל המבנה!' };
  }

  function L6() {
    const o = [];
    const hb = G - 120;
    o.push(hill(1260, 380, 120));
    const t = frame(o, 1260, hb, 'steel', 170, 110, 'steel');
    o.push(grem(1260, hb, 34, true));
    const t2 = frame(o, 1260, t, 'glass', 140, 90);
    o.push(grem(1260, t), grem(1260, t2));
    o.push(box(1110, hb, 'wood'), box(1110, hb - 50, 'glass'), box(1410, hb, 'wood'), box(1410, hb - 50, 'glass'));
    // outer wooden guard
    const tg = frame(o, 960, G, 'wood', 120, 120);
    o.push(grem(960, G), grem(960, tg));
    return { name: 'מלך החלודה', wheels: ['classic', 'turbo', 'triple', 'pump', 'classic'], items: o,
      tip: 'הבוס מסתתר בבונקר פלדה – פאמפי הוא הנשק הסודי!' };
  }

  const LEVELS = [L1(), L2(), L3(), L4(), L5(), L6()];

  // automatic, self-consistent star thresholds
  LEVELS.forEach(L => {
    let base = 0;
    L.items.forEach(it => {
      if (it.t === 'gremlin') base += GREMLIN.score;
      if (it.t === 'block') base += MATERIALS[it.m].score * 0.5;
    });
    const spare = L.wheels.length - 1;
    L.stars = [0, Math.round(base + WHEEL_BONUS * Math.ceil(spare / 3)), Math.round(base + WHEEL_BONUS * Math.ceil(spare * 2 / 3))];
  });

  /** Create Matter bodies for a level. Each game body gets a `hb` record (kind, hp...). */
  function buildLevel(Matter, L) {
    const { Bodies } = Matter;
    const all = [], gremlins = [], blocks = [];

    const ground = Bodies.rectangle(W / 2, G + 200, W * 4, 400, { isStatic: true, friction: 0.9, label: 'ground' });
    ground.hb = { kind: 'ground', hp: Infinity, maxHp: Infinity };
    all.push(ground);

    L.items.forEach(it => {
      if (it.t === 'block' || it.t === 'static') {
        const mat = MATERIALS[it.m];
        const b = Bodies.rectangle(it.x, it.y, it.w, it.h, {
          isStatic: it.t === 'static', density: mat.density || 0.001, friction: mat.friction,
          frictionStatic: 1.0, restitution: mat.restitution, slop: 0.02, label: it.m
        });
        b.hb = { kind: it.t === 'static' ? 'static' : 'block', mat: it.m, w: it.w, h: it.h,
          hp: mat.hp, maxHp: mat.hp, def: mat.defence, score: mat.score, seed: Math.random() };
        all.push(b); if (it.t === 'block') blocks.push(b);
      } else if (it.t === 'gremlin') {
        const hp = GREMLIN.hp * (it.boss ? BOSS_HP_MULT : 1) * (it.r / 22);
        const b = Bodies.circle(it.x, it.y, it.r, {
          density: GREMLIN.density, friction: 0.6, frictionStatic: 1.0, restitution: 0.1, slop: 0.02, label: 'gremlin'
        });
        b.hb = { kind: 'gremlin', r: it.r, boss: !!it.boss, hp, maxHp: hp, def: GREMLIN.defence,
          score: GREMLIN.score * (it.boss ? 3 : 1), blink: Math.random() * 3 };
        all.push(b); gremlins.push(b);
      }
    });
    return { all, gremlins, blocks, ground };
  }

  root.HabiraWorld = { W, H, G, MATERIALS, WHEELS, GREMLIN, WHEEL_BONUS, LEVELS, buildLevel };
})(typeof window !== 'undefined' ? window : globalThis);

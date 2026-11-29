/*
 * Habira Rush – world data: materials, wheels, levels and level builder.
 * Original content. Works in the browser (window.HabiraWorld) and in Node (globalThis.HabiraWorld)
 * so levels can be tested headlessly with the solver.
 */
(function (root) {
  'use strict';

  const W = 1600;   // world width  (px)
  const H = 900;    // world height (px)
  const G = 820;    // ground surface y
  const ANCHOR = { x: 250, y: 610 };   // launcher rest point
  const MAX_PULL = 140, POWER = 0.155; // launch speed = pull distance * POWER (px/step)

  // hp = hit points, defence = impulse ignored per hit
  const MATERIALS = {
    wood:  { density: 0.0016, friction: 0.7,  restitution: 0.05, hp: 60,  defence: 6,  score: 500,  color: '#c98d4b' },
    glass: { density: 0.0012, friction: 0.35, restitution: 0.05, hp: 26,  defence: 3,  score: 300,  color: '#aee3f0' },
    steel: { density: 0.0040, friction: 0.8,  restitution: 0.02, hp: 170, defence: 16, score: 1000, color: '#9aa3ab' },
    co2:   { density: 0.0020, friction: 0.5,  restitution: 0.1,  hp: 8,   defence: 2,  score: 1500, color: '#d23b3b', explosive: true },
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
  const BOSS_HP_MULT = 2.5;
  const WHEEL_BONUS = 10000;

  // ---------- level construction helpers ----------
  const post  = (x, baseY, m, h = 100) => ({ t: 'block', m, x, y: baseY - h / 2, w: 20, h });
  const plank = (x, baseY, m, w = 140) => ({ t: 'block', m, x, y: baseY - 10, w, h: 20 });
  const box   = (x, baseY, m, s = 50) => ({ t: 'block', m, x, y: baseY - s / 2, w: s, h: s });
  const co2   = (x, baseY) => ({ t: 'block', m: 'co2', x, y: baseY - 22, w: 24, h: 44 });
  const grem  = (x, baseY, r = 22, boss = false) => ({ t: 'gremlin', x, y: baseY - r - 1, r, boss });
  const hill  = (x, w, h) => ({ t: 'static', m: 'stone', x, y: G - h / 2, w, h });
  const pillar = (x, w, top) => ({ t: 'static', m: 'stone', x, y: (G + top) / 2, w, h: G - top });

  /** posts + plank; pushes into out, returns the y of the plank's top surface */
  function frame(out, x, baseY, m, w = 140, h = 100, roof = m) {
    out.push(post(x - w / 2 + 10, baseY, m, h), post(x + w / 2 - 10, baseY, m, h), plank(x, baseY - h, roof, w));
    return baseY - h - 20;
  }

  // ---------------- levels ----------------
  // Every level is checked by the solver to have at least one single-wheel win with its first wheel.
  const BUILDERS = [
    function L1() {
      const o = [];
      const t = frame(o, 1080, G, 'wood');
      o.push(grem(1055, G), co2(1110, G), grem(1080, t), grem(1190, G));
      return { name: 'ברוכים הבאים למעבדה', wheels: ['classic', 'classic', 'classic'], items: o,
        tip: 'משכו את הגלגל אחורה ושחררו! פגעו במחסנית ה-CO₂ האדומה – היא מתפוצצת!' };
    },
    function L2() {
      const o = [];
      const f1 = frame(o, 1080, G, 'glass');
      o.push(grem(1080, G));
      const f2 = frame(o, 1080, f1, 'glass');
      o.push(grem(1080, f1), grem(1080, f2));
      o.push(co2(1165, G), co2(1165, G - 44));
      const t = frame(o, 1255, G, 'wood');
      o.push(grem(1255, G), grem(1255, t));
      return { name: 'קומה על קומה', wheels: ['classic', 'turbo', 'classic'], items: o,
        tip: 'שתי מחסניות זו על זו – פגיעה אחת יכולה לנקות הכול!' };
    },
    function L3() {
      const o = [];
      const xs = [960, 1100, 1240, 1380];
      xs.forEach(x => { o.push(box(x, G, 'wood'), box(x, G - 50, 'wood')); });
      for (let i = 0; i < 3; i++) o.push(plank((xs[i] + xs[i + 1]) / 2, G - 100, 'glass', 130));
      o.push(grem(1050, G), co2(1170, G), grem(1290, G));
      o.push(grem(1030, G - 120), grem(1170, G - 120), grem(1310, G - 120));
      return { name: 'שלישייה במדרכה', wheels: ['triple', 'triple', 'classic', 'classic'], items: o,
        tip: 'טריפל: הקישו באוויר כדי להתפצל לשלושה – מעולה נגד זכוכית!' };
    },
    function L4() {
      const o = [];
      const hb = G - 80;
      o.push(hill(1250, 320, 80));
      const t = frame(o, 1250, hb, 'steel', 150, 100, 'glass');
      o.push(grem(1222, hb), co2(1282, hb), grem(1250, t));
      o.push(post(1030, G, 'wood', 120), post(1080, G, 'wood', 120), plank(1055, G - 120, 'wood', 90), grem(1055, G - 140));
      o.push(grem(1375, hb));
      return { name: 'בונקר הפלדה', wheels: ['turbo', 'pump', 'classic', 'pump'], items: o,
        tip: 'טורבו: הקישו על המסך באוויר להאצה!' };
    },
    function L5() {
      const o = [];
      [1000, 1140, 1280].forEach(x => frame(o, x, G, 'wood'));
      o.push(grem(1000, G), co2(1140, G), grem(1280, G));
      const r1 = G - 120;
      [1070, 1210].forEach(x => frame(o, x, r1, 'glass'));
      o.push(grem(1045, r1), co2(1095, r1), co2(1185, r1), grem(1235, r1));
      const r2 = r1 - 120;
      frame(o, 1140, r2, 'wood');
      o.push(grem(1140, r2), grem(1140, r2 - 120, 24));
      return { name: 'פירמידת החלודה', wheels: ['classic', 'triple', 'turbo', 'pump'], items: o,
        tip: 'כוונו ללב הפירמידה – שרשרת מחסניות!' };
    },
    function L6() {
      const o = [];
      const hb = G - 120;
      o.push(hill(1260, 380, 120));
      const t = frame(o, 1260, hb, 'steel', 190, 110, 'glass');
      o.push(co2(1195, hb), grem(1260, hb, 34, true), co2(1325, hb));
      const t2 = frame(o, 1260, t, 'glass', 140, 90);
      o.push(grem(1260, t), grem(1260, t2));
      o.push(box(1110, hb, 'wood'), box(1110, hb - 50, 'glass'), box(1410, hb, 'wood'), box(1410, hb - 50, 'glass'));
      return { name: 'מלך החלודה', wheels: ['classic', 'turbo', 'triple', 'pump', 'classic'], items: o,
        tip: 'הבוס יושב בין שתי מחסניות – גג הזכוכית הוא נקודת התורפה!' };
    },
    // ---------- new levels ----------
    function L7() {
      const o = [];
      o.push(co2(1150, G), co2(1330, G));
      const a = frame(o, 1060, G, 'wood', 120, 100);
      o.push(grem(1060, G), grem(1060, a));
      const b = frame(o, 1240, G, 'glass', 120, 100);
      o.push(grem(1240, G), grem(1240, b));
      o.push(grem(1420, G));
      return { name: 'תגובת שרשרת', wheels: ['classic', 'classic', 'classic'], items: o,
        tip: 'מחסנית אחת יכולה להפעיל את השנייה – תגובת שרשרת!' };
    },
    function L8() {
      const o = [];
      let y = G; // tall clock tower that can topple onto the street
      for (let i = 0; i < 4; i++) { y = frame(o, 1000, y, i % 2 ? 'glass' : 'wood', 100, 90); if (i < 3) o.push(grem(1000, y)); }
      o.push(grem(1000, y));
      o.push(grem(1160, G), co2(1205, G), grem(1250, G));
      return { name: 'מגדל השעון', wheels: ['turbo', 'classic', 'pump'], items: o,
        tip: 'הפילו את המגדל על החלודונים שלמטה!' };
    },
    function L9() {
      const o = [];
      const top = G - 200;
      o.push(pillar(1000, 80, top), pillar(1300, 80, top));
      o.push(plank(1150, top, 'wood', 240));
      o.push(grem(1100, top - 20), grem(1200, top - 20), co2(1150, top - 20));
      o.push(grem(1150, G), box(1090, G, 'wood'), box(1210, G, 'wood'));
      o.push(grem(1300, top));
      return { name: 'הגשר בוואדי', wheels: ['classic', 'triple', 'turbo'], items: o,
        tip: 'גשר רעוע מעל הוואדי – מה קורה אם הוא נופל?' };
    },
    function L10() {
      const o = [];
      const t1 = frame(o, 1100, G, 'steel', 160, 110); // tyre warehouse: steel shelves
      o.push(grem(1075, G), co2(1135, G));
      const t2 = frame(o, 1100, t1, 'wood', 160, 100);
      o.push(grem(1100, t1), grem(1100, t2));
      const t3 = frame(o, 1300, G, 'steel', 160, 110);
      o.push(co2(1265, G), grem(1325, G), grem(1300, t3), box(1200, G, 'steel'));
      return { name: 'מחסן הצמיגים', wheels: ['pump', 'triple', 'turbo', 'classic'], items: o,
        tip: 'מדפי פלדה – פאמפי ומחסניות CO₂ הם החברים שלכם.' };
    },
    function L11() {
      const o = [];
      [980, 1130, 1280, 1430].forEach((x, i) => { // Jaffa Street: a row of stalls
        const t = frame(o, x, G, i % 2 ? 'glass' : 'steel', 100, 90);
        o.push(grem(x, G));
        if (i % 2 === 0) o.push(grem(x, t));
      });
      o.push(co2(1055, G), co2(1205, G), co2(1355, G));
      return { name: 'רחוב יפו', wheels: ['classic', 'triple', 'turbo', 'pump'], items: o,
        tip: 'שורת דוכנים – הציתו את השרשרת מהצד!' };
    },
    function L12() {
      const o = [];
      o.push(hill(1150, 300, 70), hill(1420, 220, 140));
      const hb = G - 70, hb2 = G - 140;
      const a = frame(o, 1150, hb, 'steel', 190, 110, 'steel');
      o.push(grem(1125, hb, 32, true), co2(1200, hb));
      const a2 = frame(o, 1150, a, 'glass', 140, 90);
      o.push(grem(1150, a), grem(1150, a2));
      const b = frame(o, 1420, hb2, 'steel', 170, 110, 'wood');
      o.push(grem(1400, hb2, 30, true), co2(1460, hb2), grem(1420, b), co2(1290, hb));
      return { name: 'המבצר הגדול', wheels: ['pump', 'turbo', 'triple', 'classic', 'classic'], items: o,
        tip: 'שני מלכי חלודה! מצאו את נקודת התורפה.' };
    }
  ];

  const LEVELS = BUILDERS.map(b => b());

  // automatic, self-consistent star thresholds
  LEVELS.forEach(L => {
    let base = 0;
    L.items.forEach(it => {
      if (it.t === 'gremlin') base += GREMLIN.score * (it.boss ? 3 : 1);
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
          hp: mat.hp, maxHp: mat.hp, def: mat.defence, score: mat.score, explosive: !!mat.explosive, seed: Math.random() };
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

  root.HabiraWorld = { W, H, G, ANCHOR, MAX_PULL, POWER, MATERIALS, WHEELS, GREMLIN, WHEEL_BONUS, LEVELS, buildLevel,
    helpers: { post, plank, box, co2, grem, hill, pillar, frame, G } };
})(typeof window !== 'undefined' ? window : globalThis);

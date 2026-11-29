/*
 * Habira Rush – shared gameplay rules (damage, explosions, abilities, launching, clean-up).
 * Used by the browser game AND the headless level solver, so both always behave the same.
 * Visual/sound effects go through the optional `fx` hooks.
 */
(function (root) {
  'use strict';

  const BLAST_R = 190;     // CO2 cartridge blast radius (px)
  const BLAST_DMG = 70;    // damage at the centre (falls off linearly, ignores defence)
  const BLAST_PUSH = 14;   // velocity kick at the centre (divided by sqrt(mass))

  function createRules(Matter, S, fx) {
    fx = fx || {};
    const { Body, Bodies, Composite, Sleeping } = Matter;
    const HW = root.HabiraWorld;
    const { WHEELS, ANCHOR, POWER, W, H, G } = HW;
    const vel = b => Body.getVelocity(b);
    const speed = b => Body.getSpeed(b);
    const call = (name, ...args) => { if (fx[name]) fx[name](...args); };

    /** Matter only wakes sleeping bodies on collision; wake everything when the world changes. */
    function wakeAll() {
      S.bodies.forEach(b => { if (!b.isStatic && b.isSleeping && !(b.hb && b.hb.dead)) Sleeping.set(b, false); });
    }
    function removeBody(b) { Composite.remove(S.engine.world, b); wakeAll(); }

    function addScore(n, x, y, kind) {
      if (n <= 0) return;
      S.score += n; call('score', n, x, y, kind);
    }

    /** amount = impact impulse (or raw damage when raw=true) */
    function hurt(body, amount, other, raw) {
      const h = body.hb;
      if (!h || h.dead || !isFinite(h.maxHp)) return;
      let dmg;
      if (raw) dmg = amount;
      else {
        let mult = 1;
        if (other && other.hb && other.hb.kind === 'wheel') mult = WHEELS[other.hb.type].vs[h.mat] || 1;
        dmg = amount * mult - h.def;
      }
      if (dmg <= 0) return;
      h.hp -= dmg;
      if (h.kind === 'block') addScore(Math.round(Math.min(dmg, h.maxHp) * 4));
      if (h.hp <= 0) destroy(body);
    }

    function destroy(body) {
      const h = body.hb;
      if (h.dead) return;
      h.dead = true;
      removeBody(body);
      const { x, y } = body.position;
      if (h.kind === 'gremlin') {
        S.gremlins = S.gremlins.filter(g => g !== body);
        addScore(h.score, x, y - 30, h.boss ? 'boss' : 'gremlin');
      } else if (h.kind === 'block') {
        addScore(h.score, x, y - 10, 'block');
      }
      call('destroyed', body);
      if (h.explosive) explode(x, y);
    }

    function explode(x, y) {
      call('explode', x, y, BLAST_R);
      const hit = [];
      S.bodies.concat(S.flying).forEach(o => {
        if (o.isStatic || !o.hb || o.hb.dead || o.hb.removed) return;
        const dx = o.position.x - x, dy = o.position.y - y, d = Math.hypot(dx, dy);
        if (d > BLAST_R) return;
        const k = 1 - d / BLAST_R, n = d || 1, push = BLAST_PUSH * k / Math.sqrt(Math.max(1, o.mass));
        Sleeping.set(o, false);
        const v = vel(o);
        Body.setVelocity(o, { x: v.x + dx / n * push, y: v.y + dy / n * push - push * 0.35 });
        hit.push([o, BLAST_DMG * k]);
      });
      hit.forEach(([o, dmg]) => hurt(o, dmg, null, true)); // may chain into other cartridges
    }

    function onCollision(ev) {
      if (S.time < 1.2) return; // let structures settle first
      for (const pair of ev.pairs) {
        const a = pair.bodyA.parent || pair.bodyA, b = pair.bodyB.parent || pair.bodyB;
        const n = pair.collision.normal, va = vel(a), vb = vel(b);
        const rv = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
        if (rv < 1.2) continue;
        const m = Math.min(a.isStatic ? Infinity : a.mass, b.isStatic ? Infinity : b.mass);
        const impulse = rv * m;
        hurt(a, impulse, b); hurt(b, impulse, a);
        if (impulse > 12) call('hit', Math.min(1, impulse / 90));
      }
    }

    function makeWheel(type, x, y, r) {
      const def = WHEELS[type];
      const b = Bodies.circle(x, y, r || def.r, { density: def.density, friction: 0.6, frictionAir: 0, restitution: 0.3, label: 'wheel' });
      b.hb = { kind: 'wheel', type, r: r || def.r, hp: Infinity, maxHp: Infinity };
      Composite.add(S.engine.world, b);
      return b;
    }

    /** pos = pulled-back position; returns the body or null if the pull was too weak */
    function launch(type, pos) {
      const v = { x: (ANCHOR.x - pos.x) * POWER, y: (ANCHOR.y - pos.y) * POWER };
      if (Math.hypot(v.x, v.y) < 2.5) return null;
      const b = makeWheel(type, pos.x, pos.y);
      Body.setVelocity(b, v); Body.setAngularVelocity(b, -0.25);
      S.flying = [b]; S.abilityUsed = false;
      return b;
    }

    /** tap-in-flight power of the current wheel; returns true if something happened */
    function ability() {
      const b = S.flying[0];
      if (!b || S.abilityUsed || b.hb.removed) return false;
      const type = b.hb.type;
      if (type === 'classic') return false;
      S.abilityUsed = true;
      const v = vel(b);
      if (type === 'turbo') {
        const sp = Math.hypot(v.x, v.y) || 1, ns = Math.min(32, sp * 2.1 + 4);
        Body.setVelocity(b, { x: v.x / sp * ns, y: v.y / sp * ns });
      } else if (type === 'triple') {
        const { x, y } = b.position;
        removeBody(b); b.hb.removed = true;
        const ang = Math.atan2(v.y, v.x), sp = Math.hypot(v.x, v.y);
        S.flying = [-0.2, 0, 0.2].map(off => {
          const nb = makeWheel('triple', x, y + off * 40, 15);
          Body.setVelocity(nb, { x: Math.cos(ang + off) * sp, y: Math.sin(ang + off) * sp });
          return nb;
        });
      } else if (type === 'pump') {
        Body.scale(b, 1.9, 1.9); b.hb.r *= 1.9;
        S.bodies.forEach(o => {
          if (o === b || o.isStatic || (o.hb && o.hb.dead)) return;
          const dx = o.position.x - b.position.x, dy = o.position.y - b.position.y, d = Math.hypot(dx, dy);
          if (d < 170 && d > 0) {
            const f = (1 - d / 170) * 9, ov = vel(o);
            Sleeping.set(o, false);
            Body.setVelocity(o, { x: ov.x + dx / d * f, y: ov.y + dy / d * f });
          }
        });
      }
      call('ability', type, b);
      return true;
    }

    /** remove anything that left the world; level bodies that fall out count as destroyed */
    function cleanupOutOfBounds() {
      S.bodies.concat(S.flying).forEach(b => {
        if (!b.hb || b.hb.dead || b.hb.removed || b.isStatic) return;
        const { x, y } = b.position;
        if (y > H + 300 || x < -500 || x > W + 500) {
          if (b.hb.kind === 'wheel') { removeBody(b); b.hb.removed = true; }
          else destroy(b);
        }
      });
    }

    function removeFlying(onEach) {
      S.flying.forEach(b => { if (!b.hb.removed) { if (onEach) onEach(b); removeBody(b); b.hb.removed = true; } });
    }

    const flyingActive = () => S.flying.filter(b => !b.hb.removed);
    const flyingSlow = () => flyingActive().every(b => speed(b) < 0.35 || b.isSleeping);
    const worldQuiet = () => S.bodies.every(b => b.isStatic || !b.hb || b.hb.dead || b.isSleeping || speed(b) < 0.25);

    return { wakeAll, removeBody, hurt, destroy, explode, onCollision, makeWheel, launch, ability,
      cleanupOutOfBounds, removeFlying, flyingActive, flyingSlow, worldQuiet, vel, speed };
  }

  root.HabiraRules = { createRules, BLAST_R };
})(typeof window !== 'undefined' ? window : globalThis);

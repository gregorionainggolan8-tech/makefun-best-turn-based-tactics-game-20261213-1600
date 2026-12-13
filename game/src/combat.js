// combat.js — hit chances, damage, flanking, cover, and the attack preview.
import { terrainAt, addFloater, logLine } from './state.js';

// Every modifier that shapes a strike, spelled out for the preview panel so
// the player always knows why a shot might miss.
export function attackPreview(state, attacker, target, opts = {}) {
  const notes = [];
  let hit = attacker.hit;
  const dist = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y);
  const tTerr = terrainAt(state, target.x, target.y);
  const aTerr = terrainAt(state, attacker.x, attacker.y);
  if (dist > 1 && tTerr.cover) { hit -= tTerr.cover; notes.push('target in cover -' + tTerr.cover + '%'); }
  if (aTerr.high) { hit += 10; notes.push('high ground +10%'); }
  if (tTerr.wet && !target.ghost) { hit += 10; notes.push('target wading +10%'); }
  const flanked = state.units.some((u) => u.alive && u.side === attacker.side && u.id !== attacker.id &&
    Math.abs(u.x - target.x) + Math.abs(u.y - target.y) === 1);
  if (flanked) { hit += 15; notes.push('flanked by an ally +15%'); }
  let dmg = attacker.atk + (opts.bonusDmg || 0);
  if (aTerr.high) { dmg += 2; notes.push('high ground +2 dmg'); }
  if (attacker.cls === 'Lantern Runner' && flanked) { dmg += 4; notes.push('runner flank +4 dmg'); }
  hit = Math.max(5, Math.min(98, hit));
  return { hit, dmg, notes, flanked, dist, kills: dmg >= target.hp };
}

// Resolve one strike. Returns a result the caller animates and logs.
export function strike(state, attacker, target, opts = {}) {
  const prev = attackPreview(state, attacker, target, opts);
  const roll = Math.floor(state.rng() * 100) + 1;
  attacker.face = target.x >= attacker.x ? 1 : -1;
  attacker.lunge = 1;
  if (roll > prev.hit) {
    const why = prev.notes.find((n) => n.includes('cover')) ? 'MISS — cover!' : 'MISS (' + roll + ' > ' + prev.hit + ')';
    addFloater(state, target, why, '#cfd8dc');
    logLine(state, attacker.name + ' misses ' + target.name + ' (' + roll + ' vs ' + prev.hit + '%).');
    return { hit: false, roll, prev };
  }
  const crit = roll <= 10;
  const dmg = prev.dmg + (crit ? 4 : 0);
  target.hp -= dmg;
  target.flash = 1;
  addFloater(state, target, (crit ? 'CRIT ' : '') + '-' + dmg, crit ? '#ffb74d' : '#ff8a80');
  logLine(state, attacker.name + ' hits ' + target.name + ' for ' + dmg + (crit ? ' (critical!)' : '') + '.');
  if (target.hp <= 0) {
    target.hp = 0; target.alive = false;
    if (target.side === 'foe') state.kills++;
    addFloater(state, target, target.boss ? 'THE BELL FALLS SILENT' : 'DOWN', '#ffd97a');
    logLine(state, target.name + ' goes down.');
    burst(state, target, target.color);
  } else {
    burst(state, target, '#ffffff', 6);
  }
  return { hit: true, crit, dmg, roll, prev, killed: !target.alive };
}

// A lantern-burst of sparks where something was struck.
export function burst(state, unit, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2, sp = 0.6 + state.rng() * 2.2;
    state.particles.push({ x: unit.x + 0.5, y: unit.y + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      t: 0, life: 0.5 + state.rng() * 0.5, color, r: 2 + state.rng() * 3 });
  }
}

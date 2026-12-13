// ai.js — how the drowned think: shamble, spit, slam, and hunt the mender.
import { heroesAlive, terrainAt } from './state.js';
import { reachableTiles, pathTo, inRange } from './pathfinding.js';
import { attackPreview } from './combat.js';

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Best hero this foe can strike from a given tile, by expected damage.
function bestTargetFrom(state, foe, x, y) {
  const ghost = { ...foe, x, y };
  let best = null;
  for (const h of heroesAlive(state)) {
    if (!inRange(ghost, h)) continue;
    const p = attackPreview(state, ghost, h);
    const score = p.hit * p.dmg + (p.kills ? 4000 : 0) + (h.cls === 'Mender' ? 300 : 0) - h.hp * 4;
    if (!best || score > best.score) best = { hero: h, score };
  }
  return best;
}

// Plan one foe activation as a list of steps main.js plays back with pauses:
// [{type:'move', path}, {type:'attack'|'slam'|'toll', targetId?}]
export function planEnemyTurn(state, foe) {
  const steps = [];
  const heroes = heroesAlive(state);
  if (!heroes.length) return steps;
  let ap = foe.ap;
  let at = { x: foe.x, y: foe.y };

  const adjacentHeroes = () => heroes.filter((h) => dist(at, h) === 1);
  if (foe.cls === 'Reef Brute' && adjacentHeroes().length >= 2 && ap >= 1) {
    return [{ type: 'slam' }];
  }
  if (foe.boss && heroes.filter((h) => dist(at, h) <= 2).length >= 2 && ap >= 1) {
    steps.push({ type: 'toll' }); ap--;
    if (ap <= 0) return steps;
  }

  // Strike first if someone is already in reach (spitters prefer to step back).
  const here = bestTargetFrom(state, foe, at.x, at.y);
  const spitterCrowded = foe.cls === 'Brine Spitter' && adjacentHeroes().length > 0;
  if (here && ap >= 1 && !spitterCrowded) {
    steps.push({ type: 'attack', targetId: here.hero.id });
    ap--;
    if (ap <= 0) return steps;
  }

  // Otherwise move: toward a tile that can strike, else toward the nearest hero,
  // favouring cover and high ground, shunning deep exposure.
  if (ap >= 1) {
    const reach = reachableTiles(state, foe);
    let bestNode = null, bestScore = -Infinity;
    for (const node of reach.values()) {
      const shot = bestTargetFrom(state, foe, node.x, node.y);
      const nearest = Math.min(...heroes.map((h) => dist(node, h)));
      const terr = terrainAt(state, node.x, node.y);
      let score = -nearest * 10 + (terr.cover || 0) * 0.4 + (terr.high ? 6 : 0) - node.cost * 0.5;
      if (shot) score += 500 + shot.score / 50;
      if (foe.cls === 'Brine Spitter' && heroes.some((h) => dist(node, h) === 1)) score -= 120;
      if (score > bestScore) { bestScore = score; bestNode = node; }
    }
    if (bestNode) {
      steps.push({ type: 'move', path: pathTo(bestNode) });
      at = { x: bestNode.x, y: bestNode.y };
      ap--;
    }
  }

  if (ap >= 1) {
    if (foe.cls === 'Reef Brute' && adjacentHeroes().length >= 2) steps.push({ type: 'slam' });
    else {
      const shot = bestTargetFrom(state, foe, at.x, at.y);
      if (shot) steps.push({ type: 'attack', targetId: shot.hero.id });
    }
  }
  return steps;
}

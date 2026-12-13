// pathfinding.js — Dijkstra over terrain costs: where a unit can walk, and how.
import { COLS, ROWS } from './config.js';
import { key, inBounds, terrainAt, unitAt } from './state.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Cost for this unit to enter a tile. Wraiths drift: water costs them 1.
// Occupied tiles block everyone; you cannot end a move on another unit.
export function enterCost(state, unit, x, y) {
  const t = terrainAt(state, x, y);
  if (t.solid) return Infinity;
  if (t.cost === Infinity) return unit.ghost ? 1 : Infinity;
  if (unit.ghost && t.wet) return 1;
  return t.cost;
}

// Returns a Map key-> {x, y, cost, from} for every tile reachable this move.
export function reachableTiles(state, unit) {
  const seen = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, from: null };
  seen.set(key(unit.x, unit.y), start);
  const frontier = [start];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of DIRS) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const step = enterCost(state, unit, x, y);
      if (!isFinite(step)) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const occupant = unitAt(state, x, y);
      if (occupant && occupant.id !== unit.id) continue;
      const k = key(x, y);
      if (!seen.has(k) || cost < seen.get(k).cost) {
        const node = { x, y, cost, from: cur };
        seen.set(k, node);
        frontier.push(node);
      }
    }
  }
  seen.delete(key(unit.x, unit.y));
  return seen;
}

// The tile-by-tile path to a reachable node, start excluded, goal included.
export function pathTo(node) {
  const path = [];
  for (let n = node; n && n.from; n = n.from) path.unshift({ x: n.x, y: n.y });
  return path;
}

// Tiles a unit could strike from where it stands (its weapon range ring).
export function rangeTiles(state, unit) {
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.range[0] && d <= unit.range[1]) tiles.push({ x, y });
  }
  return tiles;
}

export const inRange = (unit, target) => {
  const d = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
  return d >= unit.range[0] && d <= unit.range[1];
};

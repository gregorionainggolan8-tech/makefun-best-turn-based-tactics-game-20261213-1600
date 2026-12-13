// state.js — building a battle, the initiative queue, and the rising tide.
import { COLS, ROWS, TERRAIN, HEROES, FOES, TIDE_EVERY, ACTIONS_PER_TURN } from './config.js';
import { MAPS } from './maps.js';
import { makeRng } from './rng.js';

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let nextId = 1;
function makeUnit(base, side, x, y) {
  return {
    id: nextId++, side, x, y, px: x, py: y, // px/py: animated draw position
    name: base.name || base.cls, cls: base.cls, glyph: base.glyph,
    color: base.color, cloak: base.cloak, note: base.note || base.skillText,
    skill: base.skill || null, skillText: base.skillText || base.note || '',
    hp: base.hp, maxHp: base.hp, move: base.move, speed: base.speed,
    atk: base.atk, range: base.range, hit: base.hit,
    ghost: !!base.ghost, big: !!base.big, boss: !!base.boss,
    ap: 0, alive: true, stunned: false, flash: 0, lunge: 0, face: side === 'hero' ? 1 : -1,
  };
}

// A fresh campaign: heroes keep their wounds between crossings (mended a little).
export function newCampaign(seed) {
  return { seed, mapIndex: 0, heroHp: HEROES.map((h) => h.hp), wins: 0, log: [] };
}

export function startBattle(campaign) {
  const map = MAPS[campaign.mapIndex];
  const state = {
    campaign, map, seed: campaign.seed + campaign.mapIndex * 7919,
    rng: makeRng(campaign.seed + campaign.mapIndex * 7919),
    grid: map.grid.map((row) => row.split('')),
    units: [], round: 1, queue: [], activeId: null,
    tideIn: TIDE_EVERY, phase: 'player', // player | enemy | won | lost
    selected: null, hover: null, cursor: { x: 1, y: 4 },
    mode: 'move', // move | attack | skill
    floaters: [], particles: [], shake: 0, time: 0, busy: false,
    message: map.brief, preview: null, kills: 0,
  };
  HEROES.forEach((h, i) => {
    const [x, y] = map.heroes[i];
    const u = makeUnit(h, 'hero', x, y);
    u.hp = Math.max(1, Math.min(h.hp, campaign.heroHp[i]));
    state.units.push(u);
  });
  for (const [kind, x, y] of map.foes) state.units.push(makeUnit(FOES[kind], 'foe', x, y));
  beginRound(state);
  return state;
}

export const unitAt = (state, x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const terrainAt = (state, x, y) => TERRAIN[state.grid[y][x]];
export const heroesAlive = (state) => state.units.filter((u) => u.alive && u.side === 'hero');
export const foesAlive = (state) => state.units.filter((u) => u.alive && u.side === 'foe');

// Initiative: fastest first, heroes win ties, then by name for stability.
export function beginRound(state) {
  state.queue = state.units.filter((u) => u.alive)
    .sort((a, b) => b.speed - a.speed || (a.side === b.side ? a.name.localeCompare(b.name) : a.side === 'hero' ? -1 : 1))
    .map((u) => u.id);
  advanceQueue(state);
}

// Move to the next living unit in the queue; roll the round (and tide) when spent.
export function advanceQueue(state) {
  while (state.queue.length && !state.units.find((u) => u.id === state.queue[0] && u.alive)) state.queue.shift();
  if (!state.queue.length) {
    state.round++;
    if (--state.tideIn <= 0) { riseTide(state); state.tideIn = TIDE_EVERY; }
    for (const u of heroesAlive(state)) {
      const t = terrainAt(state, u.x, u.y);
      if (t.heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + t.heal); addFloater(state, u, '+' + t.heal + ' shrine', '#ffd97a'); }
    }
    beginRound(state);
    return;
  }
  const active = state.units.find((u) => u.id === state.queue[0]);
  state.activeId = active.id;
  active.ap = ACTIONS_PER_TURN;
  state.selected = active.side === 'hero' ? active.id : null;
  state.mode = 'move';
  state.cursor = { x: active.x, y: active.y };
  state.phase = active.side === 'hero' ? 'player' : 'enemy';
  if (active.stunned) {
    active.stunned = false;
    active.ap = 0;
    addFloater(state, active, 'STUNNED', '#ffe28a');
    logLine(state, active.name + ' is stunned and loses the turn.');
  }
}

export const activeUnit = (state) => state.units.find((u) => u.id === state.activeId) || null;

// The tide floods low tiles to deep water. A tile someone stands on holds
// until they leave it, so nobody drowns mid-activation — but the way back closes.
export function riseTide(state) {
  let flooded = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const t = terrainAt(state, x, y);
    if (t.low && !unitAt(state, x, y)) { state.grid[y][x] = 'w'; flooded++; }
  }
  state.shake = Math.max(state.shake, 6);
  logLine(state, 'The tide rises — ' + flooded + ' low tiles flood to deep water.');
  state.message = 'THE TIDE RISES! Low ground is deep water now.';
}

export function addFloater(state, unit, text, color) {
  state.floaters.push({ x: unit.x, y: unit.y, text, color: color || '#fff', t: 0 });
}
export function logLine(state, text) {
  state.campaign.log.push(text);
  if (state.campaign.log.length > 60) state.campaign.log.shift();
}
export function checkEnd(state) {
  if (!foesAlive(state).length) { state.phase = 'won'; return true; }
  if (!heroesAlive(state).length) { state.phase = 'lost'; return true; }
  return false;
}

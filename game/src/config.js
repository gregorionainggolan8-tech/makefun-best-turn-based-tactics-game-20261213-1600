// config.js — board geometry, terrain rules and every unit class in one place.
export const COLS = 12;
export const ROWS = 9;
export const TILE = 62;
export const BOARD_X = 18;
export const BOARD_Y = 108;

// Terrain letters used by the map strings in maps.js.
// cost: movement points to enter (Infinity = impassable). cover: hit% penalty
// for a unit standing there when shot at from range. high: ledge bonus.
// low: floods when the tide rises. heal: lantern shrine mends its keeper.
export const TERRAIN = {
  '.': { name: 'Causeway stone', cost: 1, cover: 0, fill: '#8d8574', edge: '#6f6757' },
  ',': { name: 'Wet flagstones', cost: 1, cover: 0, fill: '#7c7668', edge: '#5f594d' },
  '~': { name: 'Shallows', cost: 2, cover: 0, fill: '#2e6f7e', edge: '#235763', low: true, wet: true },
  'w': { name: 'Deep water', cost: Infinity, cover: 0, fill: '#17495e', edge: '#0f3648', wet: true },
  '#': { name: 'Reef rock', cost: Infinity, cover: 0, fill: '#4c4a52', edge: '#35333b', solid: true },
  'r': { name: 'Broken rubble', cost: 2, cover: 20, fill: '#77685a', edge: '#5b4f43' },
  '^': { name: 'Lamp ledge', cost: 2, cover: 10, fill: '#a08b62', edge: '#7d6c4b', high: true },
  '*': { name: 'Lantern shrine', cost: 1, cover: 0, fill: '#9a7f4e', edge: '#77603a', heal: 4 },
  'b': { name: 'Sunken boards', cost: 1, cover: 0, fill: '#6e5138', edge: '#543d2a', low: true },
};

// Hero classes: five keepers, each with a basic attack and one signature skill.
// range is [min, max] in Manhattan tiles. speed feeds the initiative queue.
export const HEROES = [
  { id: 'bram', name: 'Bram', cls: 'Warden', hp: 30, move: 4, speed: 5, atk: 8, range: [1, 1], hit: 90,
    skill: 'Shield Shove', skillText: 'Shove an adjacent foe 1 tile and stun it for its next activation.',
    color: '#e8b64c', cloak: '#7a4a21', glyph: 'W' },
  { id: 'sela', name: 'Sela', cls: 'Harpooner', hp: 22, move: 5, speed: 7, atk: 7, range: [2, 3], hit: 85,
    skill: 'Reel In', skillText: 'Harpoon a foe at range 2-3 and drag it 1 tile toward Sela.',
    color: '#4fc3c7', cloak: '#1f5f66', glyph: 'H' },
  { id: 'odo', name: 'Odo', cls: 'Tidecaller', hp: 19, move: 4, speed: 6, atk: 9, range: [2, 3], hit: 80,
    skill: 'Riptide', skillText: 'A wave hits the target tile and every foe beside it for 5.',
    color: '#7d9bff', cloak: '#31457e', glyph: 'T' },
  { id: 'mira', name: 'Mira', cls: 'Mender', hp: 20, move: 5, speed: 8, atk: 5, range: [1, 2], hit: 85,
    skill: 'Kindle', skillText: 'Restore 10 HP to an ally within 3 tiles (or herself).',
    color: '#f2e3b3', cloak: '#8a6d2f', glyph: 'M' },
  { id: 'pip', name: 'Pip', cls: 'Lantern Runner', hp: 21, move: 7, speed: 10, atk: 6, range: [1, 1], hit: 92,
    skill: 'Slip Away', skillText: 'Strike, then dash up to 3 tiles for free. +4 damage from behind a flank.',
    color: '#ff9d5c', cloak: '#7e3c1c', glyph: 'R' },
];

// The drowned: what climbs out of the water when the bell tolls.
export const FOES = {
  husk: { cls: 'Drowned Husk', hp: 16, move: 4, speed: 4, atk: 6, range: [1, 1], hit: 80,
    color: '#9db38a', cloak: '#43503c', glyph: 'h', note: 'Slow, sodden, relentless.' },
  spitter: { cls: 'Brine Spitter', hp: 13, move: 4, speed: 6, atk: 6, range: [2, 3], hit: 78,
    color: '#b7d96b', cloak: '#4d6428', glyph: 's', note: 'Spits brine from the shallows.' },
  wraith: { cls: 'Tide Wraith', hp: 15, move: 6, speed: 9, atk: 7, range: [1, 1], hit: 88,
    color: '#c9b8ff', cloak: '#4a3a75', glyph: 'w', note: 'Drifts over water as if it were stone.', ghost: true },
  brute: { cls: 'Reef Brute', hp: 34, move: 3, speed: 3, atk: 10, range: [1, 1], hit: 75,
    color: '#d98a6b', cloak: '#5e3524', glyph: 'B', note: 'Its slam shakes every tile beside it.', big: true },
  bell: { cls: 'Mother of the Bell', hp: 46, move: 3, speed: 5, atk: 9, range: [1, 2], hit: 82,
    color: '#e6d7ff', cloak: '#3a2a5e', glyph: 'Ω', note: 'She tolls, and the tide answers.', big: true, boss: true },
};

export const TIDE_EVERY = 3;      // rounds between tide rises
export const ACTIONS_PER_TURN = 2; // move + act, act + move, or move twice

// main.js — Causeway of Lanterns: five keepers, three crossings, one rising tide.
// Orchestrates actions, animation, enemy turns and the screenshot scenes.
import { COLS, ROWS } from './config.js';
import { newCampaign, startBattle, activeUnit, unitAt, terrainAt, advanceQueue, checkEnd, addFloater, logLine, heroesAlive } from './state.js';
import { reachableTiles, pathTo, rangeTiles, inRange } from './pathfinding.js';
import { attackPreview, strike, burst } from './combat.js';
import { planEnemyTurn } from './ai.js';
import { drawBoard } from './render.js';
import { drawTopBar, drawSidePanel, drawOverlay } from './ui.js';
import { attachInput } from './input.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const shot = params.get('shot');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let campaign = newCampaign(seed);
let state = startBattle(campaign);
let screen = 'title';
let helpReturn = 'title';
let frozen = false;

function refreshView() {
  const u = activeUnit(state);
  const view = { moveTiles: null, rangeTiles: null, skillTiles: null, path: null, pathFrom: null };
  if (u && u.side === 'hero' && state.phase === 'player' && u.ap > 0 && !state.busy) {
    view.moveTiles = state.slipMove ? reachableTiles(state, { ...u, move: 3 }) : reachableTiles(state, u);
    view.rangeTiles = rangeTiles(state, u);
    if (state.mode === 'skill') view.skillTiles = skillTargets(u).map((t) => ({ x: t.x, y: t.y }));
    if (state.hover && view.moveTiles.has(state.hover.x + ',' + state.hover.y)) {
      view.path = pathTo(view.moveTiles.get(state.hover.x + ',' + state.hover.y));
      view.pathFrom = { x: u.x, y: u.y };
    }
  }
  state.view = view;
  updatePreview();
}

// Who/what the active hero's skill can be aimed at right now.
function skillTargets(u) {
  const d = (t) => Math.abs(u.x - t.x) + Math.abs(u.y - t.y);
  switch (u.cls) {
    case 'Warden': case 'Lantern Runner':
      return state.units.filter((t) => t.alive && t.side === 'foe' && d(t) === 1);
    case 'Harpooner': case 'Tidecaller':
      return state.units.filter((t) => t.alive && t.side === 'foe' && d(t) >= 2 && d(t) <= 3);
    case 'Mender':
      return state.units.filter((t) => t.alive && t.side === 'hero' && d(t) <= 3);
    default: return [];
  }
}

function updatePreview() {
  state.preview = null;
  const u = activeUnit(state);
  if (!u || u.side !== 'hero' || !state.hover) return;
  const target = unitAt(state, state.hover.x, state.hover.y);
  if (!target || target.id === u.id) return;
  if (state.mode === 'skill' && skillTargets(u).some((t) => t.id === target.id)) {
    const lines = {
      Warden: ['Shield Shove', '4 damage · push 1 · STUN', ['guaranteed — no roll', 'stunned foes lose their next turn']],
      Harpooner: ['Reel In', 'strike, then drag 1 tile closer', ['uses the attack roll below']],
      Tidecaller: ['Riptide', '5 damage to target + adjacent foes', ['guaranteed splash — mind the cluster']],
      Mender: ['Kindle', 'restore 10 HP', ['a lit lantern mends what water broke']],
      'Lantern Runner': ['Slip Away', 'strike, then dash 3 tiles free', ['flanking adds +4 damage']],
    }[u.cls];
    const usesRoll = u.cls === 'Harpooner' || u.cls === 'Lantern Runner';
    const base = usesRoll && target.side === 'foe' ? attackPreview(state, u, target) : null;
    state.preview = { title: lines[0] + ' → ' + target.name, line: lines[1] + (base ? `  ·  ${base.hit}% for ${base.dmg}` : ''),
      notes: lines[2].concat(base ? base.notes : []), kills: base ? base.kills : false };
    return;
  }
  if (target.side === 'foe' && inRange(u, target)) {
    const p = attackPreview(state, u, target);
    state.preview = { title: u.name + ' strikes ' + target.name + ' (' + target.hp + ' HP)',
      line: p.hit + '% to hit · ' + p.dmg + ' damage · crit on ≤10 (+4)', notes: p.notes, kills: p.kills };
  }
}

async function animateMove(unit, path) {
  for (const step of path) {
    unit.face = step.x >= unit.x ? 1 : -1;
    unit.x = step.x; unit.y = step.y;
    sfx.step();
    await wait(150);
  }
}

async function heroMove(tile) {
  const u = activeUnit(state);
  const node = state.view.moveTiles && state.view.moveTiles.get(tile.x + ',' + tile.y);
  if (!node) return;
  state.busy = true; refreshView();
  await animateMove(u, pathTo(node));
  if (state.slipMove) { state.slipMove = false; logLine(state, u.name + ' slips away into the lantern-light.'); }
  else u.ap--;
  state.busy = false;
  afterAction();
}

async function heroAttack(target) {
  const u = activeUnit(state);
  state.busy = true; u.ap--; refreshView();
  sfx.swing(); await wait(180);
  const res = strike(state, u, target);
  res.hit ? sfx.hit() : sfx.miss();
  if (target.boss && !target.alive) sfx.bell();
  state.shake = Math.max(state.shake, res.hit ? 4 : 1);
  await wait(420);
  state.busy = false;
  afterAction();
}

function pushUnit(unit, dx, dy) {
  const nx = unit.x + dx, ny = unit.y + dy;
  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false;
  if (unitAt(state, nx, ny)) return false;
  const t = terrainAt(state, nx, ny);
  if (t.solid || (t.cost === Infinity && !unit.ghost)) return false;
  unit.x = nx; unit.y = ny;
  return true;
}

async function heroSkill(target) {
  const u = activeUnit(state);
  state.busy = true; u.ap--; refreshView();
  if (u.cls === 'Warden') {
    sfx.swing(); await wait(160);
    target.hp -= 4; target.flash = 1; target.stunned = true;
    addFloater(state, target, '-4 SHOVED · STUNNED', '#ffe28a');
    pushUnit(target, Math.sign(target.x - u.x), Math.sign(target.y - u.y));
    logLine(state, u.name + ' shoves ' + target.name + ' back, stunned.');
    if (target.hp <= 0) { target.hp = 0; target.alive = false; state.kills++; burst(state, target, target.color); }
    sfx.hit();
  } else if (u.cls === 'Harpooner') {
    sfx.swing(); await wait(180);
    const res = strike(state, u, target);
    res.hit ? sfx.hit() : sfx.miss();
    if (res.hit && target.alive) {
      const dx = Math.sign(u.x - target.x), dy = Math.sign(u.y - target.y);
      if (Math.abs(u.x - target.x) >= Math.abs(u.y - target.y)) pushUnit(target, dx, 0); else pushUnit(target, 0, dy);
      addFloater(state, target, 'REELLED IN', '#9fe8ff');
      logLine(state, u.name + ' reels ' + target.name + ' closer.');
    }
  } else if (u.cls === 'Tidecaller') {
    sfx.tide(); await wait(200);
    const caught = state.units.filter((t) => t.alive && t.side === 'foe' &&
      Math.abs(t.x - target.x) + Math.abs(t.y - target.y) <= 1);
    for (const t of caught) {
      t.hp -= 5; t.flash = 1; addFloater(state, t, '-5 riptide', '#9fd8ff'); burst(state, t, '#7d9bff', 8);
      if (t.hp <= 0) { t.hp = 0; t.alive = false; state.kills++; }
    }
    state.shake = Math.max(state.shake, 5);
    logLine(state, u.name + "'s riptide crashes over " + caught.length + ' drowned.');
  } else if (u.cls === 'Mender') {
    sfx.heal(); await wait(220);
    target.hp = Math.min(target.maxHp, target.hp + 10);
    addFloater(state, target, '+10 kindled', '#ffd97a'); burst(state, target, '#ffd97a', 10);
    logLine(state, u.name + ' kindles ' + target.name + ' back to ' + target.hp + ' HP.');
  } else if (u.cls === 'Lantern Runner') {
    sfx.swing(); await wait(160);
    const res = strike(state, u, target);
    res.hit ? sfx.hit() : sfx.miss();
    await wait(300);
    state.busy = false;
    if (!checkEnd(state)) { state.slipMove = true; state.mode = 'move'; state.message = 'Pip dashes — pick a tile within 3.'; }
    afterAction(true);
    return;
  }
  await wait(420);
  state.busy = false;
  afterAction();
}

function afterAction(keepTurn = false) {
  if (checkEnd(state)) return finishBattle();
  const u = activeUnit(state);
  refreshView();
  if (!keepTurn && u && u.side === 'hero' && u.ap <= 0 && !state.slipMove) {
    setTimeout(() => { if (screen === 'battle') endActivation(); }, 350);
  }
}

function finishBattle() {
  campaign.heroHp = state.units.filter((u) => u.side === 'hero').map((u) => u.hp);
  if (state.phase === 'won') {
    sfx.win();
    screen = campaign.mapIndex >= 2 ? 'complete' : 'won';
  } else { sfx.lose(); screen = 'lost'; }
}

function nextBattle() {
  if (screen === 'won') {
    campaign.mapIndex++;
    campaign.heroHp = campaign.heroHp.map((hp, i) => Math.min(999, (hp <= 0 ? 6 : hp) + 8));
    state = startBattle(campaign);
    logLine(state, '— ' + state.map.name + ' —');
  } else {
    campaign = newCampaign(seed + Math.floor(Math.random() * 100000));
    state = startBattle(campaign);
  }
  screen = 'battle';
  refreshView();
  maybeRunEnemies();
}

function endActivation() {
  if (screen !== 'battle' || state.busy) return;
  state.slipMove = false;
  state.queue.shift();
  const roundBefore = state.round;
  advanceQueue(state);
  if (state.round !== roundBefore) sfx.tide();
  refreshView();
  const u = activeUnit(state);
  if (u && u.ap <= 0 && u.side === 'hero') setTimeout(() => endActivation(), 800);
  maybeRunEnemies();
}

let enemyRunning = false;
async function maybeRunEnemies() {
  if (enemyRunning || frozen) return;
  enemyRunning = true;
  while (screen === 'battle' && state.phase === 'enemy' && !checkEnd(state)) {
    const foe = activeUnit(state);
    state.busy = true; refreshView();
    await wait(480);
    if (foe.ap > 0) {
      for (const step of planEnemyTurn(state, foe)) {
        if (screen !== 'battle') break;
        if (step.type === 'move') await animateMove(foe, step.path);
        else if (step.type === 'attack') {
          const target = state.units.find((u) => u.id === step.targetId && u.alive);
          if (target) { sfx.swing(); await wait(170); const r = strike(state, foe, target); r.hit ? sfx.hit() : sfx.miss(); state.shake = Math.max(state.shake, r.hit ? 4 : 1); await wait(400); }
        } else if (step.type === 'slam') {
          sfx.bell(); state.shake = 8;
          for (const h of heroesAlive(state).filter((h) => Math.abs(h.x - foe.x) + Math.abs(h.y - foe.y) === 1)) {
            h.hp -= 6; h.flash = 1; addFloater(state, h, '-6 SLAM', '#ffb74d');
            if (h.hp <= 0) { h.hp = 0; h.alive = false; }
          }
          logLine(state, foe.name + ' slams the stones — everyone beside it reels.');
          await wait(520);
        } else if (step.type === 'toll') {
          sfx.bell(); state.shake = 7;
          for (const h of heroesAlive(state).filter((h) => Math.abs(h.x - foe.x) + Math.abs(h.y - foe.y) <= 2)) {
            h.hp -= 5; h.flash = 1; addFloater(state, h, '-5 THE BELL TOLLS', '#e6d7ff');
            pushUnit(h, Math.sign(h.x - foe.x), Math.sign(h.y - foe.y));
            if (h.hp <= 0) { h.hp = 0; h.alive = false; }
          }
          logLine(state, 'The Mother tolls — the sound itself shoves the keepers back.');
          await wait(560);
        }
        if (checkEnd(state)) break;
      }
    }
    state.busy = false;
    if (checkEnd(state)) { finishBattle(); break; }
    state.queue.shift();
    const roundBefore = state.round;
    advanceQueue(state);
    if (state.round !== roundBefore) sfx.tide();
    refreshView();
    const u = activeUnit(state);
    if (u && u.side === 'hero' && u.ap <= 0) setTimeout(() => endActivation(), 800);
  }
  enemyRunning = false;
  refreshView();
}

function onClick(tile) {
  if (screen === 'title') { screen = 'battle'; sfx.select(); refreshView(); maybeRunEnemies(); return; }
  if (screen === 'help') { screen = helpReturn; return; }
  if (screen !== 'battle') { nextBattle(); return; }
  if (!tile || state.phase !== 'player' || state.busy) return;
  const u = activeUnit(state);
  if (!u || u.ap <= 0) return;
  state.cursor = tile;
  const clicked = unitAt(state, tile.x, tile.y);
  if (state.slipMove) { if (!clicked) heroMove(tile); return; }
  if (state.mode === 'skill' && clicked && skillTargets(u).some((t) => t.id === clicked.id)) { heroSkill(clicked); return; }
  if (clicked && clicked.side === 'foe' && inRange(u, clicked)) { heroAttack(clicked); return; }
  if (clicked && clicked.side === 'hero') { state.hoverUnitId = clicked.id; sfx.select(); return; }
  if (!clicked) heroMove(tile);
}

function onHover(tile) {
  state.hover = tile;
  const u = tile && unitAt(state, tile.x, tile.y);
  state.hoverUnitId = u ? u.id : null;
  if (tile) state.cursor = tile;
  refreshView();
}

function onButton(id) {
  if (screen !== 'battle') return;
  if (id === 'end') { endActivation(); return; }
  state.mode = id; sfx.select(); refreshView();
}

function onKey(k) {
  if (k === 'h') { if (screen === 'help') screen = helpReturn; else { helpReturn = screen; screen = 'help'; } return; }
  if (k === 'm') { toggleMute(); return; }
  if (screen === 'title' && (k === 'enter' || k === ' ')) { onClick(null); return; }
  if (screen !== 'battle') { if (k === 'enter' || k === ' ') onClick(null); return; }
  const c = state.cursor;
  if (k === 'arrowup' || k === 'w') c.y = Math.max(0, c.y - 1);
  else if (k === 'arrowdown' || k === 's') c.y = Math.min(ROWS - 1, c.y + 1);
  else if (k === 'arrowleft' || k === 'a') c.x = Math.max(0, c.x - 1);
  else if (k === 'arrowright' || k === 'd') c.x = Math.min(COLS - 1, c.x + 1);
  else if (k === 'enter') { onClick({ ...c }); return; }
  else if (k === '1') state.mode = 'move';
  else if (k === '2') state.mode = 'attack';
  else if (k === '3') state.mode = 'skill';
  else if (k === ' ') { endActivation(); return; }
  else if (k === 'escape') state.mode = 'move';
  else if (k === 'r') { campaign = newCampaign(seed); state = startBattle(campaign); screen = 'battle'; }
  else return;
  state.hover = { ...c };
  onHover({ ...c });
}

attachInput(canvas, { onClick, onHover, onButton, onKey });

// ---- screenshot scenes: real mid-battle states, frozen for the camera ----
function place(name, x, y, hp) {
  const u = state.units.find((v) => v.name === name || v.cls === name);
  if (u) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp != null) u.hp = hp; }
  return u;
}
function setActive(name, mode, hover) {
  const u = state.units.find((v) => v.name === name || v.cls === name);
  state.queue = [u.id, ...state.queue.filter((id) => id !== u.id)];
  state.activeId = u.id; u.ap = 2; state.selected = u.id;
  state.phase = 'player'; state.mode = mode; state.hover = hover; state.cursor = hover || { x: u.x, y: u.y };
  state.hoverUnitId = hover ? (unitAt(state, hover.x, hover.y) || {}).id : null;
  refreshView();
}
function setupShot(name) {
  frozen = true;
  screen = 'battle';
  if (name === 'cover') {
    place('Bram', 5, 2); place('Sela', 3, 2); place('Odo', 2, 6); place('Mira', 3, 5); place('Pip', 5, 6);
    place('Drowned Husk', 6, 2, 11); // wading in the shallows, flanked by Bram
    const husks = state.units.filter((u) => u.cls === 'Drowned Husk');
    husks[1].x = 8; husks[1].px = 8; husks[1].y = 5; husks[1].py = 5; husks[1].hp = 16;
    husks[2].x = 7; husks[2].px = 7; husks[2].y = 7; husks[2].py = 7;
    state.round = 2; state.tideIn = 2;
    state.message = 'Sela lines up a harpoon shot — flanked and wading, 98% to hit.';
    logLine(state, 'Pip darts up the causeway and marks the husk.');
    logLine(state, 'Bram pins the husk in the shallows. The tide mutters.');
    setActive('Sela', 'attack', { x: 6, y: 2 });
  } else if (name === 'skill') {
    campaign.mapIndex = 1; state = startBattle(campaign);
    place('Bram', 7, 4); place('Sela', 4, 2); place('Odo', 4, 6); place('Mira', 5, 4); place('Pip', 6, 7);
    place('Reef Brute', 8, 4, 27);
    state.round = 3; state.tideIn = 1;
    state.message = 'Bram faces the Reef Brute as the tide is about to rise.';
    logLine(state, 'The chapel bell rings under the water.');
    logLine(state, 'Mira kindles Bram back to his feet.');
    setActive('Bram', 'skill', { x: 8, y: 4 });
  } else if (name === 'bell') {
    campaign.mapIndex = 2; state = startBattle(campaign);
    place('Bram', 6, 4, 24); place('Sela', 5, 2); place('Odo', 4, 6); place('Mira', 5, 5); place('Pip', 7, 6, 15);
    place('Mother of the Bell', 9, 4, 31);
    state.round = 4; state.tideIn = 2; state.kills = 11;
    state.message = 'The Mother of the Bell tolls — keepers, hold your footing!';
    logLine(state, 'The bell tolls. The steps shudder.');
    logLine(state, 'Odo calls the riptide up the stair.');
    setActive('Odo', 'skill', { x: 9, y: 4 });
    // Odo at (4,6) is too far for riptide range; step him into range for the shot
    place('Odo', 7, 5); setActive('Odo', 'skill', { x: 9, y: 4 });
  } else if (name === 'victory') {
    campaign.mapIndex = 2; state = startBattle(campaign);
    place('Bram', 8, 4, 18); place('Sela', 7, 3); place('Odo', 7, 6); place('Mira', 8, 5); place('Pip', 9, 6, 12);
    for (const f of state.units.filter((u) => u.side === 'foe')) { f.alive = false; f.hp = 0; }
    state.round = 6; state.kills = 20; state.phase = 'won';
    state.message = 'Silence, at last, on the bell tower steps.';
    screen = 'complete';
    refreshView();
  }
  state.time = 2.35;
}
if (shot) setupShot(shot); else refreshView();

// ---- frame loop ----
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) {
    state.time += dt;
    for (const u of state.units) {
      u.px += (u.x - u.px) * Math.min(1, dt * 9);
      u.py += (u.y - u.py) * Math.min(1, dt * 9);
      u.flash = Math.max(0, u.flash - dt * 2.2);
      u.lunge = Math.max(0, u.lunge - dt * 3.2);
    }
    for (const f of state.floaters) f.t += dt;
    state.floaters = state.floaters.filter((f) => f.t < 1.5);
    for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3.2 * dt; }
    state.particles = state.particles.filter((p) => p.t < p.life);
    state.shake = Math.max(0, state.shake - dt * 26);
  }
  ctx.save();
  if (state.shake > 0.2) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawBoard(ctx, state);
  ctx.restore();
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  if (screen !== 'battle') drawOverlay(ctx, state, screen);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

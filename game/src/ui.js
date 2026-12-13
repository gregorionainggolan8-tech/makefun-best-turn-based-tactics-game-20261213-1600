// ui.js — top bar, turn-order queue, unit card, damage preview, log, overlays.
import { COLS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { activeUnit, heroesAlive, foesAlive } from './state.js';
import { roundRect, drawLantern } from './render.js';

export const buttons = []; // rebuilt every frame: {id, x, y, w, h}
const PANEL_X = BOARD_X + COLS * TILE + 22;
const PANEL_W = 1280 - PANEL_X - 16;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,26,38,0.92)'; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,94,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function wrap(ctx, text, x, y, maxW, lineH, maxLines = 3) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH); lines++; line = '';
      if (lines >= maxLines) return lines;
    }
    line += w + ' ';
  }
  if (line.trim() && lines < maxLines) { ctx.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return lines;
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,30,0.94)'; ctx.fillRect(0, 0, 1280, 92);
  ctx.strokeStyle = 'rgba(255,200,94,0.5)'; ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(1280, 92); ctx.stroke();
  drawLantern(ctx, 44, 46, state.time, 1.5);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 33px Georgia';
  ctx.fillText('Causeway of Lanterns', 76, 42);
  ctx.fillStyle = '#bcd6e2'; ctx.font = '16px Georgia';
  ctx.fillText(state.map.name + ' — ' + state.message, 78, 70);
  // round / tide / forces, right side
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px Georgia';
  ctx.fillText('Round ' + state.round, 1256, 36);
  ctx.fillStyle = state.tideIn === 1 ? '#8fe3ff' : '#bcd6e2'; ctx.font = '16px Verdana';
  ctx.fillText(state.tideIn === 1 ? '≈ TIDE RISES after this round!' : 'Tide rises in ' + state.tideIn + ' rounds', 1256, 60);
  ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 15px Verdana';
  ctx.fillText('Keepers ' + heroesAlive(state).length + '  vs  Drowned ' + foesAlive(state).length, 1256, 82);
  ctx.textAlign = 'left';
}

// The initiative queue: who acts now, who is next, with HP at a glance.
function drawQueue(ctx, state, y) {
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px Georgia';
  ctx.fillText('TURN ORDER', PANEL_X + 14, y + 18);
  const ids = state.queue.slice(0, 9);
  ids.forEach((id, i) => {
    const u = state.units.find((v) => v.id === id);
    if (!u) return;
    const cx = PANEL_X + 38 + i * 52, cy = y + 52;
    ctx.fillStyle = i === 0 ? 'rgba(255,200,94,0.30)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, cx - 23, cy - 26, 46, 58, 9); ctx.fill();
    ctx.strokeStyle = i === 0 ? '#ffc85e' : u.side === 'hero' ? 'rgba(255,200,94,0.55)' : 'rgba(177,140,255,0.6)';
    ctx.lineWidth = i === 0 ? 2.6 : 1.4; ctx.stroke();
    ctx.fillStyle = u.cloak; ctx.beginPath(); ctx.arc(cx, cy - 6, 13, 0, 7); ctx.fill();
    ctx.fillStyle = u.color; ctx.fillRect(cx - 13, cy + 2, 26, 4);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(u.glyph, cx, cy - 1);
    ctx.font = 'bold 10px Verdana'; ctx.fillStyle = '#dcebf2';
    ctx.fillText(u.side === 'hero' ? u.name : u.cls.split(' ').pop(), cx, cy + 18);
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(cx - 18, cy + 22, 36, 5);
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? '#7ed957' : '#ff6b5e';
    ctx.fillRect(cx - 18, cy + 22, 36 * Math.max(0, u.hp / u.maxHp), 5);
    ctx.textAlign = 'left';
    if (i < ids.length - 1) { ctx.fillStyle = '#8fb4c4'; ctx.font = 'bold 13px Verdana'; ctx.fillText('›', cx + 24, cy); }
  });
  return y + 96;
}

function drawUnitCard(ctx, state, y) {
  const u = state.units.find((v) => v.id === (state.hoverUnitId || state.selected || state.activeId));
  if (!u) return y;
  panel(ctx, PANEL_X, y, PANEL_W, 118);
  ctx.fillStyle = u.cloak; ctx.beginPath(); ctx.arc(PANEL_X + 34, y + 38, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = u.color; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(u.glyph, PANEL_X + 34, y + 46); ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 21px Georgia';
  ctx.fillText(u.name === u.cls ? u.cls : u.name + ' — ' + u.cls, PANEL_X + 70, y + 32);
  ctx.fillStyle = '#dcebf2'; ctx.font = '14.5px Verdana';
  ctx.fillText(`HP ${u.hp}/${u.maxHp}   Move ${u.move}   Range ${u.range[0]}-${u.range[1]}   Atk ${u.atk}   Hit ${u.hit}%   Speed ${u.speed}`, PANEL_X + 70, y + 56);
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(PANEL_X + 70, y + 64, PANEL_W - 92, 9);
  ctx.fillStyle = u.hp / u.maxHp > 0.35 ? '#7ed957' : '#ff6b5e';
  ctx.fillRect(PANEL_X + 70, y + 64, (PANEL_W - 92) * Math.max(0, u.hp / u.maxHp), 9);
  ctx.fillStyle = '#bcd6e2'; ctx.font = 'italic 14px Georgia';
  wrap(ctx, u.skill ? '✦ ' + u.skill + ': ' + u.skillText : u.note, PANEL_X + 16, y + 96, PANEL_W - 32, 17, 1);
  return y + 128;
}

// The damage preview: exactly what will happen, and why it might not.
function drawPreview(ctx, state, y) {
  const p = state.preview;
  panel(ctx, PANEL_X, y, PANEL_W, 104);
  if (!p) {
    ctx.fillStyle = '#8fb4c4'; ctx.font = 'italic 15px Georgia';
    wrap(ctx, state.phase === 'enemy' ? 'The drowned are moving…' :
      'Blue tiles: move (cost shown). Red tiles: weapon range. Hover a foe for the damage preview.', PANEL_X + 16, y + 30, PANEL_W - 32, 20, 3);
    return y + 114;
  }
  ctx.fillStyle = '#ffb3a7'; ctx.font = 'bold 19px Georgia';
  ctx.fillText(p.title, PANEL_X + 16, y + 28);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Verdana';
  ctx.fillText(p.line, PANEL_X + 16, y + 54);
  ctx.fillStyle = '#bcd6e2'; ctx.font = '14px Verdana';
  wrap(ctx, p.notes.length ? p.notes.join(' · ') : 'clean shot, no modifiers', PANEL_X + 16, y + 78, PANEL_W - 32, 17, 1);
  if (p.kills) { ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 15px Verdana'; ctx.fillText('☠ This strike can finish it!', PANEL_X + 16, y + 98); }
  return y + 114;
}

function drawButtons(ctx, state, y) {
  const active = activeUnit(state);
  const mine = state.phase === 'player' && active && !state.busy;
  const defs = [
    { id: 'move', label: '1 Move', on: state.mode === 'move' },
    { id: 'attack', label: '2 Attack', on: state.mode === 'attack' },
    { id: 'skill', label: '3 ' + (active && active.skill ? active.skill : 'Skill'), on: state.mode === 'skill' },
    { id: 'end', label: 'Space: End turn', on: false },
  ];
  const bw = (PANEL_W - 30) / 2;
  defs.forEach((d, i) => {
    const x = PANEL_X + (i % 2) * (bw + 10), by = y + Math.floor(i / 2) * 46;
    ctx.fillStyle = d.on ? 'rgba(255,200,94,0.85)' : mine ? 'rgba(38,70,92,0.95)' : 'rgba(30,42,54,0.8)';
    roundRect(ctx, x, by, bw, 38, 9); ctx.fill();
    ctx.strokeStyle = d.on ? '#ffe9a8' : 'rgba(140,190,215,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = d.on ? '#3a2a08' : '#dcebf2'; ctx.font = 'bold 15.5px Verdana'; ctx.textAlign = 'center';
    ctx.fillText(d.label, x + bw / 2, by + 25); ctx.textAlign = 'left';
    if (mine) buttons.push({ id: d.id, x, y: by, w: bw, h: 38 });
  });
  return y + 98;
}

function drawLog(ctx, state, y) {
  panel(ctx, PANEL_X, y, PANEL_W, 720 - y - 44);
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 14px Georgia';
  ctx.fillText('BATTLE LOG', PANEL_X + 14, y + 20);
  ctx.font = '13.5px Verdana'; ctx.fillStyle = '#c4dbe6';
  const lines = state.campaign.log.slice(-6);
  lines.forEach((l, i) => wrap(ctx, '· ' + l, PANEL_X + 14, y + 42 + i * 19, PANEL_W - 28, 16, 1));
}

export function drawSidePanel(ctx, state) {
  buttons.length = 0;
  let y = BOARD_Y - 6;
  panel(ctx, PANEL_X, y, PANEL_W, 100);
  y = drawQueue(ctx, state, y) + 10;
  y = drawUnitCard(ctx, state, y) + 2;
  y = drawPreview(ctx, state, y) + 2;
  y = drawButtons(ctx, state, y) + 4;
  drawLog(ctx, state, y);
  // bottom hint strip under the board
  ctx.fillStyle = 'rgba(8,20,30,0.92)'; ctx.fillRect(0, 684, 1280, 36);
  ctx.fillStyle = '#a9c8d6'; ctx.font = '14px Verdana';
  ctx.fillText('Click a blue tile to move · click a foe in range to strike · 1/2/3 mode · WASD/arrows cursor · Enter confirm · Space end turn · H help · M mute · R restart', 18, 707);
}

export function drawOverlay(ctx, state, screen) {
  ctx.fillStyle = 'rgba(5,14,22,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 96, 700, 528);
  ctx.textAlign = 'center';
  if (screen === 'title') {
    drawLantern(ctx, 640, 196, state.time, 2.4);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 52px Georgia';
    ctx.fillText('Causeway of Lanterns', 640, 292);
    ctx.fillStyle = '#dcebf2'; ctx.font = '19px Georgia';
    wrap(ctx, 'Five lantern-keepers cross a drowned causeway in three battles. The tide rises every 3 rounds and floods the low ground — plan your footing, flank for sure hits, and silence the Mother of the Bell.', 640, 330, 560, 26, 4);
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 21px Verdana';
    ctx.fillText('Click or press Enter to light the first lantern', 640, 470);
    ctx.fillStyle = '#a9c8d6'; ctx.font = '15px Verdana';
    ctx.fillText('Mouse + keyboard · 2 actions per keeper · turn order by speed · H for help', 640, 506);
  } else if (screen === 'help') {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 36px Georgia';
    ctx.fillText('How to keep the lanterns lit', 640, 152);
    ctx.textAlign = 'left'; ctx.fillStyle = '#dcebf2'; ctx.font = '17px Verdana';
    const lines = [
      '• Turn order (top right) runs by Speed; the lit keeper acts now.',
      '• Each activation: 2 actions — move, attack, or skill, in any order.',
      '• Blue tiles show move cost. Shallows cost 2; deep water is impassable.',
      '• Red tiles are weapon range. Hover a foe: hit %, damage, and why.',
      '• Cover (rubble) -20% to be hit at range. High ledge +10% hit, +2 dmg.',
      '• An ally beside your target flanks it: +15% hit (Pip deals +4).',
      '• Lantern shrines mend 4 HP at round start. The tide floods low tiles',
      '   every 3 rounds — ≈ marks tiles about to drown.',
      '• Skills: shove+stun, reel-in, riptide splash, kindle heal, slip away.',
      '• Win each crossing by defeating every drowned thing. Wounds carry',
      '   over (mended a little between battles).',
      '',
      'Keys: 1/2/3 mode · WASD/arrows + Enter · Space end turn · Esc cancel',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 348, 196 + i * 29));
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 18px Verdana';
    ctx.fillText('Press H or click to return', 640, 592);
  } else { // won / lost / campaign complete
    const won = screen === 'won' || screen === 'complete';
    drawLantern(ctx, 640, 200, state.time, 2.2);
    ctx.fillStyle = won ? '#ffe9a8' : '#ff9d8a'; ctx.font = 'bold 48px Georgia';
    ctx.fillText(screen === 'complete' ? 'The causeway burns bright' : won ? 'Crossing held!' : 'The lanterns go out…', 640, 300);
    ctx.fillStyle = '#dcebf2'; ctx.font = '19px Georgia';
    const text = screen === 'complete'
      ? 'The Mother of the Bell is silent, the tide turns, and five small flames walk home across the water.'
      : won ? 'The drowned sink back. The next crossing waits — wounds mended a little on the way.'
      : 'The water closes over the stones. Light them again and try a different footing.';
    wrap(ctx, text, 640, 340, 520, 27, 3);
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 20px Verdana';
    ctx.fillText('Rounds: ' + state.round + '   ·   Drowned defeated: ' + state.kills, 640, 448);
    ctx.fillText(screen === 'complete' || screen === 'lost' ? 'Click or press Enter for a new campaign' : 'Click or press Enter for the next crossing', 640, 500);
  }
  ctx.textAlign = 'left';
}

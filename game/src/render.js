// render.js — the board: drowned stone, lantern light, and unit silhouettes.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, TERRAIN } from './config.js';
import { tileHash } from './rng.js';

export const tileCenter = (x, y) => ({ cx: BOARD_X + (x + 0.5) * TILE, cy: BOARD_Y + (y + 0.5) * TILE });

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { roundRect };

function drawTerrainTile(ctx, state, x, y) {
  const ch = state.grid[y][x];
  const t = TERRAIN[ch];
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = t.fill;
  ctx.fillRect(px, py, TILE, TILE);
  if ((x + y) % 2 === 0 && !t.wet) { ctx.fillStyle = 'rgba(255,246,220,0.06)'; ctx.fillRect(px, py, TILE, TILE); }
  // deterministic speckle so stone and sand never look flat
  for (let i = 0; i < 5; i++) {
    const hx = tileHash(x, y, i * 3 + 1), hy = tileHash(x, y, i * 3 + 2);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.10)';
    ctx.beginPath(); ctx.ellipse(px + 6 + hx * (TILE - 12), py + 6 + hy * (TILE - 12), 3 + hx * 5, 2 + hy * 3, hx * 3, 0, 7); ctx.fill();
  }
  if (t.wet) { // drifting wave arcs
    ctx.strokeStyle = 'rgba(190,235,245,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const off = ((state.time * 14 + tileHash(x, y, i) * 40) % 26) - 13;
      const wy = py + 16 + i * 26 + Math.sin(state.time * 1.6 + x + i) * 2;
      ctx.beginPath(); ctx.arc(px + TILE / 2 + off, wy, 11, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }
    if (ch === '~') { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(px, py + TILE - 8, TILE, 4); }
  }
  if (ch === '#') { // reef rock: a craggy polygon with a pale crown
    ctx.fillStyle = '#5d5a66';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + TILE - 8); ctx.lineTo(px + 16, py + 22); ctx.lineTo(px + 30, py + 8);
    ctx.lineTo(px + 44, py + 18); ctx.lineTo(px + TILE - 8, py + TILE - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8b8798';
    ctx.beginPath(); ctx.moveTo(px + 30, py + 8); ctx.lineTo(px + 44, py + 18); ctx.lineTo(px + 34, py + 30); ctx.lineTo(px + 22, py + 24); ctx.closePath(); ctx.fill();
  }
  if (ch === 'r') { // rubble: broken slabs that give cover
    ctx.fillStyle = '#8a7965';
    for (let i = 0; i < 4; i++) {
      const hx = tileHash(x, y, i + 9), hy = tileHash(x, y, i + 20);
      ctx.save(); ctx.translate(px + 12 + hx * 38, py + 14 + hy * 34); ctx.rotate(hx * 2);
      ctx.fillRect(-9, -5, 18, 10); ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,240,200,0.85)'; ctx.font = 'bold 11px Georgia';
    ctx.fillText('cover', px + 14, py + TILE - 6);
  }
  if (ch === '^') { // lamp ledge: raised steps
    ctx.fillStyle = '#b39d6e'; ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
    ctx.fillStyle = '#c4ac7a'; ctx.fillRect(px + 12, py + 12, TILE - 24, TILE - 24);
    ctx.fillStyle = '#6b5836'; ctx.font = 'bold 13px Georgia'; ctx.fillText('▲ high', px + 12, py + 22);
  }
  if (ch === 'b') { // sunken boards
    ctx.strokeStyle = 'rgba(40,26,14,0.55)'; ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + 4, py + i * 15); ctx.lineTo(px + TILE - 4, py + i * 15); ctx.stroke(); }
  }
  if (ch === '*') drawLantern(ctx, px + TILE - 14, py + 16, state.time, 1);
  if (t.low && state.tideIn === 1) { // the sea is about to take this tile
    const pulse = 0.55 + 0.45 * Math.sin(state.time * 5);
    ctx.fillStyle = `rgba(120,220,255,${0.25 * pulse})`; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#dff6ff'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('≈', px + TILE / 2, py + 18); ctx.textAlign = 'left';
  }
  ctx.strokeStyle = t.edge; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

export function drawLantern(ctx, cx, cy, time, s = 1) {
  const flick = 0.85 + 0.15 * Math.sin(time * 7 + cx);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34 * s);
  glow.addColorStop(0, `rgba(255,205,110,${0.55 * flick})`); glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, 34 * s, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2c18'; ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.moveTo(cx, cy + 20 * s); ctx.lineTo(cx, cy - 8 * s); ctx.stroke();
  ctx.fillStyle = '#2c2113'; roundRect(ctx, cx - 6 * s, cy - 16 * s, 12 * s, 15 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#ffd97a'; roundRect(ctx, cx - 3.6 * s, cy - 13 * s, 7.2 * s, 9 * s, 2 * s); ctx.fill();
}

function drawOverlays(ctx, state) {
  const v = state.view || {};
  if (v.moveTiles) for (const node of v.moveTiles.values()) {
    const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
    ctx.fillStyle = 'rgba(110,215,255,0.20)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = 'rgba(230,250,255,0.9)'; ctx.beginPath();
    ctx.arc(px + TILE / 2, py + TILE / 2, 3.2, 0, 7); ctx.fill();
    ctx.font = 'bold 11px Verdana'; ctx.fillStyle = '#eaf9ff';
    ctx.fillText(String(node.cost), px + TILE - 14, py + 15);
  }
  if (v.rangeTiles) for (const t of v.rangeTiles) {
    const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
    ctx.fillStyle = 'rgba(255,90,80,0.11)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(255,120,105,0.75)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
  if (v.skillTiles) for (const t of v.skillTiles) {
    const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
    ctx.fillStyle = 'rgba(190,140,255,0.30)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(215,180,255,0.9)'; ctx.lineWidth = 1.8;
    ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
  }
  if (v.path && v.path.length) {
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath();
    const from = v.pathFrom; let c = tileCenter(from.x, from.y); ctx.moveTo(c.cx, c.cy);
    for (const p of v.path) { c = tileCenter(p.x, p.y); ctx.lineTo(c.cx, c.cy); }
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(c.cx, c.cy, 6, 0, 7); ctx.fill();
  }
  if (state.hover) {
    const px = BOARD_X + state.hover.x * TILE, py = BOARD_Y + state.hover.y * TILE;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (state.cursor) {
    const px = BOARD_X + state.cursor.x * TILE, py = BOARD_Y + state.cursor.y * TILE;
    ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10); ctx.setLineDash([]);
  }
}

// One unit, drawn as a cloaked silhouette with its class's unmistakable prop.
export function drawUnit(ctx, state, u) {
  const { cx, cy } = tileCenter(u.px, u.py);
  const bob = u.ghost ? Math.sin(state.time * 2.4 + u.id) * 3 - 3 : Math.sin(state.time * 2 + u.id * 2) * 1.2;
  const s = u.big ? 1.32 : 1;
  const lungeX = u.lunge > 0 ? u.face * 9 * Math.sin(u.lunge * Math.PI) : 0;
  const x = cx + lungeX, y = cy + bob;
  const active = state.activeId === u.id && (state.phase === 'player' || state.phase === 'enemy');

  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 19 * s, 6, 0, 0, 7); ctx.fill();
  // team ring
  ctx.strokeStyle = u.side === 'hero' ? '#ffc85e' : '#b18cff';
  ctx.lineWidth = active ? 4 : 2.6;
  ctx.beginPath(); ctx.ellipse(cx, cy + 23, 21 * s, 7.5, 0, 0, 7); ctx.stroke();
  if (active) {
    const p = 0.6 + 0.4 * Math.sin(state.time * 6);
    ctx.fillStyle = `rgba(255,233,168,${p})`;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 44 * s); ctx.lineTo(cx + 8, cy - 44 * s); ctx.lineTo(cx, cy - 33 * s); ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y); ctx.scale(u.face * s, s);
  if (u.flash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.sin(u.flash * 22);
  // cloak body (wraiths trail into tatters instead of legs)
  ctx.fillStyle = u.cloak;
  ctx.beginPath();
  ctx.moveTo(-13, 22);
  if (u.ghost) { for (let i = 0; i <= 4; i++) ctx.lineTo(-13 + i * 6.5, 22 - (i % 2 ? 8 : 0)); }
  else ctx.lineTo(13, 22);
  ctx.lineTo(9, -8); ctx.quadraticCurveTo(0, -15, -9, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = u.color; ctx.fillRect(-9, 8, 18, 4); // sash in class colour
  // head
  ctx.fillStyle = u.side === 'hero' ? '#f0c8a0' : '#b9c4b2';
  ctx.beginPath(); ctx.arc(0, -16, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.beginPath(); ctx.arc(3, -17, 1.7, 0, 7); ctx.fill();
  drawProp(ctx, u);
  ctx.restore();

  // HP bar, AP pips, class glyph badge
  const bw = 40 * s, bx = cx - bw / 2, by = cy + 29;
  ctx.fillStyle = 'rgba(10,14,20,0.8)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#7ed957' : frac > 0.25 ? '#ffc85e' : '#ff6b5e';
  ctx.fillRect(bx, by, bw * frac, 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(u.hp + '', cx, by + 5); ctx.textAlign = 'left';
  if (active) for (let i = 0; i < u.ap; i++) {
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx - 8 + i * 16, cy - 38 * s, 4.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.fillStyle = u.side === 'hero' ? '#3d2c10' : '#2c1e4d';
  ctx.beginPath(); ctx.arc(cx + 20 * s, cy + 14, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = u.color; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(u.glyph, cx + 20 * s, cy + 18); ctx.textAlign = 'left';
  if (u.stunned) { ctx.fillStyle = '#ffe28a'; ctx.font = 'bold 14px Georgia'; ctx.fillText('✦ ✦', cx - 12, cy - 30 * s); }
}

function drawProp(ctx, u) {
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  switch (u.cls) {
    case 'Warden': // tower shield + short sword
      ctx.fillStyle = '#a8763e'; roundRect(ctx, 6, -12, 15, 30, 5); ctx.fill();
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 2; roundRect(ctx, 9, -9, 9, 24, 4); ctx.stroke();
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-11, 2); ctx.lineTo(-20, -14); ctx.stroke(); break;
    case 'Harpooner': // long harpoon held level
      ctx.strokeStyle = '#c8a165'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-16, 10); ctx.lineTo(19, -12); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath(); ctx.moveTo(19, -12); ctx.lineTo(12, -13); ctx.lineTo(16, -6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(240,230,200,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(-8, 14, 6, 0, 7); ctx.stroke(); break;
    case 'Tidecaller': // pointed hat + glowing orb
      ctx.fillStyle = '#31457e';
      ctx.beginPath(); ctx.moveTo(-11, -20); ctx.lineTo(2, -38); ctx.lineTo(11, -20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.arc(15, -4, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(159,216,255,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(15, -4, 9.5, 0, 7); ctx.stroke(); break;
    case 'Mender': // staff with a kindled cross-lantern
      ctx.strokeStyle = '#8a6d2f'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(13, 20); ctx.lineTo(13, -26); ctx.stroke();
      ctx.fillStyle = '#ffd97a'; ctx.fillRect(9, -34, 8, 10);
      ctx.strokeStyle = '#3a2c18'; ctx.lineWidth = 1.8; ctx.strokeRect(9, -34, 8, 10);
      ctx.fillStyle = '#fff3cf'; ctx.fillRect(11.6, -32, 2.8, 6); ctx.fillRect(10, -30.4, 6, 2.8); break;
    case 'Lantern Runner': // hood, scarf, twin daggers
      ctx.fillStyle = '#7e3c1c';
      ctx.beginPath(); ctx.arc(-1, -17, 10, Math.PI * 0.9, Math.PI * 2.05); ctx.lineTo(6, -10); ctx.lineTo(-8, -10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff9d5c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-4, -8); ctx.quadraticCurveTo(-18, -4, -21, 5); ctx.stroke();
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(19, -4); ctx.moveTo(-10, 6); ctx.lineTo(-18, 0); ctx.stroke(); break;
    case 'Drowned Husk': // hunched, seaweed hair, dragging arms
      ctx.strokeStyle = '#43503c'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(16, 16); ctx.moveTo(-8, -4); ctx.lineTo(-15, 14); ctx.stroke();
      ctx.strokeStyle = '#5d7a4a'; ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -23); ctx.quadraticCurveTo(i * 7, -14, i * 5, -7); ctx.stroke(); } break;
    case 'Brine Spitter': // swollen throat sac
      ctx.fillStyle = '#b7d96b'; ctx.beginPath(); ctx.ellipse(7, -9, 8, 10, 0.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#7ba23f'; ctx.beginPath(); ctx.arc(10, -13, 3, 0, 7); ctx.fill(); break;
    case 'Tide Wraith': // hollow eyes, reaching claws
      ctx.fillStyle = '#1c1430';
      ctx.beginPath(); ctx.arc(3, -17, 2.6, 0, 7); ctx.arc(-3, -17, 2.2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c9b8ff'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(19, -8); ctx.moveTo(19, -8); ctx.lineTo(23, -13); ctx.stroke(); break;
    case 'Reef Brute': // barnacle shoulders + reef club
      ctx.fillStyle = '#e8ded0';
      for (const [bx, by] of [[-11, -10], [10, -12], [0, -14]]) { ctx.beginPath(); ctx.arc(bx, by, 4.4, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#6e5138'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(13, 6); ctx.lineTo(24, -16); ctx.stroke();
      ctx.fillStyle = '#5d5a66'; ctx.beginPath(); ctx.arc(25, -19, 8, 0, 7); ctx.fill(); break;
    case 'Mother of the Bell': // she IS the bell
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.moveTo(-14, 16); ctx.quadraticCurveTo(-13, -18, 0, -24);
      ctx.quadraticCurveTo(13, -18, 14, 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6d2f'; ctx.fillRect(-15, 14, 30, 5);
      ctx.fillStyle = '#3a2a5e'; ctx.beginPath(); ctx.arc(0, 24, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e6d7ff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -27, 5, 0, 7); ctx.stroke(); break;
  }
}

export function drawBoard(ctx, state) {
  // sea backdrop around the causeway
  const sea = ctx.createLinearGradient(0, 0, 0, 720);
  sea.addColorStop(0, '#0d2b3d'); sea.addColorStop(0.55, '#10384c'); sea.addColorStop(1, '#0a2233');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(190,235,245,0.10)';
  for (let i = 0; i < 26; i++) {
    const wx = tileHash(i, 3, 7) * 1280, wy = tileHash(i, 8, 4) * 720;
    ctx.beginPath(); ctx.arc(wx, wy, 14 + tileHash(i, 1, 2) * 22, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = 'rgba(190,235,245,0.13)'; ctx.lineWidth = 2; ctx.stroke();
  }
  // board slab + shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 6, COLS * TILE + 16, ROWS * TILE + 18, 12); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, state, x, y);
  drawOverlays(ctx, state);
  const sorted = state.units.filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, state, u);
  // particles + floating combat text
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(BOARD_X + p.x * TILE, BOARD_Y + p.y * TILE, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const c = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.5);
    ctx.font = 'bold 19px Georgia';
    ctx.strokeStyle = 'rgba(8,12,18,0.9)'; ctx.lineWidth = 4;
    const fy = c.cy - 40 - f.t * 34;
    ctx.strokeText(f.text, c.cx, fy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, c.cx, fy);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}

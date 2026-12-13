// input.js — mouse and keyboard, translated into tile clicks and commands.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { buttons } from './ui.js';

export function tileFromEvent(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const my = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const x = Math.floor((mx - BOARD_X) / TILE), y = Math.floor((my - BOARD_Y) / TILE);
  return { mx, my, tile: x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (ev) => {
    const { tile } = tileFromEvent(canvas, ev);
    handlers.onHover(tile);
  });
  canvas.addEventListener('click', (ev) => {
    const { mx, my, tile } = tileFromEvent(canvas, ev);
    const btn = buttons.find((b) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
    if (btn) { handlers.onButton(btn.id); return; }
    handlers.onClick(tile);
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) ev.preventDefault();
    handlers.onKey(k);
  });
}

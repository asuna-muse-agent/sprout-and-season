// Keyboard + mouse input for Sprout & Season. The gardener walks with
// WASD or arrows; Space or E uses the selected tool on the plot under the
// gardener; 1-6 pick a tool; Tab cycles seeds; B opens the shop; V sells the
// basket; M mutes. Clicking a plot uses the tool there, clicking the panels
// and belt picks seeds, tools and buttons.

import { TOOLS, GARDEN } from './config.js';
import { CROP_LIST } from './crops.js';
import { plotAtPoint } from './world.js';

export function createInput() {
  return {
    keys: new Set(),
    mouse: { x: 0, y: 0, down: false },
    pressed: new Set(), // keys pressed since last consume
  };
}

/**
 * Wire listeners on the canvas. `actions` gets the callbacks the main loop
 * owns: onTool (plot index), onSelectTool (id), onCycleSeed (dir),
 * onSleep, onShop, onSell, onMute, onPause, onConfirm, onCancel.
 */
export function attachInput(canvas, input, actions) {
  const keyName = (e) => e.key.toLowerCase();

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    input.keys.add(k);
    input.pressed.add(k);
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) actions.onSelectTool(tool.id);
    if (k === 'tab') { e.preventDefault(); actions.onCycleSeed(e.shiftKey ? -1 : 1); }
    if (k === 'b') actions.onShop();
    if (k === 'v') actions.onSell();
    if (k === 'm') actions.onMute();
    if (k === 'p' || k === 'escape') actions.onPause();
    if (k === 'enter') actions.onConfirm();
    if (k === ' ' || k === 'e') actions.onUseTool();
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(keyName(e));
  });
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.mouse.down = true;
    actions.onClick(input.mouse.x, input.mouse.y);
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  return input;
}

/** Movement vector from held keys, normalised. */
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}

/** Cycle the selected seed to the next crop (any season, shop sells all). */
export function cycleSeed(state, dir) {
  const ids = CROP_LIST.map((c) => c.id);
  const at = ids.indexOf(state.selectedSeed);
  state.selectedSeed = ids[(at + dir + ids.length) % ids.length];
}

/** Plot under the mouse, or -1 when the mouse is off the garden. */
export function mousePlot(input) {
  if (input.mouse.x < GARDEN.x || input.mouse.x > GARDEN.x + GARDEN.width) return -1;
  return plotAtPoint(input.mouse.x, input.mouse.y);
}

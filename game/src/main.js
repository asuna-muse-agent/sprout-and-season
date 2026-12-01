// Sprout & Season: boot, game loop and screens.
// ?shot=cover|watering|harvest|season stages a deterministic scene and draws
// it once (for screenshots); ?seed=N picks the world seed. Otherwise the
// game runs live: title screen, play, shop, day summary, pause.

import { VIEW, GARDEN, LEFT_PANEL, RIGHT_PANEL, BOTTOM_BAR, TOOLS, STEP } from './config.js';
import { CROP_LIST } from './crops.js';
import {
  createWorld, useToolOn, sleep, stepWorld, plotAtPoint, plotX, plotY,
  seasonIndex, say,
} from './world.js';
import { buySeeds, sellBasket, basketValue } from './inventory.js';
import { render } from './render.js';
import { createInput, attachInput, moveVector, cycleSeed, mousePlot } from './input.js';
import { sounds, toggleMute, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');
const state = createWorld(seed);

// UI state: which overlay is up, what the mouse hovers.
const ui = { screen: 'title', hoverPlot: -1, shopHover: -1 };
const input = createInput();

function nearestPlotToGardener() {
  const at = plotAtPoint(state.gardener.x, state.gardener.y);
  if (at >= 0) return at;
  let best = -1;
  let bestDist = 70;
  for (let i = 0; i < state.plots.length; i += 1) {
    const dx = plotX(i) - state.gardener.x;
    const dy = plotY(i) - state.gardener.y;
    const d = Math.hypot(dx, dy);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

function useTool() {
  if (ui.screen !== 'play') return;
  if (state.selectedTool === 'sleep') {
    doSleep();
    return;
  }
  const index = nearestPlotToGardener();
  if (index < 0) return;
  const before = JSON.stringify(state.plots[index]);
  const ok = useToolOn(state, index);
  if (!ok) { sounds.error(); return; }
  if (state.plots[index] && JSON.stringify(state.plots[index]) !== before) {
    if (state.selectedTool === 'hoe') sounds.till();
    else if (state.selectedTool === 'seeds') sounds.plant();
    else if (state.selectedTool === 'can') sounds.water();
    else if (state.selectedTool === 'harvest') sounds.harvest();
    else if (state.selectedTool === 'fertilizer') sounds.coin();
  }
}

function doSleep() {
  if (ui.screen !== 'play') return;
  const night = sleep(state);
  sounds.sleep();
  ui.screen = 'summary';
  void night;
}

function doSell() {
  if (ui.screen !== 'play') return;
  const earned = sellBasket(state);
  if (earned > 0) {
    sounds.coin();
    say(state, `Sold the basket for ${earned} coins!`);
  } else {
    sounds.error();
    say(state, 'The basket is empty — harvest ripe crops first.');
  }
}

function selectTool(id) {
  if (ui.screen !== 'play') return;
  state.selectedTool = id;
  sounds.click();
  if (id === 'sleep') say(state, 'Press Space to sleep and end the day.');
}

function toggleShop() {
  if (ui.screen === 'play') { ui.screen = 'shop'; sounds.click(); }
  else if (ui.screen === 'shop') { ui.screen = 'play'; sounds.click(); }
}

function shopBuy(index) {
  const crop = CROP_LIST[index];
  if (!crop) return;
  if (buySeeds(state, crop.id, 1)) {
    sounds.coin();
    state.selectedSeed = crop.id;
  } else {
    sounds.error();
    say(state, `Not enough coins for ${crop.name} seeds.`);
  }
}

function onConfirm() {
  if (ui.screen === 'title') { ui.screen = 'play'; sounds.click(); }
  else if (ui.screen === 'summary') { ui.screen = 'play'; sounds.click(); }
  else if (ui.screen === 'pause') { ui.screen = 'play'; sounds.click(); }
  else if (ui.screen === 'play' && state.selectedTool === 'sleep') doSleep();
}

function onPause() {
  if (ui.screen === 'play') ui.screen = 'pause';
  else if (ui.screen === 'pause') ui.screen = 'play';
  else if (ui.screen === 'shop') ui.screen = 'play';
}

function clickSeedRow(y) {
  const top = LEFT_PANEL.y + 66;
  const row = Math.floor((y - (top - 20)) / 52);
  if (row >= 0 && row < CROP_LIST.length) {
    state.selectedSeed = CROP_LIST[row].id;
    state.selectedTool = 'seeds';
    sounds.click();
    return true;
  }
  return false;
}

function clickShopRow(y) {
  const row = Math.floor((y - (190 - 22)) / 54);
  if (row >= 0 && row < CROP_LIST.length) {
    shopBuy(row);
    return true;
  }
  return false;
}

function clickBelt(x, y) {
  let tx = 24;
  for (const tool of TOOLS) {
    if (x >= tx && x <= tx + 118 && y >= BOTTOM_BAR.y + 14 && y <= BOTTOM_BAR.y + 58) {
      selectTool(tool.id);
      return true;
    }
    tx += 128;
  }
  return false;
}

function onClick(x, y) {
  if (ui.screen === 'title') { onConfirm(); return; }
  if (ui.screen === 'summary') { onConfirm(); return; }
  if (ui.screen === 'pause') { onConfirm(); return; }
  if (ui.screen === 'shop') {
    if (x >= 370 && x <= 910) clickShopRow(y);
    else toggleShop();
    return;
  }
  // Play screen: panels first, then the belt, then the garden.
  if (x >= LEFT_PANEL.x + 6 && x <= LEFT_PANEL.x + LEFT_PANEL.width - 6 && y >= LEFT_PANEL.y && y <= LEFT_PANEL.y + LEFT_PANEL.height) {
    clickSeedRow(y);
    return;
  }
  if (x >= RIGHT_PANEL.x + 6 && x <= RIGHT_PANEL.x + RIGHT_PANEL.width - 6) {
    const btnY = RIGHT_PANEL.y + RIGHT_PANEL.height - 150;
    if (y >= btnY && y <= btnY + 40) { doSell(); return; }
  }
  if (y >= BOTTOM_BAR.y + 6 && y <= BOTTOM_BAR.y + BOTTOM_BAR.height - 6) {
    if (clickBelt(x, y)) return;
  }
  if (x >= GARDEN.x && x <= GARDEN.x + GARDEN.width && y >= GARDEN.y && y <= GARDEN.y + GARDEN.height) {
    const index = plotAtPoint(x, y);
    if (index >= 0) {
      // Walk the gardener to the clicked bed, then use the tool there.
      state.gardener.x = plotX(index);
      state.gardener.y = plotY(index);
      if (state.selectedTool === 'sleep') { doSleep(); return; }
      const before = JSON.stringify(state.plots[index]);
      const ok = useToolOn(state, index);
      if (!ok) { sounds.error(); return; }
      if (JSON.stringify(state.plots[index]) !== before) {
        if (state.selectedTool === 'hoe') sounds.till();
        else if (state.selectedTool === 'seeds') sounds.plant();
        else if (state.selectedTool === 'can') sounds.water();
        else if (state.selectedTool === 'harvest') sounds.harvest();
        else if (state.selectedTool === 'fertilizer') sounds.coin();
      }
    }
  }
}

attachInput(canvas, input, {
  onSelectTool: selectTool,
  onCycleSeed: (dir) => { cycleSeed(state, dir); state.selectedTool = 'seeds'; sounds.click(); },
  onShop: toggleShop,
  onSell: doSell,
  onMute: () => { toggleMute(); say(state, isMuted() ? 'Sound off.' : 'Sound on.'); },
  onPause,
  onConfirm,
  onUseTool: useTool,
  onClick,
});

// Gardener movement, clamped to the garden.
function moveGardener(dt) {
  if (ui.screen !== 'play') return;
  const v = moveVector(input);
  const speed = 280;
  const g = state.gardener;
  if (v.x !== 0 || v.y !== 0) {
    g.moving = true;
    g.bob += dt * 10;
    if (v.x !== 0) g.dir = v.x > 0 ? 1 : -1;
    g.x = Math.min(GARDEN.x + GARDEN.width - 20, Math.max(GARDEN.x + 20, g.x + v.x * speed * dt));
    g.y = Math.min(GARDEN.y + GARDEN.height - 20, Math.max(GARDEN.y + 20, g.y + v.y * speed * dt));
  } else {
    g.moving = false;
  }
  ui.hoverPlot = mousePlot(input);
}

function drawStatus(textLine) {
  const el = document.getElementById('status');
  if (el) el.textContent = textLine;
}

// Screenshot mode: stage the scene, draw once, stop.
if (shotName) {
  const staged = stageShot(shotName, state);
  ui.screen = staged.screen;
  render(ctx, state, ui);
  drawStatus(`Sprout & Season — ${shotName} scene, ${state.coins} coins`);
  window.__shotReady = true;
} else {
  // Live game loop.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      moveGardener(STEP);
      stepWorld(state, STEP);
      acc -= STEP;
    }
    render(ctx, state, ui);
    requestAnimationFrame(frame);
  }
  drawStatus('Sprout & Season — a gardening game in four seasons');
  requestAnimationFrame(frame);
}

export { state, ui };

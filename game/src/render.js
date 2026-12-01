// All drawing for Sprout & Season: the garden, the gardener, the crops at
// four growth stages, the HUD (seed inventory, basket, season calendar,
// tool belt, energy) and the overlays. Everything is drawn in code — no
// image assets — so every screenshot is a real render of the game.

import {
  VIEW, TOP_BAR, LEFT_PANEL, RIGHT_PANEL, GARDEN, BOTTOM_BAR,
  GRID, GRID_ORIGIN, PLOT, TOOLS, MAX_ENERGY, DAYS_PER_SEASON,
} from './config.js';
import { CROPS, CROP_LIST, growthStage, isRipe } from './crops.js';
import { SEASONS } from './seasons.js';
import { seasonIndex, season, dayInSeason, year, plotCoords, plotX, plotY } from './world.js';
import { basketCount, basketValue } from './inventory.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(20, 32, 20, 0.72)') {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** The whole frame: background, garden, HUD and any overlay. */
export function render(ctx, state, ui) {
  const s = season(state);
  drawSky(ctx, s);
  drawGarden(ctx, state, s, ui);
  drawTopBar(ctx, state, s);
  drawLeftPanel(ctx, state, s);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state, ui);
  drawParticles(ctx, state);
  drawFloaters(ctx, state);
  if (state.message) drawToast(ctx, state);
  if (ui.screen === 'title') drawTitle(ctx, state, s);
  else if (ui.screen === 'shop') drawShop(ctx, state, ui);
  else if (ui.screen === 'summary') drawSummary(ctx, state);
  else if (ui.screen === 'pause') drawPause(ctx);
}

/* ---------------- background + garden ---------------- */

function drawSky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, s.sky);
  g.addColorStop(0.35, s.grass);
  g.addColorStop(1, s.grassDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Soft sun / moon glow in the top corner.
  ctx.fillStyle = 'rgba(255, 244, 190, 0.55)';
  ctx.beginPath();
  ctx.arc(1180, 26, 22, 0, Math.PI * 2);
  ctx.fill();
}

function drawGarden(ctx, state, s, ui) {
  // Grass field behind the beds.
  rr(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.width + 16, GARDEN.height + 16, 16);
  ctx.fillStyle = s.grassDark;
  ctx.fill();
  // Fence posts around the field.
  ctx.fillStyle = '#8a5a33';
  for (let x = GARDEN.x + 6; x < GARDEN.x + GARDEN.width; x += 46) {
    ctx.fillRect(x, GARDEN.y - 14, 6, 12);
    ctx.fillRect(x, GARDEN.y + GARDEN.height + 2, 6, 12);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    drawPlot(ctx, state, s, i, ui.hoverPlot === i);
  }
  drawGardener(ctx, state, ui);
}

function drawPlot(ctx, state, s, index, hover) {
  const { col, row } = plotCoords(index);
  const x = GRID_ORIGIN.x + col * (PLOT.size + PLOT.gap);
  const y = GRID_ORIGIN.y + row * (PLOT.size + PLOT.gap);
  const plot = state.plots[index];
  // Bed frame.
  rr(ctx, x, y, PLOT.size, PLOT.size, 10);
  ctx.fillStyle = plot.tilled ? (plot.moisture > 0 ? s.soilWet : s.soil) : s.grass;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!plot.tilled) {
    // Grass tufts on untilled beds.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (const [dx, dy] of [[20, 24], [52, 60], [78, 30], [34, 78], [70, 76]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx - 4, y + dy - 10);
      ctx.moveTo(x + dx, y + dy);
      ctx.lineTo(x + dx + 4, y + dy - 10);
      ctx.stroke();
    }
  } else {
    // Furrows in tilled soil.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let fy = y + 22; fy < y + PLOT.size - 8; fy += 22) {
      ctx.beginPath();
      ctx.moveTo(x + 10, fy);
      ctx.lineTo(x + PLOT.size - 10, fy);
      ctx.stroke();
    }
    if (plot.moisture > 0) {
      ctx.fillStyle = 'rgba(120, 180, 255, 0.25)';
      rr(ctx, x + 4, y + 4, PLOT.size - 8, PLOT.size - 8, 8);
      ctx.fill();
    }
  }
  if (plot.withered) drawWithered(ctx, x + PLOT.size / 2, y + PLOT.size / 2);
  else if (plot.cropId) drawCrop(ctx, plot, x + PLOT.size / 2, y + PLOT.size / 2 + 8);
  if (plot.fertilized && plot.cropId && !isRipe(plot)) {
    text(ctx, '✦', x + PLOT.size - 14, y + 14, 16, '#ffd23e');
  }
  if (hover) {
    rr(ctx, x - 3, y - 3, PLOT.size + 6, PLOT.size + 6, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawWithered(ctx, cx, cy) {
  // Grey-brown tint over the dead bed, droopy stems, big wilted flower.
  ctx.fillStyle = 'rgba(90, 70, 50, 0.35)';
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d4023';
  ctx.lineWidth = 3;
  for (const dx of [-16, 0, 16]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 18);
    ctx.quadraticCurveTo(cx + dx + 6, cy - 2, cx + dx - 6, cy - 18);
    ctx.stroke();
  }
  text(ctx, '🥀', cx, cy - 28, 24, '#8a6d3b', 'bold', 'center');
  text(ctx, 'withered', cx, cy + 30, 11, '#d8c8a8', 'bold', 'center');
}

function drawCrop(ctx, plot, cx, cy) {
  const crop = CROPS[plot.cropId];
  const stage = growthStage(plot);
  const ripe = stage === 3;
  const gold = plot.golden;
  ctx.save();
  if (gold && ripe) {
    ctx.shadowColor = '#ffd23e';
    ctx.shadowBlur = 16;
  }
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#f5e6c8';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    drawLeaves(ctx, cx, cy + 10, 10, crop.leaf);
  } else if (stage === 2) {
    // Growing bush.
    drawStem(ctx, cx, cy + 12, 26, crop.leaf);
    drawLeaves(ctx, cx, cy - 6, 20, crop.leaf);
  } else {
    // Ripe: full plant with its fruit.
    drawStem(ctx, cx, cy + 14, 34, crop.leaf);
    drawLeaves(ctx, cx, cy - 2, 26, crop.leaf);
    drawFruit(ctx, crop, cx, cy - 6, gold);
  }
  ctx.restore();
  if (ripe) {
    // Ripe marker: a bright ring so ripe beds read at a glance.
    ctx.strokeStyle = gold ? '#ffd23e' : '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, '✓', cx + 34, cy - 34, 20, gold ? '#ffd23e' : '#ffffff', 'bold', 'center');
  }
}

function drawStem(ctx, cx, baseY, height, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 4, baseY - height / 2, cx, baseY - height);
  ctx.stroke();
}

function drawLeaves(ctx, cx, cy, size, color) {
  ctx.fillStyle = color;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * size * 0.45, cy, size * 0.55, size * 0.3, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy - size * 0.3, size * 0.4, size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFruit(ctx, crop, cx, cy, gold) {
  const fruit = gold ? '#ffd23e' : crop.fruit;
  ctx.fillStyle = fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.lineWidth = 1;
  switch (crop.shape) {
    case 'flower': {
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'berries': {
      for (const [dx, dy, r] of [[-12, -4, 7], [10, -8, 7], [0, 8, 8], [14, 6, 6], [-6, -14, 6]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'melon': {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 18, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'pumpkin': {
      ctx.beginPath();
      ctx.arc(cx, cy + 6, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, cy - 14);
        ctx.quadraticCurveTo(cx + dx, cy + 6, cx + dx, cy + 26);
        ctx.stroke();
      }
      break;
    }
    case 'root': {
      ctx.beginPath();
      ctx.ellipse(cx, cy + 14, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'turnip': {
      ctx.beginPath();
      ctx.arc(cx, cy + 10, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#b388ff';
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 12, 0, Math.PI);
      ctx.fill();
      break;
    }
    case 'pods': {
      for (const [dx, dy, rot] of [[-14, 0, -0.4], [0, 6, 0.1], [14, -2, 0.5]]) {
        ctx.save();
        ctx.translate(cx + dx, cy + dy);
        ctx.rotate(rot);
        rr(ctx, -5, -14, 10, 28, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    default:
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
  }
}

/* ---------------- gardener ---------------- */

function drawGardener(ctx, state, ui) {
  const g = state.gardener;
  const bob = g.moving ? Math.sin(g.bob) * 2 : 0;
  const x = g.x;
  const y = g.y + bob;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs (overalls).
  ctx.fillStyle = '#2b5ea7';
  ctx.fillRect(x - 11, y + 8, 9, 18);
  ctx.fillRect(x + 2, y + 8, 9, 18);
  // Body: shirt + overalls.
  ctx.fillStyle = '#e2574c';
  rr(ctx, x - 14, y - 12, 28, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#2b5ea7';
  ctx.fillRect(x - 14, y + 2, 28, 10);
  // Arm holding the tool (right side, toward facing).
  const armX = x + g.dir * 14;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + g.dir * 8, y - 4);
  ctx.lineTo(armX, y + 6);
  ctx.stroke();
  drawToolInHand(ctx, state.selectedTool, armX, y + 6, g.dir);
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 22, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5d76e';
  ctx.beginPath();
  ctx.ellipse(x, y - 28, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 30, 10, Math.PI, 0);
  ctx.fill();
  // Eyes.
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x + g.dir * 4 - 4, y - 22, 1.8, 0, Math.PI * 2);
  ctx.arc(x + g.dir * 4 + 4, y - 22, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name tag while playing.
  if (ui.screen === 'play') {
    text(ctx, 'YOU', x, y - 46, 11, '#ffffff', 'bold', 'center');
  }
}

function drawToolInHand(ctx, tool, x, y, dir) {
  ctx.save();
  ctx.translate(x, y);
  if (tool === 'can') {
    // Watering can: blue body, spout, handle.
    ctx.fillStyle = '#3b82f6';
    rr(ctx, -8, -6, 18, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10 + dir * 14, -8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-8, -2);
    ctx.quadraticCurveTo(-16, -8, -8, -12);
    ctx.stroke();
    // Droplets.
    ctx.fillStyle = '#7cc4ff';
    for (const [dx, dy] of [[16, 2], [22, 8], [12, 12]]) {
      ctx.beginPath();
      ctx.arc(dir * dx, dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(dir * 6, 12);
    ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.moveTo(dir * 6, 12);
    ctx.lineTo(dir * 16, 16);
    ctx.lineTo(dir * 14, 22);
    ctx.lineTo(dir * 4, 18);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'seeds') {
    ctx.fillStyle = '#d9a066';
    rr(ctx, -7, -4, 16, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#f5e6c8';
    for (const [dx, dy] of [[-2, 2], [4, 6], [0, 10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#b07a3f';
    rr(ctx, -9, -2, 20, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(-2, -4, 5, 0, Math.PI * 2);
    ctx.arc(7, -5, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'fertilizer') {
    ctx.fillStyle = '#7c5a2e';
    rr(ctx, -8, -6, 17, 18, 4);
    ctx.fill();
    text(ctx, '✦', 0, 4, 12, '#ffd23e', 'bold', 'center');
  }
  ctx.restore();
}

/* ---------------- HUD ---------------- */

function drawTopBar(ctx, state, s) {
  panel(ctx, TOP_BAR.x + 6, TOP_BAR.y + 6, TOP_BAR.width - 12, TOP_BAR.height - 12, 'rgba(20, 32, 20, 0.78)');
  const seasonIdx = seasonIndex(state);
  // Season + day.
  text(ctx, `${s.icon}  ${s.name.toUpperCase()}`, 24, 34, 22, '#ffffff');
  text(ctx, `Day ${dayInSeason(state)} / ${DAYS_PER_SEASON}  •  Year ${year(state)}`, 230, 34, 18, '#e8f5d8');
  // 28-day progress bar.
  const barX = 470;
  const barW = 300;
  rr(ctx, barX, 22, barW, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fill();
  rr(ctx, barX, 22, (barW * dayInSeason(state)) / DAYS_PER_SEASON, 16, 8);
  ctx.fillStyle = s.accent;
  ctx.fill();
  text(ctx, 'SEASON', barX + barW / 2, 30, 11, '#ffffff', 'bold', 'center');
  // Weather.
  text(ctx, `${state.weather.icon} ${state.weather.name}`, 800, 34, 18, '#ffffff');
  // Coins.
  text(ctx, '🪙', 950, 34, 20, '#ffd23e', 'bold', 'center');
  text(ctx, `${state.coins}`, 972, 34, 24, '#ffd23e');
  text(ctx, 'coins', 972 + String(state.coins).length * 14 + 8, 36, 14, '#ffe9a8');
  // Energy mini-bar.
  text(ctx, '⚡', 1120, 34, 16, '#ffe066', 'bold', 'center');
  rr(ctx, 1140, 24, 110, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fill();
  rr(ctx, 1140, 24, (110 * state.energy) / MAX_ENERGY, 14, 7);
  ctx.fillStyle = state.energy < 25 ? '#ff5a5a' : '#7ee787';
  ctx.fill();
}

function drawLeftPanel(ctx, state, s) {
  panel(ctx, LEFT_PANEL.x + 6, LEFT_PANEL.y, LEFT_PANEL.width - 12, LEFT_PANEL.height - 6);
  text(ctx, '🌱 SEEDS', 18, LEFT_PANEL.y + 22, 17, '#ffffff');
  text(ctx, 'Tab to change', 18, LEFT_PANEL.y + 44, 12, '#b8d8a8');
  let y = LEFT_PANEL.y + 66;
  const seasonIdx = seasonIndex(state);
  for (const crop of CROP_LIST) {
    const inSeason = crop.seasons.includes(seasonIdx);
    const selected = state.selectedSeed === crop.id;
    const count = state.seeds[crop.id] || 0;
    if (selected) {
      rr(ctx, 12, y - 20, LEFT_PANEL.width - 24, 40, 8);
      ctx.fillStyle = 'rgba(255, 210, 62, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Mini crop icon.
    drawMiniCrop(ctx, crop, 30, y, inSeason);
    text(ctx, crop.name, 52, y - 2, 14, inSeason ? '#ffffff' : '#9aa5a1');
    text(ctx, inSeason ? `${crop.growDays}d  •  ${crop.sellPrice}c` : 'out of season', 52, y + 15, 11, inSeason ? '#b8d8a8' : '#8a8f8a');
    text(ctx, `×${count}`, LEFT_PANEL.width - 14, y, 16, count > 0 ? '#ffffff' : '#ff8a8a', 'bold', 'right');
    y += 52;
  }
  text(ctx, 'B — Seed Shop', 18, LEFT_PANEL.y + LEFT_PANEL.height - 66, 14, '#ffd23e');
  text(ctx, 'V — Sell basket', 18, LEFT_PANEL.y + LEFT_PANEL.height - 42, 14, '#ffd23e');
}

function drawMiniCrop(ctx, crop, x, y, inSeason) {
  ctx.save();
  ctx.globalAlpha = inSeason ? 1 : 0.45;
  drawLeaves(ctx, x, y + 4, 10, crop.leaf);
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x, y - 4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRightPanel(ctx, state) {
  panel(ctx, RIGHT_PANEL.x + 6, RIGHT_PANEL.y, RIGHT_PANEL.width - 12, RIGHT_PANEL.height - 6);
  text(ctx, '🧺 BASKET', RIGHT_PANEL.x + 18, RIGHT_PANEL.y + 22, 17, '#ffffff');
  const count = basketCount(state);
  const value = basketValue(state);
  text(ctx, `${count} crops  •  worth ${value}c`, RIGHT_PANEL.x + 18, RIGHT_PANEL.y + 44, 12, '#b8d8a8');
  let y = RIGHT_PANEL.y + 70;
  let shown = 0;
  for (const crop of CROP_LIST) {
    const n = state.basket[crop.id] || 0;
    if (n <= 0) continue;
    drawMiniCrop(ctx, crop, RIGHT_PANEL.x + 30, y, true);
    text(ctx, crop.name, RIGHT_PANEL.x + 52, y, 14, '#ffffff');
    text(ctx, `×${n}`, RIGHT_PANEL.x + RIGHT_PANEL.width - 18, y, 15, '#ffffff', 'bold', 'right');
    y += 34;
    shown += 1;
    if (shown >= 8) break;
  }
  if (count === 0) {
    text(ctx, 'Empty — harvest', RIGHT_PANEL.x + 18, y, 13, '#9aa5a1');
    text(ctx, 'ripe crops (4)', RIGHT_PANEL.x + 18, y + 20, 13, '#9aa5a1');
  }
  // Sell button.
  const btnY = RIGHT_PANEL.y + RIGHT_PANEL.height - 150;
  rr(ctx, RIGHT_PANEL.x + 14, btnY, RIGHT_PANEL.width - 28, 40, 10);
  ctx.fillStyle = count > 0 ? '#2f9e44' : 'rgba(255,255,255,0.15)';
  ctx.fill();
  text(ctx, `SELL  +${value}c  (V)`, RIGHT_PANEL.x + RIGHT_PANEL.width / 2, btnY + 20, 15, '#ffffff', 'bold', 'center');
  // Today.
  text(ctx, 'TODAY', RIGHT_PANEL.x + 18, btnY + 62, 13, '#ffd23e');
  text(ctx, `Harvested ${state.stats.harvestedToday}  •  Sold ${state.stats.soldToday}c`, RIGHT_PANEL.x + 18, btnY + 84, 12, '#e8f5d8');
  text(ctx, `Planted ${state.stats.planted}  •  Watered ${state.stats.watered}`, RIGHT_PANEL.x + 18, btnY + 104, 12, '#e8f5d8');
}

function drawBottomBar(ctx, state, ui) {
  panel(ctx, BOTTOM_BAR.x + 6, BOTTOM_BAR.y + 6, BOTTOM_BAR.width - 12, BOTTOM_BAR.height - 12, 'rgba(20, 32, 20, 0.78)');
  // Tool belt.
  let x = 24;
  for (const tool of TOOLS) {
    const selected = state.selectedTool === tool.id;
    const w = 118;
    rr(ctx, x, BOTTOM_BAR.y + 14, w, 44, 10);
    ctx.fillStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, tool.key, x + 10, BOTTOM_BAR.y + 36, 12, selected ? '#5a3a00' : '#b8d8a8', 'bold');
    drawToolInHand(ctx, tool.id === 'sleep' ? 'sleep' : tool.id, x + 28, BOTTOM_BAR.y + 40, 1);
    text(ctx, tool.name, x + 52, BOTTOM_BAR.y + 36, 13, selected ? '#5a3a00' : '#ffffff');
    x += w + 10;
  }
  // Hint line.
  const hint = 'WASD / arrows walk  •  Space use tool  •  Click a bed to work it  •  6 Sleep ends the day';
  text(ctx, hint, 24, BOTTOM_BAR.y + 62, 11, '#b8d8a8');
  // Energy bar (big, bottom right).
  text(ctx, `ENERGY ${state.energy}/${MAX_ENERGY}`, 1010, BOTTOM_BAR.y + 28, 13, '#ffffff', 'bold', 'right');
  rr(ctx, 1020, BOTTOM_BAR.y + 20, 230, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fill();
  rr(ctx, 1020, BOTTOM_BAR.y + 20, (230 * state.energy) / MAX_ENERGY, 16, 8);
  ctx.fillStyle = state.energy < 25 ? '#ff5a5a' : '#7ee787';
  ctx.fill();
  text(ctx, state.energy < 25 ? 'Tired — sleep soon!' : 'Ready to garden', 1250, BOTTOM_BAR.y + 52, 12, state.energy < 25 ? '#ff8a8a' : '#b8d8a8', 'bold', 'right');
}

/* ---------------- particles, floaters, toast ---------------- */

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    if (p.kind === 'water') ctx.fillStyle = '#7cc4ff';
    else if (p.kind === 'soil') ctx.fillStyle = '#6b4a2e';
    else if (p.kind === 'gold') ctx.fillStyle = '#ffd23e';
    else ctx.fillStyle = '#7ee787';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.kind === 'gold' ? 3.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state) {
  for (const f of state.floaters) {
    const alpha = 1 - f.age / f.life;
    ctx.globalAlpha = alpha;
    text(ctx, f.text, f.x, f.y - f.age * 40, 16, f.color, 'bold', 'center');
  }
  ctx.globalAlpha = 1;
}

function drawToast(ctx, state) {
  const w = Math.min(720, 14 + state.message.length * 9);
  panel(ctx, (VIEW.width - w) / 2, 66, w, 36, 'rgba(20, 32, 20, 0.85)');
  text(ctx, state.message, VIEW.width / 2, 84, 15, '#ffffff', 'bold', 'center');
}

/* ---------------- overlays ---------------- */

function drawTitle(ctx, state, s) {
  ctx.fillStyle = 'rgba(10, 20, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 110, 700, 500, 'rgba(24, 44, 24, 0.92)');
  text(ctx, '🌱  SPROUT & SEASON  🌱', 640, 170, 40, '#ffd23e', 'bold', 'center');
  text(ctx, 'A gardening game in four seasons', 640, 212, 20, '#ffffff', 'bold', 'center');
  text(ctx, `It is ${s.name}, Day 1 of Year 1 — the soil is waiting.`, 640, 246, 16, '#e8f5d8', 'bold', 'center');
  const lines = [
    'HOW TO PLAY',
    'Hoe the grass (1) → plant seeds (2) → water daily (3) → harvest ripe crops (4).',
    'Sell your basket (V) for coins, buy seeds in the shop (B), feed crops (5).',
    'Crops grow overnight only when watered. Rain waters for free.',
    'Out-of-season crops wither when the season turns — plan your 28 days!',
    'Fertilizer grows crops faster and can turn a harvest golden (double coins).',
    '',
    'WASD / arrows walk  •  Space uses the tool  •  Click a bed to work it',
    'Sleep (6) ends the day and restores energy.',
  ];
  let y = 290;
  for (const line of lines) {
    text(ctx, line, 640, y, line === 'HOW TO PLAY' ? 16 : 15, line === 'HOW TO PLAY' ? '#ffd23e' : '#ffffff', 'bold', 'center');
    y += 28;
  }
  text(ctx, '▶  Press ENTER to start gardening', 640, 560, 22, '#7ee787', 'bold', 'center');
}

function drawShop(ctx, state, ui) {
  ctx.fillStyle = 'rgba(10, 20, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 80, 600, 560, 'rgba(24, 44, 24, 0.95)');
  text(ctx, '🛒  SEED SHOP', 640, 120, 28, '#ffd23e', 'bold', 'center');
  text(ctx, `Coins: ${state.coins}   •   Click a crop to buy 1 seed (or press its number)`, 640, 152, 15, '#ffffff', 'bold', 'center');
  let y = 190;
  const seasonIdx = seasonIndex(state);
  CROP_LIST.forEach((crop, i) => {
    const inSeason = crop.seasons.includes(seasonIdx);
    const afford = state.coins >= crop.seedPrice;
    rr(ctx, 370, y - 22, 540, 46, 10);
    ctx.fillStyle = ui.shopHover === i ? 'rgba(255,210,62,0.2)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    drawMiniCrop(ctx, crop, 396, y, inSeason);
    text(ctx, `${i + 1}. ${crop.name}`, 420, y - 6, 16, inSeason ? '#ffffff' : '#9aa5a1');
    text(ctx, `${crop.blurb}  •  grows in ${crop.growDays}d  •  sells ${crop.sellPrice}c`, 420, y + 13, 12, '#b8d8a8');
    text(ctx, `${crop.seedPrice}c`, 880, y, 17, afford ? '#ffd23e' : '#ff8a8a', 'bold', 'right');
    y += 54;
  });
  text(ctx, 'B or Esc to close  •  Seeds in season grow now; others keep for later', 640, 610, 14, '#b8d8a8', 'bold', 'center');
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 390, 170, 500, 380, 'rgba(24, 44, 24, 0.95)');
  const night = state.lastNight || { grew: 0, withered: 0, seasonTurned: false };
  const s = season(state);
  text(ctx, '🌙  DAY ' + (state.day - 1) + ' COMPLETE', 640, 210, 26, '#ffd23e', 'bold', 'center');
  text(ctx, `Welcome to ${s.name}, Day ${dayInSeason(state)} of Year ${year(state)}`, 640, 250, 17, '#ffffff', 'bold', 'center');
  const lines = [
    `🌱  ${night.grew} crop${night.grew === 1 ? '' : 's'} grew overnight`,
    night.withered > 0 ? `🥀  ${night.withered} out-of-season crop${night.withered === 1 ? '' : 's'} withered` : '🥀  Nothing withered',
    `🧺  Harvested ${state.stats.harvestedToday} crops yesterday`,
    `🪙  Coins: ${state.coins}   •   Energy restored to ${MAX_ENERGY}`,
    state.weather.id === 'rain' ? '🌧️  Rain today — the soil is watered for free!' : `🌤️  Weather today: ${state.weather.name}`,
  ];
  if (night.seasonTurned) lines.splice(1, 0, '🍂  THE SEASON TURNED — check what grows now!');
  let y = 300;
  for (const line of lines) {
    text(ctx, line, 640, y, 16, '#e8f5d8', 'bold', 'center');
    y += 34;
  }
  text(ctx, '▶  Press ENTER to keep gardening', 640, 510, 19, '#7ee787', 'bold', 'center');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 20, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 440, 280, 400, 160, 'rgba(24, 44, 24, 0.95)');
  text(ctx, '⏸  PAUSED', 640, 330, 28, '#ffffff', 'bold', 'center');
  text(ctx, 'P or Esc to resume  •  M to mute', 640, 380, 15, '#b8d8a8', 'bold', 'center');
}

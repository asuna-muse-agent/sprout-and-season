// The world: state, rules and the day cycle of Sprout & Season.
// A plot is one garden bed: tilled or grass, wet or dry, holding at most one
// crop. Crops grow overnight only when their soil is wet; fertilizer makes
// them grow faster and sometimes golden; out-of-season crops wither when a
// season turns.

import { GRID, GRID_ORIGIN, PLOT, MAX_ENERGY, ENERGY_COST, DAYS_PER_SEASON } from './config.js';
import { CROPS, growthStage, isRipe } from './crops.js';
import { SEASONS, seasonOfDay, dayOfSeason, yearOfDay, weatherForDay } from './seasons.js';
import { startingSeeds, addHarvest } from './inventory.js';
import { makeRng } from './random.js';

export const PLOT_COUNT = GRID.cols * GRID.rows;

export function emptyPlot() {
  return {
    tilled: false, moisture: 0, cropId: null, growth: 0,
    fertilized: false, golden: false, withered: false,
  };
}

/** A fresh world: spring, day 1, year 1, a few coins and starter seeds. */
export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    day: 1,
    coins: 24,
    energy: MAX_ENERGY,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: startingSeeds(),
    basket: {},
    goldenBasket: 0,
    goldenValue: 0,
    selectedSeed: 'sunpetal',
    selectedTool: 'can',
    weather: weatherForDay(1, makeRng(seed * 7 + 1)),
    gardener: { x: 0, y: 0, dir: 1, moving: false, bob: 0 },
    particles: [],
    floaters: [],
    stats: {
      harvested: 0, harvestedToday: 0, earned: 0, spent: 0,
      soldToday: 0, planted: 0, watered: 0, daysPlayed: 0,
    },
    message: '',
    messageAt: 0,
    time: 0,
    rng,
  };
  // Gardener starts in the middle of the garden.
  state.gardener.x = 640;
  state.gardener.y = 340;
  return state;
}

/** Reset the world to a fresh seeded state (screenshot scenes use this). */
export function resetWorld(state, seed = 1) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  return state;
}

export function seasonIndex(state) { return seasonOfDay(state.day); }
export function season(state) { return SEASONS[seasonIndex(state)]; }
export function dayInSeason(state) { return dayOfSeason(state.day); }
export function year(state) { return yearOfDay(state.day); }

export function plotAt(state, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
  return state.plots[row * GRID.cols + col];
}

export function plotCoords(index) {
  return { col: index % GRID.cols, row: Math.floor(index / GRID.cols) };
}

function spendEnergy(state, action) {
  const cost = ENERGY_COST[action] || 0;
  if (state.energy < cost) return false;
  state.energy -= cost;
  return true;
}

export function say(state, text) {
  state.message = text;
  state.messageAt = state.time;
}

function burst(state, x, y, kind) {
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({
      x, y,
      vx: (state.rng.next() - 0.5) * 90,
      vy: -20 - state.rng.next() * 70,
      life: 0.5 + state.rng.next() * 0.4,
      age: 0, kind,
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, age: 0, life: 1.2 });
}

/** Till a grass plot into plantable soil; hoeing a withered bed clears it. */
export function tillPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return false;
  if (plot.withered) {
    if (!spendEnergy(state, 'hoe')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
    plot.withered = false; plot.cropId = null; plot.growth = 0;
    plot.fertilized = false; plot.golden = false;
    burst(state, plotX(index), plotY(index), 'soil');
    say(state, 'Cleared a withered plant.');
    return true;
  }
  if (plot.tilled) return false;
  if (!spendEnergy(state, 'hoe')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
  plot.tilled = true;
  plot.moisture = 0;
  burst(state, plotX(index), plotY(index), 'soil');
  return true;
}

/** Plant the selected seed in tilled, empty soil. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  const crop = CROPS[state.selectedSeed];
  if (!plot || !plot.tilled || plot.cropId !== null) return false;
  if (plot.withered) return false;
  if (!crop.seasons.includes(seasonIndex(state))) {
    say(state, `${crop.name} will not grow in ${season(state).name}.`);
    return false;
  }
  if ((state.seeds[crop.id] || 0) <= 0) {
    say(state, `Out of ${crop.name} seeds — buy more in the shop (B).`);
    return false;
  }
  if (!spendEnergy(state, 'plant')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
  state.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.growth = 0;
  plot.fertilized = false;
  plot.golden = false;
  state.stats.planted += 1;
  burst(state, plotX(index), plotY(index), 'leaf');
  return true;
}

/** Water a tilled plot: soil stays wet for two days. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.tilled) return false;
  if (plot.moisture >= 2) return false;
  if (!spendEnergy(state, 'water')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
  plot.moisture = 2;
  state.stats.watered += 1;
  burst(state, plotX(index), plotY(index), 'water');
  return true;
}

/** Harvest a ripe crop into the basket; regrowing crops fruit again. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !isRipe(plot)) return false;
  if (!spendEnergy(state, 'harvest')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
  const crop = CROPS[plot.cropId];
  const golden = plot.golden;
  addHarvest(state, crop.id, golden);
  floater(state, plotX(index), plotY(index) - 20, golden ? `★ ${crop.name} +${crop.sellPrice * 2}` : `+1 ${crop.name}`, golden ? '#ffd23e' : '#ffffff');
  burst(state, plotX(index), plotY(index), golden ? 'gold' : 'leaf');
  if (crop.regrow > 0) {
    plot.growth = crop.growDays - crop.regrow;
    plot.golden = false;
  } else {
    plot.cropId = null;
    plot.growth = 0;
    plot.fertilized = false;
    plot.golden = false;
  }
  return true;
}

/** Feed a growing crop: it grows half again as fast and may turn golden. */
export function fertilizePlot(state, index) {
  const plot = state.plots[index];
  if (!plot || plot.cropId === null || plot.fertilized || isRipe(plot)) return false;
  if (!spendEnergy(state, 'fertilize')) { say(state, 'Too tired! Sleep to restore energy.'); return false; }
  plot.fertilized = true;
  if (state.rng.chance(0.35)) plot.golden = true;
  burst(state, plotX(index), plotY(index), 'gold');
  say(state, plot.golden ? 'Golden harvest! This crop will sell for double.' : 'Fertilized — this crop grows faster now.');
  return true;
}

/** Use the selected tool on a plot. Returns true when something happened. */
export function useToolOn(state, index) {
  switch (state.selectedTool) {
    case 'hoe': return tillPlot(state, index);
    case 'seeds': return plantSeed(state, index);
    case 'can': return waterPlot(state, index);
    case 'harvest': return harvestPlot(state, index);
    case 'fertilizer': return fertilizePlot(state, index);
    default: return false;
  }
}

// Plot centre in garden pixels (shared with render via these helpers).
export function plotX(index) {
  const { col } = plotCoords(index);
  return GRID_ORIGIN.x + col * (PLOT.size + PLOT.gap) + PLOT.size / 2;
}
export function plotY(index) {
  const { row } = plotCoords(index);
  return GRID_ORIGIN.y + row * (PLOT.size + PLOT.gap) + PLOT.size / 2;
}

/** The plot under a garden point, or -1. */
export function plotAtPoint(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const { col, row } = plotCoords(i);
    const px = GRID_ORIGIN.x + col * (PLOT.size + PLOT.gap);
    const py = GRID_ORIGIN.y + row * (PLOT.size + PLOT.gap);
    if (x >= px && x <= px + PLOT.size && y >= py && y <= py + PLOT.size) return i;
  }
  return -1;
}

/**
 * Sleep: end the day. Wet crops grow, moisture dries by one, rain waters
 * everything, the season may turn (out-of-season crops wither), energy
 * refills, and a new day — with new weather — begins.
 */
export function sleep(state) {
  const before = seasonIndex(state);
  state.day += 1;
  state.stats.daysPlayed += 1;
  state.stats.harvestedToday = 0;
  state.stats.soldToday = 0;
  state.energy = MAX_ENERGY;
  const rng = makeRng(state.seed * 31 + state.day);
  state.weather = weatherForDay(state.day, rng);
  const after = seasonIndex(state);
  const seasonTurned = after !== before;
  let grew = 0;
  let withered = 0;
  for (const plot of state.plots) {
    if (plot.withered) continue;
    if (state.weather.id === 'rain' && plot.tilled) plot.moisture = 2;
    if (plot.cropId !== null) {
      if (seasonTurned && !CROPS[plot.cropId].seasons.includes(after)) {
        plot.withered = true;
        withered += 1;
      } else if (plot.moisture > 0) {
        plot.growth += plot.fertilized ? 1.5 : 1;
        grew += 1;
      }
    }
    if (plot.moisture > 0) plot.moisture -= 1;
  }
  state.lastNight = { grew, withered, seasonTurned };
  return state.lastNight;
}

/** Advance particles and floaters; called every frame with dt seconds. */
export function stepWorld(state, dt) {
  state.time += dt;
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);
  if (state.message && state.time - state.messageAt > 4) state.message = '';
}

export { growthStage };

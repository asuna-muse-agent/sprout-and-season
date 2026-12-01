// Screenshot scenes for Sprout & Season: each one plays the real rules
// forward from a fresh seeded world, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
// Scenes: cover (full summer garden), watering, harvest, season (autumn turn).

import { GRID } from './config.js';
import { resetWorld, tillPlot, plantSeed, waterPlot, harvestPlot, fertilizePlot, sleep, plotX, plotY } from './world.js';
import { addHarvest } from './inventory.js';

function tillAll(state) {
  // Staging bypasses the energy economy: refill before the scripted work.
  state.energy = 10000;
  for (let i = 0; i < state.plots.length; i += 1) tillPlot(state, i);
}

function plantPattern(state, plan) {
  // plan: array of [plotIndex, cropId]
  state.energy = 10000;
  for (const [index, cropId] of plan) {
    state.selectedSeed = cropId;
    plantSeed(state, index);
  }
}

function waterAll(state) {
  state.energy = 10000;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].tilled && state.plots[i].cropId) waterPlot(state, i);
  }
}

/** Water everything, sleep, repeat — `days` full days of tending. */
function tendDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(state);
    sleep(state);
  }
}

function gardenerAt(state, x, y, tool = 'can') {
  state.gardener.x = x;
  state.gardener.y = y;
  state.gardener.dir = 1;
  state.selectedTool = tool;
}

/**
 * Stage `name` on `state` and return the screen to draw over it.
 * Any unknown name stages the cover.
 */
export function stageShot(name, state) {
  resetWorld(state, 1);
  // Staging plants more seeds than a fresh world carries: stock up first.
  for (const id of Object.keys(state.seeds)) state.seeds[id] = 99;
  if (name === 'watering') return stageWatering(state);
  if (name === 'harvest') return stageHarvest(state);
  if (name === 'season') return stageSeason(state);
  return stageCover(state);
}

/** Natural-looking seed counts for the HUD after staging. */
function stockSeeds(state, counts) {
  for (const id of Object.keys(state.seeds)) state.seeds[id] = counts[id] ?? 1;
}

/** Cover: a full summer garden, beds at every growth stage, can in hand. */
function stageCover(state) {
  tillAll(state);
  // Spring: dewberries in early so some are ripe by summer.
  plantPattern(state, [
    [0, 'dewberry'], [1, 'dewberry'], [8, 'dewberry'], [9, 'dewberry'],
  ]);
  tendDays(state, 5); // day 6, dewberries ripe
  tendDays(state, 23); // day 29: summer day 1
  // Summer wave 1: moonmelons and emberberries.
  plantPattern(state, [
    [2, 'moonmelon'], [3, 'moonmelon'], [10, 'moonmelon'], [11, 'moonmelon'],
    [18, 'moonmelon'], [19, 'moonmelon'],
    [4, 'emberberry'], [5, 'emberberry'], [12, 'emberberry'], [13, 'emberberry'],
    [20, 'emberberry'], [21, 'emberberry'],
  ]);
  tendDays(state, 4); // day 33
  // Wave 2, so growing beds share the frame with ripe ones.
  plantPattern(state, [
    [6, 'moonmelon'], [7, 'moonmelon'], [14, 'moonmelon'], [15, 'moonmelon'],
    [22, 'emberberry'], [23, 'emberberry'], [26, 'dewberry'], [27, 'dewberry'],
    [30, 'moonmelon'], [31, 'emberberry'], [34, 'dewberry'], [35, 'dewberry'],
    [16, 'moonmelon'], [17, 'emberberry'], [24, 'dewberry'], [25, 'moonmelon'],
    [32, 'emberberry'], [33, 'dewberry'], [38, 'moonmelon'], [39, 'dewberry'],
  ]);
  // One golden crop for the sparkle.
  fertilizePlot(state, 13);
  state.plots[13].golden = true;
  tendDays(state, 3); // day 36: wave 1 ripe, wave 2 growing
  // Wave 3, freshly sown, so seeds and sprouts share the frame too.
  plantPattern(state, [
    [28, 'dewberry'], [29, 'dewberry'], [36, 'dewberry'], [37, 'dewberry'],
    [24, 'emberberry'], [32, 'emberberry'],
  ]);
  tendDays(state, 1); // day 37: summer day 9
  // Top up coins and basket so the HUD reads rich.
  state.coins = 186;
  state.energy = 100;
  addHarvest(state, 'dewberry', false);
  addHarvest(state, 'dewberry', false);
  addHarvest(state, 'emberberry', true);
  addHarvest(state, 'sunpetal', false);
  waterAll(state);
  state.energy = 100;
  stockSeeds(state, { dewberry: 4, moonmelon: 3, emberberry: 2, snowpea: 2 });
  state.stats.planted = 6; state.stats.watered = 12;
  state.message = '';
  gardenerAt(state, plotX(17) + 10, plotY(17) - 6, 'can');
  state.selectedSeed = 'moonmelon';
  return { screen: 'play' };
}

/** Watering: spring sprouts, can tilted, droplets, wet dark soil. */
function stageWatering(state) {
  tillAll(state);
  plantPattern(state, [
    [9, 'sunpetal'], [10, 'sunpetal'], [11, 'sunpetal'],
    [17, 'sunpetal'], [18, 'sunpetal'], [19, 'sunpetal'],
    [25, 'dewberry'], [26, 'dewberry'], [27, 'dewberry'],
  ]);
  tendDays(state, 2); // sprouts up (day 3)
  // Water the middle row only, so wet and dry beds contrast: dry the rest.
  for (const i of [9, 10, 11]) state.plots[i].moisture = 0;
  for (const i of [17, 18, 19, 25, 26, 27]) waterPlot(state, i);
  state.coins = 42;
  state.energy = 100;
  stockSeeds(state, { sunpetal: 5, dewberry: 3 });
  state.stats.planted = 9; state.stats.watered = 6;
  state.message = '';
  gardenerAt(state, plotX(18) + 16, plotY(18) + 4, 'can');
  state.selectedSeed = 'sunpetal';
  return { screen: 'play' };
}

/** Harvest: ripe and golden crops, a full basket, coins popping. */
function stageHarvest(state) {
  tillAll(state);
  // Reach summer (day 29) before planting summer crops.
  tendDays(state, 28);
  plantPattern(state, [
    [1, 'moonmelon'], [2, 'moonmelon'], [3, 'moonmelon'],
    [9, 'emberberry'], [10, 'emberberry'], [11, 'emberberry'],
    [17, 'dewberry'], [18, 'dewberry'], [19, 'dewberry'],
    [25, 'moonmelon'], [26, 'emberberry'],
  ]);
  tendDays(state, 4); // day 33: emberberries nearly ripe
  // Fertilize one emberberry golden before the final nights.
  fertilizePlot(state, 10);
  state.plots[10].golden = true;
  tendDays(state, 4); // day 37: the whole wave is ripe
  // Pick a few already, so the basket is full and coins show.
  harvestPlot(state, 17);
  harvestPlot(state, 18);
  harvestPlot(state, 9);
  harvestPlot(state, 1);
  state.coins = 214;
  state.energy = 100;
  stockSeeds(state, { moonmelon: 2, emberberry: 3, dewberry: 2 });
  state.stats.planted = 11; state.stats.watered = 22;
  state.message = '';
  state.floaters.push({
    x: plotX(2), y: plotY(2) - 30, text: '+48 🪙', color: '#ffd23e', age: 0.2, life: 1.2,
  });
  gardenerAt(state, plotX(10) + 12, plotY(10) - 4, 'harvest');
  state.selectedSeed = 'emberberry';
  return { screen: 'play' };
}

/** Season turn: autumn day 1, amber palette, withered summer beds beside
 * fresh autumn plantings, calendar flipped to Autumn. */
function stageSeason(state) {
  tillAll(state);
  // Days 1-28 are spring: reach summer (day 29) first.
  tendDays(state, 28);
  // Summer crops, tended all summer so they stand ripe at the turn.
  // Moonmelons wither at the autumn turn; emberberries span summer+autumn
  // and survive it ripe — the multi-season mechanic, shown in one frame.
  plantPattern(state, [
    [1, 'moonmelon'], [2, 'moonmelon'], [3, 'moonmelon'],
    [9, 'moonmelon'], [10, 'moonmelon'], [11, 'moonmelon'],
    [5, 'emberberry'], [6, 'emberberry'],
  ]);
  tendDays(state, 27); // through summer to day 56
  sleep(state); // day 57: autumn day 1, summer crops wither
  plantPattern(state, [
    [17, 'amberpumpkin'], [18, 'amberpumpkin'], [25, 'goldroot'], [26, 'goldroot'],
    [33, 'amberpumpkin'], [34, 'goldroot'],
  ]);
  waterAll(state);
  state.coins = 96;
  state.energy = 100;
  addHarvest(state, 'emberberry', false);
  stockSeeds(state, { amberpumpkin: 4, goldroot: 3 });
  state.stats.planted = 6; state.stats.watered = 8;
  state.message = '';
  gardenerAt(state, plotX(18) + 8, plotY(18) - 6, 'hoe');
  state.selectedSeed = 'amberpumpkin';
  return { screen: 'play' };
}

// The garden economy: seed inventory, harvest basket, coins and the shop.
// Pure functions over the world state — the world module owns the state,
// this module owns the buying, selling and counting.

import { CROPS, CROP_LIST } from './crops.js';

/** Starting seeds: two of each spring crop, one of the rest. */
export function startingSeeds() {
  const seeds = {};
  for (const crop of CROP_LIST) seeds[crop.id] = crop.seasons.includes(0) ? 2 : 1;
  return seeds;
}

/** Total seeds carried. */
export function seedCount(state) {
  return Object.values(state.seeds).reduce((sum, n) => sum + n, 0);
}

/** Total crops in the harvest basket. */
export function basketCount(state) {
  return Object.values(state.basket).reduce((sum, n) => sum + n, 0);
}

/** Coins the basket would fetch right now (golden crops pay double: their
 * base value sits in the basket, the extra half in goldenValue). */
export function basketValue(state) {
  let total = state.goldenValue;
  for (const [id, n] of Object.entries(state.basket)) {
    total += CROPS[id].sellPrice * n;
  }
  return total;
}

/** Buy `count` seeds of a crop. Returns true when the purchase went through. */
export function buySeeds(state, cropId, count) {
  const crop = CROPS[cropId];
  if (!crop || count <= 0) return false;
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  state.stats.spent += cost;
  return true;
}

/** Sell the whole basket. Returns the coins earned. */
export function sellBasket(state) {
  let earned = 0;
  for (const [id, n] of Object.entries(state.basket)) {
    earned += CROPS[id].sellPrice * n;
    state.basket[id] = 0;
  }
  earned += state.goldenValue;
  state.goldenValue = 0;
  state.goldenBasket = 0;
  state.coins += earned;
  state.stats.earned += earned;
  state.stats.soldToday += earned;
  return earned;
}

/** Drop a harvested crop into the basket (golden ones pay double at sale). */
export function addHarvest(state, cropId, golden) {
  state.basket[cropId] = (state.basket[cropId] || 0) + 1;
  if (golden) {
    state.goldenBasket += 1;
    state.goldenValue += CROPS[cropId].sellPrice; // the extra half of double
  }
  state.stats.harvested += 1;
  state.stats.harvestedToday += 1;
}

/** Cheapest in-season seed the player can afford (shop hint). */
export function affordableSeeds(state, season) {
  return CROP_LIST.filter((c) => c.seasons.includes(season) && c.seedPrice <= state.coins);
}

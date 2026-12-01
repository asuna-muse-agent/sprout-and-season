// The eight crops of Sprout & Season. All names, colours and shapes are
// original inventions for this game — no crop is taken from another game.
// seasons: which seasons the crop grows in (0 spring, 1 summer, 2 autumn,
// 3 winter). growDays: watered days from seed to ripe. regrow: after a
// harvest the plant stays and fruits again in regrowDays watered days.

export const CROP_LIST = [
  {
    id: 'sunpetal', name: 'Sunpetal', seasons: [0], growDays: 3,
    seedPrice: 4, sellPrice: 14, regrow: 0,
    leaf: '#3f9e4d', fruit: '#ffd23e', shape: 'flower',
    blurb: 'Bright petals, quick coin.',
  },
  {
    id: 'dewberry', name: 'Dewberry', seasons: [0, 1], growDays: 5,
    seedPrice: 8, sellPrice: 26, regrow: 3,
    leaf: '#2f7d3a', fruit: '#4f7df3', shape: 'berries',
    blurb: 'Blue berries, fruits again.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', seasons: [1], growDays: 8,
    seedPrice: 14, sellPrice: 48, regrow: 0,
    leaf: '#2e8b57', fruit: '#c9f27a', shape: 'melon',
    blurb: 'Pale giant, worth the wait.',
  },
  {
    id: 'emberberry', name: 'Emberberry', seasons: [1, 2], growDays: 6,
    seedPrice: 10, sellPrice: 34, regrow: 3,
    leaf: '#3a7d44', fruit: '#ef4444', shape: 'berries',
    blurb: 'Hot red berries, twice a season.',
  },
  {
    id: 'amberpumpkin', name: 'Amberpumpkin', seasons: [2], growDays: 10,
    seedPrice: 18, sellPrice: 65, regrow: 0,
    leaf: '#4a7c2f', fruit: '#f5820d', shape: 'pumpkin',
    blurb: 'The autumn showpiece.',
  },
  {
    id: 'goldroot', name: 'Goldroot', seasons: [2], growDays: 7,
    seedPrice: 12, sellPrice: 40, regrow: 0,
    leaf: '#c98a2d', fruit: '#f5b301', shape: 'root',
    blurb: 'Golden roots under gold leaves.',
  },
  {
    id: 'frostturnip', name: 'Frostturnip', seasons: [3], growDays: 4,
    seedPrice: 6, sellPrice: 20, regrow: 0,
    leaf: '#7fb069', fruit: '#f2f0ff', shape: 'turnip',
    blurb: 'Sweet under the snow.',
  },
  {
    id: 'snowpea', name: 'Snowpea', seasons: [3, 0], growDays: 5,
    seedPrice: 9, sellPrice: 30, regrow: 3,
    leaf: '#4c9a52', fruit: '#8be04e', shape: 'pods',
    blurb: 'Crisp pods, cold and spring.',
  },
];

export const CROPS = Object.fromEntries(CROP_LIST.map((c) => [c.id, c]));

/** Growth stage of a plot's crop: 0 seed, 1 sprout, 2 growing, 3 ripe. */
export function growthStage(plot) {
  const crop = CROPS[plot.cropId];
  if (!crop) return -1;
  if (plot.growth >= crop.growDays) return 3;
  return Math.min(2, Math.floor((plot.growth / crop.growDays) * 3));
}

export function isRipe(plot) {
  return plot.cropId !== null && growthStage(plot) === 3;
}

/** Crops that can be planted in this season (season index 0-3). */
export function cropsForSeason(season) {
  return CROP_LIST.filter((c) => c.seasons.includes(season));
}

/** Golden harvests sell for double. */
export function sellValue(crop, golden) {
  return golden ? crop.sellPrice * 2 : crop.sellPrice;
}

// Constants for Sprout & Season: canvas size, garden layout, tools, costs.
// One file, one job: every number the other modules share lives here.

export const VIEW = { width: 1280, height: 720 };

// Layout: top calendar bar, left seed panel, right basket panel, garden in the
// middle, tool belt along the bottom.
export const TOP_BAR = { x: 0, y: 0, width: 1280, height: 56 };
export const LEFT_PANEL = { x: 0, y: 56, width: 172, height: 592 };
export const RIGHT_PANEL = { x: 1108, y: 56, width: 172, height: 592 };
export const GARDEN = { x: 172, y: 56, width: 936, height: 592 };
export const BOTTOM_BAR = { x: 0, y: 648, width: 1280, height: 72 };

// Garden beds: 8 columns x 5 rows of plots.
export const GRID = { cols: 8, rows: 5 };
export const PLOT = { size: 104, gap: 12 };
// Garden origin so the grid is centred in GARDEN.
export const GRID_ORIGIN = {
  x: GARDEN.x + (GARDEN.width - (GRID.cols * PLOT.size + (GRID.cols - 1) * PLOT.gap)) / 2,
  y: GARDEN.y + (GARDEN.height - (GRID.rows * PLOT.size + (GRID.rows - 1) * PLOT.gap)) / 2,
};

export const DAYS_PER_SEASON = 28;
export const SEASONS_PER_YEAR = 4;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS_PER_YEAR;

export const MAX_ENERGY = 100;
export const ENERGY_COST = { hoe: 3, plant: 2, water: 2, harvest: 2, fertilize: 3 };

// Tools, in belt order. `key` selects the tool; `verb` is the HUD hint.
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', verb: 'Till soil', icon: 'hoe' },
  { id: 'seeds', name: 'Seeds', key: '2', verb: 'Plant seed', icon: 'seeds' },
  { id: 'can', name: 'Water Can', key: '3', verb: 'Water soil', icon: 'can' },
  { id: 'harvest', name: 'Harvest', key: '4', verb: 'Pick ripe crop', icon: 'harvest' },
  { id: 'fertilizer', name: 'Fertilizer', key: '5', verb: 'Feed a crop', icon: 'fertilizer' },
  { id: 'sleep', name: 'Sleep', key: '6', verb: 'End the day', icon: 'sleep' },
];

export const STEP = 1 / 60; // fixed logic step, seconds

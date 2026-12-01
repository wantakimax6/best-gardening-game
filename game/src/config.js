// Verdant Vale — every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical field; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one garden day. A day ends by itself, or early with Space / End Day. */
export const DAY_LENGTH = 75;

/** Days in each season, seasons in a year, and the year the game scores. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'Spring', color: '#7ec850', skyTop: '#8ecfee', skyBottom: '#dff3d8', ground: '#6fae4e' },
  { name: 'Summer', color: '#f2b705', skyTop: '#5fb2f0', skyBottom: '#fdf3c0', ground: '#7fb84a' },
  { name: 'Autumn', color: '#e07840', skyTop: '#e8a56b', skyBottom: '#f7e3c2', ground: '#a8843f' },
  { name: 'Winter', color: '#7fb3d5', skyTop: '#a9c4d6', skyBottom: '#eef4f7', ground: '#8fae7e' },
];
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS.length; // 28

/** Coins a gardener who reaches this much earned by year's end is a Master Gardener. */
export const MASTER_TARGET = 1500;

/** Garden layout: 4 beds, 6 plots each. Plot size and spacing in logical pixels. */
export const GARDEN = {
  beds: 4,
  cols: 6,
  plotW: 104,
  plotH: 64,
  gapX: 18,
  gapY: 16,
  x0: 128,
  y0: 196,
};

/** The pond the watering can refills from, and the compost corner. */
export const POND = { x: 1020, y: 470, w: 200, h: 92 };
export const COMPOST = { x: 1020, y: 250, w: 200, h: 74 };

/** Tools. The hand harvests; the shovel clears weeds and pests. */
export const TOOLS = {
  hoe: { key: '1', name: 'Hoe', verb: 'Till soil' },
  seed: { key: '2', name: 'Seeds', verb: 'Plant seed' },
  can: { key: '3', name: 'Watering Can', verb: 'Water' },
  hand: { key: '4', name: 'Hand', verb: 'Harvest' },
  shovel: { key: '5', name: 'Shovel', verb: 'Clear weed / pest' },
};

/** Six original crops. daysToGrow counts watered days; growth is continuous
 *  while a plot is wet, so you can watch a plant grow between screenshots. */
export const CROPS = {
  carrot: {
    name: 'Carrot', plural: 'Carrots', seedCost: 3, sellPrice: 9, daysToGrow: 2,
    sprout: '#7bc96f', leaf: '#3f9e4d', fruit: '#e8823a', height: 34,
    blurb: 'Quick and crunchy. Loves loose soil.',
  },
  strawberry: {
    name: 'Strawberry', plural: 'Strawberries', seedCost: 4, sellPrice: 12, daysToGrow: 2,
    sprout: '#6fbf5a', leaf: '#2f8f3e', fruit: '#e83a5a', height: 30,
    blurb: 'Sweet red jewels under low green leaves.',
  },
  tomato: {
    name: 'Tomato', plural: 'Tomatoes', seedCost: 5, sellPrice: 15, daysToGrow: 3,
    sprout: '#79c25f', leaf: '#2e7d32', fruit: '#e23b2e', height: 46,
    blurb: 'The valley classic. Stake it and it repays you.',
  },
  sunflower: {
    name: 'Sunflower', plural: 'Sunflowers', seedCost: 6, sellPrice: 18, daysToGrow: 3,
    sprout: '#8ac96a', leaf: '#3c8f3f', fruit: '#f7c948', height: 62,
    blurb: 'Tall, golden, and always facing the sun.',
  },
  corn: {
    name: 'Corn', plural: 'Corn', seedCost: 7, sellPrice: 22, daysToGrow: 4,
    sprout: '#7cc465', leaf: '#357a38', fruit: '#f2d13d', height: 58,
    blurb: 'Slow and stately. A summer feast on a stalk.',
  },
  pumpkin: {
    name: 'Pumpkin', plural: 'Pumpkins', seedCost: 8, sellPrice: 28, daysToGrow: 4,
    sprout: '#6fb85a', leaf: '#2a6e2e', fruit: '#ef7d1a', height: 40,
    blurb: 'The autumn giant. Worth the wait.',
  },
};
export const CROP_IDS = ['carrot', 'strawberry', 'tomato', 'sunflower', 'corn', 'pumpkin'];

/** The watering can: how much water it holds, and what one watering costs. */
export const CAN = { capacity: 10, perWater: 1 };

/** Starting coins, and the free seed pouch every gardener begins with. */
export const START_COINS = 40;
export const START_SEEDS = { carrot: 4, strawberry: 3, tomato: 3, sunflower: 2, corn: 2, pumpkin: 1 };

/** A plot dries out this much per second; one watering lasts about a day. Rain refills it at once. */
export const DRY_RATE = 1 / 85;

/** Odds, rolled once per day at dawn. */
export const WEATHER = { sunny: 0.58, rainy: 0.26, cloudy: 0.16 };
export const WEED_CHANCE_PER_PLOT = 0.05;
export const PEST_CHANCE_PER_DAY = 0.22;

/** Quests: harvest this many of a crop before the season ends, earn the bonus. */
export const QUESTS = [
  { crop: 'carrot', count: 6, bonus: 25, text: 'Harvest 6 Carrots' },
  { crop: 'tomato', count: 5, bonus: 35, text: 'Harvest 5 Tomatoes' },
  { crop: 'sunflower', count: 4, bonus: 40, text: 'Harvest 4 Sunflowers' },
  { crop: 'pumpkin', count: 3, bonus: 50, text: 'Harvest 3 Pumpkins' },
  { crop: 'strawberry', count: 6, bonus: 30, text: 'Harvest 6 Strawberries' },
  { crop: 'corn', count: 4, bonus: 45, text: 'Harvest 4 Corn' },
];

export const PALETTE = {
  panel: 'rgba(24, 34, 22, 0.88)',
  panelEdge: '#3d5a34',
  text: '#f4f1e4',
  muted: '#b9c4a8',
  gold: '#f2c94c',
  soilDry: '#8a6242',
  soilWet: '#5f4128',
  soilTilled: '#7a5233',
  bedWood: '#6d4c2f',
  grass: '#69a84f',
  path: '#d9c08a',
  water: '#5fb2e8',
  danger: '#e5534b',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-vale.best';

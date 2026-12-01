// Kebun Embun — all the fixed numbers: canvas size, layout, seasons, crops,
// tools and prices. Nothing here changes while the game runs; the moving
// parts live in state.js and actions.js.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 860;
export const BEST_KEY = 'kebun-embun-best-coins';

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28
export const BED_COUNT = 6;

export const START_COINS = 100;
export const START_SEEDS = { lumi: 3, bulan: 2, senja: 1, koin: 1 };
export const COMPOST_COST = 25;
export const COMPOST_FERTILITY = 30;
export const WATER_PER_DAY = 30;
export const WATER_MIN_TO_GROW = 30;
export const RAIN_CHANCE = 0.25;
export const FERTILITY_LOSS_ON_HARVEST = 15;
export const LOW_FERTILITY = 40;

// The four seasons, in order, with the palette each one paints the garden in.
export const SEASONS = [
  { id: 'semi', name: 'Semi', label: 'Musim Semi', sky: '#bfe8c9', grass: '#7cc46a', accent: '#4caf50', icon: '🌱' },
  { id: 'panas', name: 'Panas', label: 'Musim Panas', sky: '#ffe9a8', grass: '#a8c94f', accent: '#f59e0b', icon: '☀️' },
  { id: 'gugur', name: 'Gugur', label: 'Musim Gugur', sky: '#ffd9b0', grass: '#c98f4e', accent: '#d97706', icon: '🍂' },
  { id: 'dingin', name: 'Dingin', label: 'Musim Dingin', sky: '#cfe4f7', grass: '#8fb8a8', accent: '#3b82f6', icon: '❄️' },
];

// The four original crops. growDays is how many watered days to maturity;
// favSeason pays double on harvest; badSeason grows at half speed.
export const CROPS = {
  lumi: {
    id: 'lumi', name: 'Tomat Lumi', short: 'Lumi', growDays: 3,
    seedPrice: 15, sellPrice: 40, favSeason: 'panas', badSeason: 'dingin',
    leaf: '#2e9e4f', fruit: '#ff5a3c', glow: '#ffb347',
    blurb: 'Tomat yang bersinar lembut saat senja.',
  },
  bulan: {
    id: 'bulan', name: 'Wortel Bulan', short: 'Bulan', growDays: 5,
    seedPrice: 30, sellPrice: 75, favSeason: 'dingin', badSeason: 'panas',
    leaf: '#7fb069', fruit: '#f4a259', glow: '#dbeafe',
    blurb: 'Wortel pucat yang manis setelah embun beku.',
  },
  senja: {
    id: 'senja', name: 'Labu Senja', short: 'Senja', growDays: 8,
    seedPrice: 55, sellPrice: 140, favSeason: 'gugur', badSeason: 'semi',
    leaf: '#3f7d44', fruit: '#e07b39', glow: '#a855f7',
    blurb: 'Labu besar berurat ungu, raja musim gugur.',
  },
  koin: {
    id: 'koin', name: 'Bunga Koin', short: 'Koin', growDays: 4,
    seedPrice: 90, sellPrice: 220, favSeason: 'semi', badSeason: 'gugur',
    leaf: '#4d9e57', fruit: '#facc15', glow: '#fde047',
    blurb: 'Bunga emas yang mekar jadi koin.',
  },
};
export const CROP_ORDER = ['lumi', 'bulan', 'senja', 'koin'];

export const TOOLS = {
  plant: { id: 'plant', name: 'Tanam', key: '1', hint: 'Tanam di bedeng' },
  water: { id: 'water', name: 'Siram', key: '2', hint: 'Basahi bedeng' },
  harvest: { id: 'harvest', name: 'Panen', key: '3', hint: 'Petik yang matang' },
  hoe: { id: 'hoe', name: 'Cangkul', key: '4', hint: 'Bersihkan bedeng' },
};
export const TOOL_ORDER = ['plant', 'water', 'harvest', 'hoe'];

/** Season bonus for a crop in a season: 'fav' pays double, 'bad' grows half speed. */
export function seasonBonus(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (!crop) return 'normal';
  if (crop.favSeason === seasonId) return 'fav';
  if (crop.badSeason === seasonId) return 'bad';
  return 'normal';
}

/** Season index (0..3) for a day number (1..28). */
export function seasonIndexForDay(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** The fixed screen layout, in canvas pixels. render.js draws it, input.js hit-tests it. */
export function layout() {
  const beds = [];
  const bedW = 256;
  const bedH = 244;
  const gapX = 12;
  const gapY = 12;
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      beds.push({
        x: 24 + col * (bedW + gapX),
        y: 124 + row * (bedH + gapY),
        w: bedW,
        h: bedH,
      });
    }
  }
  return {
    topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 56 },
    calendar: { x: 24, y: 64, w: 1232, h: 44 },
    beds,
    panel: { x: 840, y: 124, w: 416, h: 500 },
    seedRows: CROP_ORDER.map((_, i) => ({ x: 856, y: 176 + i * 62, w: 384, h: 54 })),
    compostButton: { x: 856, y: 520, w: 184, h: 40 },
    muteButton: { x: 1152, y: 10, w: 104, h: 36 },
    endDayButton: { x: 1024, y: 648, w: 232, h: 72 },
    toolbar: { x: 24, y: 648, w: 984, h: 196 },
    toolButtons: TOOL_ORDER.map((_, i) => ({ x: 40 + i * 150, y: 684, w: 136, h: 88 })),
    messageBar: { x: 24, y: 786, w: 984, h: 44 },
  };
}

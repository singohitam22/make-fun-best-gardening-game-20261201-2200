// The screenshot scenes behind ?shot=cover|plant|harvest|season. Each one plays
// the real rules forward from a fresh garden for a fixed script of plant /
// water / harvest / buy moves, so the frame is what a real game looks like
// and the same seed always gives the same frame. No pixels are faked.
import { CROPS } from './config.js';
import { buySeed, endDay, harvestBed, plantBed, waterBed } from './actions.js';
import { resetGameState } from './state.js';
import { SCREEN_PLAY } from './render.js';

/** Water every planted bed, first thing in the morning. */
function waterAll(state) {
  for (let i = 0; i < state.beds.length; i += 1) waterBed(state, i);
}

/** Buy a seed if the player has none left and can afford it. */
function ensureSeed(state, cropId) {
  if ((state.seeds[cropId] ?? 0) === 0) buySeed(state, cropId);
}

/** Plant `cropId` in bed `index`, buying a seed first when needed. */
function plant(state, index, cropId) {
  state.selectedSeed = cropId;
  ensureSeed(state, cropId);
  plantBed(state, index);
}

/**
 * Play forward until `state.day` reaches `targetDay`. Each morning `script`
 * runs (planting, watering, harvesting for that day), then the day ends.
 */
function advanceToDay(state, rng, targetDay, script) {
  while (state.day < targetDay && !state.over) {
    script(state, state.day);
    endDay(state, rng);
  }
}

const SCRIPTS = {
  // Day 9, summer: beds at stages 0, 1, 2, 2, 3 and one ready tomato, the
  // watering can in hand over it, one harvest already sold.
  cover(state, day) {
    waterAll(state);
    if (day === 1) {
      plant(state, 0, 'senja');
      plant(state, 1, 'lumi');
    }
    if (day === 5) plant(state, 2, 'bulan');
    if (day === 7) plant(state, 3, 'koin');
    if (day === 6) plant(state, 4, 'lumi');
    if (day === 8) {
      harvestBed(state, 1);
      plant(state, 5, 'senja');
    }
  },
  // Day 2, spring: the first sprouts, mid-planting with a moon carrot seed.
  plant(state, day) {
    waterAll(state);
    if (day === 1) {
      plant(state, 0, 'lumi');
      plant(state, 3, 'koin');
    }
    if (day === 2) plant(state, 1, 'bulan');
  },
  // Day 18, autumn: dusk pumpkins and coin flowers ready, basket full.
  harvest(state, day) {
    waterAll(state);
    if (day === 1) {
      plant(state, 0, 'senja');
      plant(state, 1, 'lumi');
      plant(state, 2, 'bulan');
    }
    if (day === 4) {
      harvestBed(state, 1);
      plant(state, 1, 'koin');
    }
    if (day === 6) harvestBed(state, 2);
    if (day === 8) {
      harvestBed(state, 1);
      plant(state, 1, 'lumi');
    }
    if (day === 10) plant(state, 2, 'senja');
    if (day === 12) {
      harvestBed(state, 1);
      plant(state, 3, 'koin');
    }
    if (day === 13) plant(state, 4, 'bulan');
    if (day === 14) plant(state, 1, 'lumi');
    if (day === 15) plant(state, 5, 'lumi');
  },
  // Day 22, winter: moon carrots ready in their favourite season, one bed
  // freshly hoed and empty, snow-blue light over the garden.
  season(state, day) {
    waterAll(state);
    if (day === 14) plant(state, 1, 'senja');
    if (day === 17) plant(state, 0, 'bulan');
    if (day === 18) plant(state, 2, 'koin');
    if (day === 19) plant(state, 4, 'bulan');
    if (day === 20) plant(state, 3, 'lumi');
  },
};

const TARGET_DAY = { cover: 9, plant: 2, harvest: 18, season: 22 };
const TOOL = { cover: 'water', plant: 'plant', harvest: 'harvest', season: 'water' };
// Where the watering can (or the hand) rests in each frame, in canvas pixels.
const MOUSE = {
  cover: { x: 180, y: 260, inside: true },
  plant: { x: 420, y: 300, inside: true },
  harvest: { x: 660, y: 300, inside: true },
  season: { x: 420, y: 240, inside: true },
};

/**
 * Set `state` to the named scene (cover, plant, harvest or season; any other
 * name is cover) and return the screen to draw and the mouse to paint.
 */
export function stageShot(name, state, rng) {
  const scene = Object.prototype.hasOwnProperty.call(SCRIPTS, name) ? name : 'cover';
  resetGameState(state);
  state.started = true;
  state.tool = TOOL[scene];
  if (scene === 'plant') state.selectedSeed = 'bulan';
  advanceToDay(state, rng, TARGET_DAY[scene], SCRIPTS[scene]);
  // Run the target day's own script once (morning actions, no end of day),
  // so the frame shows that day in progress, not the night before it.
  SCRIPTS[scene](state, state.day);
  state.rainedToday = false;
  state.message =
    scene === 'cover'
      ? 'Hari 9 — Musim Panas. Siram bedeng yang haus, panen Tomat Lumi yang matang!'
      : scene === 'plant'
        ? 'Hari 2 — Musim Semi. Tanam benih Wortel Bulan di bedeng kosong.'
        : scene === 'harvest'
          ? 'Hari 18 — Musim Gugur. Labu Senja dan Bunga Koin siap panen!'
          : 'Hari 22 — Musim Dingin. Wortel Bulan panen dua kali lipat di musim favoritnya.';
  return { screen: SCREEN_PLAY, mouse: MOUSE[scene] };
}

/** The crop names, for the shot manifest beside the entry. */
export function shotCropList() {
  return Object.values(CROPS).map((crop) => crop.name);
}

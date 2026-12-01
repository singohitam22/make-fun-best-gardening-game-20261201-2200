// The game state: one object the actions mutate and the renderer reads.
// Pure data — no DOM here — so the rules can be tested from Node.
import {
  BED_COUNT,
  CROPS,
  START_COINS,
  START_SEEDS,
  TOTAL_DAYS,
  seasonIndexForDay,
} from './config.js';

/** A fresh empty bed: damp soil, full fertility, nothing planted. */
export function createBed() {
  return { crop: null, progress: 0, water: 50, fertility: 100 };
}

/** A fresh game for the given seed. */
export function createGameState(seed) {
  return {
    seed,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { lumi: 0, bulan: 0, senja: 0, koin: 0 },
    earned: 0,
    harvestedCount: 0,
    beds: Array.from({ length: BED_COUNT }, () => createBed()),
    tool: 'water',
    selectedSeed: 'lumi',
    muted: false,
    message: 'Selamat datang di Kebun Embun! Pilih benih, tanam, lalu siram.',
    rainedToday: false,
    over: false,
    started: false,
  };
}

/** Reset a state in place back to a fresh game with the same seed. */
export function resetGameState(state) {
  const fresh = createGameState(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

/** Growth stage of a bed: 0 seed, 1 sprout, 2 young, 3 adult, 4 ready. -1 when empty. */
export function bedStage(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop];
  if (bed.progress >= crop.growDays) return 4;
  return Math.min(3, Math.floor((bed.progress / crop.growDays) * 4));
}

/** True when the bed holds a crop ready to harvest. */
export function bedReady(bed) {
  return bed.crop !== null && bedStage(bed) === 4;
}

/** True when a planted bed is too dry to grow today. */
export function bedThirsty(bed) {
  return bed.crop !== null && bed.water < 30;
}

/** Season index (0..3) of the state's current day. */
export function currentSeasonIndex(state) {
  return seasonIndexForDay(state.day);
}

/** Day number inside the current season (1..7). */
export function dayInSeason(state) {
  return ((state.day - 1) % 7) + 1;
}

/** True when the year is finished (day 28 has ended). */
export function yearFinished(state) {
  return state.day > TOTAL_DAYS;
}

/** A one-line summary of the garden for the status line. */
export function gardenSummary(state) {
  const ready = state.beds.filter((bed) => bedReady(bed)).length;
  const thirsty = state.beds.filter((bed) => bedThirsty(bed)).length;
  return `${plantedBedCount(state)} tanaman, ${ready} siap panen, ${thirsty} haus.`;
}

/** How many beds currently hold a crop. */
export function plantedBedCount(state) {
  return state.beds.filter((bed) => bed.crop !== null).length;
}

/** Total coins the player holds plus what harvests earned, for the score screen. */
export function finalScore(state) {
  return { coins: state.coins, earned: state.earned, harvested: state.harvestedCount };
}
